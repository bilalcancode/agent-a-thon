import { RotateCcw } from "lucide-react";
import type { BidOutputs } from "@/lib/bid/run-view";
import { BulletList, Card, Pending, Section } from "./parts";

export function SolutionView({ outputs }: { outputs: BidOutputs }) {
  const { solution } = outputs;
  if (!solution) {
    return (
      <Pending
        agent="architect"
        text="The Architect is designing the solution against every must-have requirement."
      />
    );
  }
  const totalWeeks = solution.phases.reduce((s, p) => s + p.weeks, 0);
  // Start week of each phase, for the timeline bars.
  const starts = solution.phases.map((_, i) =>
    solution.phases.slice(0, i).reduce((s, p) => s + p.weeks, 0),
  );

  return (
    <div>
      {solution.changes_made && solution.changes_made.length > 0 && (
        <Card className="mb-6 bg-danger-soft/60 ring-danger/15">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-danger">
            <RotateCcw className="size-3.5" /> Revised after red-team review
          </p>
          <div className="mt-2.5">
            <BulletList items={solution.changes_made} tone="danger" />
          </div>
        </Card>
      )}

      <p className="font-display text-[1.4rem] leading-snug text-ink">
        {solution.executive_summary}
      </p>

      <Section title="Delivery approach" className="mt-8">
        <p className="text-[15px] leading-relaxed text-ink-2">{solution.approach}</p>
      </Section>

      <Section
        title="Delivery plan"
        aside={<span className="font-mono text-xs text-muted">{totalWeeks} weeks</span>}
      >
        <ol className="space-y-2">
          {solution.phases.map((phase, i) => {
            const left = (starts[i] / totalWeeks) * 100;
            return (
              <li
                key={phase.name}
                className="grid grid-cols-[minmax(0,11rem)_1fr] items-start gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-ink">{phase.name}</p>
                  <p className="text-xs text-muted">{phase.weeks} weeks</p>
                </div>
                <div>
                  <div className="relative h-6 rounded-md bg-sunken">
                    <div
                      className="absolute inset-y-0 rounded-md bg-agent-architect/85"
                      style={{ left: `${left}%`, width: `${(phase.weeks / totalWeeks) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs leading-snug text-muted">
                    {phase.deliverables.join(" · ")}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </Section>

      <Section title="Architecture">
        <div className="grid gap-3 sm:grid-cols-2">
          {solution.architecture.map((c) => (
            <Card key={c.component} className="p-3.5">
              <p className="text-sm font-semibold text-ink">{c.component}</p>
              <p className="mt-1 text-[13px] leading-snug text-ink-2">{c.purpose}</p>
              <p className="mt-2 font-mono text-[11px] text-agent-architect">{c.technology}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Win themes">
        <BulletList items={solution.win_themes} tone="pass" />
      </Section>

      <Section title="Risks and mitigations">
        <div className="overflow-hidden rounded-xl ring-1 ring-line">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-line bg-surface">
              {solution.risks.map((r) => (
                <tr key={r.risk} className="align-top">
                  <td className="w-1/2 px-3 py-2.5 text-ink">{r.risk}</td>
                  <td className="px-3 py-2.5 text-ink-2">{r.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {solution.assumptions.length > 0 && (
        <Section title="Assumptions">
          <BulletList items={solution.assumptions} />
        </Section>
      )}
    </div>
  );
}
