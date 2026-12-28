"use client";

import { trackEvent } from "@/lib/analytics";
import { WeatherIcon } from "@/lib/weather-icons";
import { SectionHeader } from "@/components/ui/section-header";
import { tempTrackGradient } from "@/lib/daily-track";
import type { DailyWeather } from "@/lib/weather";
import { weekAhead } from "@/lib/week-ahead";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface Props {
  daily: DailyWeather | undefined;
  /** The place's slug: the card's link goes to its full forecast. */
  slug: string;
}

/**
 * "Next 7 days": one quiet row per day (the day, its sky and chance of rain,
 * the low, the day's pill on the week's temperature track, the high), the shape
 * of Apple Weather's ten-day card. It is the answer to "what is the week like"
 * on the page itself; the full forecast (the chart, feels-like, wind and UV per
 * day) stays one tap away. Leaves itself out when the forecast cannot fill two
 * days, so it is never an empty box.
 */
export function WeekAheadCard({ daily, slug }: Props) {
  const tr = useTranslate();
  const week = weekAhead(daily);
  if (!week) return null;
  const gradient = tempTrackGradient(week.min, week.max);

  return (
    <section aria-labelledby="week-ahead-heading" data-week-ahead>
      <div className="baobab">
        <SectionHeader
          headingId="week-ahead-heading"
          title={tr("Next 7 days")}
          action={{
            label: "7-day forecast →",
            href: `/${slug}/forecast#daily-forecast-heading`,
            onClick: () =>
              trackEvent("forecast_opened", { source: "week_ahead" }),
          }}
        />
        {/* Every row is the same height whether or not it has a chance of rain
            under its icon (3.25rem, over the 45px floor, and it grows with
            the text size). */}
        <ol className="mt-3 space-y-1" aria-label={tr("Next 7 days")}>
          {week.rows.map((row) => (
            <li
              key={row.date}
              aria-label={tr(
                `${tr(row.dayName)} ${row.dateNum}: ${row.label}, high ${row.high} degrees, low ${row.low} degrees${row.rainPct !== null ? `, ${row.rainPct} percent chance of rain` : ""}`,
              )}
              className="flex min-h-[3.25rem] items-center gap-2 border-t border-border first:border-t-0 sm:gap-3"
            >
              <span className="w-12 shrink-0 text-base font-semibold text-text-primary">
                {tr(row.dayName)}
              </span>
              <span className="flex w-10 shrink-0 flex-col items-center">
                <WeatherIcon
                  icon={row.icon}
                  size={20}
                  className="text-primary"
                />
                {row.rainPct !== null && (
                  <span className="text-base font-semibold leading-none text-rain">
                    {row.rainPct}%
                  </span>
                )}
              </span>
              <span className="w-9 shrink-0 text-right text-base tabular-nums text-text-tertiary">
                {row.low}°
              </span>
              {/* The week's track, and this day's low-to-high pill as a window
                  onto its one gradient (the same colours as the full forecast). */}
              <span
                className="relative mx-1 h-2 flex-1 rounded-full bg-temp-bar-track"
                aria-hidden="true"
              >
                <span
                  className="absolute inset-y-0 overflow-hidden rounded-full ring-1 ring-wx-outline"
                  style={{
                    left: `${row.window.left}%`,
                    width: `${row.window.width}%`,
                  }}
                >
                  <span
                    className="absolute inset-y-0"
                    style={{
                      left: `${row.window.innerLeft}%`,
                      width: `${row.window.innerWidth}%`,
                      backgroundImage: gradient,
                    }}
                  />
                </span>
              </span>
              <span className="w-9 shrink-0 text-base font-semibold tabular-nums text-text-primary">
                {row.high}°
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
