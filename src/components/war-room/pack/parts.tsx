import type { ReactNode } from "react";
import { AgentAvatar } from "@/components/agents/agent-avatar";
import type { AgentId } from "@/lib/agents/types";
import { cn } from "@/lib/ui/cn";

/** Shared building blocks for the bid-pack views. */

export function Section({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("mt-8 first:mt-0", className)}>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h3 className="text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl bg-surface p-4 ring-1 ring-line", className)}>{children}</div>
  );
}

export function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <Card>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-[1.75rem] leading-none text-ink">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </Card>
  );
}

export function BulletList({
  items,
  tone = "ink",
}: {
  items: string[];
  tone?: "ink" | "pass" | "danger" | "accent";
}) {
  const dot = { ink: "bg-ink/40", pass: "bg-pass", danger: "bg-danger", accent: "bg-accent" }[tone];
  return (
    <ul className="space-y-2 text-sm leading-relaxed text-ink-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", dot)} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Shown in a tab before its agent has delivered. */
export function Pending({ agent, text }: { agent: AgentId; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <AgentAvatar id={agent} size="lg" />
      <p className="mt-4 max-w-xs text-sm text-muted">{text}</p>
      <div className="mt-6 w-full max-w-sm space-y-2" aria-hidden>
        {[90, 70, 80].map((w) => (
          <div
            key={w}
            className="h-2.5 animate-pulse rounded-full bg-sunken"
            style={{ width: `${w}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function ScoreTrail({ scores }: { scores: number[] }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      {scores.map((s, i) => (
        <span key={i} className="inline-flex items-baseline gap-1.5">
          {i > 0 && <span className="text-base text-muted">→</span>}
          <span className={i === scores.length - 1 ? "text-ink" : "text-muted"}>{s}</span>
        </span>
      ))}
    </span>
  );
}
