import "server-only";
import { z } from "zod";
import type { ToolDefinition } from "@/lib/agents/types";

/**
 * Fictional blended hourly rate card (USD) for a mid-size software services firm.
 * Made-up data, per the SSI rules: no internal or client pricing is used.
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
const roles = Object.keys(RATE_CARD) as [Role, ...Role[]];

const HOURS_PER_WEEK = 40;

const args = z.object({
  line_items: z
    .array(
      z.object({
        workstream: z.string().min(2).max(80).describe("e.g. 'Discovery', 'Data migration'"),
        role: z.enum(roles),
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
    .describe("Risk contingency added to the subtotal, typically 10-20"),
});

export type EstimateArgs = z.infer<typeof args>;

export interface EstimateBreakdown {
  byRole: { role: Role; hours: number; rate: number; cost: number; fte: number }[];
  byWorkstream: { workstream: string; hours: number; cost: number }[];
  totalHours: number;
  subtotal: number;
  contingency: number;
  total: number;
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

  return {
    byRole: byRole.sort((a, b) => b.cost - a.cost),
    byWorkstream: [...streams].map(([workstream, v]) => ({ workstream, ...v })),
    totalHours,
    subtotal,
    contingency,
    total: subtotal + contingency,
    blendedRate: round(subtotal / totalHours, 2),
    peakTeamFte: round(totalHours / capacity, 1),
    durationWeeks: input.duration_weeks,
  };
}

const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

export const estimateCost: ToolDefinition<typeof args> = {
  name: "calculate_estimate",
  description: `Price a work breakdown with the firm's rate card. Returns exact totals by role and workstream, blended rate and average team size. Roles and hourly rates: ${roles
    .map((r) => `${r} $${RATE_CARD[r]}`)
    .join(", ")}.`,
  parameters: args,
  label: (a) => `Pricing ${a.line_items.length} line items over ${a.duration_weeks} weeks`,
  async execute(input) {
    const e = calculateEstimate(input);
    return {
      ok: true,
      summary: `${usd(e.total)} total · ${e.totalHours.toLocaleString()} hrs · ~${e.peakTeamFte} FTE`,
      content: JSON.stringify(e),
    };
  },
};
