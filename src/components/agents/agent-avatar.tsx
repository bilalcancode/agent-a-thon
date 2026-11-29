import {
  Calculator,
  FileSearch,
  Gavel,
  Globe2,
  Layers3,
  type LucideIcon,
  ShieldAlert,
  Workflow,
} from "lucide-react";
import type { AgentId } from "@/lib/agents/types";
import { cn } from "@/lib/ui/cn";

const ICONS: Record<AgentId, LucideIcon> = {
  analyst: FileSearch,
  researcher: Globe2,
  architect: Layers3,
  estimator: Calculator,
  redteam: ShieldAlert,
  advisor: Gavel,
  orchestrator: Workflow,
  probe: Workflow,
};

/** The agent's identity colour as a CSS variable, for inline styles. */
export function agentColor(id: AgentId): string {
  return `var(--color-agent-${id === "probe" ? "orchestrator" : id})`;
}

const sizes = {
  sm: "size-6 rounded-md [&>svg]:size-3.5",
  md: "size-9 rounded-lg [&>svg]:size-[18px]",
  lg: "size-11 rounded-xl [&>svg]:size-5",
};

export function AgentAvatar({
  id,
  size = "md",
  className,
}: {
  id: AgentId;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const Icon = ICONS[id];
  const color = agentColor(id);
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center", sizes[size], className)}
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 10%, white)` }}
    >
      <Icon strokeWidth={1.75} />
    </span>
  );
}
