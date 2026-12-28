"use client";

import { useMemo } from "react";
import type { Activity } from "@/lib/activities";
import type { WeatherData, WeatherInsights } from "@/lib/weather";
import type { CategoryStyle } from "@/lib/suitability-cache";
import type { SuitabilityRuleDoc } from "@/lib/db";
import { ActivityIcon } from "@/lib/activity-icon";
import { evaluateSuitability } from "@/lib/suitability";
import { feasibilitySeries } from "@/lib/activity-feasibility";
import { getActivityTips } from "@/lib/activity-tips";
import { FeasibilityChart } from "./charts/FeasibilityChart";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// ---------------------------------------------------------------------------
// Default category style (when API data hasn't loaded yet)
// ---------------------------------------------------------------------------

const DEFAULT_STYLE: CategoryStyle = {
  bg: "bg-primary/10",
  border: "border-primary",
  text: "text-primary",
  badge: "bg-primary text-primary-foreground",
};

// ---------------------------------------------------------------------------
// ActivityCard — suitability card for a single activity: current rating
// badge + detail, a 24h feasibility trend line, and weather-driven tips
// ---------------------------------------------------------------------------

/** DOM id of an activity's card; the advice sheet scrolls to it. */
export function activityCardAnchorId(activityId: string): string {
  return `activity-card-box-${activityId}`;
}

export interface ActivityCardProps {
  activity: Activity;
  insights: WeatherInsights;
  dbRules: Map<string, SuitabilityRuleDoc>;
  categoryStyles: Record<string, CategoryStyle>;
  /** Full weather payload — powers the feasibility trend + tips. Optional so
   *  the card still renders (badge + detail only) without forecast data. */
  weather?: WeatherData;
}

export function ActivityCard({
  activity,
  insights,
  dbRules,
  categoryStyles,
  weather,
}: ActivityCardProps) {
  const tr = useTranslate();
  const style = categoryStyles[activity.category] ?? DEFAULT_STYLE;
  const rating = evaluateSuitability(activity, insights, dbRules);
  // The card's whole border takes the category mineral (style.border); there
  // is no single-side accent stripe (Mzizi: solid border on all four sides).

  // 24h feasibility trend — evaluates the same DB rule against each forecast
  // hour. Empty when rules haven't loaded or hourly data is missing.
  const trend = useMemo(
    () =>
      weather
        ? feasibilitySeries(
            activity,
            weather.hourly,
            dbRules,
            24,
            weather.utc_offset_seconds,
          )
        : [],
    [activity, weather, dbRules],
  );

  // Weather-driven tips (deterministic, category-aware)
  const tips = useMemo(
    () => (weather ? getActivityTips(activity, weather) : []),
    [activity, weather],
  );

  const headingId = `activity-card-${activity.id}`;

  return (
    <div
      id={activityCardAnchorId(activity.id)}
      tabIndex={-1}
      className={`baobab scroll-mt-4 ${style.border}`}
      role="group"
      aria-labelledby={headingId}
    >
      <div className="flex items-center gap-3">
        {/* Activity icon */}
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.bg}`}
        >
          <span className={style.text} aria-hidden="true">
            <ActivityIcon
              activity={activity.id}
              icon={activity.icon}
              size={18}
            />
          </span>
        </div>
        {/* Activity info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p
              id={headingId}
              className="text-base font-semibold text-text-primary"
            >
              {tr(activity.label)}
            </p>
            <span
              className={`rounded-[var(--radius-badge)] px-2.5 py-0.5 text-base font-bold ${rating.bgClass} ${rating.colorClass}`}
            >
              {tr(rating.label)}
            </span>
            {rating.metric && (
              <span className="ml-auto text-base font-medium text-text-tertiary tabular-nums">
                {tr(rating.metric)}
              </span>
            )}
          </div>
          <p className="mt-1 text-base text-text-secondary">
            {tr(rating.detail)}
          </p>
        </div>
      </div>

      {/* 24h feasibility trend */}
      {trend.length >= 2 && (
        <div className="mt-3">
          <p className="dove mb-1">{tr("Next 24 hours")}</p>
          <FeasibilityChart points={trend} category={activity.category} />
        </div>
      )}

      {/* Weather-driven tips */}
      {tips.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {tips.map((tip) => (
            <li
              key={tip}
              className="flex gap-2 text-base text-text-secondary leading-relaxed"
            >
              <span
                className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${style.bg}`}
                aria-hidden="true"
              />
              {tr(tip)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
