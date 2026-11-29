import { AgentAvatar } from "@/components/agents/agent-avatar";
import { Badge } from "@/components/ui/badge";
import { ROSTER } from "@/lib/bid/roster";
import { SectionHeading } from "@/components/ui/section-heading";

export function Team() {
  return (
    <section id="team" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
      <SectionHeading
        eyebrow="The team"
        title="Six specialists, one bid."
        lede="Each agent has one job, its own tools and a strict output contract. They hand work to each other, and the Red-Team sends it back when it isn't good enough."
      />
      <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-3">
        {ROSTER.map((agent) => (
          <li key={agent.id} className="flex flex-col bg-surface p-6">
            <div className="flex items-center justify-between">
              <AgentAvatar id={agent.id} size="lg" />
              <Badge tone={agent.model === "Sonnet" ? "accent" : "neutral"}>{agent.model}</Badge>
            </div>
            <h3 className="mt-5 font-semibold tracking-tight">{agent.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{agent.job}</p>
            <div className="mt-5 flex flex-wrap gap-1.5 pt-1">
              {agent.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-md bg-sunken px-2 py-0.5 font-mono text-[11px] text-ink-2"
                >
                  {tool}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
