# GreenRoute

GreenRoute is being reshaped into a task-oriented travel agent for 2026 World Cup fans. The target judged build is for the Google Cloud Rapid Agent Hackathon, Elastic partner track, with Seattle ↔ Vancouver as the flagship corridor.

## Start Here After A Reset

Read these in order:

1. `docs/ARCHITECTURE_PLAN.md`
2. `docs/COMPLIANCE_BRIEF.md`
3. `docs/IMPLEMENTATION_ROADMAP.md`
4. `docs/DEMO_AND_JUDGING_RUNBOOK.md`

These files are the canonical recovery set.

## Current reality

- Target track: Elastic
- Compliance posture: strict
- Canonical target stack: hosted web UI + Cloud Run glue + Google Cloud Agent Builder + Elastic MCP + Secret Manager
- Current codebase status: prototype

The existing Next.js app, Gemini orchestration, direct Elastic code, and generated corpus are useful reference material, especially for UI reuse and response-shape ideas. They are not the final judged architecture by themselves.

## What GreenRoute is

GreenRoute should present as a travel agent that helps a fan:

- search trusted travel context
- compare route tradeoffs
- build a match-day itinerary
- replan when constraints change

It is not a booking engine, not a legal advisor, and not a generic chat app.

## Where implementation should start

Start with the canonical docs, then the Seattle ↔ Vancouver source/provenance baseline, then the judged integrations:

1. Documentation and compliance baseline
2. Corpus and provenance setup
3. Elastic MCP integration
4. Google Cloud Agent Builder integration
5. Response contract and UI integration

Do not resume feature work from the old mock-first or all-16-cities-first planning docs.

## Prototype dev commands

Until the rebuild is complete, the current app can still be inspected locally with:

```bash
pnpm install
pnpm dev
```

Validation for the current prototype:

```bash
pnpm lint
pnpm build
```
