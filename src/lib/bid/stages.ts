import "server-only";
import { createRunContext } from "@/lib/agents/context";
import { runAgent } from "@/lib/agents/runtime";
import type { RunContext } from "@/lib/agents/types";
import { calculateEstimate } from "@/lib/tools/pricing";
import {
  advisor,
  analyst,
  architect,
  architectReviser,
  estimator,
  redteam,
  researcher,
} from "./agents";
import type { Analysis, EstimatePlan, Research, Review, Solution } from "./schemas";
import type { BidState, Stage, StagePatch } from "./state";
import type { BidEvent } from "./types";
import type { Usage } from "@/lib/agents/types";

/** Compact JSON keeps the hand-offs between agents cheap. */
const json = (value: unknown) => JSON.stringify(value);

/**
 * Executes one stage with its own run context, streaming every event (bracketed by
 * `stage_start` and `stage_result`) to `onEvent`. Used by the API route and the CLI.
 */
export async function executeStage(
  stage: Stage,
  state: BidState,
  options: { signal: AbortSignal; onEvent: (event: BidEvent) => void },
): Promise<{ patch: StagePatch; usage: Usage }> {
  const ctx = createRunContext({ rfpText: state.rfpText, ...options });
  options.onEvent({ type: "stage_start", at: Date.now(), stage });
  const patch = await runStage(stage, state, ctx);
  options.onEvent({ type: "stage_result", at: Date.now(), stage, patch, usage: ctx.usage });
  return { patch, usage: ctx.usage };
}

/**
 * Runs one pipeline stage and returns the state patch it produces.
 *   analyze: Analyst ∥ Researcher
 *   design:  Architect → Estimator
 *   review:  Red-Team
 *   revise:  Architect (patch) → Estimator
 *   decide:  Bid/No-Bid Advisor
 */
async function runStage(stage: Stage, state: BidState, ctx: RunContext): Promise<StagePatch> {
  switch (stage) {
    case "analyze":
      return analyze(state, ctx);
    case "design":
      return design(need(state.analysis, "analysis"), state.research ?? null, ctx);
    case "review":
      return review(state, ctx);
    case "revise":
      return revise(state, ctx);
    case "decide":
      return decide(state, ctx);
  }
}

function need<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`Stage input missing: ${name}`);
  return value;
}

function say(ctx: RunContext, text: string) {
  ctx.emit({ type: "thought", agent: "orchestrator", text });
}

async function analyze(state: BidState, ctx: RunContext): Promise<StagePatch> {
  say(
    ctx,
    "Splitting the RFP between the Requirements Analyst and the Client Researcher, working in parallel.",
  );
  const rfp = `<rfp>\n${state.rfpText}\n</rfp>`;
  const [analysis, research] = await Promise.all([
    runAgent(analyst, `Analyse this RFP.\n\n${rfp}`, ctx).then((r) => r.output),
    // Research is useful but not essential: if it fails, the team carries on without it.
    runAgent(researcher, `Research the client and sector for this RFP.\n\n${rfp}`, ctx)
      .then((r) => r.output)
      .catch((error: unknown) => {
        ctx.emit({
          type: "error",
          agent: "researcher",
          message: error instanceof Error ? error.message : "Research failed",
        });
        return null;
      }),
  ]);
  return { analysis, research };
}

async function design(
  analysis: Analysis,
  research: Research | null,
  ctx: RunContext,
): Promise<StagePatch> {
  ctx.emit({
    type: "handoff",
    from: "analyst",
    to: "architect",
    reason: `${analysis.requirements.length} requirements, ${analysis.evaluation_criteria.length} evaluation criteria`,
  });
  if (research) {
    ctx.emit({
      type: "handoff",
      from: "researcher",
      to: "architect",
      reason: `${research.likely_priorities.length} client priorities, ${research.sources.length} sources`,
    });
  }
  const solution = (await runAgent(architect, architectTask(analysis, research), ctx)).output;

  ctx.emit({
    type: "handoff",
    from: "architect",
    to: "estimator",
    reason: `${solution.phases.length} phases to size`,
  });
  const plan = (await runAgent(estimator, estimatorTask(analysis, solution), ctx)).output;
  return { solution, plan };
}

async function review(state: BidState, ctx: RunContext): Promise<StagePatch> {
  const analysis = need(state.analysis, "analysis");
  const previous = state.reviews.at(-1);
  ctx.emit({
    type: "handoff",
    from: previous ? "architect" : "estimator",
    to: "redteam",
    reason: previous ? "Revised bid ready for re-review" : "Draft bid ready for review",
  });
  const task = reviewTask(
    analysis,
    need(state.solution, "solution"),
    need(state.plan, "plan"),
    previous,
  );
  const result = (await runAgent(redteam, task, ctx)).output;
  return { reviews: [...state.reviews, result] };
}

