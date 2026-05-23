import { hostCities } from "../data/hostCities";
import { TripPlan, RouteOption, ItineraryStep, SourceSnippet } from "./types";

// Haversine distance calculator
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Carbon factors from DATA_PLAN.md (kg CO2e per passenger-km)
export const CARBON_FACTORS: Record<string, number> = {
  flight: 0.255,
  car: 0.170,
  rideshare: 0.085,
  bus: 0.027,
  train: 0.041,
  public_transit: 0.035,
  walk: 0.000,
};

export interface PlanConstraints {
  avoidFlights?: boolean;
  avoidCarRental?: boolean;
  maxWalkingMinutes?: number;
  budget?: "low" | "medium" | "high";
  ecoPriority?: "low" | "medium" | "high";
}

export function generateMockPlan(
  originName: string,
  destinationName: string,
  constraints: PlanConstraints = {}
): TripPlan {
  const origin = hostCities.find(
    (c) => c.name.toLowerCase() === originName.toLowerCase() || c.id === originName.toLowerCase()
  ) || hostCities[0];

  const destination = hostCities.find(
    (c) => c.name.toLowerCase() === destinationName.toLowerCase() || c.id === destinationName.toLowerCase()
  ) || hostCities[1];

  const distance = calculateDistanceKm(
    origin.coords.lat,
    origin.coords.lng,
    destination.coords.lat,
    destination.coords.lng
  );

  const isCrossBorder =
    (origin.country === "US" && destination.country === "Canada") ||
    (origin.country === "Canada" && destination.country === "US") ||
    (origin.country === "US" && destination.country === "Mexico") ||
    (origin.country === "Mexico" && destination.country === "US") ||
    (origin.country === "Canada" && destination.country === "Mexico") ||
    (origin.country === "Mexico" && destination.country === "Canada");

  // Determine accessibility overrides
  const walkLimit = constraints.maxWalkingMinutes ?? 30;
  const isWalkingRestricted = walkLimit <= 10;

  // Let's build three custom routes based on distance
  const routes: RouteOption[] = [];

  // Route 1: Balanced (Recommended)
  let balancedModeSeq: string[] = [];
  let balancedDuration = "";
  let balancedCost = "";
  let balancedCarbon = 0;
  let balancedPros: string[] = [];
  let balancedCons: string[] = [];

  // Route 2: Lowest Carbon
  let ecoModeSeq: string[] = [];
  let ecoDuration = "";
  let ecoCost = "";
  let ecoCarbon = 0;
  let ecoPros: string[] = [];
  let ecoCons: string[] = [];

  // Route 3: Fastest
  let fastModeSeq: string[] = [];
  let fastDuration = "";
  let fastCost = "";
  let fastCarbon = 0;
  let fastPros: string[] = [];
  let fastCons: string[] = [];

  if (distance === 0) {
    // Same city trip (e.g. Hotel to Stadium)
    balancedModeSeq = ["Public Transit", "Walk"];
    balancedDuration = "35 mins";
    balancedCost = "$3 - $6";
    balancedCarbon = Math.round(5 * CARBON_FACTORS.public_transit);
    balancedPros = ["Direct route to stadium gate", "Avoids match-day gridlock"];
    balancedCons = ["Requires brief outdoor walk"];

    ecoModeSeq = ["Metro Rail", "Walk"];
    ecoDuration = "40 mins";
    ecoCost = "$2.50";
    ecoCarbon = Math.round(5 * CARBON_FACTORS.public_transit);
    ecoPros = ["Zero tailpipe emissions", "Most affordable option"];
    ecoCons = ["Slightly longer walk than shuttle"];

    fastModeSeq = ["Rideshare"];
    fastDuration = "20 mins";
    fastCost = "$25 - $40";
    fastCarbon = Math.round(5 * CARBON_FACTORS.rideshare);
    fastPros = ["Point-to-point dropoff", "Climate-controlled comfort"];
    fastCons = ["Subject to severe stadium road closures"];
  } else if (distance < 350) {
    // Short-to-medium regional trip (e.g., Seattle ↔ Vancouver, ~230 km)
    // Amtrak / Train is standard
    balancedModeSeq = ["Amtrak Cascades Train", "Stadium Transit"];
    balancedDuration = "4h 30m";
    balancedCost = "$45 - $80";
    balancedCarbon = Math.round(distance * CARBON_FACTORS.train + 10 * CARBON_FACTORS.public_transit);
    balancedPros = ["Comfortable seats with Wi-Fi", "Skip border queues on train", "Beautiful scenic route"];
    balancedCons = ["Fixed daily departure schedules"];

    ecoModeSeq = ["BoltBus / FlixBus", "Metro Link"];
    ecoDuration = "5h 15m";
    ecoCost = "$25 - $45";
    ecoCarbon = Math.round(distance * CARBON_FACTORS.bus + 10 * CARBON_FACTORS.public_transit);
    ecoPros = ["Lowest carbon footprint for this distance", "Highly cost-effective"];
    ecoCons = ["Susceptible to highway traffic delays", "Longer border waits"];

    fastModeSeq = constraints.avoidCarRental ? ["Rideshare", "Transit"] : ["Rental Car (Solo)", "Stadium Shuttle"];
    fastDuration = "3h 45m";
    fastCost = constraints.avoidCarRental ? "$120 - $180" : "$90 - $150";
    fastCarbon = Math.round(distance * (constraints.avoidCarRental ? CARBON_FACTORS.rideshare : CARBON_FACTORS.car));
    fastPros = ["Travel on your own schedule", "No transfers required"];
    fastCons = ["High carbon impact", "Challenging stadium match-day parking", "Border wait queue"];
  } else {
    // Long distance (e.g. Seattle ↔ LA, ~1500 km)
    balancedModeSeq = constraints.avoidFlights
      ? ["Amtrak Coast Starlight Train", "Transit"]
      : ["Commercial Flight", "Metro Rail Link"];
    balancedDuration = constraints.avoidFlights ? "28 hours" : "4h 15m";
    balancedCost = constraints.avoidFlights ? "$180 - $290" : "$120 - $220";
    balancedCarbon = constraints.avoidFlights
      ? Math.round(distance * CARBON_FACTORS.train)
      : Math.round(distance * CARBON_FACTORS.flight + 15 * CARBON_FACTORS.public_transit);
    balancedPros = constraints.avoidFlights
      ? ["Relaxing sleeper cabins available", "No flight queues"]
      : ["Quickest link between far cities", "Good airport-to-stadium transit links"];
    balancedCons = constraints.avoidFlights
      ? ["Requires an overnight journey"]
      : ["Extremely high carbon output", "Airport security buffers needed"];

    ecoModeSeq = ["Express Intercity Bus", "Local Bus"];
    ecoDuration = "34 hours";
    ecoCost = "$80 - $130";
    ecoCarbon = Math.round(distance * CARBON_FACTORS.bus);
    ecoPros = ["Zero flying emissions", "Lowest cost option for long-range"];
    ecoCons = ["Very long travel time", "Multiple bus stops and transfers"];

    fastModeSeq = ["Commercial Flight", "Rideshare Express"];
    fastDuration = "3h 50m";
    fastCost = "$200 - $350";
    fastCarbon = Math.round(distance * CARBON_FACTORS.flight + 15 * CARBON_FACTORS.rideshare);
    fastPros = ["Saves maximum time for match schedules"];
    fastCons = ["Worst carbon footprint", "Premium pricing"];
  }

  // Adjust route items if walking is restricted (Dad limit)
  if (isWalkingRestricted) {
    // Add warnings / edit pros and cons
    balancedPros.unshift("Minimizes walking via integrated transit links");
    balancedCons.push("Requires requesting stadium golf shuttle");
    
    ecoPros.push("Environmentally sound");
    ecoCons.push(`Walking segment exceeds user's ${walkLimit}-min comfort limit`);

    fastModeSeq = ["Rideshare (Gate Dropoff)"];
    fastPros.unshift("Direct terminal-to-gate vehicle access");
    fastCons.push("Premium rideshare surge pricing on match days");
  }

  // Compile Route Options
  routes.push({
    id: "route-balanced",
    label: "balanced",
    title: `Balanced Route (${balancedModeSeq.join(" + ")})`,
    modeSequence: balancedModeSeq,
    estimatedDuration: balancedDuration,
    estimatedCost: balancedCost,
    estimatedCarbonKg: balancedCarbon,
    complexity: isCrossBorder ? "medium" : "low",
    pros: balancedPros,
    cons: balancedCons,
  });

  routes.push({
    id: "route-eco",
    label: "lowest_carbon",
    title: `Eco Route (${ecoModeSeq.join(" + ")})`,
    modeSequence: ecoModeSeq,
    estimatedDuration: ecoDuration,
    estimatedCost: ecoCost,
    estimatedCarbonKg: ecoCarbon,
    complexity: isCrossBorder ? "medium" : "low",
    pros: ecoPros,
    cons: ecoCons,
  });

  routes.push({
    id: "route-fast",
    label: "fastest",
    title: `Fastest Route (${fastModeSeq.join(" + ")})`,
    modeSequence: fastModeSeq,
    estimatedDuration: fastDuration,
    estimatedCost: fastCost,
    estimatedCarbonKg: fastCarbon,
    complexity: isCrossBorder && distance < 350 ? "high" : "medium",
    pros: fastPros,
    cons: fastCons,
  });

  // Build Itinerary steps based on origin ↔ destination
  const itinerary: ItineraryStep[] = [];
  
  if (distance === 0) {
    itinerary.push(
      { time: "15:00", title: "Depart Accommodations", description: "Leave your hotel or location in downtown area.", mode: "walk" },
      {
        time: "15:15",
        title: `Board local transit to ${destination.stadium}`,
        description: `Take the recommended metro line/transit directly towards ${destination.stadium}.`,
        mode: "public_transit",
      },
      {
        time: "15:45",
        title: "Stadium Gates Arrival",
        description: isWalkingRestricted
          ? `Arrive at gates. Request the official accessibility golf cart shuttle to transport your father to Gate D (matches ${walkLimit}-min limit).`
          : "Arrive at gates and complete standard FIFA bag-check inspection.",
        mode: "stadium",
      },
      { time: "17:00", title: "Match Kick-off!", description: "Enjoy the game!", mode: "stadium" }
    );
  } else {
    // Medium/Long distance
    const crossBorderTip = isCrossBorder
      ? " Ensure your passport is ready and your custom declarations are filled out in advance."
      : "";
      
    itinerary.push(
      {
        time: "07:30",
        title: `Depart ${origin.name} Station`,
        description: `Board the regional train/bus connecting to ${destination.name}.${crossBorderTip}`,
        mode: distance > 350 && !constraints.avoidFlights ? "flight" : "train",
      },
      {
        time: "12:30",
        title: `Arrive in ${destination.name}`,
        description: `Arrival at the central hub in ${destination.name}. Transfer directly to stadium-bound transit lines.`,
        mode: "public_transit",
      },
      {
        time: "13:30",
        title: `Metro transit to ${destination.stadium}`,
        description: `Board the dedicated match-day shuttle or light rail direct to the stadium gates.`,
        mode: "public_transit",
      },
      {
        time: "14:00",
        title: "Match Day Gates Open",
        description: isWalkingRestricted
          ? `Request an official stadium mobility cart at Gate D. Lumen Field / BC Place staff will shuttle you to your section (avoids the 15-minute standard walk).`
          : `Walk from transit platform to Gates (approx. 12 minutes). Access stadium via Gate A.`,
        mode: "stadium",
      },
      { time: "16:00", title: "Kick-off!", description: `World Cup Match starts at ${destination.stadium}.`, mode: "stadium" }
    );
  }

  // Sourcing snippets based on travel
  const sources: SourceSnippet[] = [
    {
      title: `${destination.name} Transit Fan Guide 2026`,
      sourceUrl: `https://transit.${destination.id}.gov/worldcup`,
      category: "transit",
      snippet: `During match days, the transit link runs every 4 minutes directly to ${destination.stadium}. Match ticket holders ride free.`,
      reasonUsed: "Grounded transit travel times and pricing metrics.",
    },
    {
      title: `${destination.stadium} Accessibility & Mobility Regulations`,
      sourceUrl: `https://stadium.${destination.id}.com/accessibility`,
      category: "accessibility",
      snippet: `Guests with mobility limitations can request golf cart shuttles at any entry gate. Wheelchair-accessible seating ramps are located at gates A, D, and F.`,
      reasonUsed: `Provided custom transit adjustment to support ${walkLimit}-minute walking limits.`,
    },
  ];

  if (isCrossBorder) {
    sources.push({
      title: "US-Canada Border Crossing Fan Directives",
      sourceUrl: "https://www.cbsa-asfc.gc.ca/travel-voyage/wc2026",
      category: "border",
      snippet: "Match ticket holders must present valid passport and electronic visas. Fast-track lanes are available at Pacific Highway crossing for bus transits.",
      reasonUsed: "Provided border wait and passport requirement warnings.",
    });
  }

  // Compile summary
  let summary = `Eco-trip plan from **${origin.name}** to watch a match at **${destination.stadium} (${destination.name})**. `;
  if (isWalkingRestricted) {
    summary += `Plan has been customized to support accessibility requirements (restricting walking to **${walkLimit} minutes** max) by incorporating stadium golf shuttle transfers at the gates.`;
  } else {
    summary += `Emphasizes balanced travel utilizing train corridors to minimize match-day traffic and reduce CO2 emissions.`;
  }

  const assumptions = [
    `Assumes the match starts at local afternoon times.`,
    `Assumes normal operation of regional rail services without weather delays.`,
  ];
  if (isWalkingRestricted) {
    assumptions.push(`Assumes stadium golf cart shuttles are actively operating at gates.`);
  }

  return {
    summary,
    recommendation: {
      routeId: "route-balanced",
      title: `Balanced Route via ${balancedModeSeq[0]}`,
      reason: isWalkingRestricted
        ? "Minimizes walking distances and avoids highway parking issues while remaining highly carbon efficient."
        : "Provides the best trade-off between carbon footprint, cost, and comfortable travel times.",
      confidence: "high",
    },
    routes,
    itinerary,
    carbonNote: `Carbon estimates are approximate and intended for route comparison only.`,
    assumptions,
    sources,
    backupPlan: isWalkingRestricted
      ? `If shuttle services are unavailable, book an accessible rideshare dropoff directly at Gate D.`
      : `If regional rail is delayed, take the express coach bus route which leaves every 2 hours from the main hub.`,
  };
}
