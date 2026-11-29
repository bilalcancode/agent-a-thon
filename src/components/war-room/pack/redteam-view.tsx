import { UserRoundPen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { rosterEntry } from "@/lib/bid/roster";
import type { BidOutputs } from "@/lib/bid/run-view";
import type { Review } from "@/lib/bid/schemas";
import { cn } from "@/lib/ui/cn";
import { BulletList, Card, Pending, ScoreTrail, Section } from "./parts";

const SEVERITY_TONE = { high: "danger", medium: "caution", low: "neutral" } as const;

export function RedTeamView({ outputs }: { outputs: BidOutputs }) {
  const reviews = outputs.reviews ?? [];
  if (reviews.length === 0) {
    return (
      <Pending
        agent="redteam"
        text="The Red Team will score the draft exactly as the client's evaluation panel would."
      />
    );
  }
  const latest = reviews[reviews.length - 1];
  const first = reviews[0];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted">
            Overall score{reviews.length > 1 && ", before → after revision"}
          </p>
          <p className="mt-1 font-display text-6xl leading-none">
            <ScoreTrail scores={reviews.map((r) => r.overall_score)} />
            <span className="text-2xl text-muted"> / 100</span>
          </p>
        </div>
        <Badge tone={latest.verdict === "pass" ? "pass" : "caution"}>
          {latest.verdict === "pass" ? "Passes review" : "Still has open issues"}
        </Badge>
      </div>

      <Section title="Score by the RFP's own criteria" className="mt-8">
        <ul className="space-y-3">
          {latest.criteria_scores.map((c) => {
            const before =
              reviews.length > 1
                ? first.criteria_scores.find((f) => f.criterion === c.criterion)
                : undefined;
            return (
              <li key={c.criterion} className="text-sm">
                <div className="flex justify-between gap-3">
                  <span className="min-w-0 break-words text-ink">{c.criterion}</span>
                  <span className="shrink-0 font-mono text-xs whitespace-nowrap text-ink-2">
                    {before && before.score !== c.score && (
                      <span className="text-muted">{before.score} → </span>
                    )}
                    {c.score}/10
                  </span>
                </div>
                <div className="relative mt-1 h-2 rounded-full bg-sunken">
                  {before && (
                    <div
                      className="absolute inset-y-0 rounded-full bg-ink/15"
                      style={{ width: `${before.score * 10}%` }}
                    />
                  )}
                  <div
                    className={cn(
                      "absolute inset-y-0 rounded-full",
                      c.score >= 8 ? "bg-pass" : c.score >= 6 ? "bg-caution" : "bg-danger",
                    )}
                    style={{ width: `${c.score * 10}%` }}
                  />
                </div>
                <p className="mt-1 text-xs leading-snug text-muted">{c.comment}</p>
              </li>
            );
          })}
        </ul>
      </Section>

      {latest.human_inputs_needed.length > 0 && (
        <Card className="mt-8 bg-accent-soft/60 ring-accent/15">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-accent">
            <UserRoundPen className="size-3.5" /> The bid team must supply these (agents never
            invent them)
          </p>
          <div className="mt-2.5">
            <BulletList items={latest.human_inputs_needed} tone="accent" />
          </div>
        </Card>
      )}

      {reviews.map((review, i) => (
        <IssueList key={i} review={review} round={i + 1} total={reviews.length} />
      ))}

      {latest.strengths.length > 0 && (
        <Section title="Strengths">
          <BulletList items={latest.strengths} tone="pass" />
        </Section>
      )}
    </div>
  );
}

function IssueList({ review, round, total }: { review: Review; round: number; total: number }) {
  if (review.issues.length === 0) return null;
  const title =
    total === 1
      ? "Issues raised"
      : round === 1
        ? "Round 1: issues sent back for revision"
        : "Round 2: remaining issues";
  return (
    <Section title={title}>
      <ul className="space-y-2">
        {review.issues.map((issue) => (
          <li
            key={issue.issue}
            className={cn(
              "rounded-xl bg-surface p-3.5 ring-1 ring-line",
              round < total && "opacity-75",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={SEVERITY_TONE[issue.severity]}>{issue.severity}</Badge>
              <span className="text-xs text-muted">for the {rosterEntry(issue.target)?.short}</span>
            </div>
            <p className="mt-2 text-sm leading-snug text-ink">{issue.issue}</p>
            <p className="mt-1.5 text-[13px] leading-snug text-ink-2">
              <span className="font-medium text-pass">Fix:</span> {issue.fix}
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
