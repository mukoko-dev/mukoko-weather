/**
 * Deterministic one-sentence summary for the hourly forecast strip — the
 * Apple Weather pattern ("Hazy conditions expected around 19:00. Wind gusts
 * are up to 26 km/h."). Pure function over the hourly arrays: no AI call,
 * no network, renders instantly with the card and never hallucinates.
 */

import type { HourlyWeather } from "./weather";
import { locationHourLabel, resolveOffsetSeconds } from "./location-time";

/** Hours of forecast the summary looks ahead. */
export const SUMMARY_LOOKAHEAD_HOURS = 12;

/** Gust threshold (km/h) above which the wind clause is added. */
export const GUST_MENTION_KMH = 25;

/** Chance of precipitation (%) at which the rain-chance clause is added. */
export const RAIN_CHANCE_MENTION_PCT = 20;

/**
 * Coarse condition groups — transitions between groups are what the sentence
 * reports. Finer changes (e.g. slight → moderate rain) stay silent.
 */
type ConditionGroup =
  | "clear"
  | "partly cloudy"
  | "cloudy"
  | "foggy"
  | "drizzly"
  | "rainy"
  | "snowy"
  | "stormy";

export function conditionGroup(code: number): ConditionGroup {
  if (code >= 95) return "stormy";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snowy";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rainy";
  if (code >= 51 && code <= 57) return "drizzly";
  if (code === 45 || code === 48) return "foggy";
  if (code === 3) return "cloudy";
  // Code 1 is "Mainly clear" (a plain sun, in the label and the icon): it is
  // the same group as code 0, so clear to mainly clear is not a change. Only
  // code 2 is "Partly cloudy".
  if (code === 2) return "partly cloudy";
  return "clear";
}

/** The groups that bring precipitation: the change a person plans around. */
const WET_GROUPS: ReadonlySet<ConditionGroup> = new Set([
  "drizzly",
  "rainy",
  "snowy",
  "stormy",
]);

/** Phrase used when a group ARRIVES ("X expected around 14:00"). */
const ARRIVAL_PHRASE: Record<ConditionGroup, string> = {
  clear: "Clear conditions",
  "partly cloudy": "Partly cloudy conditions",
  cloudy: "Cloudy conditions",
  foggy: "Foggy conditions",
  drizzly: "Drizzle",
  rainy: "Rain",
  snowy: "Snow",
  stormy: "Thunderstorms",
};

/** Phrase used when a group PERSISTS ("X will continue…"). */
const CONTINUE_PHRASE: Record<ConditionGroup, string> = {
  clear: "Clear conditions",
  "partly cloudy": "Partly cloudy conditions",
  cloudy: "Cloudy conditions",
  foggy: "Foggy conditions",
  drizzly: "Drizzle",
  rainy: "Rain",
  snowy: "Snow",
  stormy: "Thunderstorms",
};

/** "HH:00" at the LOCATION — never the viewer's clock. */
function hourLabel(iso: string, offsetSeconds: number): string {
  return locationHourLabel(iso, offsetSeconds);
}

/**
 * Build the summary from the hourly arrays, starting at `start` (the same
 * current-hour index the hourly strip itself uses — callers pass it so the
 * sentence and the strip can't disagree about what "now" is).
 *
 * Returns null when there isn't enough data to say anything meaningful.
 */
export function hourlySummary(
  hourly: HourlyWeather,
  start: number,
  offsetSeconds?: number | null,
): string | null {
  const offset = resolveOffsetSeconds(offsetSeconds);
  const codes = hourly.weather_code;
  const times = hourly.time;
  if (!codes?.length || !times?.length || start < 0 || start >= codes.length)
    return null;

  const end = Math.min(start + SUMMARY_LOOKAHEAD_HOURS, codes.length);
  if (end - start < 2) return null;

  const nowGroup = conditionGroup(codes[start]);

  // First hour whose coarse condition group differs from now
  let changeIdx = -1;
  for (let i = start + 1; i < end; i++) {
    if (conditionGroup(codes[i]) !== nowGroup) {
      changeIdx = i;
      break;
    }
  }
  // When it is dry now, the change that matters is the first one that brings
  // precipitation, not a cloud-cover change before it: "Partly cloudy around
  // 13:00" must not hide the drizzle at 15:00.
  if (!WET_GROUPS.has(nowGroup)) {
    for (let i = start + 1; i < end; i++) {
      if (WET_GROUPS.has(conditionGroup(codes[i]))) {
        changeIdx = i;
        break;
      }
    }
  }

  let sentence: string;
  if (changeIdx > 0) {
    sentence = `${ARRIVAL_PHRASE[conditionGroup(codes[changeIdx])]} expected around ${hourLabel(times[changeIdx], offset)}.`;
  } else {
    sentence = `${CONTINUE_PHRASE[nowGroup]} will continue for the next ${end - start} hours.`;
  }

  // Rain-chance clause: said when the sentence is about precipitation (it
  // arrives, or it is here and continues), with the peak chance over the same
  // window as the sentence.
  const wetGroup =
    changeIdx > 0 && WET_GROUPS.has(conditionGroup(codes[changeIdx]))
      ? conditionGroup(codes[changeIdx])
      : changeIdx < 0 && WET_GROUPS.has(nowGroup)
        ? nowGroup
        : null;
  if (wetGroup) {
    const chances = hourly.precipitation_probability ?? [];
    let peak = 0;
    for (let i = start; i < end; i++) {
      if ((chances[i] ?? 0) > peak) peak = chances[i];
    }
    if (peak >= RAIN_CHANCE_MENTION_PCT) {
      sentence += ` Chance of ${wetGroup === "snowy" ? "snow" : "rain"} up to ${Math.round(peak)}%.`;
    }
  }

  // Wind clause — peak gusts over the same window
  const gusts = hourly.wind_gusts_10m ?? [];
  let maxGust = 0;
  for (let i = start; i < end; i++) {
    if ((gusts[i] ?? 0) > maxGust) maxGust = gusts[i];
  }
  if (maxGust >= GUST_MENTION_KMH) {
    sentence += ` Wind gusts are up to ${Math.round(maxGust)} km/h.`;
  }

  return sentence;
}
