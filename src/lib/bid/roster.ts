import type { AgentId } from "@/lib/agents/types";

/** Display metadata for the bid team. Pure data, safe for client components. */
export interface RosterEntry {
  id: Exclude<AgentId, "probe">;
  name: string;
  short: string;
  job: string;
  model: "Sonnet" | "Haiku" | "Code";
  tools: string[];
}

export const ROSTER: readonly RosterEntry[] = [
  {
    id: "analyst",
    name: "Requirements Analyst",
    short: "Analyst",
    job: "Turns the RFP into a compliance matrix: every requirement, criterion, date and red flag.",
    model: "Haiku",
    tools: ["RFP search"],
  },
  {
    id: "researcher",
    name: "Client Researcher",
    short: "Researcher",
    job: "Researches the client, sector and regulations, and cites every source.",
    model: "Haiku",
    tools: ["Wikipedia", "RFP search"],
  },
  {
    id: "architect",
    name: "Solution Architect",
    short: "Architect",
    job: "Designs the solution, phases and win themes, mapped to every must-have requirement.",
    model: "Sonnet",
    tools: ["RFP search"],
  },
  {
    id: "estimator",
    name: "Estimator",
    short: "Estimator",
    job: "Sizes the work by phase and role and prices it from the firm's rate card.",
    model: "Haiku",
    tools: ["Rate-card calculator"],
  },
  {
    id: "redteam",
    name: "Red-Team Reviewer",
    short: "Red Team",
    job: "Scores the draft the way the client's panel would, then sends weak sections back.",
    model: "Sonnet",
    tools: ["RFP search"],
  },
  {
    id: "advisor",
    name: "Bid/No-Bid Advisor",
    short: "Advisor",
    job: "Weighs fit, price, risk and contract terms, then makes the go/no-go call.",
    model: "Sonnet",
    tools: ["RFP search"],
  },
];

export const ORCHESTRATOR = {
  id: "orchestrator" as const,
  name: "Orchestrator",
  short: "Orchestrator",
};

export function rosterEntry(id: AgentId): RosterEntry | undefined {
  return ROSTER.find((r) => r.id === id);
}
