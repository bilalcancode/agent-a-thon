import { z } from "zod";

/**
 * Fictional blended hourly rate card (USD) for a mid-size software services firm.
 * Made-up data, per the SSI rules: no internal or client pricing is used.
 * Pure pricing logic, shared by the estimator tool (server), the orchestrator and the UI.
 */
export const RATE_CARD = {
  engagement_manager: 95,
  solution_architect: 85,
  tech_lead: 70,
  senior_engineer: 55,
  engineer: 40,
  qa_engineer: 35,
  devops_engineer: 55,
  ux_designer: 50,
  business_analyst: 45,
  data_engineer: 55,
} as const;

export type Role = keyof typeof RATE_CARD;

export const RATE_ROLES = Object.keys(RATE_CARD) as [Role, ...Role[]];

export const ROLE_LABELS: Record<Role, string> = {
  engagement_manager: "Engagement Manager",
  solution_architect: "Solution Architect",
  tech_lead: "Tech Lead",
  senior_engineer: "Senior Engineer",
  engineer: "Engineer",
  qa_engineer: "QA Engineer",
  devops_engineer: "DevOps Engineer",
  ux_designer: "UX Designer",
  business_analyst: "Business Analyst",
  data_engineer: "Data Engineer",
};

const HOURS_PER_WEEK = 40;

/** Non-labour costs: licences, audits, hosting. Recurring ones are quoted annually, outside the total. */
export const otherCostSchema = z.object({
  item: z
    .string()
    .min(2)
    .max(100)
    .describe("e.g. 'Platform licences (Year 1)', 'Accessibility audit'"),
  amount_usd: z.number().nonnegative().max(10_000_000),
  recurring: z
    .boolean()
    .describe("true for annual run costs (hosting, licences), false for one-off"),
});

export type OtherCost = z.infer<typeof otherCostSchema>;

/** Work breakdown the estimator agent prices. */
export const estimateArgsSchema = z.object({
  line_items: z
    .array(
      z.object({
        workstream: z.string().min(2).max(80).describe("e.g. 'Discovery', 'Data migration'"),
        role: z.enum(RATE_ROLES),
        hours: z.number().positive().max(20_000),
      }),
    )
    .min(1)
    .max(60),
  duration_weeks: z.number().int().positive().max(260).describe("Planned delivery duration"),
  contingency_pct: z
    .number()
    .min(0)
    .max(40)
    .describe("Risk contingency added to the labour subtotal, typically 10-20"),
  other_costs: z
    .array(otherCostSchema)
    .max(10)
    .default([])
    .describe("Third-party and non-labour costs the solution needs"),
});

export type EstimateArgs = z.input<typeof estimateArgsSchema>;

export interface EstimateBreakdown {
  byRole: { role: Role; hours: number; rate: number; cost: number; fte: number }[];
  byWorkstream: { workstream: string; hours: number; cost: number }[];
  totalHours: number;
  /** Labour cost before contingency. */
  subtotal: number;
  contingency: number;
  otherCosts: OtherCost[];
  oneOffCosts: number;
  /** Implementation price: labour + contingency + one-off costs. */
  total: number;
  /** Annual run costs, quoted separately from the implementation price. */
  recurringAnnual: number;
  blendedRate: number;
  peakTeamFte: number;
  durationWeeks: number;
}

const round = (n: number, dp = 0) => Math.round(n * 10 ** dp) / 10 ** dp;

/** Pure calculation, so the numbers are exact and testable rather than model arithmetic. */
export function calculateEstimate(input: EstimateArgs): EstimateBreakdown {
  const roleHours = new Map<Role, number>();
  const streams = new Map<string, { hours: number; cost: number }>();

  for (const item of input.line_items) {
    roleHours.set(item.role, (roleHours.get(item.role) ?? 0) + item.hours);
    const stream = streams.get(item.workstream) ?? { hours: 0, cost: 0 };
    stream.hours += item.hours;
    stream.cost += item.hours * RATE_CARD[item.role];
    streams.set(item.workstream, stream);
  }

  const capacity = input.duration_weeks * HOURS_PER_WEEK;
  const byRole = [...roleHours].map(([role, hours]) => ({
    role,
    hours,
    rate: RATE_CARD[role],
    cost: hours * RATE_CARD[role],
    fte: round(hours / capacity, 1),
  }));

  const totalHours = byRole.reduce((s, r) => s + r.hours, 0);
  const subtotal = byRole.reduce((s, r) => s + r.cost, 0);
  const contingency = round(subtotal * (input.contingency_pct / 100));
  const otherCosts = input.other_costs ?? [];
  const sumOf = (recurring: boolean) =>
    otherCosts.filter((c) => c.recurring === recurring).reduce((s, c) => s + c.amount_usd, 0);
  const oneOffCosts = sumOf(false);

  return {
    byRole: byRole.sort((a, b) => b.cost - a.cost),
    byWorkstream: [...streams].map(([workstream, v]) => ({ workstream, ...v })),
    totalHours,
    subtotal,
    contingency,
    otherCosts,
    oneOffCosts,
    total: subtotal + contingency + oneOffCosts,
    recurringAnnual: sumOf(true),
    blendedRate: round(subtotal / totalHours, 2),
    peakTeamFte: round(totalHours / capacity, 1),
    durationWeeks: input.duration_weeks,
  };
}
