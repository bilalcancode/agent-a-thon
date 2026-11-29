import { Gavel } from "lucide-react";
import type { BidOutputs } from "@/lib/bid/run-view";
import { calculateEstimate } from "@/lib/tools/pricing";
import { cn } from "@/lib/ui/cn";
import { DECISION_LABEL, usdCompact } from "@/lib/ui/format";
import { BulletList, Card, Metric, Pending, ScoreTrail, Section } from "./parts";

const VERDICT_STYLE = {
  bid: "bg-pass-soft text-pass ring-pass/20",
  bid_with_conditions: "bg-caution-soft text-caution ring-caution/20",
  no_bid: "bg-danger-soft text-danger ring-danger/20",
} as const;

export function DecisionView({ outputs }: { outputs: BidOutputs }) {
  const { decision, reviews = [], plan } = outputs;
  if (!decision) {
    return (
      <Pending
        agent="advisor"
        text="The Advisor makes the go/no-go call once the Red Team has finished its review."
      />
    );
  }
  const estimate = plan && calculateEstimate(plan);

  return (
    <div>
      <div className={cn("rounded-2xl p-6 ring-1", VERDICT_STYLE[decision.decision])}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-xl">
            <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase">
              <Gavel className="size-3.5" /> Recommendation
            </p>
            <p className="mt-2 font-display text-5xl leading-none">
              {DECISION_LABEL[decision.decision]}
            </p>
            <p className="mt-4 text-[15px] leading-relaxed text-ink">{decision.headline}</p>
          </div>
          <WinGauge pct={decision.win_probability_pct} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Red-team score"
          value={<ScoreTrail scores={reviews.map((r) => r.overall_score)} />}
          hint={reviews.length > 1 ? "after one revision round" : "first draft"}
        />
        <Metric
          label="Implementation price"
          value={estimate ? usdCompact(estimate.total) : "—"}
          hint={
            estimate?.recurringAnnual
              ? `+ ${usdCompact(estimate.recurringAnnual)}/yr to run`
              : undefined
          }
        />
        <Metric label="Timeline" value={estimate ? `${estimate.durationWeeks} wks` : "—"} />
        <Metric label="Average team" value={estimate ? `${estimate.peakTeamFte} FTE` : "—"} />
      </div>

      <Section title="Why" className="mt-8">
        <p className="text-[15px] leading-relaxed text-ink-2">{decision.rationale}</p>
      </Section>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {decision.conditions.length > 0 && (
          <Card className="bg-caution-soft/50 ring-caution/15">
            <Section title="Conditions to bid">
              <BulletList items={decision.conditions} tone="ink" />
            </Section>
          </Card>
        )}
        <Card>
          <Section title="Win themes">
            <BulletList items={decision.win_themes} tone="pass" />
          </Section>
        </Card>
        <Card>
          <Section title="Top risks">
            <BulletList items={decision.top_risks} tone="danger" />
          </Section>
        </Card>
        <Card>
          <Section title="Next steps">
            <BulletList items={decision.next_steps} tone="accent" />
          </Section>
        </Card>
      </div>
    </div>
  );
}

/** Circular gauge for the win probability. */
function WinGauge({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-24 shrink-0" role="img" aria-label={`${pct}% win probability`}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90">
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          strokeWidth="6"
          className="stroke-current opacity-15"
        />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-current transition-[stroke-dashoffset] duration-1000"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl leading-none text-ink">{pct}%</span>
        <span className="mt-0.5 text-[10px] text-ink-2">win chance</span>
      </div>
    </div>
  );
}
