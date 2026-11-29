import "server-only";
import { z } from "zod";
import type { ToolDefinition } from "@/lib/agents/types";

const MAX_PASSAGES = 4;
const STOP_WORDS = new Set(
  "the a an and or of to in for on with by is are be will shall must should this that from as at it its".split(
    " ",
  ),
);

function terms(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

/** Splits the RFP into paragraphs, keeping each paragraph's nearest heading for citation. */
export function splitPassages(rfp: string): { heading: string; text: string }[] {
  const passages: { heading: string; text: string }[] = [];
  let heading = "Preamble";
  for (const block of rfp.split(/\n\s*\n/)) {
    const text = block.trim();
    if (!text) continue;
    const firstLine = text.split("\n")[0];
    if (/^(#+\s|\d+(\.\d+)*\s+[A-Z]|[A-Z][A-Z &/-]{4,}$)/.test(firstLine)) {
      heading = firstLine.replace(/^#+\s*/, "").slice(0, 100);
    }
    passages.push({ heading, text });
  }
  return passages;
}

/** Keyword-overlap ranking: simple, fast and deterministic. */
export function searchPassages(rfp: string, query: string) {
  const q = new Set(terms(query));
  return splitPassages(rfp)
    .map((p) => ({ ...p, score: terms(p.text).filter((t) => q.has(t)).length }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_PASSAGES);
}

const args = z.object({
  query: z
    .string()
    .min(2)
    .max(200)
    .describe("What to look for, e.g. 'data migration requirements'"),
});

export const searchRfp: ToolDefinition<typeof args> = {
  name: "search_rfp",
  description:
    "Search the RFP document for passages relevant to a topic. Returns the best matching passages with their section heading, so you can quote the RFP exactly.",
  parameters: args,
  label: ({ query }) => `Searching the RFP for “${query}”`,
  async execute({ query }, ctx) {
    const hits = searchPassages(ctx.rfpText, query);
    if (hits.length === 0) {
      return {
        ok: true,
        summary: "No matching passages",
        content: "Nothing found. Try other terms.",
      };
    }
    return {
      ok: true,
      summary: `${hits.length} passages, top match in “${hits[0].heading}”`,
      content: hits.map((h) => `[${h.heading}]\n${h.text}`).join("\n\n---\n\n"),
    };
  },
};
