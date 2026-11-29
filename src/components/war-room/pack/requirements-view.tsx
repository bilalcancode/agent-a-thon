import { CalendarDays, CircleCheck, CircleDashed, Flag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BidOutputs } from "@/lib/bid/run-view";
import { BulletList, Card, Pending, Section } from "./parts";

const PRIORITY_TONE = { must: "danger", should: "caution", could: "neutral" } as const;

export function RequirementsView({ outputs }: { outputs: BidOutputs }) {
  const { analysis, solution } = outputs;
  if (!analysis) {
    return (
      <Pending
        agent="analyst"
        text="The Analyst is reading the RFP and extracting every requirement."
      />
    );
  }

  const coverage = new Map(solution?.requirement_coverage.map((c) => [c.requirement_id, c.how]));
  const musts = analysis.requirements.filter((r) => r.priority === "must");
  const coveredMusts = musts.filter((r) => coverage.has(r.id)).length;
  const maxWeight = Math.max(...analysis.evaluation_criteria.map((c) => c.weight_pct ?? 0), 1);

  return (
    <div>
      <p className="font-display text-2xl leading-snug">{analysis.rfp_title}</p>
      <p className="mt-1 text-sm text-muted">{analysis.issuer}</p>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{analysis.summary}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <Section title="How the client will score bids">
            <ul className="space-y-2.5">
              {analysis.evaluation_criteria.map((c) => (
                <li key={c.criterion} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 break-words text-ink-2">{c.criterion}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">
                      {c.weight_pct !== null ? `${c.weight_pct}%` : "n/a"}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-sunken">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${((c.weight_pct ?? 0) / maxWeight) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </Card>
        <div className="space-y-4">
          <Card>
            <Section title="Key dates">
              <ul className="space-y-2.5 text-sm">
                {analysis.key_dates.map((d) => (
                  <li key={`${d.label}-${d.date}`} className="flex items-start gap-2 text-ink-2">
                    <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-muted" />
                    {/* Dates are free text from the RFP and can be long, so both sides wrap. */}
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <span className="min-w-0 break-words">{d.label}</span>
                      <span className="min-w-0 text-xs break-words text-muted tabular-nums">
                        {d.date}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          </Card>
          {analysis.budget_signal && (
            <Card>
              <Section title="Budget">
                <p className="text-sm text-ink-2">{analysis.budget_signal}</p>
              </Section>
            </Card>
          )}
        </div>
      </div>

      {analysis.red_flags.length > 0 && (
        <Card className="mt-4 bg-caution-soft/50 ring-caution/15">
          <Section title="Red flags">
            <BulletList items={analysis.red_flags} tone="danger" />
          </Section>
        </Card>
      )}

      <Section
        title="Compliance matrix"
        className="mt-8"
        aside={
          solution && (
            <span className="text-xs text-muted">
              <span className="font-semibold text-pass">{coveredMusts}</span> of {musts.length}{" "}
              must-haves covered
            </span>
          )
        }
      >
        <div className="overflow-hidden rounded-xl ring-1 ring-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-sunken/70 text-[11px] tracking-wide text-muted uppercase">
              <tr>
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">Requirement</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">Priority</th>
                <th className="px-3 py-2 font-medium">Covered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {analysis.requirements.map((r) => {
                const how = coverage.get(r.id);
                return (
                  <tr key={r.id} className="align-top">
                    <td className="px-3 py-2.5 font-mono text-xs text-muted">{r.id}</td>
                    <td className="px-3 py-2.5">
                      <p className="text-ink">{r.text}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {r.category} · {r.section}
                      </p>
                      {how && <p className="mt-1.5 text-xs leading-snug text-pass">↳ {how}</p>}
                    </td>
                    <td className="hidden px-3 py-2.5 sm:table-cell">
                      <Badge tone={PRIORITY_TONE[r.priority]}>{r.priority}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      {how ? (
                        <CircleCheck className="size-4 text-pass" aria-label="Covered" />
                      ) : solution ? (
                        <CircleDashed
                          className="size-4 text-faint"
                          aria-label="Not explicitly covered"
                        />
                      ) : (
                        <span className="text-xs text-faint">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!solution && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <Flag className="size-3" /> Coverage fills in when the Architect delivers the solution.
          </p>
        )}
      </Section>
    </div>
  );
}
