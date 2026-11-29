"use client";

import { ArrowLeft, Clock, DollarSign, Download, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { bidPackFileName, bidPackMarkdown } from "@/lib/bid/export";
import type { BidResult } from "@/lib/bid/types";
import type { RunView } from "@/lib/bid/run-view";
import { ActivityFeed } from "./activity-feed";
import { AgentStrip } from "./agent-strip";
import { BidPack } from "./bid-pack";
import { StageRail } from "./stage-rail";

/**
 * Ticks once a second while a run is in progress. Starts at 0 rather than
 * Date.now() so prerendered HTML never contains a stale timestamp.
 */
function useNow(active: boolean): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export function WarRoom({
  view,
  subtitle,
  controls,
  banner,
  backHref = "/#samples",
}: {
  view: RunView;
  subtitle?: string;
  controls?: ReactNode;
  banner?: ReactNode;
  backHref?: string;
}) {
  const now = useNow(view.status === "running");
  const end = view.endedAt ?? now;
  // Once finished, show the agents' real run time (a replay plays faster than it ran).
  const elapsed = view.result
    ? view.result.durationMs
    : view.startedAt && end > view.startedAt
      ? end - view.startedAt
      : 0;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="shrink-0 border-b border-line bg-paper/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3">
          <div className="flex items-center gap-4">
            <Link
              href={backHref}
              className="inline-flex size-8 items-center justify-center rounded-full text-ink-2 ring-1 ring-line transition-colors hover:bg-surface hover:text-ink"
              aria-label="Back to home"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <Logo />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[15px] font-semibold tracking-tight">
                {view.title || "New bid"}
              </h1>
              {view.mode === "replay" ? (
                <Badge tone="neutral">Replay of a recorded run</Badge>
              ) : (
                <Badge tone="accent">Live agents</Badge>
              )}
            </div>
            {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">
            {view.result && <DownloadButton result={view.result} />}
            {controls}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 px-5 py-2.5">
          <StageRail view={view} />
          <dl className="flex items-center gap-5 font-mono text-xs text-ink-2">
            <Meter
              icon={<Clock className="size-3.5" />}
              label="Elapsed"
              value={formatDuration(elapsed)}
            />
            <Meter
              icon={<Wrench className="size-3.5" />}
              label="Tool calls"
              value={String(view.toolCalls)}
            />
            <Meter
              icon={<DollarSign className="size-3.5" />}
              label="Model cost"
              value={view.usage.costUsd.toFixed(2)}
            />
          </dl>
        </div>
      </header>

      {banner}

      <div className="shrink-0 px-5 pt-4">
        <AgentStrip view={view} />
      </div>

      <main className="grid min-h-0 flex-1 gap-4 p-5 lg:grid-cols-[minmax(340px,0.8fr)_1.5fr]">
        <section
          aria-label="Agent activity"
          className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl bg-surface/70 ring-1 ring-line lg:min-h-0"
        >
          <h2 className="shrink-0 border-b border-line px-4 py-3 text-[13px] font-semibold">
            Agent activity
          </h2>
          <div className="min-h-0 flex-1">
            <ActivityFeed view={view} />
          </div>
        </section>
        <section
          aria-label="Bid pack"
          className="flex min-h-[600px] flex-col overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line lg:min-h-0"
        >
          <BidPack key={view.startedAt ?? "idle"} view={view} />
        </section>
      </main>
    </div>
  );
}

function Meter({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5" title={label}>
      <dt className="text-muted">
        {icon}
        <span className="sr-only">{label}</span>
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Downloads the finished bid pack as a Markdown file, generated in the browser. */
function DownloadButton({ result }: { result: BidResult }) {
  const download = () => {
    const blob = new Blob([bidPackMarkdown(result)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement("a"), {
      href: url,
      download: bidPackFileName(result.title),
    });
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Button size="sm" onClick={download}>
      <Download className="size-3.5" /> Download bid pack
    </Button>
  );
}
