import { BadgeCheck, Calculator, RotateCcw, ShieldCheck, UserRoundX, Wrench } from "lucide-react";
import { AgentAvatar } from "@/components/agents/agent-avatar";
import { SectionHeading } from "@/components/ui/section-heading";
import type { AgentId } from "@/lib/agents/types";
import { WorkflowDiagram } from "./workflow-diagram";

const STAGES: { name: string; agents: AgentId[]; detail: string }[] = [
  {
    name: "Analyze",
    agents: ["analyst", "researcher"],
    detail: "Requirements and client research, in parallel",
  },
  {
    name: "Design",
    agents: ["architect", "estimator"],
    detail: "Solution, phases, then a priced work breakdown",
  },
  {
    name: "Review",
    agents: ["redteam"],
    detail: "Scored against the RFP's own evaluation criteria",
  },
  {
    name: "Revise",
    agents: ["architect", "estimator"],
    detail: "Weak sections sent back with specific fixes",
  },
  { name: "Decide", agents: ["advisor"], detail: "Go / no-go with win probability and conditions" },
];

const PRINCIPLES = [
  {
    icon: Wrench,
    title: "Agents use real tools",
    text: "RFP passage search, Wikipedia research and a rate-card calculator, all called by the agents.",
  },
  {
    icon: Calculator,
    title: "Prices computed in code",
    text: "Agents choose the work breakdown. The totals come from code, never from model arithmetic.",
  },
  {
    icon: BadgeCheck,
    title: "Every output validated",
    text: "Each hand-off is checked against a strict schema. Invalid work goes back to the agent to fix.",
  },
  {
    icon: UserRoundX,
    title: "Never invents people",
    text: "Named staff, references and case studies are flagged for the bid team, not made up.",
  },
  {
    icon: ShieldCheck,
    title: "Safe by design",
    text: "Model keys stay on the server. Live runs are rate-limited and capped by a spend guard.",
  },
  {
    icon: RotateCcw,
    title: "Built to finish",
    text: "Each stage is its own short request, and agents recover from truncated or invalid output.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 border-t border-line bg-surface/60">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <SectionHeading
          eyebrow="How it works"
          title="A pipeline with a critic in the loop."
          lede="An orchestrator runs the bid in five stages. The Red-Team can reject the draft, and the Architect and Estimator revise it before the Advisor decides."
        />

        <div className="hidden xl:mt-12 xl:block">
          <WorkflowDiagram />
        </div>

        {/* Below xl the diagram would be too small to read, so the stages show as cards. */}
        <ol className="mt-12 grid gap-3 md:grid-cols-5 xl:hidden">
          {STAGES.map((stage, i) => (
            <li
              key={stage.name}
              className={`relative rounded-2xl p-5 ring-1 ${stage.name === "Revise" ? "bg-danger-soft/60 ring-danger/15" : "bg-surface ring-line"}`}
            >
              <span className="font-mono text-[11px] text-muted">0{i + 1}</span>
              <h3 className="mt-1 font-semibold tracking-tight">{stage.name}</h3>
              <div className="mt-3 flex -space-x-1.5">
                {stage.agents.map((id) => (
                  <AgentAvatar key={id} id={id} size="sm" className="ring-2 ring-surface" />
                ))}
              </div>
              <p className="mt-3 text-[13px] leading-snug text-ink-2">{stage.detail}</p>
              {stage.name === "Revise" && (
                <p className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] text-danger">
                  <RotateCcw className="size-3" /> loops back to review
                </p>
              )}
            </li>
          ))}
        </ol>

        <ul className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-accent" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
