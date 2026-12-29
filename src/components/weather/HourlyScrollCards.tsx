"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { WeatherIcon, nightIcon } from "@/lib/weather-icons";
import { weatherCodeToInfo, type HourlyWeather } from "@/lib/weather";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { SectionHeader } from "@/components/ui/section-header";
import { trackEvent } from "@/lib/analytics";
import { useHydrated } from "@/lib/use-hydrated";
import { withNowReading, type NowReading } from "@/lib/hourly-now";
import {
  currentHourIndex,
  locationClockLabel,
  resolveOffsetSeconds,
} from "@/lib/location-time";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** Accessible name for the focusable horizontal scroll region. */
export const HOURLY_SCROLL_LABEL = "Hourly forecast, scroll horizontally";

interface Props {
  hourly: HourlyWeather;
  /** The location's UTC offset (payload `utc_offset_seconds`). "Now" and
   *  every hour label are read in the PLACE's time, not the viewer's. */
  utcOffsetSeconds?: number;
  /** Panel heading (e.g. "Conditions") with an optional "Full forecast"
   *  action. `headingId` is the id the section's `aria-labelledby` points at. */
  heading?: {
    headingId: string;
    title: string;
    action?: { label: string; href: string };
  };
  /** "sky" paints the translucent bordered card the location page shows
   *  right under the sky hero (`.kestrel-card`); "card" is the ordinary
   *  opaque card used wherever the strip sits lower in the page. */
  variant?: "sky" | "card";
  /** Quiet line at the foot of the card (the season). */
  footer?: ReactNode;
  /**
   * The current reading (the hero's numeral and sky). The first cell is
   * labelled "Now", so it shows this, not the forecast for the hour: the
   * hero and this strip then never name two different "now" temperatures.
   */
  now?: NowReading;
}

/**
 * The Conditions card: the horizontal hour-by-hour strip (a glyph, the
 * temperature and the chance of rain for each of the next 24 hours). The
 * one-sentence outlook is the hero's, not repeated here. Renders eagerly right
 * under the hero on the location page.
 */
export function HourlyScrollCards({
  hourly,
  utcOffsetSeconds,
  heading,
  variant = "card",
  footer,
  now,
}: Props) {
  const tr = useTranslate();
  // The start of the strip is chosen from the current instant (`new Date()`)
  // read in the LOCATION's offset, which the server can't match at SSR time
  // (it renders minutes earlier, possibly a different hour) — computing it
  // during hydration would slice a different set of hours and mismatch the
  // server HTML (React error 418). Gate on `useHydrated()`: the server and the
  // first client render both start at index 0 (identical HTML), then after
  // hydration we advance to the current hour and label the first card "Now".
  const hydrated = useHydrated();
  const offset = resolveOffsetSeconds(utcOffsetSeconds);
  const start = hydrated ? currentHourIndex(hourly.time, offset) : 0;
  const hours = hourly.time.slice(start, start + 24);

  // The horizontal scroller is Radix's Viewport, which ScrollArea doesn't let
  // us attribute directly. Keyboard users need it focusable (axe:
  // scrollable-region-focusable), so set the focus/landmark attributes on the
  // viewport element once it mounts. Radix never manages these attributes, so
  // they survive re-renders.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport) return;
    viewport.tabIndex = 0;
    viewport.setAttribute("role", "region");
    viewport.setAttribute("aria-label", tr(HOURLY_SCROLL_LABEL));
    // One event the first time the strip moves under a finger or a key: is the
    // strip used, or only looked at?
    const onScroll = () => trackEvent("hourly_scrolled", {});
    viewport.addEventListener("scroll", onScroll, {
      once: true,
      passive: true,
    });
    return () => viewport.removeEventListener("scroll", onScroll);
  }, [tr]);

  return (
    <div
      data-hourly-strip
      data-sky-card={variant === "sky" ? "" : undefined}
      className={
        variant === "sky"
          ? "kestrel-card overflow-hidden"
          : "baobab overflow-hidden shadow-none"
      }
    >
      {heading && (
        <SectionHeader
          headingId={heading.headingId}
          title={tr(heading.title)}
          action={
            heading.action && {
              ...heading.action,
              onClick: () =>
                trackEvent("forecast_opened", { source: "hourly" }),
            }
          }
        />
      )}
      <ScrollArea className="mt-3 w-full" type="hover" viewportRef={scrollRef}>
        <div
          className="flex gap-2.5 pb-2 [overscroll-behavior-x:contain]"
          role="list"
          aria-label={tr("Hourly weather forecast")}
        >
          {hours.map((time, i) => {
            const idx = start + i;
            const isNow = hydrated && i === 0;
            // The "Now" cell is the current reading (see `withNowReading`).
            const cell = withNowReading(
              {
                temperature: hourly.temperature_2m[idx],
                weatherCode: hourly.weather_code[idx],
                isDay: hourly.is_day[idx],
              },
              isNow ? now : null,
            );
            const info = weatherCodeToInfo(cell.weatherCode);
            const isDay = cell.isDay;
            const temp = Math.round(cell.temperature);
            const timeLabel = isNow ? "Now" : locationClockLabel(time, offset);
            return (
              <div
                key={time}
                role="listitem"
                aria-label={tr(`${timeLabel}: ${temp} degrees, ${info.label}`)}
                className="flex min-w-[60px] flex-col items-center gap-1.5 rounded-[var(--radius-input)] bg-surface-base px-2.5 py-2 transition-colors hover:bg-surface-elevated"
              >
                <span className="text-base font-normal text-text-secondary">
                  {tr(timeLabel)}
                </span>
                <WeatherIcon
                  icon={isDay ? info.icon : nightIcon(info.icon)}
                  size={20}
                  className="text-primary"
                />
                <span className="text-base font-semibold text-text-primary">
                  {temp}°
                </span>
                {(hourly.precipitation_probability?.[idx] ?? 0) > 0 && (
                  <span className="text-base font-semibold text-rain">
                    {hourly.precipitation_probability[idx]}%
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
      {footer && (
        <div className="mt-3 flex justify-center border-t border-border pt-3">
          {footer}
        </div>
      )}
    </div>
  );
}
