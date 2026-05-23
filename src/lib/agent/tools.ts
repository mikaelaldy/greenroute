import { SourceSnippet, RouteOption, ItineraryStep } from "./types";
import { calculateDistanceKm, CARBON_FACTORS } from "./mockProvider";
import { hostCities } from "../data/hostCities";

// ── Tool Input/Output Types (from AGENTS.md) ──────────────────────────

export interface SearchTravelDocsInput {
  query: string;
  city?: string;
  category?:
    | "stadium"
    | "transit"
    | "sustainability"
    | "border"
    | "accessibility"
    | "fan_info";
  topK?: number;
}

export interface SearchTravelDocsOutput {
  results: SourceSnippet[];
}

export interface CompareRoutesInput {
  origin: string;
  destination: string;
  constraints: {
    avoidFlights?: boolean;
    avoidCarRental?: boolean;
    maxWalkingMinutes?: number;
    budget?: "low" | "medium" | "high";
    ecoPriority?: "low" | "medium" | "high";
  };
}

export interface CompareRoutesOutput {
  routes: RouteOption[];
}

export interface EstimateCarbonInput {
  distanceKm: number;
  mode:
    | "walk"
    | "public_transit"
    | "bus"
    | "train"
    | "car"
    | "flight"
    | "rideshare";
  passengers?: number;
}

export interface EstimateCarbonOutput {
  estimatedKgCo2e: number;
  method: string;
  disclaimer: string;
}

export interface BuildItineraryInput {
  route: RouteOption;
  matchTime?: string;
  constraints: {
    arrivalBufferMinutes?: number;
    maxWalkingMinutes?: number;
    accessibilityNeeds?: string[];
  };
  sourceContext: SourceSnippet[];
}

export interface BuildItineraryOutput {
  itinerary: ItineraryStep[];
  backupPlan: string;
  assumptions: string[];
}

// ── Retrieval function reference (wired in Phase 3) ────────────────────

// Starts as a stub returning []. Phase 3 replaces with elastic import.
let elasticSearchFn: (
  params: SearchTravelDocsInput
) => Promise<SourceSnippet[]> = async () => [];

/**
 * Allow the elastic client to inject its search function at runtime.
 * Called from provider.ts after importing the elastic module.
 */
export function setElasticSearchFn(
  fn: (params: SearchTravelDocsInput) => Promise<SourceSnippet[]>
) {
  elasticSearchFn = fn;
}

// ── Tool Implementations ───────────────────────────────────────────────

export async function searchTravelDocs(
  input: SearchTravelDocsInput
): Promise<SearchTravelDocsOutput> {
  const results = await elasticSearchFn(input);
  return { results };
}

