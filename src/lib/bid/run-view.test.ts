import assert from "node:assert/strict";
import { describe, it } from "node:test";
import recording from "@/data/recordings/harbor-county-permits.json";
import { replayDelays } from "./replay";
import { failView, initialView, reduceView, TEAM } from "./run-view";
import type { BidEvent } from "./types";

const events = recording.events as unknown as BidEvent[];
const finalView = events.reduce(reduceView, initialView("Harbor", "replay"));

describe("reduceView over a real recorded run", () => {
  it("finishes with a result and every stage completed", () => {
    assert.equal(finalView.status, "done");
    assert.ok(finalView.result);
    assert.deepEqual(finalView.completed, [
      "analyze",
      "design",
      "review",
      "revise",
      "review",
      "decide",
    ]);
  });

  it("marks every agent done, and the revised agents as having run twice", () => {
    for (const id of TEAM) assert.equal(finalView.agents[id].status, "done", id);
    assert.equal(finalView.agents.architect.runs, 2);
    assert.equal(finalView.agents.redteam.runs, 2);
  });

  it("resolves every tool call in the feed", () => {
    const tools = finalView.feed.filter((f) => f.kind === "tool");
    assert.equal(tools.length, events.filter((e) => e.type === "tool_call").length);
    assert.ok(tools.every((t) => t.kind === "tool" && t.status !== "running"));
  });

  it("accumulates stage outputs as they arrive", () => {
    assert.ok(finalView.outputs.analysis && finalView.outputs.decision);
    assert.equal(finalView.outputs.reviews?.length, 2);
  });

  it("never mutates the previous view", () => {
    const start = initialView("x", "replay");
    const snapshot = JSON.stringify(start);
    events.slice(0, 20).reduce(reduceView, start);
    assert.equal(JSON.stringify(start), snapshot);
  });
});

describe("failView", () => {
  it("stops agents and tool calls that were mid-task", () => {
    // Cut the run off while the first stage is in progress.
    const firstTool = events.findIndex((e) => e.type === "tool_call");
    const midRun = events.slice(0, firstTool + 1).reduce(reduceView, initialView("x", "live"));
    assert.ok(TEAM.some((id) => midRun.agents[id].status === "working"));

    const stopped = failView(midRun, "Run cancelled.");
    assert.equal(stopped.status, "failed");
    assert.ok(TEAM.every((id) => stopped.agents[id].status !== "working"));
    assert.ok(stopped.feed.every((item) => item.kind !== "tool" || item.status !== "running"));
  });
});

describe("replayDelays", () => {
  const delays = replayDelays(events);

  it("plays a ~6 minute run in under 2.5 minutes at 1×", () => {
    const totalSec = delays.reduce((a, b) => a + b, 0) / 1000;
    assert.ok(totalSec > 30 && totalSec < 150, `replay takes ${totalSec}s`);
  });

  it("holds after the red team sends work back", () => {
    const i = events.findIndex((e) => e.type === "revision_request");
    assert.ok(delays[i + 1] >= 3_500);
  });

  it("starts immediately and keeps a minimum gap afterwards", () => {
    assert.equal(delays[0], 0);
    assert.ok(delays.slice(1).every((d) => d >= 140));
  });
});
