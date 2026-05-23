"use client";

import React, { useState, useEffect } from "react";
import { TripPromptInput, TripSubmitOptions } from "@/components/TripPromptInput";
import { RouteComparison } from "@/components/RouteComparison";
import { ItineraryTimeline } from "@/components/ItineraryTimeline";
import { SourceContextPanel } from "@/components/SourceContextPanel";
import { PlanMeta, SourceSnippet, TripPlan } from "@/lib/agent/types";
import { hostCities } from "@/lib/data/hostCities";
import {
  Compass,
  Navigation,
  Sparkles,
  MapPin,
  Leaf,
  Globe2,
  Calendar,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ChevronLeft,
  Search,
  FileText,
  Clock,
  DollarSign
} from "lucide-react";

type ApiTripPlan = TripPlan & {
  _meta?: PlanMeta;
};

type DisplayPlan = TripPlan & {
  _meta?: PlanMeta;
  _ui: {
    isReplan: boolean;
    revision: number;
    prompt: string;
    previousSources: SourceSnippet[];
    newSources: SourceSnippet[];
    whatChanged: string[];
  };
};

interface RevisionEntry {
  id: number;
  prompt: string;
  summary: string;
  routeTitle: string;
  provider: string;
  fallbackUsed: boolean;
}

const getSourceKey = (source: SourceSnippet) =>
  `${source.title}|${source.sourceUrl}|${source.snippet}`.toLowerCase();

const splitSourcesForReplan = (
  currentSources: SourceSnippet[],
  previousSources: SourceSnippet[]
) => {
  const previousKeys = new Set(previousSources.map(getSourceKey));
  return {
    previousSources: currentSources.filter((source) =>
      previousKeys.has(getSourceKey(source))
    ),
    newSources: currentSources.filter(
      (source) => !previousKeys.has(getSourceKey(source))
    ),
  };
};

const summarizeChanges = (
  inputPrompt: string,
  previousPlan: DisplayPlan | null,
  nextPlan: ApiTripPlan
) => {
  if (!previousPlan) return [];

  const changes: string[] = [];
  const lower = inputPrompt.toLowerCase();
  const previousRoute = previousPlan.routes.find(
    (route) => route.id === previousPlan.recommendation.routeId
  );
  const nextRoute = nextPlan.routes.find(
    (route) => route.id === nextPlan.recommendation.routeId
  );

  if (previousPlan.recommendation.routeId !== nextPlan.recommendation.routeId) {
    changes.push(
      `Recommendation changed from ${previousPlan.recommendation.title} to ${nextPlan.recommendation.title}.`
    );
  } else {
    changes.push("Recommendation refreshed using the latest follow-up context.");
  }

  if (previousRoute && nextRoute) {
    if (previousRoute.estimatedCarbonKg !== nextRoute.estimatedCarbonKg) {
      changes.push(
        `Carbon estimate moved from ${previousRoute.estimatedCarbonKg} kg to ${nextRoute.estimatedCarbonKg} kg CO2e.`
      );
    }
    if (previousRoute.estimatedDuration !== nextRoute.estimatedDuration) {
      changes.push(
        `Travel duration moved from ${previousRoute.estimatedDuration} to ${nextRoute.estimatedDuration}.`
      );
    }
  }

  if (
    lower.includes("dad") ||
    lower.includes("walk") ||
    lower.includes("accessibility")
  ) {
    changes.push("Accessibility and walking constraints were carried into the revised itinerary.");
  }

  if (lower.includes("avoid") || lower.includes("no car") || lower.includes("no flight")) {
    changes.push("Avoidance preferences were applied to route comparison.");
  }

  return changes.slice(0, 4);
};

const loadingSteps = [
  "Searching travel documents in Elasticsearch index…",
  "Querying cross-border and stadium regulations…",
  "Estimating carbon differences and travel durations…",
  "Comparing balanced, fastest, and lowest-carbon routes…",
  "Gemini Agent formulating detailed match-day itinerary…",
];