export function compareRoutes(input: CompareRoutesInput): CompareRoutesOutput {
  const originCity = hostCities.find(
    (c) =>
      c.name.toLowerCase() === input.origin.toLowerCase() ||
      c.id === input.origin.toLowerCase()
  );
  const destCity = hostCities.find(
    (c) =>
      c.name.toLowerCase() === input.destination.toLowerCase() ||
      c.id === input.destination.toLowerCase()
  );

  if (!originCity || !destCity) {
    // Return a single fallback route if cities not found
    return {
      routes: [
        {
          id: "route-balanced",
          label: "balanced",
          title: `${input.origin} to ${input.destination}`,
          modeSequence: ["Mixed transit"],
          estimatedDuration: "Unknown",
          estimatedCost: "Varies",
          estimatedCarbonKg: 0,
          complexity: "medium",
          pros: ["Flexible routing"],
          cons: ["Limited data available for this city pair"],
        },
      ],
    };
  }

  const distance = calculateDistanceKm(
    originCity.coords.lat,
    originCity.coords.lng,
    destCity.coords.lat,
    destCity.coords.lng
  );

  const isCrossBorder = originCity.country !== destCity.country;
  const { avoidFlights, avoidCarRental } = input.constraints;

  const routes: RouteOption[] = [];

  if (distance === 0) {
    // Same city
    routes.push(
      {
        id: "route-balanced",
        label: "balanced",
        title: "Public Transit + Walk",
        modeSequence: ["Public Transit", "Walk"],
        estimatedDuration: "35 mins",
        estimatedCost: "$3 - $6",
        estimatedCarbonKg: Math.round(5 * CARBON_FACTORS.public_transit),
        complexity: "low",
        pros: ["Direct route to stadium gate", "Avoids match-day gridlock"],
        cons: ["Requires brief outdoor walk"],
      },
      {
        id: "route-eco",
        label: "lowest_carbon",
        title: "Metro Rail + Walk",
        modeSequence: ["Metro Rail", "Walk"],
        estimatedDuration: "40 mins",
        estimatedCost: "$2.50",
        estimatedCarbonKg: Math.round(5 * CARBON_FACTORS.public_transit),
        complexity: "low",
        pros: ["Zero tailpipe emissions", "Most affordable option"],
        cons: ["Slightly longer walk than shuttle"],
      },
      {
        id: "route-fast",
        label: "fastest",
        title: "Rideshare",
        modeSequence: ["Rideshare"],
        estimatedDuration: "20 mins",
        estimatedCost: "$25 - $40",
        estimatedCarbonKg: Math.round(5 * CARBON_FACTORS.rideshare),
        complexity: "low",
        pros: ["Point-to-point dropoff", "Climate-controlled comfort"],
        cons: ["Subject to severe stadium road closures"],
      }
    );
  } else if (distance < 350) {
    // Regional
    routes.push(
      {
        id: "route-balanced",
        label: "balanced",
        title: `Train (${originCity.name} → ${destCity.name})`,
        modeSequence: ["Amtrak Cascades Train", "Stadium Transit"],
        estimatedDuration: "4h 30m",
        estimatedCost: "$45 - $80",
        estimatedCarbonKg: Math.round(
          distance * CARBON_FACTORS.train + 10 * CARBON_FACTORS.public_transit
        ),
        complexity: isCrossBorder ? "medium" : "low",
        pros: [
          "Comfortable seats with Wi-Fi",
          "Skip border queues on train",
          "Beautiful scenic route",
        ],
        cons: ["Fixed daily departure schedules"],
      },
      {
        id: "route-eco",
        label: "lowest_carbon",
        title: `Intercity Bus (${originCity.name} → ${destCity.name})`,
        modeSequence: ["BoltBus / FlixBus", "Metro Link"],
        estimatedDuration: "5h 15m",
        estimatedCost: "$25 - $45",
        estimatedCarbonKg: Math.round(
          distance * CARBON_FACTORS.bus + 10 * CARBON_FACTORS.public_transit
        ),
        complexity: isCrossBorder ? "medium" : "low",
        pros: [
          "Lowest carbon footprint for this distance",
          "Highly cost-effective",
        ],
        cons: [
          "Susceptible to highway traffic delays",
          "Longer border waits",
        ],
      },
      {
        id: "route-fast",
        label: "fastest",
        title: avoidCarRental
          ? `Rideshare (${originCity.name} → ${destCity.name})`
          : `Rental Car (${originCity.name} → ${destCity.name})`,
        modeSequence: avoidCarRental
          ? ["Rideshare", "Transit"]
          : ["Rental Car (Solo)", "Stadium Shuttle"],
        estimatedDuration: "3h 45m",
        estimatedCost: avoidCarRental ? "$120 - $180" : "$90 - $150",
        estimatedCarbonKg: Math.round(
          distance *
            (avoidCarRental ? CARBON_FACTORS.rideshare : CARBON_FACTORS.car)
        ),
        complexity: isCrossBorder ? "high" : "medium",
        pros: ["Travel on your own schedule", "No transfers required"],
        cons: [
          "High carbon impact",
          "Challenging stadium match-day parking",
          ...(isCrossBorder ? ["Border wait queue"] : []),
        ],
      }
    );
  } else {
    // Long distance
    routes.push(
      {
        id: "route-balanced",
        label: "balanced",
        title: avoidFlights
          ? `Train (${originCity.name} → ${destCity.name})`
          : `Flight (${originCity.name} → ${destCity.name})`,
        modeSequence: avoidFlights
          ? ["Amtrak Coast Starlight Train", "Transit"]
          : ["Commercial Flight", "Metro Rail Link"],
        estimatedDuration: avoidFlights ? "28 hours" : "4h 15m",
        estimatedCost: avoidFlights ? "$180 - $290" : "$120 - $220",
        estimatedCarbonKg: avoidFlights
          ? Math.round(distance * CARBON_FACTORS.train)
          : Math.round(
              distance * CARBON_FACTORS.flight +
                15 * CARBON_FACTORS.public_transit
            ),
        complexity: "medium",
        pros: avoidFlights
          ? ["Relaxing sleeper cabins available", "No flight queues"]
          : [
              "Quickest link between far cities",
              "Good airport-to-stadium transit links",
            ],
        cons: avoidFlights
          ? ["Requires an overnight journey"]
          : [
              "Extremely high carbon output",
              "Airport security buffers needed",
            ],
      },
      {
        id: "route-eco",
        label: "lowest_carbon",
        title: `Intercity Bus (${originCity.name} → ${destCity.name})`,
        modeSequence: ["Express Intercity Bus", "Local Bus"],
        estimatedDuration: "34 hours",
        estimatedCost: "$80 - $130",
        estimatedCarbonKg: Math.round(distance * CARBON_FACTORS.bus),
        complexity: "medium",
        pros: [
          "Zero flying emissions",
          "Lowest cost option for long-range",
        ],
        cons: ["Very long travel time", "Multiple bus stops and transfers"],
      },
      {
        id: "route-fast",
        label: "fastest",
        title: `Flight + Rideshare (${originCity.name} → ${destCity.name})`,
        modeSequence: ["Commercial Flight", "Rideshare Express"],
        estimatedDuration: "3h 50m",
        estimatedCost: "$200 - $350",
        estimatedCarbonKg: Math.round(
          distance * CARBON_FACTORS.flight +
            15 * CARBON_FACTORS.rideshare
        ),
        complexity: "medium",
        pros: ["Saves maximum time for match schedules"],
        cons: ["Worst carbon footprint", "Premium pricing"],
      }
    );
  }

  return { routes };
}

