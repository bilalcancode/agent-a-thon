import "server-only";
import { z } from "zod";
import type { ToolDefinition } from "@/lib/agents/types";

/** Wikimedia asks automated clients to identify themselves with a descriptive User-Agent. */
const USER_AGENT = "BidRoom/1.0 (multi-agent RFP demo; https://agent-a-thon-xi.vercel.app)";
const TIMEOUT_MS = 10_000;

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!res.ok) throw new Error(`Wikipedia returned HTTP ${res.status}`);
  return res.json();
}

const searchResponse = z.object({
  query: z.object({
    search: z.array(z.object({ title: z.string(), snippet: z.string() })),
  }),
});

const summaryResponse = z.object({
  title: z.string(),
  extract: z.string().default(""),
  description: z.string().optional(),
  content_urls: z.object({ desktop: z.object({ page: z.string() }) }).optional(),
});

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

const searchArgs = z.object({
  query: z
    .string()
    .min(2)
    .max(120)
    .describe("Search terms, e.g. an organisation or programme name"),
});

export const wikipediaSearch: ToolDefinition<typeof searchArgs> = {
  name: "wikipedia_search",
  description:
    "Search English Wikipedia. Returns up to 5 article titles with snippets. Use it to find the right article before reading it.",
  parameters: searchArgs,
  label: ({ query }) => `Searching Wikipedia for “${query}”`,
  async execute({ query }, ctx) {
    const url = new URL("https://en.wikipedia.org/w/api.php");
    url.search = new URLSearchParams({
      action: "query",
      list: "search",
      srsearch: query,
      srlimit: "5",
      format: "json",
    }).toString();

    const data = searchResponse.parse(await getJson(url.toString(), ctx.signal));
    const hits = data.query.search;
    if (hits.length === 0) {
      return { ok: true, summary: "No articles found", content: "No results. Try broader terms." };
    }
    return {
      ok: true,
      summary: `Found ${hits.length} articles: ${hits
        .slice(0, 3)
        .map((h) => h.title)
        .join(", ")}`,
      content: hits.map((h) => `- ${h.title}: ${stripHtml(h.snippet)}`).join("\n"),
    };
  },
};

const summaryArgs = z.object({
  title: z.string().min(1).max(200).describe("Exact article title from wikipedia_search"),
});

export const wikipediaSummary: ToolDefinition<typeof summaryArgs> = {
  name: "wikipedia_summary",
  description: "Read the summary of one Wikipedia article. Returns the lead section and its URL.",
  parameters: summaryArgs,
  label: ({ title }) => `Reading Wikipedia: ${title}`,
  async execute({ title }, ctx) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`;
    const data = summaryResponse.parse(await getJson(url, ctx.signal));
    const link = data.content_urls?.desktop.page ?? "";
    return {
      ok: true,
      summary: `Read “${data.title}”${data.description ? ` (${data.description})` : ""}`,
      content: `${data.title}${data.description ? ` — ${data.description}` : ""}\nURL: ${link}\n\n${data.extract}`,
    };
  },
};
