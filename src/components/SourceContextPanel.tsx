"use client";

import React from "react";
import { SourceSnippet } from "@/lib/agent/types";
import { Link2, ShieldCheck, Map, HelpCircle, Key, FileText } from "lucide-react";

interface SourceContextPanelProps {
  sources: SourceSnippet[];
  previousSources?: SourceSnippet[];
  newSources?: SourceSnippet[];
  isReplan?: boolean;
}

export const SourceContextPanel: React.FC<SourceContextPanelProps> = ({
  sources,
  previousSources = [],
  newSources = [],
  isReplan = false,
}) => {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "transit":
        return <Map className="w-3.5 h-3.5" aria-hidden="true" />;
      case "accessibility":
        return <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />;
      default:
        return <FileText className="w-3.5 h-3.5" aria-hidden="true" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "transit":
        return "bg-brand-100/60 text-brand-800 border-brand-200/80";
      case "accessibility":
        return "bg-amber-50/80 text-amber-800 border-amber-200/80";
      case "border":
        return "bg-stone-100 text-stone-800 border-stone-200";
      case "stadium":
        return "bg-brand-50 text-brand-700 border-brand-200/60";
      default:
        return "bg-stone-50 text-stone-700 border-stone-200";
    }
  };

  const renderSourceCard = (source: SourceSnippet, index: number) => {
    const hasExternalSource =
      source.sourceUrl && source.sourceUrl !== "#" && source.sourceUrl.startsWith("http");

    return (
      <div
        key={`${source.title}-${index}`}
        className="border border-stone-200/65 rounded-2xl p-4 bg-stone-50/20 hover:bg-stone-50/50 transition-all duration-300"
      >
      <div className="flex justify-between items-start gap-3 mb-2.5 flex-wrap">
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border flex items-center gap-1.5 ${getCategoryColor(source.category)}`}>
          {getCategoryIcon(source.category)}
          {source.category}
        </span>

        {hasExternalSource ? (
          <a
            href={source.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-brand-500 hover:text-brand-600 font-bold flex items-center gap-1 hover:underline"
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" /> Source Doc
          </a>
        ) : (
          <span className="text-[10px] text-stone-400 font-bold flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Curated Note
          </span>
        )}
      </div>

      <h4 className="text-xs font-serif font-bold text-stone-850 mb-2 leading-snug">{source.title}</h4>

      <blockquote className="border-l-2 border-brand-200 pl-3 py-1.5 my-2.5 text-xs italic text-stone-500 bg-white/70 rounded-r-lg">
        {source.snippet}
      </blockquote>

      <div className="flex items-center gap-1.5 text-[10px] text-stone-400 font-semibold mt-3 bg-white px-2.5 py-1.5 rounded-xl border border-stone-200/60">
        <Key className="w-3 h-3 text-brand-500" aria-hidden="true" />
        <span>Reason cited: {source.reasonUsed}</span>
      </div>
      </div>
    );
  };

  const renderSection = (title: string, sectionSources: SourceSnippet[]) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
          {title}
        </span>
        <span className="text-[10px] font-bold text-stone-400">
          {sectionSources.length}
        </span>
      </div>
      {sectionSources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50/30 px-4 py-5 text-center">
          <span className="text-xs font-medium text-stone-400">No sources in this group.</span>
        </div>
      ) : (
        <div className="space-y-4.5">{sectionSources.map(renderSourceCard)}</div>
      )}
    </div>
  );

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 p-6 shadow-sm editorial-shadow">
      <h3 className="text-base font-serif font-bold text-stone-850 flex items-center gap-2 mb-3">
        <ShieldCheck className="w-5 h-5 text-brand-500" aria-hidden="true" /> Sourced Document Context
      </h3>
      <p className="text-xs text-stone-500 mb-5 leading-relaxed">
        The planning agent retrieved source-backed or clearly curated travel context from the Elastic index to anchor this itinerary:
      </p>

      {sources.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-stone-200 rounded-2xl bg-stone-50/30">
          <HelpCircle className="w-8 h-8 text-stone-300 mx-auto mb-2" aria-hidden="true" />
          <span className="text-xs text-stone-400 font-medium">No verified sources cited yet.</span>
        </div>
      ) : isReplan ? (
        <div className="space-y-6">
          {renderSection("New in this replan", newSources)}
          {renderSection("Used before", previousSources)}
        </div>
      ) : (
        <div className="space-y-4.5">{sources.map(renderSourceCard)}</div>
      )}
    </div>
  );
};

export default SourceContextPanel;
