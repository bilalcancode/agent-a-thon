import { ArrowRight, Building2, HeartPulse, Landmark, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/ui/section-heading";
import type { RecordingSummary } from "@/lib/recordings";
import type { SampleRfp } from "@/lib/samples";
import { DECISION_LABEL, DECISION_TONE, usdCompact } from "@/lib/ui/format";

const SECTOR_ICONS: Record<string, LucideIcon> = {
  "Local government": Building2,
  Healthcare: HeartPulse,
  "Financial services": Landmark,
};

export function Samples({
  samples,
}: {
  samples: { sample: SampleRfp; summary: RecordingSummary | undefined }[];
}) {
  return (
    <section id="samples" className="scroll-mt-20 border-y border-line bg-surface/60">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading
          eyebrow="Try it"
          title="Pick an RFP. Watch the team work it."
          lede="Three realistic RFPs from fictional organisations. Each one replays a real recorded run, step by step, at no cost. Or run the agents live on your own RFP."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {samples.map(({ sample, summary }) => (
            <SampleCard key={sample.id} sample={sample} summary={summary} />
          ))}
        </div>
      </div>
    </section>
  );
}

function SampleCard({ sample, summary }: { sample: SampleRfp; summary?: RecordingSummary }) {
  const Icon = SECTOR_ICONS[sample.sector] ?? Building2;
  return (
    <Link
      href={`/bid/${sample.id}`}
      className="group flex flex-col rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
          <Icon className="size-3.5" strokeWidth={1.75} />
          {sample.sector}
        </span>
        <span className="text-[11px] text-muted">Fictional</span>
      </div>
      <h3 className="mt-4 text-lg leading-snug font-semibold tracking-tight">{sample.title}</h3>
      <p className="mt-1 text-sm text-muted">{sample.issuer}</p>
      <p className="mt-4 text-sm leading-relaxed text-ink-2">{sample.blurb}</p>

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Fact label="Budget" value={sample.facts.budget} />
        <Fact label="Timeline" value={sample.facts.timeline} />
        <div className="col-span-2">
          <Fact label="Standards" value={sample.facts.standards} />
        </div>
      </dl>

      <div className="mt-6 flex-1" />
      {summary && (
        <div className="rounded-xl bg-sunken/70 p-3.5">
          <p className="text-[11px] font-medium tracking-wide text-muted uppercase">
            Recorded outcome
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={DECISION_TONE[summary.decision]}>{DECISION_LABEL[summary.decision]}</Badge>
            <span className="font-mono text-xs text-ink-2">
              score {summary.scores.join(" → ")} · {usdCompact(summary.totalUsd)}
            </span>
          </div>
        </div>
      )}
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
        Run this bid
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-medium text-ink">{value}</dd>
    </div>
  );
}
