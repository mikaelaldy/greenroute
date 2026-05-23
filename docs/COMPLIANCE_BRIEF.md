Status: Canonical
Last updated: 2026-05-24
Owner/context: GreenRoute hackathon compliance baseline for session recovery
Read this if: You need the short version of what judges require and what GreenRoute must visibly demonstrate for Elastic-track compliance.

# Compliance Brief

## Position

- Event: Google Cloud Rapid Agent Hackathon
- Chosen partner track: Elastic
- Compliance posture: strict
- Judging priority: show the required architecture clearly, then show the product value clearly

## Required submission components

GreenRoute must be packaged with:

- A public source repository
- A hosted, working demo
- A demo video
- A Devpost-style submission describing the architecture and partner-track usage
- Enough visible evidence that the app is an agentic system rather than a static UI or thin prompt wrapper

## Equal-weight judging criteria

Treat these as equal-weight until official rules say otherwise:

- Product usefulness and clarity
- Technical implementation quality
- Agent behavior and task completion quality
- Partner-track integration quality
- Demo reliability and submission quality

## Architecture implications

To stay compliant with the intended judged story:

- Google Cloud Agent Builder must be visible in the architecture, not hidden behind a claim that custom Gemini code is “close enough.”
- Elastic MCP must be visible in the judged path, not only direct Elasticsearch usage from app code.
- The web UI may stay custom, but it should be a client to the judged agent stack rather than the place where final orchestration logic lives.
- Cloud Run glue is allowed as supporting infrastructure when it does not obscure the required services.
- Secret Manager should hold deployment secrets instead of relying on an ad hoc local-only posture.

## Allowed and forbidden implications

Allowed:

- Reusing parts of the existing Next.js UI
- Using the current corpus as a prototype seed while it is being revalidated
- Using labeled fallback behavior when live dependencies fail

Forbidden or risky:

- Claiming compliance because the repo already calls Gemini and Elastic directly
- Treating synthetic route generation as authoritative route planning
- Leading the pitch with unsupported “all 16 cities are fully covered” claims
- Presenting GreenRoute as a booking engine, immigration advisor, or generic chatbot

## How GreenRoute will demonstrate Elastic-track compliance

GreenRoute should show:

- A task-oriented travel request entering the hosted UI
- The request passing through the judged agent stack
- Google Cloud Agent Builder owning orchestration
- Elastic MCP serving retrieval/context access
- Source-backed results rendered in the UI with clear labels
- Assumptions and fallback labels separated from sourced facts

## Proof points judges should be able to see

- The README and architecture docs explicitly name Agent Builder and Elastic MCP
- The live demo centers on Seattle ↔ Vancouver, not broad unsupported claims
- The planner UI shows retrieved sources and why they matter
- The response distinguishes sourced facts, curated notes, and assumptions
- Fallback mode is visibly labeled if live services are unavailable
- Demo narration can point to Cloud Run glue and Secret Manager as supporting infrastructure

## What GreenRoute must not claim yet

- It is not currently compliant merely because the prototype includes Gemini and Elastic code
- It does not have proven full-coverage support for all host-city corridors
- Its current generated or curated corpus is not automatically final truth

## Recovery notes

If a future session is unsure whether a shortcut is acceptable, default to the stricter interpretation: the judged path should visibly use Agent Builder and Elastic MCP, and unsupported claims should be removed rather than softened.
