"use client";

import { FastForward, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { REPLAY_SPEEDS } from "@/lib/bid/replay";
import type { BidEvent } from "@/lib/bid/types";
import { cn } from "@/lib/ui/cn";
import { useReplay } from "./use-bid-run";
import { WarRoom } from "./war-room";

export function ReplayRoom({
  title,
  subtitle,
  events,
  recorded,
}: {
  title: string;
  subtitle: string;
  events: BidEvent[];
  recorded: { durationSec: number; costUsd: number };
}) {
  const { view, speed, setSpeed, skipToEnd, restart } = useReplay(title, events);
  const finished = view.status === "done";

  const controls = (
    <div className="flex items-center gap-2">
      {!finished && (
        <div
          className="flex rounded-full bg-surface p-0.5 ring-1 ring-line"
          role="group"
          aria-label="Replay speed"
        >
          {REPLAY_SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              aria-pressed={speed === s}
              className={cn(
                "h-7 rounded-full px-2.5 font-mono text-xs transition-colors",
                speed === s ? "bg-ink text-paper" : "text-ink-2 hover:text-ink",
              )}
            >
              {s}×
            </button>
          ))}
        </div>
      )}
      {finished ? (
        <Button variant="secondary" size="sm" onClick={restart}>
          <RotateCcw className="size-3.5" /> Replay
        </Button>
      ) : (
        <Button variant="secondary" size="sm" onClick={skipToEnd}>
          <FastForward className="size-3.5" /> Skip to results
        </Button>
      )}
    </div>
  );

  const banner = (
    <p className="shrink-0 border-b border-line bg-sunken/60 px-5 py-2 text-xs text-ink-2">
      This is a real run of the agents, recorded and replayed {finished ? "" : "at speed "}so it
      costs nothing to watch. The original took{" "}
      <span className="font-medium text-ink">
        {Math.floor(recorded.durationSec / 60)}m {recorded.durationSec % 60}s
      </span>{" "}
      and <span className="font-medium text-ink">${recorded.costUsd.toFixed(2)}</span> in model
      calls.{" "}
      <Link href="/bid/new" className="font-medium text-accent underline-offset-2 hover:underline">
        Run the agents live on your own RFP →
      </Link>
    </p>
  );

  return <WarRoom view={view} subtitle={subtitle} controls={controls} banner={banner} />;
}
