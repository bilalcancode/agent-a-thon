import { Check, RotateCcw, TriangleAlert } from "lucide-react";
import { AgentAvatar, agentColor } from "@/components/agents/agent-avatar";
import { rosterEntry } from "@/lib/bid/roster";
import { TEAM, type AgentStatus, type RunView } from "@/lib/bid/run-view";
import { cn } from "@/lib/ui/cn";

const STATUS_LABEL: Record<AgentStatus, string> = {
  waiting: "Waiting",
  working: "Working",
  revising: "Revising",
  done: "Done",
  failed: "Needs attention",
};

export function AgentStrip({ view }: { view: RunView }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6" aria-label="Bid team">
      {TEAM.map((id) => {
        const agent = view.agents[id];
        const entry = rosterEntry(id);
        const busy = agent.status === "working" || agent.status === "revising";
        const color = agentColor(id);
        return (
          <li
            key={id}
            className={cn(
              "relative min-w-0 rounded-xl bg-surface p-3 ring-1 transition-[box-shadow,opacity] duration-300",
              agent.status === "waiting" ? "opacity-60 ring-line" : "ring-line shadow-card",
            )}
            style={
              busy ? { boxShadow: `0 0 0 1.5px ${color}, 0 8px 24px -12px ${color}` } : undefined
            }
          >
            <div className="flex items-center gap-2.5">
              <AgentAvatar id={id} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[13px] leading-tight font-semibold">{entry?.short}</p>
                <StatusLine status={agent.status} color={color} />
              </div>
            </div>
            <p
              className="mt-2 line-clamp-1 font-mono text-[11px] text-muted"
              title={agent.activity}
            >
              {agent.activity ?? `${entry?.model} · ${entry?.tools.join(", ")}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function StatusLine({ status, color }: { status: AgentStatus; color: string }) {
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-[11px]",
        status === "revising" ? "text-danger" : status === "failed" ? "text-caution" : "text-muted",
      )}
    >
      {(status === "working" || status === "revising") && (
        <span
          className="size-1.5 animate-pulse-dot rounded-full"
          style={{ backgroundColor: status === "revising" ? "var(--color-danger)" : color }}
        />
      )}
      {status === "done" && <Check className="size-3 text-pass" strokeWidth={2.5} />}
      {status === "revising" && <RotateCcw className="size-3" />}
      {status === "failed" && <TriangleAlert className="size-3" />}
      {STATUS_LABEL[status]}
    </p>
  );
}
