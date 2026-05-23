import { PlanMeta, ReplanContext, TripPlan } from "./types";
import { generateMockPlan, PlanConstraints } from "./mockProvider";
import { geminiGeneratePlan, validatePlan } from "./geminiAgent";
import { setElasticSearchFn } from "./tools";
import {
  isElasticConfigured,
  searchTravelDocsFromElastic,
} from "@/lib/elastic/elasticClient";

// Response wrapper — adds metadata without changing TripPlan shape
export interface PlanResponse {
  plan: TripPlan;
  meta: PlanMeta;
}

function extractRouteFromPrompt(prompt: string): {
  origin?: string;
  destination?: string;
} {
  const lowerPrompt = prompt.toLowerCase();

  if (lowerPrompt.includes("vancouver") && lowerPrompt.includes("seattle")) {
    return lowerPrompt.indexOf("vancouver") < lowerPrompt.indexOf("seattle")
      ? { origin: "Vancouver", destination: "Seattle" }
      : { origin: "Seattle", destination: "Vancouver" };
  }
  if (lowerPrompt.includes("toronto")) {
    return { origin: "Seattle", destination: "Toronto" };
  }
  if (lowerPrompt.includes("los angeles") || lowerPrompt.includes("la")) {
    return { origin: "Seattle", destination: "Los Angeles" };
  }
  if (lowerPrompt.includes("mexico city")) {
    return { origin: "San Francisco Bay Area", destination: "Mexico City" };
  }

  return {};
}

/**
 * Extract origin/destination and constraints from a natural-language prompt.
 * Moved verbatim from route.ts lines 23-61 so it can be reused by both
 * the mock path and as a fallback parser.
 */
export function parsePromptForMock(
  prompt: string,
  clientConstraints: Partial<PlanConstraints> = {},
  context: ReplanContext = {}
): { origin: string; destination: string; constraints: PlanConstraints } {
  const currentRoute = extractRouteFromPrompt(prompt);
  const previousRoute = context.previousPrompt
    ? extractRouteFromPrompt(context.previousPrompt)
    : {};
  const origin = currentRoute.origin || previousRoute.origin || "Seattle";
  const destination =
    currentRoute.destination || previousRoute.destination || "Vancouver";
  const constraints: PlanConstraints = {
    maxWalkingMinutes: 30,
    avoidCarRental: false,
    avoidFlights: false,
    ...clientConstraints,
  };

  const lowerPrompt = prompt.toLowerCase();

  // Determine constraints from prompt text
  if (
    lowerPrompt.includes("walk 10") ||
    lowerPrompt.includes("walk ten") ||
    lowerPrompt.includes("dad") ||
    lowerPrompt.includes("walking limit")
  ) {
    constraints.maxWalkingMinutes = 10;
  }
  if (
    lowerPrompt.includes("no car") ||
    lowerPrompt.includes("avoid car") ||
    lowerPrompt.includes("rent a car")
  ) {
    constraints.avoidCarRental = true;
  }
  if (
    lowerPrompt.includes("no flight") ||
    lowerPrompt.includes("avoid flight") ||
    lowerPrompt.includes("no plane")
  ) {
    constraints.avoidFlights = true;
  }
  if (
    lowerPrompt.includes("low carbon") ||
    lowerPrompt.includes("eco") ||
    lowerPrompt.includes("green")
  ) {
    constraints.ecoPriority = "high";
  }
  if (lowerPrompt.includes("budget") || lowerPrompt.includes("cheap")) {
    constraints.budget = "low";
  }

  return { origin, destination, constraints };
}

/**
 * Main entry point for generating a travel plan.
 * Currently mock-only. Phase 2 adds the Gemini agent path.
 */
export async function generatePlan(
  prompt: string,
  clientConstraints: Partial<PlanConstraints> = {},
  context: ReplanContext = {}
): Promise<PlanResponse> {
  const start = Date.now();

  const { origin, destination, constraints } = parsePromptForMock(
    prompt,
    clientConstraints,
    context
  );
  const mockPlan = () => generateMockPlan(origin, destination, constraints);

  if (process.env.USE_MOCK_AGENT === "true") {
    const plan = mockPlan();

    return {
      plan,
      meta: {
        provider: "mock",
        retrievalProvider: "none",
        fallbackUsed: false,
        sourcesFound: plan.sources.length,
        elapsedMs: Date.now() - start,
      },
    };
  }

  try {
    if (isElasticConfigured()) {
      setElasticSearchFn(searchTravelDocsFromElastic);
    }

    const contextPrompt = context.previousPlan
      ? `${prompt}\n\nPrevious trip context JSON: ${JSON.stringify({
          previousPrompt: context.previousPrompt,
          previousPlan: context.previousPlan,
          revision: context.revision,
        })}`
      : prompt;
    const plan = validatePlan(await geminiGeneratePlan(contextPrompt, constraints));

    return {
      plan,
      meta: {
        provider: "gemini",
        model: "gemini-2.5-flash",
        retrievalProvider: isElasticConfigured() ? "elastic" : "none",
        fallbackUsed: false,
        sourcesFound: plan.sources.length,
        elapsedMs: Date.now() - start,
      },
    };
  } catch (error) {
    console.warn("[GreenRoute] Gemini provider failed; using mock fallback:", error);
  }

  const plan = mockPlan();

  return {
    plan,
    meta: {
      provider: "mock",
      retrievalProvider: isElasticConfigured() ? "elastic" : "none",
      fallbackUsed: true,
      sourcesFound: plan.sources.length,
      elapsedMs: Date.now() - start,
    },
  };
}
