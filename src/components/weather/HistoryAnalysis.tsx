"use client";

import { useState, useCallback } from "react";
import { SparklesIcon } from "@/lib/weather-icons";
import { Button } from "@/components/ui/button";
import { SafeMarkdown } from "@/components/ui/safe-markdown";
import { useAppStore } from "@/lib/store";
import { trackEvent } from "@/lib/analytics";
import { postWorker, workerErrorMessage } from "@/lib/weather-api";
import { ShamwariCTA } from "./ShamwariCTA";
import { LoadingNotice } from "@/components/ui/loading-notice";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface HistoryAnalysisProps {
  locationSlug: string;
  locationName: string;
  days: number;
  dataPoints: number;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HistoryAnalysis({
  locationSlug,
  locationName,
  days,
  dataPoints,
}: HistoryAnalysisProps) {
  const tr = useTranslate();
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedActivities = useAppStore((s) => s.selectedActivities);

  const analyze = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // The Worker reads the same history the page shows (recorded days,
      // archive days, and a fetch for the rest). There is no other route.
      const res = await postWorker("ai/history/analyze", {
        location: locationSlug,
        days,
        ...(selectedActivities.length > 0 && {
          activities: selectedActivities,
        }),
      });

      if (!res.ok) throw new Error(await workerErrorMessage(res));

      const data = await res.json();
      setAnalysis(data.analysis);
      trackEvent("history_analysis", { location: locationSlug, days });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate analysis. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [locationSlug, days, selectedActivities]);

  const shamwariContext = {
    source: "history" as const,
    locationSlug,
    locationName,
    historyDays: days,
    historyAnalysis: analysis ?? undefined,
    activities: selectedActivities,
  };

  return (
    <section
      aria-labelledby="history-analysis-heading"
      className="baobab border-mineral-tanzanite/40"
    >
      <div className="flex items-center gap-2">
        <div className="hoopoe">
          <SparklesIcon size={14} className="text-primary" />
        </div>
        <h2 id="history-analysis-heading" className="giraffe">
          {tr("AI Analysis")}
        </h2>
      </div>

      {!analysis && !loading && !error && (
        <div className="mt-3">
          <p className="text-base text-text-secondary">
            {tr(`Let Shamwari analyze ${dataPoints} data points for `)}
            <strong>{locationName}</strong>
            {tr(
              ` over ${days} days to identify trends, patterns, and activity recommendations.`,
            )}
          </p>
          <Button
            onClick={analyze}
            size="sm"
            className="mt-3 min-h-[var(--touch-target-min)]"
            aria-label={tr("Analyze weather history with AI")}
          >
            <SparklesIcon size={14} className="mr-1.5" />
            {tr("Analyze with Shamwari")}
          </Button>
        </div>
      )}

      {loading && (
        <LoadingNotice
          className="mt-3"
          label={tr(`Analyzing ${days}-day history...`)}
          textClassName="text-base text-text-secondary"
        />
      )}

      {error && (
        <div className="mt-3">
          <p className="text-base text-destructive">{tr(error)}</p>
          <Button
            onClick={analyze}
            size="sm"
            variant="outline"
            className="mt-2 min-h-[var(--touch-target-min)]"
          >
            {tr("Try again")}
          </Button>
        </div>
      )}

      {analysis && (
        <div className="mt-3">
          <SafeMarkdown content={analysis} size="sm" className="break-words" />

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <Button
              onClick={analyze}
              size="sm"
              variant="outline"
              className="min-h-[var(--touch-target-min)] text-base"
            >
              {tr("Re-analyze")}
            </Button>
            <ShamwariCTA
              context={shamwariContext}
              label={tr("Discuss in Shamwari")}
              variant="primary"
            />
          </div>
        </div>
      )}
    </section>
  );
}