export function estimateCarbon(input: EstimateCarbonInput): EstimateCarbonOutput {
  const factor = CARBON_FACTORS[input.mode] ?? 0;
  const passengers = input.passengers ?? 1;
  const estimatedKgCo2e = Math.round(
    (input.distanceKm * factor) / passengers
  );

  return {
    estimatedKgCo2e,
    method: `simple-factor: ${factor} kg CO₂e/passenger-km × ${input.distanceKm} km`,
    disclaimer:
      "Carbon estimates are approximate and intended for route comparison only. Actual emissions vary by vehicle, load factor, energy source, route, weather, and operational conditions.",
  };
}

export function buildItinerary(
  input: BuildItineraryInput
): BuildItineraryOutput {
  const matchTime = input.matchTime || "16:00";
  const walkLimit = input.constraints.maxWalkingMinutes ?? 30;
  const isWalkingRestricted = walkLimit <= 10;
  const buffer = input.constraints.arrivalBufferMinutes ?? 120;

  // Parse match time to calculate backwards
  const [matchHour, matchMin] = matchTime.split(":").map(Number);

  // Calculate arrival time (match time - buffer)
  const arrivalMinutes = matchHour * 60 + matchMin - buffer;
  const arrivalHour = Math.floor(arrivalMinutes / 60);
  const arrivalMin = arrivalMinutes % 60;
  const arrivalTime = `${String(arrivalHour).padStart(2, "0")}:${String(arrivalMin).padStart(2, "0")}`;

  const itinerary: ItineraryStep[] = [];

  // Determine primary mode from route
  const primaryMode = input.route.modeSequence[0]?.toLowerCase() || "";
  const isFlightRoute =
    primaryMode.includes("flight") || primaryMode.includes("fly");
  const isTrainRoute =
    primaryMode.includes("train") || primaryMode.includes("amtrak");

  if (isFlightRoute) {
    itinerary.push(
      {
        time: `${String(arrivalHour - 4).padStart(2, "0")}:00`,
        title: "Depart for Airport",
        description: "Head to the airport for your flight.",
        mode: "walk" as const,
      },
      {
        time: `${String(arrivalHour - 3).padStart(2, "0")}:00`,
        title: "Flight Departs",
        description: `Board your flight. ${input.route.estimatedDuration} total travel time.`,
        mode: "flight" as const,
      },
      {
        time: arrivalTime,
        title: "Arrive & Transfer to Stadium",
        description:
          "Land and take stadium-bound transit from the airport.",
        mode: "public_transit" as const,
      }
    );
  } else if (isTrainRoute) {
    itinerary.push(
      {
        time: `${String(arrivalHour - 5).padStart(2, "0")}:30`,
        title: "Depart Train Station",
        description: `Board the regional train. Estimated travel: ${input.route.estimatedDuration}.`,
        mode: "train" as const,
      },
      {
        time: arrivalTime,
        title: "Arrive at Destination Station",
        description:
          "Arrive and transfer to local transit toward the stadium.",
        mode: "public_transit" as const,
      }
    );
  } else {
    // Bus, rideshare, transit
    itinerary.push(
      {
        time: `${String(arrivalHour - 1).padStart(2, "0")}:00`,
        title: "Depart Accommodations",
        description: "Leave your hotel or location in downtown area.",
        mode: "walk" as const,
      },
      {
        time: `${String(arrivalHour - 1).padStart(2, "0")}:15`,
        title: "Board Local Transit",
        description: "Take the recommended transit directly toward the stadium.",
        mode: "public_transit" as const,
      }
    );
  }

  // Stadium arrival
  itinerary.push({
    time: `${String(matchHour - 1).padStart(2, "0")}:${String(matchMin).padStart(2, "0")}`,
    title: "Stadium Gates Arrival",
    description: isWalkingRestricted
      ? `Arrive at gates. Request the official accessibility golf cart shuttle (matches ${walkLimit}-min walking limit).`
      : "Arrive at gates and complete standard FIFA bag-check inspection.",
    mode: "stadium" as const,
  });

  // Match time
  itinerary.push({
    time: matchTime,
    title: "Match Kick-off!",
    description: "Enjoy the game!",
    mode: "stadium" as const,
  });

  const assumptions = [
    `Assumes the match starts at ${matchTime} local time.`,
    "Assumes normal operation of transit services without weather delays.",
  ];
  if (isWalkingRestricted) {
    assumptions.push(
      "Assumes stadium golf cart shuttles are actively operating at gates."
    );
  }

  const backupPlan = isWalkingRestricted
    ? "If shuttle services are unavailable, book an accessible rideshare dropoff directly at the gate."
    : "If primary transit is delayed, take a rideshare directly to the stadium. Allow extra time for match-day traffic.";

  return { itinerary, backupPlan, assumptions };
}

