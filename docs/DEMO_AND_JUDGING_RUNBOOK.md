Status: Canonical
Last updated: 2026-05-24
Owner/context: GreenRoute judged demo operating runbook
Read this if: You are about to demo GreenRoute, validate judging readiness, or need the safe fallback posture.

# Demo And Judging Runbook

## Demo goal

Show GreenRoute as a task-oriented travel agent for the Seattle ↔ Vancouver corridor using the judged architecture: hosted web UI, Cloud Run glue, Google Cloud Agent Builder, and Elastic MCP.

## Mandatory judged path

The primary flow to show judges:

1. Open the hosted app and frame it as a travel agent for World Cup mobility decisions.
2. Use the flagship prompt for Seattle ↔ Vancouver.
3. Show that the answer includes route comparison, itinerary, sources, and labeled assumptions if any exist.
4. Call out that Agent Builder owns orchestration and Elastic MCP provides retrieval.
5. Submit the accessibility replan follow-up.
6. Show what changed and confirm that source context remains visible.

Recommended flagship prompt:

```txt
I'm going to watch a World Cup match in Seattle, then another in Vancouver. I prefer lower-carbon travel, medium budget, and I don't want to rent a car. Build me a practical itinerary.
```

Recommended replan:

```txt
Actually, I'm traveling with my dad and he can only walk 10 minutes at a time. Replan this and tell me what changed.
```

## Expected live dependencies

The judged live path expects:

- Hosted web UI reachable from the public internet
- Cloud Run glue service available
- Google Cloud Agent Builder configured and reachable
- Elastic MCP reachable and returning source-backed results
- Secret Manager-backed credentials available to the deployment

## Fail-safe fallback posture

Fallback is allowed only if it is clearly labeled and only to preserve demo continuity.

Fallback rules:

- Do not pretend fallback output is the normal judged path.
- Keep the UI running and visibly label fallback mode.
- State which dependency is unavailable.
- Do not claim source-backed live retrieval if the answer is using synthetic or cached behavior.

## Optional polish

Optional additions are acceptable after the judged path succeeds:

- A short architecture diagram or status view
- A second, non-flagship corridor with limited-coverage labeling
- A compact explanation of carbon-comparison methodology

## Forbidden or demo-risk behaviors

- Do not open with “all 16 cities are fully supported” unless that is currently proven.
- Do not describe custom in-app Gemini orchestration as the final judged architecture.
- Do not show synthetic route output without labeling it.
- Do not present GreenRoute as a booking workflow or legal-border advisor.
- Do not improvise unsupported claims about schedules, border rules, or accessibility.

## Pre-demo verification checklist

- `greenroute/README.md` matches the canonical docs in this folder.
- The flagship Seattle ↔ Vancouver prompt is still the primary sample.
- Agent Builder is the primary orchestration path for the deployed demo.
- Elastic MCP is the retrieval path used for the judged flow.
- The UI shows sources separately from assumptions or curated notes.
- Fallback labels appear only when fallback is actually active.
- Any status endpoint or internal check confirms the live path before judges see it.
- The replan flow explains what changed rather than regenerating an unrelated answer.

## What cannot be shown if still synthetic or unverified

Do not present these as judged proof if they remain unverified:

- Broad all-city support claims
- Live authoritative travel timing or availability
- Legal or immigration guidance beyond clearly attributed reminders
- Accessibility guarantees inferred from heuristics alone
- Any route recommendation that lacks provenance for the flagship corridor

## Demo narration anchors

Keep the spoken explanation simple:

- GreenRoute helps a fan search, compare, plan, and replan a World Cup trip.
- Seattle ↔ Vancouver is the flagship corridor because it is cross-border and eco-relevant.
- The judged stack is Agent Builder plus Elastic MCP, with Cloud Run and Secret Manager supporting it.
- The UI shows what is source-backed and what remains an assumption.
