import type { BidOutputs } from "@/lib/bid/run-view";
import { calculateEstimate, ROLE_LABELS } from "@/lib/tools/pricing";
import { usd, usdCompact } from "@/lib/ui/format";
import { BulletList, Card, Metric, Pending, Section } from "./parts";

export function EstimateView({ outputs }: { outputs: BidOutputs }) {
  const { plan, analysis } = outputs;
  if (!plan) {
    return (
      <Pending
        agent="estimator"
        text="The Estimator is sizing each phase and pricing it from the rate card."
      />
    );
  }
  const e = calculateEstimate(plan);
  const maxPhase = Math.max(...e.byWorkstream.map((w) => w.cost), 1);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Implementation price"
          value={usdCompact(e.total)}
          hint={`incl. ${plan.contingency_pct}% contingency`}
        />
        <Metric
          label="Effort"
          value={`${e.totalHours.toLocaleString()} h`}
          hint={`blended $${e.blendedRate}/h`}
        />
        <Metric
          label="Timeline"
          value={`${e.durationWeeks} wks`}
          hint={`~${e.peakTeamFte} FTE average`}
        />
        <Metric
          label="Run cost"
          value={e.recurringAnnual ? `${usdCompact(e.recurringAnnual)}/yr` : "—"}
          hint="quoted separately"
        />
      </div>

      {analysis?.budget_signal && (
        <p className="mt-3 text-sm text-ink-2">
          <span className="font-medium">Budget signal:</span> {analysis.budget_signal}
          {plan.fits_budget !== null && (
            <span className={plan.fits_budget ? "ml-2 text-pass" : "ml-2 text-danger"}>
              {plan.fits_budget ? "✓ fits" : "✗ over budget"}
            </span>
          )}
        </p>
      )}

      <Section title="Cost by phase" className="mt-8">
        <ul className="space-y-2.5">
          {e.byWorkstream.map((w) => (
            <li key={w.workstream} className="text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-ink">{w.workstream}</span>
                <span className="font-mono text-xs text-ink-2">
                  {usd(w.cost)} · {w.hours.toLocaleString()} h
                </span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-sunken">
                <div
                  className="h-full rounded-full bg-agent-estimator/80"
                  style={{ width: `${(w.cost / maxPhase) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Team and rates">
        <div className="overflow-hidden rounded-xl ring-1 ring-line">
          <table className="w-full text-right text-sm">
            <thead className="bg-sunken/70 text-[11px] tracking-wide text-muted uppercase">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Role</th>
                <th className="px-3 py-2 font-medium">Hours</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">Rate</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">FTE</th>
                <th className="px-3 py-2 font-medium">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface font-mono text-[13px]">
              {e.byRole.map((r) => (
                <tr key={r.role}>
                  <td className="px-3 py-2 text-left font-sans text-ink">{ROLE_LABELS[r.role]}</td>
                  <td className="px-3 py-2 text-ink-2">{r.hours.toLocaleString()}</td>
                  <td className="hidden px-3 py-2 text-ink-2 sm:table-cell">${r.rate}</td>
                  <td className="hidden px-3 py-2 text-ink-2 sm:table-cell">{r.fte}</td>
                  <td className="px-3 py-2 text-ink">{usd(r.cost)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-sunken/40 font-mono text-[13px]">
              <Row label="Labour subtotal" value={usd(e.subtotal)} />
              <Row label={`Contingency (${plan.contingency_pct}%)`} value={usd(e.contingency)} />
              {e.oneOffCosts > 0 && (
                <Row label="Third-party (one-off)" value={usd(e.oneOffCosts)} />
              )}
              <Row label="Implementation total" value={usd(e.total)} strong />
            </tfoot>
          </table>
        </div>
      </Section>

      {e.otherCosts.length > 0 && (
        <Section title="Third-party costs">
          <ul className="divide-y divide-line rounded-xl bg-surface ring-1 ring-line">
            {e.otherCosts.map((c) => (
              <li key={c.item} className="flex justify-between gap-3 px-3 py-2 text-sm">
                <span className="text-ink-2">{c.item}</span>
                <span className="font-mono text-[13px] text-ink">
                  {usd(c.amount_usd)}
                  {c.recurring && <span className="text-muted">/yr</span>}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="How it was sized">
        <p className="text-sm leading-relaxed text-ink-2">{plan.rationale}</p>
        {plan.changes_made && plan.changes_made.length > 0 && (
          <Card className="mt-3 bg-danger-soft/50 ring-danger/15">
            <p className="mb-2 text-xs font-semibold text-danger">Changed after red-team review</p>
            <BulletList items={plan.changes_made} tone="danger" />
          </Card>
        )}
      </Section>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <tr className={strong ? "text-ink" : "text-ink-2"}>
      <td colSpan={4} className={`px-3 py-2 text-left font-sans ${strong ? "font-semibold" : ""}`}>
        {label}
      </td>
      <td className={`px-3 py-2 ${strong ? "font-semibold" : ""}`}>{value}</td>
    </tr>
  );
}
