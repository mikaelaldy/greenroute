Status: Canonical
Last updated: 2026-05-24
Owner/context: GreenRoute source and claims policy for judged outputs
Read this if: You need to know what GreenRoute may present as fact, what must be labeled, and how unsupported corridors should be handled.

# Data Truth Policy

## Purpose

GreenRoute must separate source-backed travel guidance from internal planning heuristics. This policy defines the labels, provenance rules, and claim boundaries for the app and the demo.

## Claim classes

### Sourced fact

A sourced fact is a statement directly supported by an allowed source with enough provenance to inspect it later.

Examples:

- A stadium transit access instruction taken from an official venue or transit source
- A border-document reminder drawn from a government source
- A station accessibility feature documented by the operating transit authority

Requirements:

- Source title or source name
- Source URL or stable identifier
- Retrieval date or document freshness field when available
- Enough snippet/context to explain why it was used

### Curated note

A curated note is a GreenRoute-authored synthesis, normalization, or operator note based on one or more sources, but not itself an external authoritative statement.

Examples:

- A short corridor summary that combines several official documents
- A demo note explaining why Seattle ↔ Vancouver is a lower-carbon showcase
- A human-maintained summary of route tradeoffs derived from multiple sources

Requirements:

- Must be labeled as curated
- Should cite the upstream sources that informed it when possible
- Must not be presented as equivalent to an official source

### Assumption

An assumption is an inference, heuristic, or placeholder used to keep planning moving when a direct source does not exist or was not retrieved.

Examples:

- Estimated transfer buffer time
- Heuristic route complexity labels
- Synthetic timing or cost estimates used for demo continuity

Requirements:

- Must be labeled as an assumption
- Must not be mixed into sourced facts without distinction
- Should be minimized in the judged path, especially for the flagship corridor

## Provenance requirements

Every answer used in the judged flow should preserve enough metadata for the UI to show:

- where a sourced statement came from
- whether a supporting item is sourced, curated, or assumed
- why the source was relevant
- whether the answer depended on a fallback or synthetic step

At minimum, retrieved documents should carry:

- title
- source name
- source URL or durable identifier
- category
- freshness or retrieval timestamp when available
- snippet or summary used in the answer

## Allowed data sources

Preferred source classes:

- Official transit authority materials
- Official stadium or venue access information
- Government border, customs, immigration, or travel-advisory pages
- Official city or event transportation guidance
- Clearly attributable sustainability or carbon-methodology references

Conditionally allowed:

- Trusted tourism or mobility guidance with clear attribution
- Curated internal notes that remain visibly labeled

Not allowed as authoritative truth:

- Unlabeled synthetic route generation
- Unsupported model guesses about schedules, rules, or venue operations
- Ambiguous summaries with no retained provenance

## Unsupported corridors

If a corridor is not sufficiently sourced:

- Do not market it as fully supported
- Either label it as limited coverage or decline to provide authoritative guidance
- Preserve the flagship Seattle ↔ Vancouver judged path rather than stretching into weak coverage
- If a synthetic comparison is shown, say it is illustrative and not fully source-backed

## Synthetic and heuristic route data

Synthetic or heuristic route data may be used only when clearly labeled for prototype or fallback behavior. It must never be confused with live authoritative planning data.

This includes:

- generated route options
- estimated prices or durations without direct sourcing
- inferred accessibility suitability

## Boundaries of responsibility

GreenRoute is not:

- a booking engine
- a legal advisor
- an immigration or border-compliance authority
- a real-time operations dashboard

GreenRoute may help users understand travel tradeoffs and planning context, but it must tell the truth about what is source-backed and what is not.

## Flagship corridor policy

Seattle ↔ Vancouver is the standard GreenRoute should satisfy first:

- source-backed retrieval
- provenance visible in the UI
- limited assumptions
- repeatable demo flow

Broader corridor claims come later and only when held to the same policy.
