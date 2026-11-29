import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Analysis, Decision, EstimatePlan, Review, Solution } from "./schemas";
import { applyPatch, initialState, MAX_REVISIONS, nextStage, type BidState } from "./state";

// Stage order depends only on which fields are present, so placeholders suffice.
const analysis = {} as Analysis;
const solution = {} as Solution;
const plan = {} as EstimatePlan;
const decision = {} as Decision;
const review = (verdict: Review["verdict"]) => ({ verdict }) as Review;

const designed: BidState = { ...initialState("t", "x".repeat(300)), analysis, solution, plan };

describe("nextStage", () => {
  it("starts with analysis, then design, then review", () => {
    const start = initialState("t", "x".repeat(300));
    assert.equal(nextStage(start), "analyze");
    assert.equal(nextStage(applyPatch(start, { analysis, research: null })), "design");
    assert.equal(nextStage(designed), "review");
  });

  it("goes straight to the decision when the first review passes", () => {
    assert.equal(nextStage({ ...designed, reviews: [review("pass")] }), "decide");
  });

  it("revises, then re-reviews, when the first review asks for changes", () => {
    const afterReview = { ...designed, reviews: [review("revise")] };
    assert.equal(nextStage(afterReview), "revise");
    assert.equal(nextStage({ ...afterReview, revisions: 1 }), "review");
  });

  it("stops revising after the round limit, even if the reviewer is unhappy", () => {
    const reviews = Array.from({ length: MAX_REVISIONS + 1 }, () => review("revise"));
    assert.equal(nextStage({ ...designed, reviews, revisions: MAX_REVISIONS }), "decide");
  });

  it("is finished once the advisor has decided", () => {
    assert.equal(nextStage({ ...designed, reviews: [review("pass")], decision }), null);
  });
});
