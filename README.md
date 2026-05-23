# GreenRoute

GreenRoute is an eco-focused World Cup travel planner for comparing routes, estimating carbon impact, and building match-day itineraries across host cities.

## What It Does

- Compares travel options across train, bus, flight, and mixed-mode routes
- Builds match-day itineraries with transit timing and route assumptions
- Grounds source references in travel docs, stadium details, and accessibility guidance
- Supports follow-up replans with revision history and preserved context
- Falls back to the mock planner whenever the Gemini agent or retrieval layer is unavailable

## Backend

The planning API now uses a layered backend:

- Gemini function-calling agent for the primary plan generation path
- Optional Elasticsearch retrieval for travel document lookup
- Shared validation for the final `TripPlan` response shape
- Mock planner fallback at every layer when the agent or retrieval path fails

Replans preserve the previous trip context and show:

- `Replanned from previous itinerary`
- a compact revision history
- source grouping for `New in this replan` and `Used before`

## Setup

1. Install dependencies with `pnpm install`
2. Copy `.env.example` to `.env`
3. Add the required environment variables:

```bash
GEMINI_API_KEY=
ELASTIC_API_KEY=
ELASTIC_ENDPOINT=
ELASTIC_INDEX=greenroute_travel_docs
NEXT_PUBLIC_APP_URL=
USE_MOCK_AGENT=true
```

`USE_MOCK_AGENT=true` keeps the app on the reliable mock path. Set it to `false` to use Gemini when your API key is ready.

## Development

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Validation

```bash
pnpm lint
pnpm build
```

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- Lucide React
- Zod
- Google Gemini
- Elasticsearch