// ── Gemini Function Declarations ───────────────────────────────────────

/**
 * Function declarations for the Gemini SDK.
 * These tell Gemini what tools are available and their parameter schemas.
 */
export const geminiToolDeclarations = [
  {
    name: "search_travel_docs",
    description:
      "Search trusted indexed documents through Elasticsearch for any of the 16 FIFA 2026 host cities. Returns relevant travel information, transit guides, stadium access info, and border crossing details.",
    parameters: {
      type: "object" as const,
      properties: {
        query: {
          type: "string" as const,
          description: "The search query string",
        },
        city: {
          type: "string" as const,
          description:
            "Optional: filter by city name (e.g. 'Seattle', 'Vancouver')",
        },
        category: {
          type: "string" as const,
          enum: [
            "stadium",
            "transit",
            "sustainability",
            "border",
            "accessibility",
            "fan_info",
          ],
          description: "Optional: filter by document category",
        },
        topK: {
          type: "number" as const,
          description: "Optional: number of results to return (default 5)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "compare_routes",
    description:
      "Compare route options between any two of the 16 FIFA 2026 host cities. Returns up to 3 routes: fastest, lowest-carbon, and balanced. Uses real distance calculations and carbon emission factors.",
    parameters: {
      type: "object" as const,
      properties: {
        origin: {
          type: "string" as const,
          description: "Origin city name",
        },
        destination: {
          type: "string" as const,
          description: "Destination city name",
        },
        constraints: {
          type: "object" as const,
          properties: {
            avoidFlights: { type: "boolean" as const },
            avoidCarRental: { type: "boolean" as const },
            maxWalkingMinutes: { type: "number" as const },
            budget: {
              type: "string" as const,
              enum: ["low", "medium", "high"],
            },
            ecoPriority: {
              type: "string" as const,
              enum: ["low", "medium", "high"],
            },
          },
        },
      },
      required: ["origin", "destination"],
    },
  },
  {
    name: "estimate_carbon",
    description:
      "Estimate carbon emissions for a specific transport mode and distance. Uses standardized emission factors (kg CO₂e per passenger-km). Values are approximate and for comparison only.",
    parameters: {
      type: "object" as const,
      properties: {
        distanceKm: {
          type: "number" as const,
          description: "Distance in kilometers",
        },
        mode: {
          type: "string" as const,
          enum: [
            "walk",
            "public_transit",
            "bus",
            "train",
            "car",
            "flight",
            "rideshare",
          ],
          description: "Transport mode",
        },
        passengers: {
          type: "number" as const,
          description: "Number of passengers (default 1)",
        },
      },
      required: ["distanceKm", "mode"],
    },
  },
  {
    name: "build_itinerary",
    description:
      "Create a time-based match-day itinerary from a chosen route and constraints. Generates step-by-step travel plan working backwards from the match kick-off time.",
    parameters: {
      type: "object" as const,
      properties: {
        route: {
          type: "object" as const,
          description: "The chosen RouteOption object",
          properties: {
            id: { type: "string" as const },
            label: { type: "string" as const },
            title: { type: "string" as const },
            modeSequence: {
              type: "array" as const,
              items: { type: "string" as const },
            },
            estimatedDuration: { type: "string" as const },
            estimatedCost: { type: "string" as const },
            estimatedCarbonKg: { type: "number" as const },
            complexity: { type: "string" as const },
            pros: {
              type: "array" as const,
              items: { type: "string" as const },
            },
            cons: {
              type: "array" as const,
              items: { type: "string" as const },
            },
          },
        },
        matchTime: {
          type: "string" as const,
          description:
            'Match kick-off time in HH:MM format (default "16:00")',
        },
        constraints: {
          type: "object" as const,
          properties: {
            arrivalBufferMinutes: { type: "number" as const },
            maxWalkingMinutes: { type: "number" as const },
            accessibilityNeeds: {
              type: "array" as const,
              items: { type: "string" as const },
            },
          },
        },
        sourceContext: {
          type: "array" as const,
          description: "Source snippets from search_travel_docs to ground the itinerary",
          items: {
            type: "object" as const,
            properties: {
              title: { type: "string" as const },
              sourceUrl: { type: "string" as const },
              category: { type: "string" as const },
              snippet: { type: "string" as const },
              reasonUsed: { type: "string" as const },
            },
          },
        },
      },
      required: ["route", "constraints"],
    },
  },
];

/**
 * Execute a tool call by name. Used by the Gemini agent loop.
 */
export async function executeTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case "search_travel_docs":
      return searchTravelDocs(args as unknown as SearchTravelDocsInput);
    case "compare_routes":
      return compareRoutes(args as unknown as CompareRoutesInput);
    case "estimate_carbon":
      return estimateCarbon(args as unknown as EstimateCarbonInput);
    case "build_itinerary":
      return buildItinerary(args as unknown as BuildItineraryInput);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}
