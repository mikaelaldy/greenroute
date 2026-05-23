"use client";

import React from "react";
import { RouteOption } from "@/lib/agent/types";
import { Leaf, Clock, DollarSign, Check, AlertCircle, ArrowRight } from "lucide-react";

interface RouteComparisonProps {
  routes: RouteOption[];
  selectedRouteId: string;
  onSelectRoute: (id: string) => void;
}

export const RouteComparison: React.FC<RouteComparisonProps> = ({
  routes,
  selectedRouteId,
  onSelectRoute,
}) => {
  const getBadgeStyle = (label: string) => {
    switch (label) {
      case "lowest_carbon":
        return "bg-brand-100 text-brand-700 border-brand-200/60";
      case "fastest":
        return "bg-accent-100 text-accent-600 border-accent-200/60";
      default:
        return "bg-stone-100 text-stone-700 border-stone-200/60";
    }
  };

  const getLabelText = (label: string) => {
    switch (label) {
      case "lowest_carbon":
        return "Lowest Carbon";
      case "fastest":
        return "Fastest Option";
      default:
        return "Recommended";
    }
  };

  // Find the maximum carbon to display proportional comparison bars
  const maxCarbon = Math.max(...routes.map((r) => r.estimatedCarbonKg), 1);

  return (
    <div className="w-full">
      <h3 className="text-base font-serif font-bold text-stone-800 mb-4">Compare Route Options</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          const carbonPercentage = Math.max(5, (route.estimatedCarbonKg / maxCarbon) * 100);

          return (
            <div
              key={route.id}
              onClick={() => onSelectRoute(route.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectRoute(route.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Select route option: ${route.title}`}
              className={`cursor-pointer rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                isSelected
                  ? "border-brand-500 ring-2 ring-brand-500/10 shadow-md shadow-brand-500/5"
                  : "border-stone-200/80 hover:border-stone-300 hover:shadow-sm"
              }`}
            >
              <div>
                <div className="flex justify-between items-center mb-4">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${getBadgeStyle(route.label)}`}>
                    {getLabelText(route.label)}
                  </span>
                  {route.complexity === "high" && (
                    <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md font-bold uppercase tracking-wide">
                      Border Crossing
                    </span>
                  )}
                </div>

                <h4 className="text-base font-serif font-bold text-stone-800 mb-2">{route.title}</h4>

                <div className="flex items-center gap-1.5 flex-wrap mb-4 text-xs font-semibold text-stone-500">
                  {route.modeSequence.map((mode, i) => (
                    <React.Fragment key={i}>
                      <span className="capitalize">{mode}</span>
                      {i < route.modeSequence.length - 1 && (
                        <ArrowRight className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-3 mb-5 border-t border-stone-100 pt-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-stone-50 text-stone-600">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 block font-bold uppercase tracking-wider">Duration</span>
                      <span className="text-xs font-bold text-stone-700 tabular-nums">{route.estimatedDuration}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-stone-50 text-stone-600">
                      <DollarSign className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 block font-bold uppercase tracking-wider">Est. Cost</span>
                      <span className="text-xs font-bold text-stone-700 tabular-nums">{route.estimatedCost}</span>
                    </div>
                  </div>
                </div>

                {/* Carbon footprint rating bar */}
                <div className="mb-5 bg-stone-50/50 rounded-2xl p-4 border border-stone-200/60">
                  <div className="flex justify-between items-center text-xs font-semibold text-stone-600 mb-2">
                    <span className="flex items-center gap-1.5 font-bold">
                      <Leaf className="w-3.5 h-3.5 text-brand-500" aria-hidden="true" /> Emissions
                    </span>
                    <span className="font-bold text-stone-850 tabular-nums">{route.estimatedCarbonKg} kg CO₂e</span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-200/65 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        route.label === "lowest_carbon" ? "bg-brand-500" : route.label === "fastest" ? "bg-amber-600" : "bg-accent-500"
                      }`}
                      style={{ width: `${carbonPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Pros and Cons */}
                <div className="space-y-3.5 mb-5">
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1.5">Advantages</span>
                    <ul className="space-y-1.5">
                      {route.pros.map((pro, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-xs text-stone-650 font-medium">
                          <Check className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {route.cons.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1.5">Tradeoffs</span>
                      <ul className="space-y-1.5">
                        {route.cons.map((con, idx) => (
                          <li key={idx} className="flex items-start gap-1.5 text-xs text-stone-600 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <button
                tabIndex={-1}
                className={`w-full py-3 rounded-xl text-xs font-bold transition-all duration-300 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer ${
                  isSelected
                    ? "bg-brand-500 text-white border-transparent shadow-sm"
                    : "bg-white text-brand-500 border-brand-200/80 hover:bg-brand-100/50"
                }`}
              >
                {isSelected ? "Selected Option" : "Select Option"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default RouteComparison;
