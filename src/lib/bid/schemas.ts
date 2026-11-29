import { z } from "zod";
import { otherCostSchema, RATE_ROLES } from "@/lib/tools/pricing";

/**
 * Output contracts for every agent on the bid team. These are sent to the model
 * as the `submit_result` tool schema and validated before anything reaches the UI.
 * Kept lean on purpose: every field costs tokens on every run.
 */

export const analysisSchema = z.object({
  rfp_title: z.string(),
  issuer: z.string(),
  summary: z.string().describe("2-3 sentences: what the client is buying and why"),
  requirements: z
    .array(
      z.object({
        id: z.string().describe("R1, R2, …"),
        category: z.enum([
          "functional",
          "technical",
          "security",
          "compliance",
          "delivery",
          "commercial",
        ]),
        priority: z.enum(["must", "should", "could"]),
        text: z.string().describe("The requirement, close to the RFP wording"),
        section: z.string().describe("RFP section it comes from"),
      }),
    )
    .min(3)
    .max(18)
    .describe("Max 18: merge closely related items"),
  evaluation_criteria: z
    .array(z.object({ criterion: z.string(), weight_pct: z.number().min(0).max(100).nullable() }))
    .min(1)
    .max(10),
  key_dates: z.array(z.object({ label: z.string(), date: z.string() })).max(8),
  budget_signal: z
    .string()
    .nullable()
    .describe("Budget or price ceiling stated in the RFP, else null"),
  red_flags: z.array(z.string()).max(6).describe("Ambiguities, unusual terms or delivery risks"),
});

export const researchSchema = z.object({
  client_profile: z
    .string()
    .describe("Who the client is, or the sector they operate in if not public"),
  client_is_public_entity: z
    .boolean()
    .describe("True only if Wikipedia has an article on this exact organisation"),
  sector_context: z.string().describe("What matters in this sector right now"),
  likely_priorities: z.array(z.string()).min(2).max(6),
  regulations_and_standards: z
    .array(z.object({ name: z.string(), why_it_matters: z.string() }))
    .max(6),
  sources: z
    .array(z.object({ title: z.string(), url: z.string() }))
    .min(1)
    .max(8),
});

export const solutionSchema = z.object({
  executive_summary: z.string().describe("3-4 sentences a client executive would read"),
  approach: z.string().describe("Delivery approach in one paragraph"),
  architecture: z
    .array(
      z.object({
        component: z.string(),
        purpose: z.string().describe("One short sentence"),
        technology: z.string(),
      }),
    )
    .min(3)
    .max(8),
  phases: z
    .array(
      z.object({
        name: z.string(),
        weeks: z.number().int().positive(),
        deliverables: z.array(z.string()).max(4),
      }),
    )
    .min(2)
    .max(6),
  requirement_coverage: z
    .array(z.object({ requirement_id: z.string(), how: z.string().describe("One sentence") }))
    .min(3)
    .max(18),
  risks: z
    .array(z.object({ risk: z.string(), mitigation: z.string() }))
    .min(2)
    .max(5),
  assumptions: z.array(z.string()).max(5),
  win_themes: z.array(z.string()).min(2).max(4),
  changes_made: z
    .array(z.string())
    .max(8)
    .optional()
    .describe("Only when revising: how each red-team issue was addressed"),
});

/**
 * A revision returns only the sections that changed, merged over the previous draft.
 * This roughly halves the strong model's output, which dominates run time.
 */
export const solutionRevisionSchema = solutionSchema.partial().extend({
  changes_made: z
    .array(z.string())
    .min(1)
    .max(8)
    .describe("How each red-team issue was addressed, one line each"),
});

export const estimatePlanSchema = z.object({
  duration_weeks: z.number().int().positive(),
  contingency_pct: z.number().min(0).max(40),
  line_items: z
    .array(
      z.object({
        workstream: z.string().describe("Use the solution's phase names"),
        role: z.enum(RATE_ROLES),
        hours: z.number().positive(),
      }),
    )
    .min(3)
    .max(24)
    .describe("One item per phase and role, max 24"),
  other_costs: z.array(otherCostSchema).max(10).describe("Licences, audits, hosting, etc."),
  rationale: z.string().describe("2-3 sentences on how the effort was sized"),
  fits_budget: z.boolean().nullable().describe("Against the RFP's budget signal; null if none"),
  changes_made: z.array(z.string()).max(6).optional(),
});

export const reviewSchema = z.object({
  overall_score: z.number().int().min(0).max(100),
  verdict: z.enum(["pass", "revise"]),
  criteria_scores: z
    .array(
      z.object({
        criterion: z.string().describe("The RFP's own evaluation criterion"),
        score: z.number().min(0).max(10),
        comment: z.string().describe("One sentence"),
      }),
    )
    .min(1)
    .max(10),
  issues: z
    .array(
      z.object({
        target: z.enum(["architect", "estimator"]),
        severity: z.enum(["high", "medium", "low"]),
        issue: z.string(),
        fix: z.string().describe("Specific, actionable instruction"),
      }),
    )
    .max(8),
  strengths: z.array(z.string()).max(4),
  human_inputs_needed: z
    .array(z.string())
    .max(6)
    .describe(
      "Items only the firm's people can supply: named staff, references, case studies, certificates",
    ),
});

export const decisionSchema = z.object({
  decision: z.enum(["bid", "bid_with_conditions", "no_bid"]),
  win_probability_pct: z.number().int().min(0).max(100),
  headline: z.string().describe("One line for the leadership team"),
  rationale: z.string().describe("3-4 sentences"),
  win_themes: z.array(z.string()).min(2).max(4),
  top_risks: z.array(z.string()).min(1).max(4),
  conditions: z
    .array(z.string())
    .max(4)
    .describe("What must be true to bid; empty if unconditional"),
  next_steps: z.array(z.string()).min(2).max(5),
});

export type Analysis = z.infer<typeof analysisSchema>;
export type Research = z.infer<typeof researchSchema>;
export type Solution = z.infer<typeof solutionSchema>;
export type SolutionRevision = z.infer<typeof solutionRevisionSchema>;
export type EstimatePlan = z.infer<typeof estimatePlanSchema>;
export type Review = z.infer<typeof reviewSchema>;
export type Decision = z.infer<typeof decisionSchema>;