export default function Home() {
  const [view, setView] = useState<"landing" | "planner">("landing");
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [plan, setPlan] = useState<DisplayPlan | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string>("");
  const [revisionHistory, setRevisionHistory] = useState<RevisionEntry[]>([]);

  // Booking Form State on Landing Page
  const [departure, setDeparture] = useState("seattle");
  const [destination, setDestination] = useState("vancouver");
  const [matchEvent, setMatchEvent] = useState("seattle-vancouver-group");
  const [travelPreference, setTravelPreference] = useState("lowest_carbon");

  const matchEvents = [
    { id: "seattle-vancouver-group", label: "Seattle ↔ Vancouver Match Sequence" },
    { id: "la-group", label: "LA Quarter-Finals @ SoFi Stadium" },
    { id: "toronto-mexico", label: "Toronto ↔ Mexico City Group Stages" }
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 350);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handlePlanSubmit = async (
    inputPrompt: string,
    options: TripSubmitOptions = { isReplan: false }
  ) => {
    const previousPlan = plan;
    const isReplan = options.isReplan && Boolean(previousPlan);

    setPrompt(inputPrompt);
    setLoadingStep(0);
    setIsLoading(true);
    setPlan(null);

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: inputPrompt,
          context:
            isReplan && previousPlan
              ? {
                  previousPrompt: previousPlan._ui.prompt,
                  previousPlan,
                  revision: previousPlan._ui.revision,
                }
              : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate travel plan.");
      }

      const data: ApiTripPlan = await response.json();
      const previousSources = isReplan && previousPlan ? previousPlan.sources : [];
      const sourceGroups = splitSourcesForReplan(data.sources, previousSources);
      const displayPlan: DisplayPlan = {
        ...data,
        _ui: {
          isReplan,
          revision: isReplan && previousPlan ? previousPlan._ui.revision + 1 : 1,
          prompt: inputPrompt,
          previousSources: sourceGroups.previousSources,
          newSources: sourceGroups.newSources,
          whatChanged: summarizeChanges(inputPrompt, previousPlan, data),
        },
      };

      if (isReplan && previousPlan) {
        setRevisionHistory((history) => [
          ...history,
          {
            id: previousPlan._ui.revision,
            prompt: previousPlan._ui.prompt,
            summary: previousPlan.summary,
            routeTitle: previousPlan.recommendation.title,
            provider: previousPlan._meta?.provider ?? "unknown",
            fallbackUsed: previousPlan._meta?.fallbackUsed ?? false,
          },
        ]);
      } else {
        setRevisionHistory([]);
      }

      setPlan(displayPlan);
      setSelectedRouteId(data.recommendation.routeId);
    } catch (err) {
      console.error(err);
      if (previousPlan) setPlan(previousPlan);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const depCity = hostCities.find(c => c.id === departure)?.name || departure;
    const destCity = hostCities.find(c => c.id === destination)?.name || destination;
    const matchLabel = matchEvents.find(m => m.id === matchEvent)?.label || matchEvent;
    
    const generatedPrompt = `I'm going to watch a World Cup match in ${depCity}, then another match in ${destCity}. I prefer ${travelPreference.replace("_", " ")} travel. Match sequence details: ${matchLabel}.`;
    
    setView("planner");
    handlePlanSubmit(generatedPrompt, { isReplan: false });
  };

  const getSelectedRoute = () => {
    if (!plan) return null;
    return plan.routes.find((r) => r.id === selectedRouteId) || plan.routes[0];
  };

  const featuredCities = hostCities.filter(c => ["vancouver", "seattle", "toronto", "mexico-city", "los-angeles"].includes(c.id));

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background font-sans text-foreground">
      {/* Header Bar */}
      <header className="bg-white/90 backdrop-blur-md border-b border-stone-200 sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView("landing")}>
            <div className="p-2 rounded-xl bg-brand-100 text-brand-500 border border-brand-200/50">
              <Compass className="w-5 h-5 animate-spin-slow" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-serif font-bold text-stone-855 tracking-tight block">GreenRoute</span>
              <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mt-0.5">Eco World Cup Travel</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {view === "planner" ? (
              <button
                onClick={() => setView("landing")}
                className="flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-855 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Back to Journal
              </button>
            ) : (
              <button
                onClick={() => setView("planner")}
                className="bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs px-5 py-3 rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" /> Planning Console
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main id="main-content" className="flex-1 w-full">
        {view === "landing" ? (
          /* ================= LANDING VIEW ================= */
          <div className="space-y-24 pb-20">
            
            {/* 1. HERO SECTION & FLOATING BOOKING PANEL */}
            <section className="relative min-h-[640px] flex flex-col justify-between bg-stone-900 overflow-hidden">
              <div className="absolute inset-0 z-0 pointer-events-none">
                <img 
                  src="/images/hero_bg.png" 
                  alt="" 
                  className="w-full h-full object-cover opacity-65"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-900/60 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
              </div>

              <div className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-24 pb-16 flex-1 flex flex-col justify-center">
                <div className="max-w-2xl space-y-6 text-white text-left">
                  <span className="inline-flex items-center gap-2 bg-white/10 text-brand-100 px-3.5 py-1.5 rounded-full text-xs font-bold border border-white/10 backdrop-blur-md uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-accent-500" aria-hidden="true" /> Sustainable Event Travel
                  </span>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold leading-tight text-balance">
                    Plan Smarter.<br />Travel Greener.
                  </h1>
                  <p className="text-sm sm:text-base text-stone-200 leading-relaxed max-w-lg font-medium">
                    AI-assisted sustainable travel planning for modern international events and multi-city journeys. Compare options, evaluate carbon emissions, and build match-day transit timelines.
                  </p>
                </div>
              </div>

              <div className="relative z-10 w-full max-w-7xl mx-auto px-6 -mb-12">
                <form 
                  onSubmit={handleBookingSubmit}
                  className="bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 shadow-xl flex flex-col lg:flex-row gap-5 items-end justify-between"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full text-left">
                    <div className="space-y-1.5">
                      <label htmlFor="dep-city" className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Departure</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 w-4 h-4 text-brand-500" aria-hidden="true" />
                        <select
                          id="dep-city"
                          value={departure}
                          onChange={(e) => setDeparture(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 cursor-pointer"
                        >
                          {hostCities.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="dest-city" className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Destination</label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 w-4 h-4 text-brand-500" aria-hidden="true" />
                        <select
                          id="dest-city"
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 cursor-pointer"
                        >
                          {hostCities.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="match-event" className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Match Day Sequence</label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-3 w-4 h-4 text-brand-500" aria-hidden="true" />
                        <select
                          id="match-event"
                          value={matchEvent}
                          onChange={(e) => setMatchEvent(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 cursor-pointer"
                        >
                          {matchEvents.map(m => (
                            <option key={m.id} value={m.id}>{m.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="pref" className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Preference</label>
                      <div className="relative">
                        <Leaf className="absolute left-3 top-3 w-4 h-4 text-brand-500" aria-hidden="true" />
                        <select
                          id="pref"
                          value={travelPreference}
                          onChange={(e) => setTravelPreference(e.target.value)}
                          className="w-full pl-9 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 cursor-pointer"
                        >
                          <option value="lowest_carbon">Lowest Carbon Corridor</option>
                          <option value="balanced">Balanced Cost/Time</option>
                          <option value="fastest">Fastest Travel Mode</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full lg:w-auto bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs px-6 py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" /> Search Sustainable Routes
                  </button>
                </form>
              </div>
            </section>

            {/* 2. EXPLORE HOST CITIES */}
            <section className="max-w-7xl mx-auto px-6 pt-12 space-y-8">
              <div className="text-left max-w-xl">
                <h2 className="text-2xl font-serif font-bold text-stone-850">Explore Host Cities</h2>
                <p className="text-xs text-stone-450 font-bold uppercase tracking-widest mt-1">Sustainability indexes & low-carbon connections</p>
              </div>

              <div className="flex gap-6 overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory scrollbar-thin">
                {featuredCities.map((city) => (
                  <div 
                    key={city.id} 
                    className="relative w-80 h-72 rounded-3xl overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900 p-6 flex flex-col justify-between text-white shadow-sm hover:shadow-md transition-all shrink-0 snap-start group"
                  >
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/5 transition-all pointer-events-none" />
                    <img 
                      src={`/images/${city.id}.png`} 
                      alt="" 
                      className="absolute inset-0 w-full h-full object-cover opacity-45 mix-blend-overlay group-hover:scale-105 transition-transform duration-700 pointer-events-none"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                    
                    <span className="relative inline-block text-[9px] font-bold tracking-widest uppercase bg-white/20 px-2.5 py-1 rounded-md self-start backdrop-blur-sm border border-white/10">
                      {city.country}
                    </span>
                    
                    <div className="relative space-y-1">
                      <span className="text-[10px] text-brand-100 font-bold uppercase tracking-wider block">{city.stadium}</span>
                      <h3 className="text-xl font-serif font-bold leading-tight">{city.name}</h3>
                      <p className="text-[10px] text-stone-300 font-medium pt-1">
                        Transit: {city.transitOptions.slice(0, 2).join(" • ")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. HOW IT WORKS */}
            <section className="bg-stone-50/50 border-y border-stone-200 py-16">
              <div className="max-w-7xl mx-auto px-6 space-y-12">
                <div className="text-center max-w-xl mx-auto">
                  <h2 className="text-2xl font-serif font-bold text-stone-850">How It Works</h2>
                  <p className="text-xs text-stone-400 font-bold uppercase tracking-wider mt-1">Three steps to optimized tournament itineraries</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-4">
                  <div className="flex flex-col items-center text-center px-4 space-y-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-serif font-bold text-sm flex items-center justify-center border border-brand-200">1</span>
                    <h3 className="text-base font-serif font-bold text-stone-800">Choose match destination</h3>
                    <p className="text-xs text-stone-500 leading-relaxed font-medium">
                      Select host cities, matches, and your constraints. Specify walking limits or vehicle preferences.
                    </p>
                  </div>
                  <div className="hidden md:block self-center h-px bg-stone-200 -mx-4" />
                  
                  <div className="flex flex-col items-center text-center px-4 space-y-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-serif font-bold text-sm flex items-center justify-center border border-brand-200">2</span>
                    <h3 className="text-base font-serif font-bold text-stone-800">Compare smarter routes</h3>
                    <p className="text-xs text-stone-500 leading-relaxed font-medium">
                      Evaluate travel times, transit costs, and precise CO2 emissions between host stadiums.
                    </p>
                  </div>
                  <div className="hidden md:block self-center h-px bg-stone-200 -mx-4" />

                  <div className="flex flex-col items-center text-center px-4 space-y-3">
                    <span className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-serif font-bold text-sm flex items-center justify-center border border-brand-200">3</span>
                    <h3 className="text-base font-serif font-bold text-stone-800">Receive grounded itinerary</h3>
                    <p className="text-xs text-stone-500 leading-relaxed font-medium">
                      Get a detailed match-day timeline cited with official travel guides and borders instructions.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. ROUTE COMPARISON SHOWCASE */}
            <section className="max-w-7xl mx-auto px-6 space-y-8">
              <div className="text-left max-w-xl">
                <h2 className="text-2xl font-serif font-bold text-stone-850">Grounded Route Intelligence</h2>
                <p className="text-xs text-stone-455 font-bold uppercase tracking-widest mt-1">Realistic comparisons with live calculations</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
                  <div className="border border-stone-200/80 rounded-3xl p-6 bg-white shadow-sm flex flex-col justify-between border-brand-500 ring-2 ring-brand-500/10">
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[9px] bg-brand-100 text-brand-750 border border-brand-250/60 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                          Lowest Carbon (Cascadia Rail)
                        </span>
                        <span className="text-[9px] bg-brand-50 text-brand-700 border border-brand-150 px-2.5 py-0.5 rounded font-bold uppercase tracking-wide">
                          Recommended
                        </span>
                      </div>
                      <h4 className="text-base font-serif font-bold text-stone-800 mb-2">Seattle to Vancouver Scenic Rail</h4>
                      <p className="text-xs text-stone-500 font-semibold mb-4">Train (Amtrak Cascades) • Boarding at King Street Station</p>
                      
                      <div className="grid grid-cols-2 gap-4 border-y border-stone-100 py-3.5 my-4 text-xs font-semibold">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-stone-50 text-stone-500"><Clock className="w-4 h-4" /></div>
                          <div>
                            <span className="text-[10px] text-stone-400 block font-bold uppercase">Duration</span>
                            <span className="text-stone-700 tabular-nums">4h 15m</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-stone-50 text-stone-500"><DollarSign className="w-4 h-4" /></div>
                          <div>
                            <span className="text-[10px] text-stone-400 block font-bold uppercase">Est. Cost</span>
                            <span className="text-stone-700 tabular-nums">$45.00</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/60">
                        <div className="flex justify-between items-center text-xs font-semibold text-stone-600 mb-1.5">
                          <span className="flex items-center gap-1 font-bold text-brand-650"><Leaf className="w-3.5 h-3.5" /> Emissions footprint</span>
                          <span className="font-bold text-stone-800 tabular-nums">12 kg CO₂e</span>
                        </div>
                        <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-500 rounded-full" style={{ width: "12%" }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border border-stone-200/80 rounded-3xl p-6 bg-white shadow-sm flex flex-col justify-between opacity-80 hover:opacity-100 transition-opacity">
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[9px] bg-accent-100 text-accent-600 border border-accent-200/60 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
                          Fastest Mode (Air Shuttle)
                        </span>
                        <span className="text-[9px] text-amber-850 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-bold uppercase tracking-wide">
                          High Carbon
                        </span>
                      </div>
                      <h4 className="text-base font-serif font-bold text-stone-800 mb-2">Seattle to Vancouver Air Link</h4>
                      <p className="text-xs text-stone-500 font-semibold mb-4">Flight (Commercial Air) • Leaving from SeaTac International</p>
                      
                      <div className="grid grid-cols-2 gap-4 border-y border-stone-100 py-3.5 my-4 text-xs font-semibold">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-stone-50 text-stone-500"><Clock className="w-4 h-4" /></div>
                          <div>
                            <span className="text-[10px] text-stone-400 block font-bold uppercase">Duration</span>
                            <span className="text-stone-700 tabular-nums">1h 10m</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded-lg bg-stone-50 text-stone-500"><DollarSign className="w-4 h-4" /></div>
                          <div>
                            <span className="text-[10px] text-stone-400 block font-bold uppercase">Est. Cost</span>
                            <span className="text-stone-700 tabular-nums">$160.00</span>
                          </div>
                        </div>
                      </div>

                      <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/60">
                        <div className="flex justify-between items-center text-xs font-semibold text-stone-600 mb-1.5">
                          <span className="flex items-center gap-1 font-bold text-stone-500"><Leaf className="w-3.5 h-3.5" /> Emissions footprint</span>
                          <span className="font-bold text-stone-800 tabular-nums">98 kg CO₂e</span>
                        </div>
                        <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-600 rounded-full" style={{ width: "98%" }} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 relative rounded-3xl overflow-hidden min-h-[300px]">
                  <img 
                    src="/images/route_showcase.png" 
                    alt="Scenic eco-travel route" 
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <div className="absolute inset-0 bg-brand-500/10 mix-blend-multiply" />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 text-white text-left">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-brand-100 block mb-1">Sustainable Corridors</span>
                    <p className="text-xs font-medium text-stone-200 leading-relaxed">
                      Trains, light rail networks, and zero-emissions walking corridors are prioritized dynamically over internal flights.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. AI TRAVEL INTELLIGENCE */}
            <section className="bg-[#f4f6f4] py-20 border-y border-stone-200/80">
              <div className="max-w-7xl mx-auto px-6 space-y-12">
                <div className="text-center max-w-xl mx-auto space-y-2">
                  <h2 className="text-2xl font-serif font-bold text-stone-850">Travel Intelligence Designed for Modern Events</h2>
                  <p className="text-xs text-stone-400 font-bold uppercase tracking-wider">Indexed travel documentation & active compliance</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
                  <div className="bg-white border border-stone-200/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between text-left space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
                      <Leaf className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-855">Sustainable Route Optimization</h3>
                      <p className="text-xs text-stone-500 font-medium mt-1 leading-relaxed">
                        Calculates emission differences across train, bus, and flight routes. Recommends rail segments where high-carbon aviation offsets the trip.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between text-left space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
                      <Globe2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-855">Multi-City Itinerary Coordination</h3>
                      <p className="text-xs text-stone-500 font-medium mt-1 leading-relaxed">
                        Optimizes travel flows between stadium matchups, accommodating border crossings, local check-in delays, and regional transit zones.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between text-left space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-855">Match-Day Travel Planning</h3>
                      <p className="text-xs text-stone-500 font-medium mt-1 leading-relaxed">
                        Links match tickets directly to gate schedules, parking shuttle constraints, walking regulations, and bag inspections.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between text-left space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-700">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-855">Source-Aware Recommendations</h3>
                      <p className="text-xs text-stone-500 font-medium mt-1 leading-relaxed">
                        Avoids travel hallucinations by retrieval-grounding travel itineraries directly in official border agency rules and FIFA transit documents.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. SAMPLE ITINERARY TIMELINE */}
            <section className="max-w-7xl mx-auto px-6 space-y-12">
              <div className="text-center max-w-xl mx-auto">
                <h2 className="text-2xl font-serif font-bold text-stone-850">A Journey Exemplified</h2>
                <p className="text-xs text-stone-400 font-bold uppercase tracking-wider mt-1">Realistic match day corridor timeline</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch max-w-5xl mx-auto">
                <div className="lg:col-span-7 bg-white border border-stone-200/80 rounded-3xl p-6 sm:p-8 shadow-sm text-left">
                  <span className="text-[10px] font-bold text-brand-700 uppercase tracking-widest block mb-6">Seattle ↔ Vancouver Corridor Plan</span>
                  
                  <div className="relative border-l-2 border-stone-200/60 ml-4 pl-8 space-y-6">
                    <div className="relative">
                      <div className="absolute -left-[45px] top-0.5 flex items-center justify-center w-8 h-8 rounded-full border border-brand-200 bg-brand-100 text-brand-700 text-xs font-bold shadow-sm">
                        08
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 block mb-0.5">08:30 AM</span>
                        <h4 className="text-sm font-serif font-bold text-stone-850">Amtrak Cascades Departure</h4>
                        <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                          Board the Cascadia Rail at King Street Station, Seattle. Electric Wi-Fi and spacious seating with zero emission footprint.
                        </p>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute -left-[45px] top-0.5 flex items-center justify-center w-8 h-8 rounded-full border border-stone-300 bg-stone-100 text-stone-700 text-xs font-bold shadow-sm">
                        11
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 block mb-0.5">11:45 AM</span>
                        <h4 className="text-sm font-serif font-bold text-stone-850">Pacific Highway Border crossing</h4>
                        <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                          Customs check handled directly on board the rail segment at Blaine crossing, minimizing wait queues.
                        </p>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute -left-[45px] top-0.5 flex items-center justify-center w-8 h-8 rounded-full border border-stone-300 bg-stone-100 text-stone-700 text-xs font-bold shadow-sm">
                        12
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 block mb-0.5">12:45 PM</span>
                        <h4 className="text-sm font-serif font-bold text-stone-850">Arrival in Vancouver</h4>
                        <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                          Arrive at Pacific Central Station. Connect to SkyTrain or board downtown zero-emissions electric bus lines.
                        </p>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute -left-[45px] top-0.5 flex items-center justify-center w-8 h-8 rounded-full border border-brand-200 bg-brand-100 text-brand-700 text-xs font-bold shadow-sm">
                        16
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-stone-400 block mb-0.5">04:30 PM</span>
                        <h4 className="text-sm font-serif font-bold text-stone-850">Match Arrival @ BC Place</h4>
                        <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                          Arrive via walk path viability constraints. Shuttle services available at main stadium gates.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 relative rounded-3xl overflow-hidden min-h-[250px]">
                  <img 
                    src="/images/timeline_traveler.png" 
                    alt="Traveler on train looking out window" 
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <div className="absolute inset-0 bg-brand-500/10 mix-blend-multiply" />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/50 to-transparent pointer-events-none" />
                </div>
              </div>
            </section>

            {/* 7. SUSTAINABILITY MISSION */}
            <section className="relative py-24 bg-stone-50 overflow-hidden border-y border-stone-200/80">
              <div className="absolute inset-0 opacity-[0.03] z-0 pointer-events-none">
                <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 100 Q 150 150, 300 100 T 600 100 T 900 100 T 1200 100" fill="none" stroke="black" strokeWidth="2" />
                  <path d="M0 200 Q 200 250, 400 200 T 800 200 T 1200 200" fill="none" stroke="black" strokeWidth="2" />
                  <path d="M0 300 Q 250 350, 500 300 T 1000 300 T 1500 300" fill="none" stroke="black" strokeWidth="2" />
                </svg>
              </div>

              <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-6">
                <Leaf className="w-8 h-8 text-brand-500 mx-auto" />
                <blockquote className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 leading-relaxed max-w-2xl mx-auto">
                  “We believe that attending major tournaments shouldn’t cost the Earth.”
                </blockquote>
                <p className="text-xs text-stone-550 max-w-xl mx-auto leading-relaxed font-semibold">
                  GreenRoute is built to minimize travel emissions during mass international transit events by surfacing high-efficiency rail, cross-border bus systems, and accessibility pathways.
                </p>
              </div>
            </section>

            {/* 8. SOURCE TRANSPARENCY */}
            <section className="max-w-4xl mx-auto px-6 space-y-6">
              <div className="border-t border-stone-200 pt-8 flex items-center justify-between">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Document References & Sources</span>
                <span className="text-[10px] text-brand-600 font-bold bg-brand-100 px-2 py-0.5 rounded border border-brand-200/50">Verified Context</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-stone-200/60 p-4 rounded-2xl bg-white shadow-sm flex gap-3 text-left">
                  <FileText className="w-5 h-5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-serif font-bold text-stone-850">Cross-Border Border Agency Rules</h4>
                    <p className="text-[10px] text-stone-500 leading-relaxed mt-0.5">
                      Visa instructions, passport mandates, customs gate locations, and Blaine border wait times database indexing.
                    </p>
                  </div>
                </div>

                <div className="border border-stone-200/60 p-4 rounded-2xl bg-white shadow-sm flex gap-3 text-left">
                  <FileText className="w-5 h-5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-serif font-bold text-stone-855">FIFA 2026 Transit Coordination</h4>
                    <p className="text-[10px] text-stone-500 leading-relaxed mt-0.5">
                      Match event ticket details, free transit shuttle scheduling sheets, and stadium access gate constraints files.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 9. FINAL CTA SECTION */}
            <section className="max-w-7xl mx-auto px-6">
              <div className="bg-brand-500 text-white rounded-3xl p-12 text-center space-y-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-black/10 pointer-events-none" />
                <div className="relative z-10 max-w-xl mx-auto space-y-4">
                  <h3 className="text-2xl sm:text-3xl font-serif font-bold leading-tight">Start Planning Your Journey</h3>
                  <p className="text-xs text-brand-100 font-medium leading-relaxed max-w-md mx-auto">
                    Compare transit options, secure your match timelines, and travel sustainably to the 2026 World Cup games.
                  </p>
                  <button
                    onClick={() => setView("planner")}
                    className="inline-block mt-2 bg-white hover:bg-stone-150 text-brand-500 font-bold text-xs px-6 py-3.5 rounded-xl transition-all cursor-pointer shadow-sm"
                  >
                    Plan My Route
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* ================= PLANNER CONSOLE VIEW ================= */
          <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
            <div className="max-w-4xl mx-auto w-full">
              <TripPromptInput
                onSubmit={handlePlanSubmit}
                isLoading={isLoading}
                activePrompt={prompt}
                hasExistingPlan={Boolean(plan)}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-8">
                {isLoading && (
                  <div className="bg-white/70 backdrop-blur-md border border-stone-200/80 rounded-3xl p-12 shadow-sm text-center flex flex-col items-center justify-center space-y-5 min-h-[350px] editorial-shadow">
                    <Loader2 className="w-8 h-8 text-brand-500 animate-spin" aria-hidden="true" />
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-850">Orchestrating GreenRoute Agent…</h3>
                      <p className="text-xs text-brand-600 font-bold mt-1.5 animate-pulse uppercase tracking-wider">{loadingSteps[loadingStep]}</p>
                    </div>
                  </div>
                )}

                {!isLoading && !plan && (
                  <div className="bg-white/60 border border-stone-200/80 border-dashed rounded-3xl p-12 shadow-sm text-center flex flex-col items-center justify-center space-y-4 min-h-[350px]">
                    <Compass className="w-12 h-12 text-stone-300" aria-hidden="true" />
                    <div>
                      <h3 className="text-base font-serif font-bold text-stone-700">Awaiting Corridor Request</h3>
                      <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto font-medium">
                        Select one of our preset scenarios above or enter your travel query to display routes, emissions, and match itineraries.
                      </p>
                    </div>
                  </div>
                )}

                {!isLoading && plan && (
                  <div className="space-y-8 animate-fade-in">
                    <RouteComparison
                      routes={plan.routes}
                      selectedRouteId={selectedRouteId}
                      onSelectRoute={(id) => setSelectedRouteId(id)}
                    />

                    {getSelectedRoute() && (
                      <ItineraryTimeline
                        steps={plan.itinerary}
                        backupPlan={plan.backupPlan}
                        assumptions={plan.assumptions}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-4 space-y-8">
                {!isLoading && plan && (
                  <>
                    <div className="bg-brand-50/50 border border-brand-200/60 rounded-3xl p-6 shadow-sm">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-[10px] font-bold text-brand-700 uppercase tracking-widest block">Agent Recommendation</span>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {(plan._meta?.fallbackUsed || plan._meta?.provider === "mock") && (
                            <span className="text-[10px] bg-white/70 text-stone-500 border border-stone-200/80 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                              {plan._meta?.fallbackUsed ? "Fallback" : "Demo"}
                            </span>
                          )}
                          <span className="text-[10px] bg-brand-100 text-brand-700 border border-brand-200/60 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                            Confidence: {plan.recommendation.confidence}
                          </span>
                        </div>
                      </div>
                      {plan._ui.isReplan && (
                        <span className="mb-3 inline-flex rounded-full border border-brand-200/70 bg-white/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-700">
                          Replanned from previous itinerary
                        </span>
                      )}
                      <h3 className="text-base font-serif font-bold text-stone-855 leading-snug">{plan.recommendation.title}</h3>
                      <p className="text-xs text-stone-600 mt-2 font-medium leading-relaxed">{plan.recommendation.reason}</p>
                      {plan._ui.isReplan && plan._ui.whatChanged.length > 0 && (
                        <div className="mt-4 rounded-2xl border border-stone-200/70 bg-white/65 p-4">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                            What changed
                          </span>
                          <ul className="mt-2 space-y-2 text-xs font-medium leading-relaxed text-stone-600">
                            {plan._ui.whatChanged.map((change, index) => (
                              <li key={index} className="flex gap-2">
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                                <span>{change}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {plan.summary.toLowerCase().includes("dad") && (
                        <div className="mt-4 flex items-start gap-2.5 bg-amber-50 border border-amber-250/60 text-amber-900 p-4 rounded-2xl">
                          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <span className="text-xs font-bold block">Accessibility Mode Enabled</span>
                            <p className="text-[10px] text-amber-800 mt-0.5 font-semibold leading-relaxed">
                              Walking distance capped at 10 minutes. Gate transfer shuttles and special elevators are integrated.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <SourceContextPanel
                      sources={plan.sources}
                      previousSources={plan._ui.previousSources}
                      newSources={plan._ui.newSources}
                      isReplan={plan._ui.isReplan}
                    />

                    {revisionHistory.length > 0 && (
                      <div className="bg-white border border-stone-200/80 rounded-3xl p-5 shadow-sm editorial-shadow">
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                            Revision history
                          </h4>
                          <span className="text-[10px] font-bold text-stone-400">
                            Latest: v{plan._ui.revision}
                          </span>
                        </div>
                        <div className="space-y-3">
                          {revisionHistory.slice(-3).map((revision) => (
                            <div
                              key={revision.id}
                              className="rounded-2xl border border-stone-200/70 bg-stone-50/40 p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                                  v{revision.id}
                                </span>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                                  {revision.fallbackUsed ? "fallback" : revision.provider}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-serif font-bold leading-snug text-stone-800">
                                {revision.routeTitle}
                              </p>
                              <p className="mt-1 line-clamp-2 text-[10px] font-medium leading-relaxed text-stone-500">
                                {revision.prompt}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div className="bg-white border border-stone-200/80 rounded-3xl p-6 space-y-4 shadow-sm relative z-10 editorial-shadow">
                  <h4 className="text-xs font-bold text-stone-500 flex items-center gap-1.5 uppercase tracking-wider">
                    <Calendar className="w-4 h-4 text-brand-500" aria-hidden="true" /> Match Day Checklist
                  </h4>
                  <ul className="space-y-3.5 text-xs text-stone-700 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                      <span className="font-semibold leading-relaxed">Transit passes are free with valid World Cup match tickets.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                      <span className="font-semibold leading-relaxed">Bag inspections occur at all stadium gates. Avoid luggage.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                      <span className="font-semibold leading-relaxed">Verify passport requirements for cross-border transit.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-stone-200 py-8 px-6 text-stone-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-semibold">
          <span>&copy; 2026 GreenRoute. Built for Google Cloud Rapid Agent Hackathon.</span>
          <div className="flex gap-6">
            <span className="hover:text-stone-600 cursor-pointer">Terms</span>
            <span className="hover:text-stone-600 cursor-pointer">Privacy</span>
            <span className="hover:text-stone-600 cursor-pointer">Documentation</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
