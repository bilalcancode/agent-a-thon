# BidRoom: your AI bid team

**Live app:** https://agent-a-thon-xi.vercel.app · Built for the SSI Agent-A-Thon 2026

BidRoom puts a six-agent bid team on any RFP. The agents extract every requirement,
research the client, design and price a solution, red-team it the way the client's
evaluation panel would, revise it, and make the bid / no-bid call. You watch every step,
then download the bid pack.

## Why it matters

Responding to RFPs is one of the most expensive things a services firm does: days of
senior time per bid, often on opportunities that should have been a "no bid". BidRoom
turns that first pass into minutes:

- **A go/no-go decision up front**, with win probability, conditions and risks, before
  anyone spends a week on a proposal.
- **A compliance matrix** that traces every requirement to how the solution meets it.
- **A priced plan** built from a rate card, with the totals computed in code, not guessed.
- **A red-team review** against the RFP's own scoring criteria, with specific fixes.
- **Honesty about what only people can supply.** The agents never invent named staff,
  client references or certificates. They list them for the bid team instead.

## Try it

|                 |                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Watch a bid** | Open any sample RFP on the home page. Each one replays a real recorded run of the agents, step by step, at no cost. |
| **Run it live** | `/bid/new`: paste any public RFP (or load an example) and the agents run live, in about 6 minutes.                  |

All sample organisations are fictional. Research uses public Wikipedia data.

## The team

| Agent                | Model  | Tools                                    | Delivers                                                                  |
| -------------------- | ------ | ---------------------------------------- | ------------------------------------------------------------------------- |
| Requirements Analyst | Haiku  | RFP search                               | Requirements, evaluation criteria, dates, red flags                       |
| Client Researcher    | Haiku  | Wikipedia search and summary, RFP search | Client profile, sector context, regulations, sources                      |
| Solution Architect   | Sonnet | RFP search                               | Executive summary, architecture, phased plan, requirement coverage, risks |
| Estimator            | Haiku  | Rate-card calculator                     | Work breakdown by phase and role, third-party costs                       |
| Red-Team Reviewer    | Sonnet | RFP search                               | Score per RFP criterion, issues sent back with fixes, human inputs needed |
| Bid/No-Bid Advisor   | Sonnet | RFP search                               | Decision, win probability, conditions, risks, next steps                  |

## How it works

```mermaid
flowchart LR
    RFP([RFP text]) --> A
    subgraph Analyze
      A[Requirements Analyst]
      R[Client Researcher]
    end
    RFP --> R
    A --> AR[Solution Architect]
    R --> AR
    AR --> E[Estimator]
    E --> RT{Red-Team Reviewer}
    RT -- "revise: issues + fixes" --> AR2[Architect revises]
    AR2 --> E2[Estimator re-prices]
    E2 --> RT2{Red-Team re-review}
    RT -- pass --> ADV[Bid/No-Bid Advisor]
    RT2 --> ADV
    ADV --> PACK([Bid pack + decision])
```

**Every agent is a real tool-using agent.** It plans, calls tools, reads the results and
acts on them, then finishes by calling `submit_result`. That output is validated against a
strict [zod](https://zod.dev) schema. Invalid output goes back to the agent to fix.

**The orchestrator runs a stage pipeline.** `analyze → design → review → (revise →
review) → decide`. Each stage is its own short streaming request, so a full ~6 minute run
never hits the 300 s serverless limit. The browser carries the run state between stages,
and the server re-validates it and decides which stage may run next (`nextStage()` is the
single source of truth).

**One reducer drives the UI.** Every step is a typed event (tool call, hand-off,
send-back, result). A pure reducer turns the stream into the war-room view, so a live run
and a replay of a recorded run look and behave identically.

### Engineering details worth a look

| Concern                | How it's handled                                                                                                                                                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API key safety         | The key lives only in server env vars, behind a `server-only` module, so importing it from browser code fails the build. It never appears in the client bundle or the repo.                                                      |
| Spend control          | The LiteLLM gateway reports cost and key spend on every response. A guard stops live runs at $20 of the $25 cap. A cold instance makes a tiny call to read spend before allowing a run. Per-IP limits allow 3 live runs an hour. |
| Reliability            | Truncated output and invalid final submissions are detected and retried. Research failing doesn't stop the bid. Each stage has its own time budget.                                                                              |
| Correct numbers        | Agents choose hours. Prices, totals, contingency and team size come from tested code.                                                                                                                                            |
| Graceful degradation   | Without the key, or once the budget is used up, the app switches to recorded runs and says so. Nothing breaks.                                                                                                                   |
| Safety of model output | Rendered as text, never HTML. Source links are only rendered if they're plain `https://` URLs.                                                                                                                                   |
| Data rules             | Public or fictional data only, per the SSI rules.                                                                                                                                                                                |

## Project structure

```
src/
  app/                    Pages: landing, /bid/[sampleId] (replay), /bid/new (live), API routes
    api/stage/route.ts    Streams one pipeline stage as NDJSON
    api/health/route.ts   Live / replay availability
  lib/
    agents/               Generic agent runtime: tool-calling loop, events, usage
    bid/                  The bid team: agents, schemas, stages, pipeline, reducer, replay, export
    tools/                RFP search, Wikipedia, rate-card pricing
    llm/                  LiteLLM client, usage and budget guard
  components/             Landing page and war-room UI
  data/recordings/        Real recorded runs used for replays
scripts/                  CLI: run a bid end to end and record it
docs/PLAN.md              Milestone plan and verification log
```

## Run locally

```bash
cp .env.example .env.local      # add LITELLM_BASE_URL and LITELLM_API_KEY
npm install
npm run dev                     # http://localhost:3000

npm test                        # unit tests (pricing, RFP search, stage order, reducer, export…)
npm run lint && npm run typecheck
npm run bid -- crestline-loan-origination   # run the full team from the CLI and record it
```

Stack: Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · `openai` SDK pointed at
SSI's LiteLLM gateway · zod · deployed on Vercel. Agents are plain TypeScript, with no
agent framework.
