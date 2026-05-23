"use client";

import React from "react";
import { ItineraryStep } from "@/lib/agent/types";
import {
  Footprints,
  Bus,
  Train,
  Car,
  Plane,
  Trophy,
  HelpCircle,
  ShieldAlert,
  Info
} from "lucide-react";

interface ItineraryTimelineProps {
  steps: ItineraryStep[];
  backupPlan: string;
  assumptions: string[];
}

export const ItineraryTimeline: React.FC<ItineraryTimelineProps> = ({
  steps,
  backupPlan,
  assumptions,
}) => {
  const getStepIcon = (mode?: string) => {
    switch (mode) {
      case "walk":
        return <Footprints className="w-4 h-4 text-amber-800" aria-hidden="true" />;
      case "bus":
        return <Bus className="w-4 h-4 text-brand-700" aria-hidden="true" />;
      case "train":
        return <Train className="w-4 h-4 text-stone-700" aria-hidden="true" />;
      case "car":
      case "rideshare":
        return <Car className="w-4 h-4 text-stone-600" aria-hidden="true" />;
      case "flight":
        return <Plane className="w-4 h-4 text-accent-600" aria-hidden="true" />;
      case "stadium":
        return <Trophy className="w-4 h-4 text-brand-650" aria-hidden="true" />;
      default:
        return <Info className="w-4 h-4 text-stone-500" aria-hidden="true" />;
    }
  };

  const getIconBackground = (mode?: string) => {
    switch (mode) {
      case "walk":
        return "bg-amber-50 border-amber-200/80";
      case "bus":
        return "bg-brand-100 border-brand-200/60";
      case "train":
        return "bg-stone-100 border-stone-200/80";
      case "car":
      case "rideshare":
        return "bg-stone-50 border-stone-200";
      case "flight":
        return "bg-accent-100 border-accent-200/60";
      case "stadium":
        return "bg-brand-100 border-brand-200/80";
      default:
        return "bg-stone-50 border-stone-200/80";
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm editorial-shadow">
      <h3 className="text-base font-serif font-bold text-stone-850 mb-6">Match-Day Travel Itinerary</h3>
      
      {/* Timeline List */}
      <div className="relative border-l-2 border-stone-200/60 ml-4 pl-8 space-y-6 mb-6">
        {steps.map((step, index) => {
          return (
            <div key={index} className="relative">
              {/* Timeline marker node */}
              <div
                className={`absolute -left-[45px] top-0.5 flex items-center justify-center w-8 h-8 rounded-full border shadow-sm transition-all bg-white ${getIconBackground(
                  step.mode
                )}`}
              >
                {getStepIcon(step.mode)}
              </div>
              
              <div>
                <span className="text-xs font-bold text-stone-400 block mb-0.5 tabular-nums">{step.time}</span>
                <h4 className="text-sm font-serif font-bold text-stone-800 flex items-center gap-2">
                  {step.title}
                </h4>
                <p className="text-xs text-stone-600 font-medium mt-1 leading-relaxed">{step.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Assumptions Box */}
      {assumptions.length > 0 && (
        <div className="bg-stone-50/50 border border-stone-200/60 rounded-2xl p-5 mb-4">
          <h4 className="text-xs font-bold text-stone-600 flex items-center gap-1.5 mb-2 uppercase tracking-wide">
            <HelpCircle className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" /> Planning Assumptions
          </h4>
          <ul className="list-disc list-inside space-y-1.5 pl-1">
            {assumptions.map((assumption, idx) => (
              <li key={idx} className="text-xs text-stone-650 font-medium">
                {assumption}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Backup Plan Box */}
      {backupPlan && (
        <div className="bg-amber-50/50 border border-amber-200/60 rounded-2xl p-5">
          <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1.5 uppercase tracking-wide">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" /> Contingency (Backup Plan)
          </h4>
          <p className="text-xs text-amber-800 font-medium leading-relaxed">{backupPlan}</p>
        </div>
      )}
    </div>
  );
};
export default ItineraryTimeline;
