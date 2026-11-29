import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateEstimate, RATE_CARD } from "./pricing";
import { searchPassages, splitPassages } from "./rfp";

describe("calculateEstimate", () => {
  const estimate = calculateEstimate({
    line_items: [
      { workstream: "Build", role: "senior_engineer", hours: 400 },
      { workstream: "Build", role: "engineer", hours: 400 },
      { workstream: "QA", role: "qa_engineer", hours: 200 },
    ],
    duration_weeks: 10,
    contingency_pct: 10,
  });

  it("prices every line with the rate card", () => {
    const expected =
      400 * RATE_CARD.senior_engineer + 400 * RATE_CARD.engineer + 200 * RATE_CARD.qa_engineer;
    assert.equal(estimate.subtotal, expected);
    assert.equal(estimate.contingency, Math.round(expected * 0.1));
    assert.equal(estimate.total, expected + Math.round(expected * 0.1));
  });

  it("rolls up hours by workstream and team size by capacity", () => {
    assert.equal(estimate.totalHours, 1000);
    assert.deepEqual(
      estimate.byWorkstream.map((w) => [w.workstream, w.hours]),
      [
        ["Build", 800],
        ["QA", 200],
      ],
    );
    assert.equal(estimate.peakTeamFte, 2.5); // 1000 h / (10 weeks × 40 h)
  });

  it("sorts roles by cost, highest first", () => {
    assert.equal(estimate.byRole[0].role, "senior_engineer");
  });
});

describe("calculateEstimate with third-party costs", () => {
  const estimate = calculateEstimate({
    line_items: [{ workstream: "Build", role: "engineer", hours: 100 }],
    duration_weeks: 4,
    contingency_pct: 0,
    other_costs: [
      { item: "Accessibility audit", amount_usd: 5_000, recurring: false },
      { item: "Hosting", amount_usd: 12_000, recurring: true },
    ],
  });

  it("adds one-off costs to the implementation price", () => {
    assert.equal(estimate.total, 100 * RATE_CARD.engineer + 5_000);
  });

  it("quotes recurring costs separately, outside the total", () => {
    assert.equal(estimate.recurringAnnual, 12_000);
  });
});

describe("RFP search", () => {
  const rfp = `1 BACKGROUND
The city runs a legacy permit system.

2 SCOPE OF WORK
Migrate permit data and build a citizen portal.

Integrate with the payment gateway.`;

  it("keeps the nearest heading for each passage", () => {
    const passages = splitPassages(rfp);
    assert.equal(passages.at(-1)?.heading, "2 SCOPE OF WORK");
  });

  it("ranks passages by keyword overlap", () => {
    const hits = searchPassages(rfp, "permit data migration");
    assert.equal(hits[0].heading, "2 SCOPE OF WORK");
  });

  it("returns nothing for unrelated queries", () => {
    assert.equal(searchPassages(rfp, "blockchain satellites").length, 0);
  });
});
