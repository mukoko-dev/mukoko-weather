"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import { SearchIcon, MapPinIcon, SparklesIcon } from "@/lib/weather-icons";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { weatherCodeToInfo } from "@/lib/weather";
import { trackEvent } from "@/lib/analytics";
import { ShamwariCTA } from "@/components/weather/ShamwariCTA";
import { useLocationQuickSearch } from "@/lib/use-location-quick-search";
import { Spinner } from "@/components/ui/spinner";
import { locationPath } from "@/lib/slug-migration";
import { postWorker, workerErrorMessage } from "@/lib/weather-api";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SearchResult {
  slug: string;
  name: string;
  province?: string;
  country?: string;
  tags?: string[];
  temperature?: number;
  weatherCode?: number;
  humidity?: number;
  windSpeed?: number;
}

interface SearchResponse {
  locations: SearchResult[];
  summary: string;
  /** `ai` when the model searched, `text` for the plain match. */
  source?: "ai" | "text";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ExploreSearch() {
  const tr = useTranslate();
  const [results, setResults] = useState<SearchResult[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Instant quick matches — the same shared debounced search used by the My
  // Weather modal's location picker — shown live as the user types, before
  // they commit to the slower AI-powered search below. This is the
  // "functions like other weather searches" part: type a city name, see it
  // immediately, same as every other location search in the app.
  const {
    query,
    setQuery,
    results: quickResults,
    loading: quickLoading,
  } = useLocationQuickSearch({ limit: 6 });

  const search = useCallback(
    async (searchQuery: string) => {
      const trimmed = searchQuery.trim();
      if (!trimmed || loading) return;

      setLoading(true);
      setError(null);
      setSearched(true);

      try {
        // The Worker answers with the model's search, or with a plain text
        // match when the model cannot (`source: "text"`).
        const res = await postWorker("ai/explore/search", { query: trimmed });

        if (!res.ok) throw new Error(await workerErrorMessage(res));

        const data: SearchResponse = await res.json();
        setResults(data.locations || []);
        setSummary(data.summary || null);
        // Note: query text is tracked (truncated to 100 chars) — disclosed in /privacy under custom event tracking
        trackEvent("explore_search", {
          query: trimmed.slice(0, 100),
          resultCount: (data.locations || []).length,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Search failed. Please try again.",
        );
        setResults([]);
        setSummary(null);
      } finally {
        setLoading(false);
      }
    },
    [loading],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    search(query);
  };

  const shamwariContext = {
    source: "explore" as const,
    exploreQuery: query,
    activities: [],
  };

  return (
    <section aria-labelledby="explore-search-heading" className="space-y-4">
      <div className="flex items-center gap-2">
        <SparklesIcon size={18} className="text-primary" />
        <h2 id="explore-search-heading" className="giraffe text-lg">
          {tr("Search")}
        </h2>
      </div>

      <p className="text-base text-text-secondary">
        {tr(
          'Type a city name for instant matches, or search naturally — try "farming areas with low frost risk" or "safari destinations with warm weather" — for AI-powered results.',
        )}
      </p>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              "Search locations by weather, activity, or condition...",
            )}
            className="crane pl-9 pr-4 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={tr("Search locations")}
            disabled={loading}
          />
          <SearchIcon
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
            aria-hidden="true"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={loading || !query.trim()}
          className="min-w-[var(--touch-target-min)] shrink-0"
          aria-label={tr("Search")}
        >
          {loading ? (
            <Spinner className="border-primary-foreground" />
          ) : (
            <SearchIcon size={16} />
          )}
        </Button>
      </form>

      {/* Instant quick matches — same fast search everywhere else in the app
          uses, shown live as you type. The AI search below is a deliberate
          extra step (submit) since it's a slower, rate-limited AI call. */}
      {query.trim() && (
        <ul aria-label={tr("Quick location matches")} className="space-y-1">
          {quickLoading && quickResults.length === 0 && (
            <li
              className="h-10 animate-pulse rounded-[var(--radius-input)] bg-surface-base"
              role="status"
              aria-label={tr("Loading")}
            >
              <span className="sr-only">{tr("Loading")}</span>
            </li>
          )}
          {!quickLoading && quickResults.length === 0 && (
            <li className="py-2 text-center text-base text-text-tertiary">
              {tr(`No results for “${query.trim()}”`)}
            </li>
          )}
          {quickResults.map((loc) => (
            <li key={loc.slug}>
              <Link
                href={locationPath(loc.slug)}
                className="flex min-h-[var(--touch-target-min)] items-center gap-3 rounded-[var(--radius-input)] px-3 py-2 text-base text-text-primary hover:bg-surface-card transition-colors"
              >
                <MapPinIcon size={14} className="text-text-tertiary" />
                <div className="min-w-0 flex-1">
                  <span className="block truncate">{tr(loc.name)}</span>
                  {loc.province && (
                    <span className="block text-base text-text-tertiary truncate">
                      {tr(loc.province)}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <Alert variant="severe">
          <AlertDescription>{tr(error)}</AlertDescription>
        </Alert>
      )}

      {summary && (
        <div className="flex items-start gap-2 rounded-[var(--radius-card)] bg-primary/5 p-3">
          <SparklesIcon size={14} className="mt-0.5 shrink-0 text-primary" />
          <p className="text-base text-text-secondary">{tr(summary)}</p>
        </div>
      )}

      {searched && !loading && results.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {results.map((loc) => (
            <Link
              key={loc.slug}
              href={locationPath(loc.slug)}
              className="group card-interactive flex items-start gap-3.5 baobab p-5 focus-visible:outline-2 focus-visible:outline-primary min-h-[var(--touch-target-min)]"
            >
              <div className="hoopoe-lg transition-colors group-hover:bg-primary/20">
                <MapPinIcon size={16} className="text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-text-primary group-hover:text-primary transition-colors truncate">
                  {tr(loc.name)}
                </p>
                {loc.province && (
                  <p className="mt-0.5 text-base text-text-tertiary">
                    {tr(loc.province)}
                  </p>
                )}
                {loc.temperature != null && (
                  <div className="mt-1.5 flex items-center gap-2 text-base text-text-secondary">
                    <span className="font-medium">
                      {Math.round(loc.temperature)}°C
                    </span>
                    {loc.weatherCode != null && (
                      <span>
                        {tr(weatherCodeToInfo(loc.weatherCode).label)}
                      </span>
                    )}
                  </div>
                )}
                {loc.tags && loc.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {loc.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[var(--radius-badge)] bg-surface-dim px-2 py-0.5 text-base text-text-tertiary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {searched && !loading && results.length === 0 && !error && (
        <div className="rounded-[var(--radius-card)] bg-surface-card p-6 text-center">
          <p className="text-base text-text-secondary">
            {tr("No locations found. Try a different search term.")}
          </p>
        </div>
      )}

      {searched && results.length > 0 && (
        <div className="flex justify-center">
          <ShamwariCTA
            context={shamwariContext}
            label={tr("Ask Shamwari for more")}
            variant="subtle"
          />
        </div>
      )}
    </section>
  );
}
