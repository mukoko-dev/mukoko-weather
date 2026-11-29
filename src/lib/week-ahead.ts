/**
 * The rows of the location page's "Next 7 days" card, from the payload's daily
 * arrays: a day name, the day's sky, its chance of rain, and its low and high
 * with where they sit on the week's one temperature track.
 *
 * Pure (no React, no clock): the days are the PLACE's calendar days ("YYYY-MM-DD"
 * in the place's zone), read as UTC calendar dates so a viewer west of UTC never
 * sees the 7th as the 6th. The first day is "Today" because the forecast's first
 * day is the place's today. A day with no readable high and low is left out,
 * never drawn as NaN, and fewer than two readable days is no card at all.
 */

import { weatherCodeToInfo, type DailyWeather } from "./weather";
import { RAIN_CHANCE_MENTION_PCT } from "./hourly-summary";
import { tempPercent } from "./daily-track";
import { trackWindow, type TrackWindow } from "./scale-blend";

/** Days in the card. */
export const WEEK_AHEAD_DAYS = 7;

export interface WeekAheadRow {
  /** The place's calendar day, "YYYY-MM-DD" (a React key). */
  date: string;
  /** "Today", then "Mon", "Tue", ... */
  dayName: string;
  /** The day of the month, for a screen reader: "Mon 30". */
  dateNum: number;
  /** The day's condition in words ("Light drizzle"). */
  label: string;
  /** The day's icon name (see `weatherCodeToInfo`). */
  icon: string;
  /** Whole °C. */
  high: number;
  low: number;
  /** The chance of rain, % (whole), or null when it is below what is worth saying. */
  rainPct: number | null;
  /** This day's pill on the week's track (see `trackWindow`). */
  window: TrackWindow;
}

export interface WeekAhead {
  rows: WeekAheadRow[];
  /** The coolest low and warmest high of the week, whole °C: the track's ends. */
  min: number;
  max: number;
}

const finite = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** The card's rows, or null when the forecast cannot fill at least two days. */
export function weekAhead(
  daily: DailyWeather | null | undefined,
  days: number = WEEK_AHEAD_DAYS,
): WeekAhead | null {
  const times = daily?.time;
  if (!daily || !Array.isArray(times)) return null;
  const valid: Array<{
    i: number;
    date: string;
    high: number;
    low: number;
  }> = [];
  for (let i = 0; i < Math.min(times.length, days); i++) {
    const high = daily.temperature_2m_max?.[i];
    const low = daily.temperature_2m_min?.[i];
    if (typeof times[i] !== "string" || !finite(high) || !finite(low)) continue;
    valid.push({
      i,
      date: times[i].slice(0, 10),
      high: Math.round(high),
      low: Math.round(low),
    });
  }
  if (valid.length < 2) return null;

  const min = Math.min(...valid.map((d) => d.low));
  const max = Math.max(...valid.map((d) => d.high));
  const rows = valid.map(({ i, date, high, low }): WeekAheadRow => {
    const day = new Date(`${date}T12:00:00Z`);
    const info = weatherCodeToInfo(daily.weather_code?.[i]);
    const rain = daily.precipitation_probability_max?.[i];
    return {
      date,
      // Slot 0 of the forecast is the place's today. A row is "Today" only if
      // it is that slot: when slot 0 is unreadable and left out, the first row
      // shown is the next day and says so.
      dayName:
        i === 0
          ? "Today"
          : day.toLocaleDateString("en-ZW", {
              weekday: "short",
              timeZone: "UTC",
            }),
      dateNum: day.getUTCDate(),
      label: info.label,
      icon: info.icon,
      high,
      low,
      rainPct:
        finite(rain) && rain >= RAIN_CHANCE_MENTION_PCT
          ? Math.round(rain)
          : null,
      window: trackWindow(
        tempPercent(low, min, max),
        tempPercent(high, min, max),
        4,
      ),
    };
  });
  return { rows, min, max };
}
