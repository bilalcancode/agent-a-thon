import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { FeedLine } from "@/lib/recordings";
import { HeroFeed } from "./hero-feed";

export function Hero({
  feedTitle,
  feed,
  stats,
}: {
  feedTitle: string;
  feed: FeedLine[];
  stats: { avgMinutes: number; avgToolCalls: number; avgScoreGain: number };
}) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-14 pb-20 min-[900px]:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-20">
      <div>
        <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-line">
          <span className="size-1.5 rounded-full bg-accent" />
          Agentic RFP response · six specialist agents
        </p>
        <h1 className="font-display text-[2.9rem] leading-[1.02] tracking-[-0.01em] text-ink sm:text-[3.5rem] xl:text-[4.25rem]">
          From RFP to bid decision in <em className="text-accent">minutes</em>, not weeks.
        </h1>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2">
          BidRoom puts a full bid team on every RFP. Agents extract the requirements, research the
          client, design and price the solution, red-team it the way the evaluation panel would, and
          make the go/no-go call. You watch every step.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <ButtonLink href="#samples" size="lg">
            Watch a bid <ArrowRight className="size-4" />
          </ButtonLink>
          <ButtonLink href="/bid/new" size="lg" variant="secondary">
            Bring your own RFP
          </ButtonLink>
        </div>
        <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
          <Stat value={`${stats.avgMinutes} min`} label="RFP to decision" />
          <Stat value={`${stats.avgToolCalls}`} label="tool calls per bid" />
          <Stat value={`+${stats.avgScoreGain} pts`} label="from red-team revisions" />
        </dl>
      </div>
      <HeroFeed title={feedTitle} lines={feed} />
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="font-display text-3xl text-ink">{value}</dd>
      <dd className="mt-1 text-xs text-muted">{label}</dd>
    </div>
  );
}
