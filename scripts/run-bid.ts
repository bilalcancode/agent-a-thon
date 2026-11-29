/**
 * M2 verification: runs the full bid team on a sample RFP, prints the live
 * timeline, and saves the event stream to src/data/recordings/<sample-id>.json for replay.
 *
 *   npm run bid -- harbor-county-permits
 *   npm run bid -- all
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { runPipeline } from "@/lib/bid/pipeline";
import { executeStage } from "@/lib/bid/stages";
import type { BidEvent } from "@/lib/bid/types";
import { getSample, SAMPLE_RFPS } from "@/lib/samples";

process.loadEnvFile(".env.local");

/** Each stage is its own request in production, so each gets the 300 s hosting limit. */
const STAGE_TIMEOUT_MS = 290_000;
const RECORDINGS_DIR = "src/data/recordings";

function log(e: BidEvent, started: number) {
  const t = `${((e.at - started) / 1000).toFixed(1).padStart(6)}s`;
  switch (e.type) {
    case "stage_start":
      return console.log(`${t} ━━ stage: ${e.stage}`);
    case "stage_result":
      return console.log(`${t} ━━ ${e.stage} complete · $${e.usage.costUsd.toFixed(3)}`);
    case "agent_start":
      return console.log(`${t} ▶ ${e.agent}`);
    case "thought":
      return console.log(`${t}   💭 [${e.agent}] ${e.text.slice(0, 140)}`);
    case "tool_call":
      return console.log(`${t}   🔧 [${e.agent}] ${e.label}`);
    case "tool_result":
      return console.log(`${t}   ${e.ok ? "✓" : "✗"} ${e.summary.slice(0, 120)}`);
    case "agent_output":
      return console.log(`${t} ■ ${e.agent} done · $${e.usage.costUsd.toFixed(3)}`);
    case "handoff":
      return console.log(`${t} → ${e.from} ⇒ ${e.to}: ${e.reason}`);
    case "revision_request":
      return console.log(
        `${t} ⟲ ${e.from} ⇒ ${e.to} (round ${e.round}): ${e.issues.join(" | ").slice(0, 200)}`,
      );
    case "error":
      return console.log(`${t} ✗ ERROR [${e.agent ?? "run"}] ${e.message}`);
  }
}

async function runOne(id: string) {
  const sample = getSample(id);
  if (!sample)
    throw new Error(`Unknown sample "${id}". Options: ${SAMPLE_RFPS.map((s) => s.id).join(", ")}`);

  console.log(`\n══ ${sample.title} (${sample.issuer}) ══`);
  const events: BidEvent[] = [];
  const started = Date.now();

  const onEvent = (e: BidEvent) => {
    events.push(e);
    log(e, started);
  };
  const result = await runPipeline({
    title: sample.title,
    rfpText: sample.text,
    mode: "live",
    onEvent,
    execute: (stage, state) =>
      executeStage(stage, state, { signal: AbortSignal.timeout(STAGE_TIMEOUT_MS), onEvent }),
  });

  mkdirSync(RECORDINGS_DIR, { recursive: true });
  writeFileSync(
    `${RECORDINGS_DIR}/${sample.id}.json`,
    JSON.stringify({ sampleId: sample.id, events }, null, 1),
  );

  const { decision, reviews, estimate, usage } = result;
  console.log(
    `\n  Decision: ${decision.decision.toUpperCase()} · win ${decision.win_probability_pct}% · ${decision.headline}`,
  );
  console.log(`  Red-team: ${reviews.map((r) => `${r.overall_score} (${r.verdict})`).join(" → ")}`);
  console.log(
    `  Estimate: $${estimate.breakdown.total.toLocaleString()} · ${estimate.breakdown.durationWeeks} wks · ${estimate.breakdown.peakTeamFte} FTE`,
  );
  console.log(
    `  Run: ${(result.durationMs / 1000).toFixed(0)}s · ${usage.promptTokens} in / ${usage.completionTokens} out · $${usage.costUsd.toFixed(3)} · ${events.length} events`,
  );
}

async function main() {
  const arg = process.argv[2] ?? SAMPLE_RFPS[0].id;
  const ids = arg === "all" ? SAMPLE_RFPS.map((s) => s.id) : [arg];
  for (const id of ids) await runOne(id);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
