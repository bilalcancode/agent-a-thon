# BidRoom — Build Plan

Deadline: **Mon Nov 30, 2026, 2:00 PM PKT** (target submit by 11:00 AM, resubmit after).

## SSI rules we must satisfy (checked at every milestone)

| Rule                                                          | How we satisfy it                                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Agents plan, call tools/APIs, act on results, via LiteLLM key | Every agent runs a tool-calling loop through the LiteLLM gateway                                       |
| Multi-agent strongly encouraged                               | 6 specialist agents + orchestrator + red-team critic loop                                              |
| Public or made-up data only                                   | Sample RFPs are fictional or public (SAM.gov style); research uses Wikipedia                           |
| Live public URL, no login                                     | Vercel production domain (`*.vercel.app`), tested in a private window                                  |
| API key never in repo                                         | Server-only env vars, never `NEXT_PUBLIC_`; `.gitignore` covers `.env*`; history scanned before submit |
| Accept Edits mode, not full auto                              | Claude Code runs in Accept Edits mode for the build                                                    |
| Public repo, individual work                                  | Own GitHub repo, own Vercel account                                                                    |

Judging (equal weight): Completeness (incl. orchestration) · Creativity · Technical execution · Presentation & live product · Business value.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS, deployed on Vercel Hobby
- `openai` SDK pointed at the LiteLLM gateway (as in the SSI guide)
- Plain-code orchestrator (no framework) — small, readable, easy to judge
- `zod` for validating every agent's structured output
- Stage pipeline: each stage (analyze → design → review → revise → review → decide) is its own streaming request, so no request nears Vercel's 300 s limit; the browser carries validated state between stages
- Models: `claude-sonnet-5-5` (reasoning/writing), `claude-haiku` (extraction/research)

## Budget facts (verified)

- One $25 cap shared by both models **and by the judges' runs**, so the default demo must cost $0.
- Gateway headers on every response: `x-litellm-response-cost`, `x-litellm-key-spend`, `x-litellm-key-max-budget`, rate limit 60 RPM.
- Budget guard: live runs stop at `LIVE_SPEND_LIMIT_USD` (default $20); after that the app serves replays.
- Measured: probe agent ≈ $0.002 on Haiku, ≈ $0.045 on Sonnet. Full bid run ≈ $0.52–0.64 and 5.5–7 min; longest stage ≈ 160 s.
- Spend after M2: ≈ $4.4 of $25. From here, UI work uses recordings (free), not live runs.
- Sonnet on the gateway rejects forced `tool_choice`; the runtime's final turn offers only `submit_result` instead.

## Milestones

Each milestone: plan → build → verify (checklist) → commit → next.

### M0 — Foundation & first deploy ✅

- Scaffold Next.js + TS + Tailwind + ESLint; `.env.example`; server-only LLM client
- `/api/health` route that pings the gateway (no secrets in response)
- First commit, push to GitHub, import into Vercel, set env vars
- **Verify:** `npm run build` + lint clean; live URL loads in private window; `/api/health` returns ok in production

### M1 — Agent engine ✅

- Agent abstraction: role, model, system prompt, tools, output schema
- Tool-calling loop with step/turn limits and timeouts
- Typed event stream (`agent_start`, `thought`, `tool_call`, `tool_result`, `output`, `handoff`, `revision`, `done`, `error`)
- Tools: Wikipedia search/summary, cost calculator (effort × rate card), RFP section lookup
- Token/cost accounting per call
- **Verify:** script runs one agent with a real tool call against the gateway

### M2 — The BidRoom team, end to end ✅

- Requirements Analyst → compliance matrix
- Client Researcher → org profile + priorities (Wikipedia tools)
- Solution Architect → approach, stack, work breakdown
- Estimator → effort, team, timeline, cost (calculator tool)
- Red-Team Reviewer → scores vs. RFP evaluation criteria, sends sections back (1 revision round), lists human inputs needed
- Bid/No-Bid Advisor → verdict, win themes, risks
- Orchestrator runs analyst + researcher in parallel, then the rest
- 2–3 sample RFPs (fictional, realistic)
- **Verify:** all 3 samples complete with valid schemas; every stage < 300 s; cost per run measured; recordings saved
- Results: Harbor 77→83 pass · Meridian 68→74 · Crestline 68→82 pass; all bid-with-conditions

### M3 — Streaming API + design system + landing page ✅

- `POST /api/run` streams events; input validation, size limits, rate limit
- Design tokens, typography, components; landing page with one-line value prop and "Run a sample RFP"
- **Verify:** stream works on Vercel; Lighthouse/a11y pass; looks great on laptop + mobile
- Done: `POST /api/stage` (NDJSON, schema-validated state, server-enforced stage order, per-IP limits, cold-start budget check, sanitized errors); light editorial design system; landing page driven by real recorded data

### M4 — The live "war room" UI ✅

- Agent roster with live status; streaming activity timeline (tools, handoffs, red-team send-backs)
- Results workspace: compliance matrix, solution, estimate, red-team scorecard, bid/no-bid verdict
- **Verify:** a judge with zero instructions understands what's happening within 10 seconds
- Done: pure `reduceView` drives live and replay identically (tested on a real recording); replay plays a ~6 min run in ~1 min with holds on key moments; `/bid/[sample]` replays (static), `/bid/new` runs live; full live run verified in the browser (5m16s, $0.51)

### M5 — Resilience (judging runs for weeks; key has a $25 cap) ✅

- Recorded real runs for every sample → replay mode with identical UI if the gateway fails/budget is gone
- Cache sample results; per-IP rate limit; graceful error states
- **Verify:** with the key removed, the app still demos fully
- Done: verified with a blanked key: replays, landing and 404 work; health reports replay; /api/stage 503s; /bid/new shows a paused notice and disables the run. Known limitation: unknown sample URLs render the 404 page with HTTP 200 (dynamicParams is unavailable with Cache Components)

### M6 — Polish ✅

- Export proposal pack (Markdown / print-to-PDF), paste-your-own-RFP flow, empty/loading states, micro-interactions
- **Verify:** full click-through review as a judge
- Done: Markdown bid-pack export (tested on a recording), brand favicon, real run duration shown on finished runs

### M7 — Ship

- README (problem, value, architecture diagram, agent collaboration, run locally, safety)
- Secret scan of full git history; private-window test; final summary (≤600 chars)
- Submit at ssi-ai-hackathon.vercel.app/submit; resubmit if improved
