import { ChevronDown, FileText, Package } from "lucide-react";
import type { ReactNode } from "react";
import { AgentAvatar, agentColor } from "@/components/agents/agent-avatar";
import type { AgentId } from "@/lib/agents/types";
import { rosterEntry } from "@/lib/bid/roster";
import { cn } from "@/lib/ui/cn";

/**
 * The agent workflow as a diagram: parallel analysis, the design hand-offs, the
 * Red-Team's send-back loop and the decision. Built from HTML on one 13-column grid
 * (nodes and connectors alternate), with subgrid rows above for stage labels and the loop.
 * Shown from the xl breakpoint; smaller screens get the stage cards instead.
 */

// RFP · fan-out · Analyze · fan-in · Architect · → · Estimator · → · Red Team · pass · Advisor · → · Bid pack
const COLUMNS =
  "grid-cols-[auto_2rem_minmax(0,1fr)_2rem_minmax(0,1fr)_1.75rem_minmax(0,1fr)_1.75rem_minmax(0,1fr)_3rem_minmax(0,1fr)_1.75rem_auto]";

export function WorkflowDiagram() {
  return (
    <figure className="rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-4">
        <span className="text-[11px] font-semibold tracking-[0.12em] text-ink-2 uppercase">
          Agent workflow
        </span>
        <span className="flex items-center gap-5 text-xs text-muted">
          <Legend className="border-t-2 border-line-strong">Hand-off</Legend>
          <Legend className="border-t-2 border-dashed border-danger">Send-back loop</Legend>
        </span>
      </figcaption>

      <div className={cn("mt-6 grid gap-y-0", COLUMNS)}>
        {/* Stage labels */}
        <div className="col-span-full grid grid-cols-subgrid pb-2">
          <StageLabel n="01" name="Analyze" className="col-3" />
          <StageLabel n="02" name="Design" className="col-[5/8]" />
          <StageLabel n="03" name="Review" className="col-9" />
          <StageLabel n="05" name="Decide" className="col-11" />
        </div>

        {/* The Red-Team's loop back to the Architect, drawn above the nodes it connects */}
        <div className="col-span-full grid h-12 grid-cols-subgrid" aria-hidden>
          <div className="col-5 ml-[50%] rounded-tl-xl border-t-2 border-l-2 border-dashed border-danger" />
          <div className="relative col-[6/9] border-t-2 border-dashed border-danger">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-danger-soft px-2.5 py-0.5 font-mono text-[11px] whitespace-nowrap text-danger ring-1 ring-danger/15">
              04 Revise · weak sections sent back with fixes
            </span>
          </div>
          <div className="col-9 mr-[50%] rounded-tr-xl border-t-2 border-r-2 border-dashed border-danger" />
        </div>

        {/* Nodes and connectors */}
        <div className="col-span-full grid grid-cols-subgrid items-center">
          <Endpoint icon={<FileText className="size-4" />} title="RFP" text="any public RFP" />
          <Branch direction="out" />
          <div className="space-y-6">
            <AgentNode id="analyst" />
            <AgentNode id="researcher" />
          </div>
          <Branch direction="in" />
          <LoopEnd side="left">
            <AgentNode id="architect" />
          </LoopEnd>
          <Arrow />
          <AgentNode id="estimator" />
          <Arrow />
          <LoopEnd side="right">
            <AgentNode id="redteam" critic />
          </LoopEnd>
          <Arrow label="pass" />
          <AgentNode id="advisor" />
          <Arrow />
          <Endpoint
            icon={<Package className="size-4" />}
            title="Bid pack"
            text="decision, plan, price"
          />
        </div>

        {/* The orchestrator sits under every stage */}
        <div className="col-span-full mt-6 flex items-center gap-3 rounded-xl bg-sunken/70 px-4 py-3 text-[13px] text-ink-2">
          <AgentAvatar id="orchestrator" size="sm" />
          <span>
            <span className="font-semibold text-ink">Orchestrator</span> runs the stages in order,
            re-checks the run state between them, and validates every hand-off against a strict
            schema.
          </span>
        </div>
      </div>
    </figure>
  );
}

function AgentNode({ id, critic = false }: { id: AgentId; critic?: boolean }) {
  const entry = rosterEntry(id);
  if (!entry) return null;
  return (
    <div
      className={cn(
        "rounded-xl bg-surface p-3 shadow-card ring-1",
        critic ? "ring-danger/30" : "ring-line",
      )}
      style={{ borderTop: `3px solid ${agentColor(id)}` }}
    >
      <div className="flex items-center gap-2">
        <AgentAvatar id={id} size="sm" />
        <p className="truncate text-[13px] leading-tight font-semibold">{entry.short}</p>
      </div>
      <p className="mt-2 font-mono text-[10.5px] text-ink-2">{entry.model}</p>
      {/* Two lines reserved so every node is the same height. */}
      <p className="mt-0.5 min-h-[2.6em] text-[11px] leading-[1.3] text-muted">
        {entry.tools.join(" · ")}
      </p>
    </div>
  );
}

/**
 * A node the loop attaches to. The cell stretches to the row's height, and the dashed
 * leg fills the space above the node so the loop meets it exactly.
 */
function LoopEnd({ side, children }: { side: "left" | "right"; children: ReactNode }) {
  return (
    <div className="flex flex-col self-stretch">
      <div
        aria-hidden
        className={cn(
          "relative flex-1 border-dashed border-danger",
          side === "left" ? "ml-[50%] border-l-2" : "mr-[50%] border-r-2",
        )}
      >
        {side === "left" && (
          <ChevronDown
            className="absolute -bottom-1.5 -left-[9px] size-4 text-danger"
            strokeWidth={2.5}
          />
        )}
      </div>
      {children}
      <div className="flex-1" />
    </div>
  );
}

function Endpoint({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="flex w-24 flex-col items-center gap-1.5 rounded-xl border border-dashed border-line-strong px-2 py-3 text-center">
      <span className="text-ink-2">{icon}</span>
      <p className="text-[13px] leading-none font-semibold">{title}</p>
      <p className="text-[10.5px] leading-tight text-muted">{text}</p>
    </div>
  );
}

function Arrow({ label }: { label?: string }) {
  return (
    <div className="relative flex items-center" aria-hidden>
      {label && (
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 font-mono text-[10.5px] text-pass">
          {label}
        </span>
      )}
      <span className="h-0.5 flex-1 bg-line-strong" />
      <span className="size-0 border-y-[5px] border-l-[7px] border-y-transparent border-l-line-strong" />
    </div>
  );
}

/** The split into the parallel Analyze stage, or the join after it. */
function Branch({ direction }: { direction: "out" | "in" }) {
  // Node centres in the Analyze stack sit at roughly 25% and 75% of its height.
  const paths =
    direction === "out"
      ? [
          "M0 50 H40 Q50 50 50 40 V35 Q50 25 60 25 H100",
          "M40 50 Q50 50 50 60 V65 Q50 75 60 75 H100",
        ]
      : ["M0 25 H40 Q50 25 50 35 V40 Q50 50 60 50 H100", "M0 75 H40 Q50 75 50 65 V60 Q50 50 60 50"];
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="h-full w-full self-stretch text-line-strong"
      aria-hidden
    >
      {paths.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

function StageLabel({ n, name, className }: { n: string; name: string; className: string }) {
  return (
    <p className={cn("text-center font-mono text-[11px] text-muted", className)}>
      <span className="text-faint">{n}</span> {name}
    </p>
  );
}

function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span className={cn("w-6", className)} />
      {children}
    </span>
  );
}
