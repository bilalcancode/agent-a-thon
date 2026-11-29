/**
 * M1 verification: runs one probe agent that must use all three tools
 * (RFP search, Wikipedia, estimate calculator) and return schema-valid output.
 *
 *   npm run try-agent                     # fast model, normal run
 *   npm run try-agent -- --smart --turns=1  # strong model, forced submit on turn 1
 */
import { z } from "zod";
import { createRunContext } from "@/lib/agents/context";
import { runAgent } from "@/lib/agents/runtime";
import type { AgentDefinition } from "@/lib/agents/types";
import { estimateCost } from "@/lib/tools/estimate";
import { searchRfp } from "@/lib/tools/rfp";
import { wikipediaSearch, wikipediaSummary } from "@/lib/tools/wikipedia";

process.loadEnvFile(".env.local");

const RFP = `REQUEST FOR PROPOSAL: Visitor Booking Portal

1 BACKGROUND
The Smithsonian Institution seeks a vendor to build a timed-entry visitor booking portal for its museums.

2 SCOPE OF WORK
The vendor shall deliver a responsive web portal for timed-entry ticket booking, an admin console for museum staff, and integration with the existing payment provider. Accessibility must meet WCAG 2.2 AA.

3 TIMELINE
Delivery is expected within 16 weeks of contract award.`;

const flags = process.argv.slice(2);
const turnsFlag = flags.find((f) => f.startsWith("--turns="));

const probe: AgentDefinition = {
  id: "probe",
  name: "Probe",
  tier: flags.includes("--smart") ? "smart" : "fast",
  maxTurns: turnsFlag ? Number(turnsFlag.split("=")[1]) : 6,
  systemPrompt:
    "You are a pre-sales analyst. Use search_rfp to read the scope, wikipedia_search and wikipedia_summary to learn about the client, and calculate_estimate to price a rough work breakdown. Keep the breakdown to at most 6 line items.",
  tools: [searchRfp, wikipediaSearch, wikipediaSummary, estimateCost],
  output: z.object({
    client_summary: z.string().describe("Two sentences about the client, from Wikipedia"),
    scope_items: z.array(z.string()).min(2),
    total_cost_usd: z.number().describe("Total from calculate_estimate"),
    source_url: z.string().describe("Wikipedia URL you used"),
  }),
};

async function main() {
  const started = Date.now();
  const ctx = createRunContext({
    rfpText: RFP,
    signal: AbortSignal.timeout(120_000),
    onEvent: (e) => {
      const t = ((e.at - started) / 1000).toFixed(1).padStart(5);
      switch (e.type) {
        case "agent_start":
          return console.log(`${t}s ▶ ${e.agent} started`);
        case "thought":
          return console.log(`${t}s 💭 ${e.text}`);
        case "tool_call":
          return console.log(`${t}s 🔧 ${e.label}`);
        case "tool_result":
          return console.log(`${t}s ${e.ok ? "✓" : "✗"}  ${e.summary}`);
        case "agent_output":
          return console.log(`${t}s ■ ${e.agent} submitted`);
      }
    },
  });

  const { output, usage } = await runAgent(
    probe,
    "Prepare a quick pre-sales brief for this RFP.",
    ctx,
  );
  console.log("\nOutput:", JSON.stringify(output, null, 2));
  console.log(
    `\nUsage: ${usage.promptTokens} in / ${usage.completionTokens} out · $${usage.costUsd.toFixed(4)} · ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
