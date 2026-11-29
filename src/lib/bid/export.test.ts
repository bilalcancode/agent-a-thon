import assert from "node:assert/strict";
import { describe, it } from "node:test";
import recording from "@/data/recordings/crestline-loan-origination.json";
import { bidPackFileName, bidPackMarkdown } from "./export";
import type { BidEvent } from "./types";

const events = recording.events as unknown as BidEvent[];
const resultEvent = events.find((e) => e.type === "run_result");
if (resultEvent?.type !== "run_result") throw new Error("recording has no result");
const markdown = bidPackMarkdown(resultEvent.result);

describe("bidPackMarkdown", () => {
  it("leads with the recommendation", () => {
    assert.match(markdown, /^# Digital Loan Origination/);
    assert.match(markdown, /## Recommendation: /);
  });

  it("includes every requirement in the compliance matrix", () => {
    for (const r of resultEvent.result.analysis.requirements) {
      assert.ok(markdown.includes(`| ${r.id} |`), r.id);
    }
  });

  it("states the price computed in code", () => {
    const total = resultEvent.result.estimate.breakdown.total;
    assert.ok(markdown.includes(`$${Math.round(total).toLocaleString("en-US")}`));
  });
});

describe("bidPackFileName", () => {
  it("makes a safe slug", () => {
    assert.equal(
      bidPackFileName("Digital Loan Origination!"),
      "bidroom-digital-loan-origination.md",
    );
    assert.equal(bidPackFileName("???"), "bidroom-bid.md");
  });
});
