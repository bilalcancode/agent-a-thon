"use client";

import { ArrowRight, Check, CircleAlert, LoaderCircle, RotateCcw, Trophy, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { AgentAvatar, agentColor } from "@/components/agents/agent-avatar";
import type { AgentId } from "@/lib/agents/types";
import { ORCHESTRATOR, rosterEntry } from "@/lib/bid/roster";
import type { FeedItem, RunView } from "@/lib/bid/run-view";
import type { Stage } from "@/lib/bid/state";
import { cn } from "@/lib/ui/cn";
import { DECISION_LABEL } from "@/lib/ui/format";

const STAGE_TITLE: Record<Stage, string> = {
  analyze: "Analyze the RFP",
  design: "Design and price the solution",
  review: "Red-team review",
  revise: "Revise the weak sections",
  decide: "Bid / no-bid decision",
};

const nameOf = (id: AgentId) => rosterEntry(id)?.short ?? ORCHESTRATOR.short;

export function ActivityFeed({ view }: { view: RunView }) {
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const lastTop = useRef(0);

  // Follow new activity (new rows, and rows that grow, like a tool call getting its
  // result) unless the reader has scrolled up to look at something.
  useEffect(() => {
    const el = scroller.current;
    const inner = content.current;
    if (!el || !inner) return;
    const follow = () => {
      if (pinned.current) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    };
    const observer = new ResizeObserver(follow);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        // Only an upward scroll means the reader took over. Content growing, or our own
        // smooth scroll still on its way down, must not unpin the feed.
        if (nearBottom) pinned.current = true;
        else if (el.scrollTop < lastTop.current - 2) pinned.current = false;
        lastTop.current = el.scrollTop;
      }}
      className="h-full overflow-y-auto px-4 py-4"
      aria-live="polite"
      aria-relevant="additions"
    >
      <div ref={content}>
        {view.feed.length === 0 && (
          <p className="py-16 text-center text-sm text-muted">The team is getting ready…</p>
        )}
        <ol className="space-y-2">
          {view.feed.map((item) => (
            <li key={item.id} className="animate-feed-in">
              <FeedRow item={item} />
            </li>
          ))}
        </ol>
        {view.status === "running" && (
          <p className="mt-3 flex items-center gap-2 px-1 text-xs text-muted">
            <LoaderCircle className="size-3.5 animate-spin" /> Agents are working
          </p>
        )}
      </div>
    </div>
  );
}

function FeedRow({ item }: { item: FeedItem }) {
  switch (item.kind) {
    case "stage":
      return (
        <div className="flex items-center gap-3 pt-3 pb-1">
          <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-2 uppercase">
            {STAGE_TITLE[item.stage]}
            {item.round > 1 && " · round 2"}
          </span>
          <span className="h-px flex-1 bg-line" />
        </div>
      );

    case "thought":
      return (
        <div className="flex gap-2.5 px-1">
          <AgentAvatar id={item.agent} size="sm" />
          <p className="pt-0.5 text-[13px] leading-snug text-ink-2">
            <span className="font-semibold" style={{ color: agentColor(item.agent) }}>
              {nameOf(item.agent)}
            </span>{" "}
            {item.text}
          </p>
        </div>
      );

    case "tool":
      return (
        <div className="ml-9 rounded-lg bg-sunken/70 px-3 py-2 font-mono text-[11.5px] leading-snug">
          <div className="flex items-start gap-2 text-ink-2">
            {item.status === "running" && (
              <LoaderCircle className="mt-px size-3.5 shrink-0 animate-spin text-muted" />
            )}
            {item.status === "ok" && (
              <Check className="mt-px size-3.5 shrink-0 text-pass" strokeWidth={2.5} />
            )}
            {item.status === "failed" && (
              <X className="mt-px size-3.5 shrink-0 text-danger" strokeWidth={2.5} />
            )}
            <span>{item.label}</span>
          </div>
          {item.summary && <p className="mt-1 ml-5.5 text-muted">{item.summary}</p>}
        </div>
      );

    case "handoff":
      return (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-ink-2">
          <AgentChip id={item.from} />
          <ArrowRight className="size-3.5 text-muted" />
          <AgentChip id={item.to} />
          <span className="text-muted">{item.reason}</span>
        </div>
      );

    case "revision":
      return (
        <div className="rounded-xl bg-danger-soft p-3.5 ring-1 ring-danger/15">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-danger">
            <RotateCcw className="size-3.5" />
            Red Team sent the draft back to the {nameOf(item.to)}
          </p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-snug text-ink-2">
            {item.issues.map((issue) => (
              <li key={issue} className="flex gap-2">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-danger" />
                <span className="line-clamp-3">{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      );

    case "agent_done":
      return (
        <p className="flex items-center gap-1.5 px-1 text-xs text-muted">
          <Check className="size-3.5 text-pass" strokeWidth={2.5} />
          <span className="font-medium text-ink-2">{nameOf(item.agent)}</span> finished
          <span className="font-mono text-[11px] text-faint">· ${item.costUsd.toFixed(3)}</span>
        </p>
      );

    case "error":
      return (
        <p className="flex items-start gap-2 rounded-lg bg-caution-soft px-3 py-2 text-xs text-caution">
          <CircleAlert className="mt-px size-3.5 shrink-0" />
          {item.agent && `${nameOf(item.agent)}: `}
          {item.message}
          {item.agent && " The team continued without it."}
        </p>
      );

    case "finish": {
      const { decision, reviews } = item.result;
      return (
        <div className="rounded-xl bg-pass-soft p-3.5 ring-1 ring-pass/15">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-pass">
            <Trophy className="size-3.5" /> Decision: {DECISION_LABEL[decision.decision]} ·{" "}
            {decision.win_probability_pct}% win probability
          </p>
          <p className="mt-1 text-[12.5px] text-ink-2">
            Red-team score {reviews.map((r) => r.overall_score).join(" → ")}
          </p>
        </div>
      );
    }
  }
}

function AgentChip({ id }: { id: AgentId }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-surface py-0.5 pr-2 pl-0.5 font-medium ring-1 ring-line",
      )}
    >
      <AgentAvatar id={id} size="sm" className="!size-5 rounded-full" />
      {nameOf(id)}
    </span>
  );
}
