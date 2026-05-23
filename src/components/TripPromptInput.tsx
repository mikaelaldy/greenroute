"use client";

import React, { useState } from "react";
import { Send, MapPin, Sparkles, Accessibility, Ban, RotateCcw, X } from "lucide-react";

export interface TripSubmitOptions {
  isReplan: boolean;
}

interface TripPromptInputProps {
  onSubmit: (prompt: string, options: TripSubmitOptions) => void;
  isLoading: boolean;
  activePrompt: string;
  hasExistingPlan: boolean;
}

export const TripPromptInput: React.FC<TripPromptInputProps> = ({
  onSubmit,
  isLoading,
  activePrompt,
  hasExistingPlan,
}) => {
  const [prompt, setPrompt] = useState("");
  const [pendingReplanPrompt, setPendingReplanPrompt] = useState<string | null>(
    null
  );

  const samplePrompts = [
    {
      label: "Seattle ↔ Vancouver (Eco/No Car)",
      text: "I'm going to watch a World Cup match in Seattle, then another match in Vancouver. I prefer lower-carbon travel, medium budget, and I don't want to rent a car. Build me a practical itinerary.",
    },
    {
      label: "Replan: Dad Walking Limit (10 mins)",
      text: "Actually, I'm traveling with my dad and he can only walk 10 minutes at a time. Replan this itinerary.",
    },
    {
      label: "Seattle ↔ LA (Avoid Flights)",
      text: "I need to travel from Seattle to Los Angeles for a match. I want to avoid flights and keep carbon emissions low. Generate a timeline.",
    },
  ];

  const hasClearRoute = (text: string) => {
    const lower = text.toLowerCase();
    return (
      (lower.includes("seattle") && lower.includes("vancouver")) ||
      lower.includes("toronto") ||
      lower.includes("los angeles") ||
      lower.includes("mexico city")
    );
  };

  const shouldConfirmReplan = (text: string, quickReplan = false) => {
    if (!hasExistingPlan) return false;
    const lower = text.toLowerCase();
    return (
      quickReplan ||
      !hasClearRoute(text) ||
      [
        "actually",
        "instead",
        "change",
        "replan",
        "with my dad",
        "walking limit",
        "avoid",
        "no car",
        "no flights",
        "no flight",
      ].some((term) => lower.includes(term))
    );
  };

  const submitPrompt = (inputPrompt: string, isReplan: boolean) => {
    setPendingReplanPrompt(null);
    onSubmit(inputPrompt, { isReplan });
  };

  const handleSend = () => {
    if (prompt.trim() && !isLoading) {
      const isReplan = shouldConfirmReplan(prompt);
      if (isReplan && pendingReplanPrompt !== prompt) {
        setPendingReplanPrompt(prompt);
        return;
      }

      submitPrompt(prompt, isReplan);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Helper to highlight extracted constraints based on input prompt
  const renderConstraintChips = () => {
    const text = prompt || activePrompt;
    if (!text) return null;

    const lower = text.toLowerCase();
    const chips = [];

    if (lower.includes("vancouver") && lower.includes("seattle")) {
      chips.push(
        <span key="corridor" className="flex items-center gap-1.5 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-xs font-semibold border border-brand-200/60">
          <MapPin className="w-3.5 h-3.5 text-brand-600" aria-hidden="true" /> Seattle ↔ Vancouver
        </span>
      );
    }
    if (lower.includes("dad") || lower.includes("walk 10") || lower.includes("10 minutes") || lower.includes("walking limit")) {
      chips.push(
        <span key="walk" className="flex items-center gap-1.5 bg-amber-50 text-amber-800 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200/60">
          <Accessibility className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" /> Max Walk: 10 mins
        </span>
      );
    }
    if (lower.includes("no car") || lower.includes("avoid car") || lower.includes("don't want to rent")) {
      chips.push(
        <span key="car" className="flex items-center gap-1.5 bg-stone-100 text-stone-700 px-3 py-1 rounded-full text-xs font-semibold border border-stone-200">
          <Ban className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" /> No Car Rental
        </span>
      );
    }
    if (lower.includes("avoid flight") || lower.includes("no flight") || lower.includes("no plane")) {
      chips.push(
        <span key="flight" className="flex items-center gap-1.5 bg-stone-100 text-stone-700 px-3 py-1 rounded-full text-xs font-semibold border border-stone-200">
          <Ban className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" /> No Flights
        </span>
      );
    }

    if (chips.length === 0) return null;

    return (
      <div className="mt-4 flex flex-wrap gap-2 animate-fade-in">
        <span className="text-xs text-stone-500 self-center font-medium">Extracted constraints:</span>
        {chips}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 p-6 editorial-shadow">
      <h3 className="text-lg font-serif font-bold text-brand-500 flex items-center gap-2.5 mb-4">
        <Sparkles className="w-5 h-5 text-accent-500" aria-hidden="true" /> Plan Your Eco-Itinerary
      </h3>
      
      <div className="relative">
        <textarea
          value={prompt}
          onChange={(e) => {
            setPrompt(e.target.value);
            setPendingReplanPrompt(null);
          }}
          onKeyDown={handleKeyPress}
          placeholder="Describe your World Cup trip (e.g. Vancouver to Seattle, lowest carbon, dad walking limit…)"
          aria-label="Trip planning prompt"
          className="w-full min-h-[130px] pb-12 p-4 text-sm text-stone-800 placeholder-stone-400 bg-stone-50/50 border border-stone-200 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:border-transparent resize-none transition-all"
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !prompt.trim()}
          aria-label="Send trip request"
          className="absolute right-3.5 bottom-3.5 flex items-center justify-center w-10 h-10 bg-brand-500 hover:bg-brand-600 disabled:bg-stone-200 text-white rounded-xl transition-all shadow-sm hover:shadow disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {renderConstraintChips()}

      {pendingReplanPrompt && (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/80 p-4">
          <div>
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">
              Confirm replan
            </span>
            <p className="text-xs text-amber-800 font-medium mt-1 leading-relaxed">
              Update the latest itinerary using this follow-up context.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => submitPrompt(pendingReplanPrompt, true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-800 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-amber-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Replan
            </button>
            <button
              type="button"
              onClick={() => setPendingReplanPrompt(null)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 border-t border-stone-100 pt-5">
        <span className="text-xs font-bold text-stone-500 block mb-3 uppercase tracking-wider">Suggested Corridors</span>
        <div className="flex flex-col gap-2.5">
          {samplePrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setPrompt(p.text);
                if (shouldConfirmReplan(p.text, p.label.startsWith("Replan"))) {
                  setPendingReplanPrompt(p.text);
                  return;
                }
                submitPrompt(p.text, false);
              }}
              disabled={isLoading}
              className="text-left w-full px-4 py-3 rounded-xl text-xs text-stone-700 hover:bg-brand-100 hover:text-brand-700 border border-stone-200/80 hover:border-brand-200 transition-all font-semibold bg-stone-50/40 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
export default TripPromptInput;
