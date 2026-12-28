"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// ---------------------------------------------------------------------------
// Generic section skeleton (backward-compatible default)
// ---------------------------------------------------------------------------

export function SectionSkeleton({ className }: { className?: string } = {}) {
  const tr = useTranslate();
  return (
    <div
      className={`chameleon ${className ?? "h-32"}`}
      role="status"
      aria-label={tr("Loading section")}
    />
  );
}

// ---------------------------------------------------------------------------
// Community Reports skeleton
// Matches: heading + button row, then empty-state text line
// ---------------------------------------------------------------------------

export function ReportsSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="space-y-3"
      role="status"
      aria-label={tr("Loading community reports")}
    >
      {/* Header row: heading + button */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-[48px] w-32 rounded-[var(--radius-input)]" />
      </div>
      {/* Empty-state text placeholder */}
      <Skeleton className="h-4 w-72" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hourly Forecast skeleton
// Matches: card > heading, chart area, horizontal scroll of hourly items
// ---------------------------------------------------------------------------

export function HourlyForecastSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="baobab"
      role="status"
      aria-label={tr("Loading hourly forecast")}
    >
      {/* Heading */}
      <Skeleton className="h-6 w-44" />
      {/* Chart area */}
      <Skeleton className="mt-4 aspect-[16/5] w-full rounded-[var(--radius-card)]" />
      {/* Horizontal scroll items */}
      <div className="mt-5 flex gap-4 overflow-hidden sm:gap-5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="flex min-w-[72px] shrink-0 flex-col items-center gap-2.5 rounded-[var(--radius-input)] bg-surface-base px-3.5 py-3.5"
          >
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-4 w-8" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Activity Insights skeleton
// Matches: SectionHeader + 2-3 activity cards with icon circle + text rows
// ---------------------------------------------------------------------------

export function ActivityInsightsSkeleton() {
  const tr = useTranslate();
  return (
    <div role="status" aria-label={tr("Loading activity insights")}>
      {/* Section header: title + Edit action */}
      <div className="mb-[var(--space-stack)] flex items-center justify-between">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-10" />
      </div>
      {/* 2 activity cards */}
      <div className="flex flex-col gap-[var(--space-stack)]">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="baobab flex items-center gap-4">
            {/* Icon circle */}
            <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
            {/* Text rows */}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-16 rounded-[var(--radius-badge)]" />
              </div>
              <Skeleton className="h-3.5 w-full max-w-[280px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Daily Forecast skeleton
// Matches: card > heading, chart area, 7 daily rows
// ---------------------------------------------------------------------------

export function DailyForecastSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="baobab"
      role="status"
      aria-label={tr("Loading daily forecast")}
    >
      {/* Heading */}
      <Skeleton className="h-6 w-36" />
      {/* Chart area */}
      <Skeleton className="mt-4 aspect-[16/5] w-full rounded-[var(--radius-card)]" />
      {/* 7 daily rows */}
      <div className="mt-5 space-y-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-[var(--radius-input)] bg-surface-base px-3.5 py-3.5 min-h-[var(--touch-target-min)] sm:gap-4"
          >
            {/* Day + date */}
            <div className="flex w-12 shrink-0 flex-col items-center gap-1 sm:w-14">
              <Skeleton className="h-3.5 w-8" />
              <Skeleton className="h-5 w-6" />
            </div>
            {/* Icon */}
            <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
            {/* Low temp */}
            <Skeleton className="h-4 w-7 shrink-0" />
            {/* Temp bar */}
            <Skeleton className="mx-1 h-2 flex-1 rounded-full" />
            {/* High temp */}
            <Skeleton className="h-4 w-7 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// AI Summary skeleton
// Matches: card with tanzanite left border, sparkles icon + heading, 5 text lines
// ---------------------------------------------------------------------------

export function AISummarySkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="baobab border-tanzanite/40"
      role="status"
      aria-label={tr("Loading AI summary")}
    >
      {/* Header: icon + title */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-5 w-5 rounded-[var(--radius-sm)]" />
        <Skeleton className="h-6 w-56" />
      </div>
      {/* Markdown content lines */}
      <div className="mt-4 space-y-2.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// AI Summary Chat skeleton
// Matches: collapsed state with tanzanite left border, header bar
// ---------------------------------------------------------------------------

export function AISummaryChatSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="acacia border-tanzanite/40 p-0"
      role="status"
      aria-label={tr("Loading follow-up chat")}
    >
      {/* Collapsed header */}
      <div className="flex items-center justify-between px-4 py-3 min-h-[var(--touch-target-min)]">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5 rounded-[var(--radius-sm)]" />
          <Skeleton className="h-5 w-48" />
        </div>
        <Skeleton className="h-5 w-5 rounded-[var(--radius-sm)]" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Map Preview skeleton
// Matches: card > heading + link row, 16:9 aspect map area
// ---------------------------------------------------------------------------

export function MapPreviewSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="baobab p-0 overflow-hidden"
      role="status"
      aria-label={tr("Loading weather map")}
    >
      {/* Header: heading + link */}
      <div className="flex items-center justify-between p-5 pb-2 sm:px-6">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-5 w-24" />
      </div>
      {/* Map area — wide, 4:3 in the side column, matches MapPreview */}
      <Skeleton className="aspect-[8/5] max-h-96 w-full rounded-none lg:aspect-[4/3]" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Air quality (wide) skeleton
// Matches: AQI card under the hero — header, big number, scale bar, sentence
// ---------------------------------------------------------------------------

export function AirQualityWideSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="chameleon mb-[var(--space-stack)] flex min-w-0 flex-col gap-3 p-[var(--space-card)]"
      role="status"
      aria-label={tr("Loading air quality")}
    >
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-10 w-20 rounded-[var(--radius-sm)]" />
      <Skeleton className="h-2 w-full rounded-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Air quality map skeleton
// Matches: AirQualityMapCard (8:5, 4:3 in the side column)
// ---------------------------------------------------------------------------

export function AirQualityMapSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="chameleon aspect-[8/5] max-h-96 w-full lg:aspect-[4/3]"
      role="status"
      aria-label={tr("Loading air quality map")}
    />
  );
}

// ---------------------------------------------------------------------------
// Haze panel skeleton
// Matches: a slim wide strip; HazePanel renders nothing when there is no haze
// ---------------------------------------------------------------------------

export function HazeSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="chameleon mb-[var(--space-stack)] h-20 w-full"
      role="status"
      aria-label={tr("Loading haze outlook")}
    />
  );
}

