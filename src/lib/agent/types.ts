export interface TripPlan {
  summary: string;
  recommendation: {
    routeId: string;
    title: string;
    reason: string;
    confidence: "low" | "medium" | "high";
  };
  routes: RouteOption[];
  itinerary: ItineraryStep[];
  carbonNote: string;
  assumptions: string[];
  sources: SourceSnippet[];
  backupPlan: string;
}

export interface PlanMeta {
  provider: "mock" | "gemini";
  model?: string;
  retrievalProvider: "elastic" | "none";
  fallbackUsed: boolean;
  sourcesFound: number;
  elapsedMs: number;
}

export interface ReplanContext {
  previousPrompt?: string;
  previousPlan?: TripPlan;
  revision?: number;
}

export interface RouteOption {
  id: string;
  label: "fastest" | "lowest_carbon" | "balanced";
  title: string;
  modeSequence: string[];
  estimatedDuration: string;
  estimatedCost: string;
  estimatedCarbonKg: number;
  complexity: "low" | "medium" | "high";
  pros: string[];
  cons: string[];
}

export interface ItineraryStep {
  time: string;
  title: string;
  description: string;
  mode?: "walk" | "public_transit" | "bus" | "train" | "car" | "flight" | "rideshare" | "stadium";
}

export interface SourceSnippet {
  title: string;
  sourceUrl: string;
  category: "stadium" | "transit" | "sustainability" | "border" | "accessibility" | "fan_info" | "route_info";
  snippet: string;
  reasonUsed: string;
}
