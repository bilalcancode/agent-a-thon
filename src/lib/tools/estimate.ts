import "server-only";
import type { ToolDefinition } from "@/lib/agents/types";
import { calculateEstimate, estimateArgsSchema, RATE_CARD, RATE_ROLES } from "./pricing";

const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

export const estimateCost: ToolDefinition<typeof estimateArgsSchema> = {
  name: "calculate_estimate",
  description: `Price a work breakdown with the firm's rate card. Returns exact totals by role and workstream, blended rate and average team size. Include third-party costs (licences, audits, hosting) in other_costs. The rate card is the firm's fixed blended onshore/offshore rates. Roles and hourly rates: ${RATE_ROLES.map(
    (r) => `${r} $${RATE_CARD[r]}`,
  ).join(", ")}.`,
  parameters: estimateArgsSchema,
  label: (a) => `Pricing ${a.line_items.length} line items over ${a.duration_weeks} weeks`,
  async execute(input) {
    const e = calculateEstimate(input);
    return {
      ok: true,
      summary: `${usd(e.total)} total · ${e.totalHours.toLocaleString()} hrs · ~${e.peakTeamFte} FTE${e.recurringAnnual ? ` · ${usd(e.recurringAnnual)}/yr run cost` : ""}`,
      content: JSON.stringify(e),
    };
  },
};