// ---------------------------------------------------------------------------
// Agriculture snapshot skeleton
// Matches: headline, 4 window tiles (2 → 4 cols), 6 metric tiles (2 → 3 cols), link
// ---------------------------------------------------------------------------

export function AgricultureSnapshotSkeleton() {
  const tr = useTranslate();
  return (
    <div
      role="status"
      aria-label={tr("Loading agriculture snapshot")}
      className="chameleon w-full space-y-4 p-[var(--space-card)]"
    >
      <div className="h-6 w-2/3 rounded-full bg-surface-dim" />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`w${i}`}
            className="h-16 rounded-[var(--radius-card)] bg-surface-dim"
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={`m${i}`}
            className="h-14 rounded-[var(--radius-card)] bg-surface-dim"
          />
        ))}
      </div>
      <div className="h-4 w-40 rounded-full bg-surface-dim" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Support Banner skeleton
// Matches: card with BMC-style layout — dot + heading, subtitle, badge
// ---------------------------------------------------------------------------

export function SupportBannerSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="rounded-[var(--radius-card)] border border-text-tertiary/20 bg-surface-card p-0 shadow-sm"
      role="status"
      aria-label={tr("Loading support banner")}
    >
      <div className="p-[var(--space-card)]">
        {/* Dot + heading */}
        <div className="flex items-center gap-3">
          <Skeleton className="h-3 w-3 shrink-0 rounded-full" />
          <Skeleton className="h-5 w-48" />
        </div>
        {/* Subtitle */}
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        {/* Badge */}
        <Skeleton className="mt-3 h-8 w-40 rounded-[var(--radius-badge)]" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Location Info skeleton
// Matches: card with heading + 4 info rows (province, elevation, coords, season)
// ---------------------------------------------------------------------------

export function LocationInfoSkeleton() {
  const tr = useTranslate();
  return (
    <div
      className="baobab"
      role="status"
      aria-label={tr("Loading location information")}
    >
      {/* Heading */}
      <Skeleton className="h-6 w-36" />
      {/* 4 info rows */}
      <div className="mt-5 space-y-3.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ENSO outlook skeleton
// Matches: card > heading + phase/strength badges, ONI line, impact lines
// ---------------------------------------------------------------------------

export function EnsoOutlookSkeleton() {
  const tr = useTranslate();
  return (
    <div className="baobab" role="status" aria-label={tr("Loading")}>
      {/* Heading */}
      <Skeleton className="h-6 w-56" />
      {/* Phase + strength badges */}
      <div className="mt-3 flex gap-2">
        <Skeleton className="h-6 w-20 rounded-[var(--radius-badge)]" />
        <Skeleton className="h-6 w-24 rounded-[var(--radius-badge)]" />
      </div>
      {/* ONI line */}
      <Skeleton className="mt-3 h-4 w-48" />
      {/* Impact lines */}
      <div className="mt-4 space-y-2.5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </div>
  );
}
