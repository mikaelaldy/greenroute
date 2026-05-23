Status: Canonical
Last updated: 2026-05-24
Owner/context: GreenRoute repo reset for Google Cloud Rapid Agent Hackathon, Elastic partner track
Read this if: You need the current target architecture, compliance posture, and what parts of the existing app are only prototype references.

# Architecture Plan

## Mission

GreenRoute is being rebuilt as a task-oriented travel agent for 2026 World Cup fans, optimized for the Google Cloud Rapid Agent Hackathon with the Elastic partner track. The primary judged story is Seattle ↔ Vancouver, with broader corridor support treated as secondary until sourced and tested.

## Non-negotiable direction

- Chosen track: Elastic
- Compliance target: strict
- Rebuild posture: full rebuild of the core architecture
- Current app status: keep useful UI and response-shape patterns as prototype references only
- Primary judging corridor: Seattle ↔ Vancouver

GreenRoute is not currently hackathon-compliant just because the repo already contains Gemini and Elastic custom code. The judged architecture must visibly route through Google Cloud Agent Builder and the Elastic MCP server.

## Current state vs target state

| Area | Current state | Target state |
|------|---------------|--------------|
| Agent orchestration | App-owned Gemini orchestration in Next.js code | Google Cloud Agent Builder is the judged orchestration layer |
| Retrieval | Direct Elastic client code in app | Elastic MCP server is the visible retrieval/tool bridge for the judged path |
| UI | Useful prototype for planner interactions | Hosted web UI kept and reshaped into a task-oriented travel agent experience |
| Backend glue | Next.js API routes with custom planner logic | Thin Cloud Run glue for auth, request shaping, status, and safe fallbacks |
| Secrets | Local env-driven prototype setup | Secret Manager-backed deployment for judged services |
| Data | Generated and curated prototype corpus | Source-governed corpus with provenance and clear labeling |
| Coverage | Broad host-city language in docs | Seattle ↔ Vancouver first, broader coverage only when sourced and verified |

## Target architecture

```txt
Hosted web UI
  ->
Cloud Run glue service
  ->
Google Cloud Agent Builder
  ->
Elastic MCP server
  ->
Elastic index of sourced travel documents

Secret Manager supports Cloud Run and Agent Builder configuration.
```

## What to keep

- The existing frontend shell, especially the planner interaction model and presentation components, where they help show search, compare, plan, and replan.
- The existing response contract patterns if they remain useful for the final structured agent response.
- The Seattle/Vancouver prototype assets, sample prompts, and UI affordances that help the judged flow.

## What to replace

- Replace app-owned Gemini orchestration as the primary runtime path with Google Cloud Agent Builder.
- Replace direct in-app Elastic retrieval as the judged integration path with Elastic MCP.
- Replace vague “all cities supported” claims with corridor-specific, provenance-backed coverage claims.
- Replace prototype-era data assumptions with the policy in `docs/DATA_TRUTH_POLICY.md`.

## What to remove or demote

- Remove any canonical claim that the current codebase is already hackathon-compliant.
- Remove mock-first and all-16-cities-first sequencing from active implementation guidance.
- Demote the `greenroute_project_docs` tree to archive/reference status only.
- Do not treat synthetic or heuristic route data as authoritative trip-planning truth.

## System responsibilities

### Hosted web UI

- Capture user intent as a travel task, not generic chat.
- Render structured route comparison, itinerary, sources, assumptions, and fallback labels.
- Make provenance visible enough that judges can see what is source-backed.

### Cloud Run glue

- Broker requests between the UI and Agent Builder.
- Enforce a consistent response contract.
- Surface status and fallback metadata without exposing secrets.
- Handle controlled fallback behavior for demo continuity.

### Google Cloud Agent Builder

- Own judged agent orchestration.
- Interpret the user task, invoke approved tools, and assemble the final answer.
- Demonstrate the Google Cloud requirement in a way judges can clearly inspect.

### Elastic MCP server

- Provide the retrieval interface the judged agent uses.
- Return source-backed documents with enough metadata for provenance and UI display.
- Make partner-track usage visible and explainable.

### Secret Manager

- Store production secrets for Agent Builder, Cloud Run, and Elastic configuration.
- Reduce ad hoc secret handling in the app repo and deployment setup.

## Product framing

GreenRoute should be described as a task-oriented travel agent that helps a fan search, compare, plan, and replan for a World Cup journey. It should not be framed as a generic chat app, a booking engine, or a legal advisor.

## Recovery notes

If you are resuming the project after a reset:

1. Read this file first.
2. Read `docs/COMPLIANCE_BRIEF.md` for the hackathon implications.
3. Read `docs/IMPLEMENTATION_ROADMAP.md` before touching feature work.
4. Treat the current code as a prototype snapshot unless a later doc says a specific part is now canonical.
