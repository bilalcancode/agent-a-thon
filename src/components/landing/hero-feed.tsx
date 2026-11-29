"use client";

import { useEffect, useState } from "react";
import { AgentAvatar, agentColor } from "@/components/agents/agent-avatar";
import { rosterEntry, ORCHESTRATOR } from "@/lib/bid/roster";
import type { FeedLine } from "@/lib/recordings";
import { cn } from "@/lib/ui/cn";

const VISIBLE = 6;
const STEP_MS = 1500;

/** Cycles through real lines from a recorded run, like a live activity feed. */
export function HeroFeed({ title, lines }: { title: string; lines: FeedLine[] }) {
  const [count, setCount] = useState(1);

  useEffect(() => {
    if (lines.length === 0) return;
    const timer = setInterval(() => {
      // Hold on the outcome for a few beats before starting over.
      setCount((c) => (c >= lines.length + 3 ? 1 : c + 1));
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [lines.length]);

  const shown = lines.slice(0, Math.min(count, lines.length));
  const visible = shown.slice(-VISIBLE);

  return (
    <div className="overflow-hidden rounded-2xl bg-surface shadow-lift ring-1 ring-line">
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-ink-2">
          <span className="size-1.5 animate-pulse-dot rounded-full bg-danger" />
          Recorded bid
        </div>
        <span className="truncate pl-4 font-mono text-[11px] text-muted">{title}</span>
      </div>
      <ol
        className="flex h-[348px] flex-col justify-end gap-2 overflow-hidden p-4 [mask-image:linear-gradient(to_bottom,transparent,black_22%)]"
        aria-live="off"
      >
        {visible.map((line, i) => {
          const name = rosterEntry(line.agent)?.short ?? ORCHESTRATOR.short;
          return (
            <li
              key={shown.length - visible.length + i}
              className={cn(
                "flex animate-feed-in items-start gap-3 rounded-xl px-3 py-2.5 transition-opacity duration-500",
                line.kind === "revision" && "bg-danger-soft",
                line.kind === "done" && "bg-pass-soft",
                i < visible.length - 4 && "opacity-40",
              )}
            >
              <AgentAvatar id={line.agent} size="sm" />
              <div className="line-clamp-2 min-w-0 text-[13px] leading-snug">
                <span className="font-semibold" style={{ color: agentColor(line.agent) }}>
                  {name}
                </span>
                <span className="ml-2 text-ink-2">{line.text}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
