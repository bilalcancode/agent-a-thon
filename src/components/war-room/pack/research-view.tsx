import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BidOutputs } from "@/lib/bid/run-view";
import { BulletList, Card, Pending, Section } from "./parts";

export function ResearchView({ outputs }: { outputs: BidOutputs }) {
  const { research } = outputs;
  if (research === null) {
    return (
      <p className="py-20 text-center text-sm text-muted">
        Research wasn&apos;t available for this run. The team worked from the RFP alone.
      </p>
    );
  }
  if (!research) {
    return (
      <Pending
        agent="researcher"
        text="The Researcher is looking up the client, sector and regulations."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={research.client_is_public_entity ? "pass" : "neutral"}>
          {research.client_is_public_entity
            ? "Client found on Wikipedia"
            : "Client not public: sector research used"}
        </Badge>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-ink">{research.client_profile}</p>

      <Section title="Sector context" className="mt-8">
        <p className="text-sm leading-relaxed text-ink-2">{research.sector_context}</p>
      </Section>

      <Section title="Likely client priorities">
        <BulletList items={research.likely_priorities} tone="accent" />
      </Section>

      {research.regulations_and_standards.length > 0 && (
        <Section title="Regulations and standards">
          <div className="grid gap-3 sm:grid-cols-2">
            {research.regulations_and_standards.map((r) => (
              <Card key={r.name} className="p-3.5">
                <p className="text-sm font-semibold text-ink">{r.name}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-2">{r.why_it_matters}</p>
              </Card>
            ))}
          </div>
        </Section>
      )}

      <Section title="Sources">
        <ul className="space-y-1.5">
          {/* Links come from model output, so only plain https URLs are rendered. */}
          {research.sources
            .filter((s) => s.url.startsWith("https://"))
            .map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-accent underline-offset-2 hover:underline"
                >
                  {s.title} <ExternalLink className="size-3" />
                </a>
              </li>
            ))}
        </ul>
      </Section>
    </div>
  );
}
