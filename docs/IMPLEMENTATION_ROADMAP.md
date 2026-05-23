Status: Canonical
Last updated: 2026-05-24
Owner/context: GreenRoute build order after documentation reset
Read this if: You need the current sequence of work and need to know what must be finished before feature development resumes.

# Implementation Roadmap

Do not start feature work until the docs, data-truth baseline, and compliance baseline in this folder are in place and aligned.

## Build strategy

The project is being rebuilt around the judged architecture, not around the existing mock planner. The current app is a prototype asset for UI/reference reuse, not the build-order anchor.

## Phase 0 — Documentation reset

Goal: establish one canonical source of truth in `greenroute/docs`.

- Replace the active architecture, compliance, roadmap, data-truth, and demo guidance with the docs in this folder.
- Rewrite `greenroute/README.md` as the recovery entrypoint.
- Mark `greenroute_project_docs` as superseded archive/reference material.

Exit criteria:

- A fresh session can recover the target track, architecture, compliance posture, and judged corridor by reading only the canonical docs and README.

## Phase 1 — Corpus and provenance baseline

Goal: define what GreenRoute is allowed to claim and what evidence is required.

- Inventory the existing generated and curated corpus.
- Classify each artifact as sourced fact, curated note, assumption seed, or discard candidate.
- Define the minimum source set for Seattle ↔ Vancouver, including transit, stadium access, cross-border, accessibility, and carbon-methodology references.
- Store provenance metadata needed by the response contract and UI.

Exit criteria:

- Seattle ↔ Vancouver has a credible source-backed corpus.
- Unsupported corridors are explicitly labeled as limited or unavailable.

## Phase 2 — Elastic MCP integration

Goal: make Elastic MCP the canonical retrieval path for judged usage.

- Stand up or configure the Elastic MCP server for GreenRoute retrieval.
- Align the source schema and provenance fields with the data-truth policy.
- Validate that Seattle ↔ Vancouver queries return explainable, attributable results.
- Preserve direct Elastic client code only if needed temporarily for migration or local tooling, not as the final judged story.

Exit criteria:

- Retrieval for the flagship corridor works through Elastic MCP and returns usable provenance.

## Phase 3 — Google Cloud Agent Builder integration

Goal: shift primary orchestration into Agent Builder.

- Define the GreenRoute agent instructions around search, compare, plan, and replan.
- Connect Agent Builder to Elastic MCP and the approved tool surface.
- Keep Cloud Run glue thin: auth, request shaping, response normalization, status, and controlled fallback.
- Validate that the agent can complete the flagship corridor task and a constrained replan.

Exit criteria:

- The judged path uses Agent Builder plus Elastic MCP end to end.

## Phase 4 — Response contract and fallback labeling

Goal: make the output safe, explainable, and demo-ready.

- Lock the structured response contract for recommendation, routes, itinerary, sources, assumptions, and backup/fallback information.
- Ensure sourced facts, curated notes, and assumptions are visibly distinct.
- Add fallback metadata so the UI can say when the demo is using a degraded path.
- Reject any answer shape that makes synthetic planning data look authoritative.

Exit criteria:

- Judges can tell what is sourced, what is inferred, and whether fallback occurred.

## Phase 5 — UI integration

Goal: reshape the existing app into the judged travel-agent interface.

- Reuse the prototype UI where it helps the task-oriented travel experience.
- Remove generic-chat framing in copy and interaction design.
- Make the flagship corridor sample prompt and replan flow fast to demo.
- Surface source provenance, assumption labels, and fallback labels clearly.

Exit criteria:

- The hosted app demonstrates search, compare, plan, and replan for Seattle ↔ Vancouver cleanly.

## Phase 6 — Demo hardening

Goal: reduce live-demo failure risk.

- Script the judged flow around the flagship corridor.
- Add a pre-demo status check for the live dependency path.
- Prepare a labeled fallback posture that can still demonstrate the UI and contract without misrepresenting live retrieval quality.
- Record what cannot be shown if it remains synthetic or unverified.

Exit criteria:

- The runbook can be executed twice in a row without improvising architecture claims.

## Phase 7 — Submission packaging

Goal: package the work for judging.

- Finalize hosted URL, repo URL, and demo video.
- Align README, runbook, and demo narration.
- Package proof points for Agent Builder, Elastic MCP, provenance, and fallback labeling.
- Verify that the submission language matches the strict compliance posture.

Exit criteria:

- Submission materials describe the same architecture and truth policy as the canonical docs.

## Sequencing notes

- Seattle ↔ Vancouver is the primary corridor until other routes are sourced and tested.
- Broader 16-city support is secondary and should only be claimed corridor by corridor as evidence improves.
- Mock-first and all-16-cities-first are no longer the governing strategy.
