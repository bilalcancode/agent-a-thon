"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { runPipeline } from "@/lib/bid/pipeline";
import { replayDelays, type ReplaySpeed } from "@/lib/bid/replay";
import { failView, initialView, reduceView, type RunView } from "@/lib/bid/run-view";
import type { BidEvent } from "@/lib/bid/types";
import { createHttpExecutor, StageError } from "@/lib/client/stage-client";

type Action =
  | { type: "events"; events: BidEvent[] }
  | { type: "reset"; view: RunView }
  | { type: "fail"; message: string };

function reducer(view: RunView, action: Action): RunView {
  switch (action.type) {
    case "events":
      return action.events.reduce(reduceView, view);
    case "reset":
      return action.view;
    case "fail":
      return failView(view, action.message);
  }
}

/** Recorded timestamps are shifted to "now" so the elapsed clock reads naturally. */
const stamp = (event: BidEvent): BidEvent => ({ ...event, at: Date.now() });

/** Plays a recorded run through the same reducer a live run uses. */
export function useReplay(title: string, events: readonly BidEvent[]) {
  const [view, dispatch] = useReducer(reducer, initialView(title, "replay"));
  const [speed, setSpeed] = useState<ReplaySpeed>(1);
  const [runKey, setRunKey] = useState(0);
  const cursor = useRef(0);
  const speedRef = useRef(speed);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const delays = useRef(replayDelays(events));

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Next.js hides pages on navigation (React Activity) and re-runs this effect when the
  // page is shown again, so playback resumes from the cursor rather than from zero.
  // Only `restart` rewinds it.
  useEffect(() => {
    const playNext = () => {
      const i = cursor.current;
      if (i >= events.length) return;
      dispatch({ type: "events", events: [stamp(events[i])] });
      cursor.current = i + 1;
      if (i + 1 < events.length) {
        timer.current = setTimeout(playNext, delays.current[i + 1] / speedRef.current);
      }
    };
    // A short beat before (re)starting, so the page settles first.
    timer.current = setTimeout(playNext, cursor.current === 0 ? 700 : 300);
    return () => clearTimeout(timer.current);
  }, [events, runKey]);

  const skipToEnd = useCallback(() => {
    clearTimeout(timer.current);
    const rest = events.slice(cursor.current).map(stamp);
    cursor.current = events.length;
    dispatch({ type: "events", events: rest });
  }, [events]);

  const restart = useCallback(() => {
    clearTimeout(timer.current);
    cursor.current = 0;
    dispatch({ type: "reset", view: initialView(title, "replay") });
    setRunKey((k) => k + 1);
  }, [title]);

  return { view, speed, setSpeed, skipToEnd, restart };
}

/** Runs the agents live, stage by stage, over the streaming API. */
export function useLiveRun() {
  const [view, dispatch] = useReducer(reducer, initialView("", "live"));
  const controller = useRef<AbortController>(undefined);
  // No abort on unmount: Next.js hides this page when the reader navigates away
  // (React Activity), and a run they started should keep going while they look around.

  const start = useCallback((title: string, rfpText: string) => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    dispatch({ type: "reset", view: initialView(title, "live") });

    const onEvent = (event: BidEvent) => dispatch({ type: "events", events: [event] });
    runPipeline({
      title,
      rfpText,
      mode: "live",
      onEvent,
      execute: createHttpExecutor(onEvent, abort.signal),
    }).catch((error: unknown) => {
      if (abort.signal.aborted) return;
      const message = error instanceof StageError ? error.message : "The run stopped unexpectedly.";
      dispatch({ type: "fail", message });
    });
  }, []);

  const cancel = useCallback(() => {
    controller.current?.abort();
    dispatch({ type: "fail", message: "Run cancelled." });
  }, []);

  return { view, start, cancel };
}