async function revise(state: BidState, ctx: RunContext): Promise<StagePatch> {
  const analysis = need(state.analysis, "analysis");
  const latest = need(state.reviews.at(-1), "review");
  const round = state.revisions + 1;
  let solution = need(state.solution, "solution");
  let plan = need(state.plan, "plan");

  const forArchitect = latest.issues.filter((i) => i.target === "architect");
  const forEstimator = latest.issues.filter((i) => i.target === "estimator");

  if (forArchitect.length > 0) {
    ctx.emit({
      type: "revision_request",
      from: "redteam",
      to: "architect",
      round,
      issues: forArchitect.map((i) => i.issue),
    });
    const task = revisionTask(
      architectTask(analysis, state.research ?? null),
      solution,
      forArchitect,
    );
    const changes = (await runAgent(architectReviser, task, ctx)).output;
    solution = { ...solution, ...changes };
  }

  // Re-estimate whenever the solution changed or the price was challenged.
  if (forArchitect.length > 0 || forEstimator.length > 0) {
    if (forEstimator.length > 0) {
      ctx.emit({
        type: "revision_request",
        from: "redteam",
        to: "estimator",
        round,
        issues: forEstimator.map((i) => i.issue),
      });
    } else {
      ctx.emit({
        type: "handoff",
        from: "architect",
        to: "estimator",
        reason: "Solution changed, re-pricing",
      });
    }
    const task = revisionTask(estimatorTask(analysis, solution), plan, forEstimator);
    plan = (await runAgent(estimator, task, ctx)).output;
  }

  return { solution, plan, revisions: round };
}

async function decide(state: BidState, ctx: RunContext): Promise<StagePatch> {
  const final = need(state.reviews.at(-1), "review");
  ctx.emit({
    type: "handoff",
    from: "redteam",
    to: "advisor",
    reason: `Final score ${final.overall_score}/100`,
  });
  const task = advisorTask(
    need(state.analysis, "analysis"),
    state.research ?? null,
    need(state.solution, "solution"),
    need(state.plan, "plan"),
    state.reviews,
  );
  const decision = (await runAgent(advisor, task, ctx)).output;
  return { decision };
}

// ── Task prompts ────────────────────────────────────────────────────────────

function architectTask(analysis: Analysis, research: Research | null): string {
  return `Design the solution for this bid.
<requirements_analysis>${json(analysis)}</requirements_analysis>
<client_research>${research ? json(research) : "Not available. Rely on the RFP."}</client_research>`;
}

function estimatorTask(analysis: Analysis, solution: Solution): string {
  return `Estimate this solution.
<phases>${json(solution.phases)}</phases>
<architecture>${json(solution.architecture)}</architecture>
<assumptions>${json(solution.assumptions)}</assumptions>
<budget_signal>${analysis.budget_signal ?? "None stated"}</budget_signal>
<key_dates>${json(analysis.key_dates)}</key_dates>`;
}

function reviewTask(
  analysis: Analysis,
  solution: Solution,
  plan: EstimatePlan,
  previous?: Review,
): string {
  const breakdown = calculateEstimate(plan);
  const prior = previous
    ? `\nThis is a revised draft. The previous review scored ${previous.overall_score}/100 with these issues: ${json(previous.issues)}. Check each one was fixed and score the draft afresh.`
    : "";
  return `Review this draft bid against the RFP's evaluation criteria.${prior}
<evaluation_criteria>${json(analysis.evaluation_criteria)}</evaluation_criteria>
<requirements>${json(analysis.requirements)}</requirements>
<budget_signal>${analysis.budget_signal ?? "None stated"}</budget_signal>
<solution>${json(solution)}</solution>
<estimate>${json({ implementation_usd: breakdown.total, recurring_annual_usd: breakdown.recurringAnnual, hours: breakdown.totalHours, team_fte: breakdown.peakTeamFte, weeks: breakdown.durationWeeks, by_phase: breakdown.byWorkstream, by_role: breakdown.byRole, other_costs: breakdown.otherCosts, rationale: plan.rationale })}</estimate>`;
}

function revisionTask(original: string, draft: unknown, issues: Review["issues"]): string {
  return `${original}
<your_previous_draft>${json(draft)}</your_previous_draft>
<red_team_issues>${json(issues)}</red_team_issues>
Revise your previous draft to fix every issue above. Keep what already works.`;
}

function advisorTask(
  analysis: Analysis,
  research: Research | null,
  solution: Solution,
  plan: EstimatePlan,
  reviews: Review[],
): string {
  const breakdown = calculateEstimate(plan);
  const final = reviews.at(-1);
  return `Make the bid / no-bid recommendation.
<opportunity>${json({ title: analysis.rfp_title, issuer: analysis.issuer, summary: analysis.summary, budget_signal: analysis.budget_signal, red_flags: analysis.red_flags, key_dates: analysis.key_dates })}</opportunity>
<client>${research ? json({ profile: research.client_profile, priorities: research.likely_priorities }) : "Not available"}</client>
<solution>${json({ executive_summary: solution.executive_summary, win_themes: solution.win_themes, risks: solution.risks })}</solution>
<price>${json({ implementation_usd: breakdown.total, recurring_annual_usd: breakdown.recurringAnnual, weeks: breakdown.durationWeeks, team_fte: breakdown.peakTeamFte })}</price>
<red_team>${json({ score_history: reviews.map((r) => r.overall_score), final_verdict: final?.verdict, open_issues: final?.issues, strengths: final?.strengths, human_inputs_needed: final?.human_inputs_needed })}</red_team>`;
}
