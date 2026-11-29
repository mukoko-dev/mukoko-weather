/**
 * The week's temperature track, shared by the full 7-day forecast
 * (DailyForecast, with its Chart.js chart) and the location page's compact
 * "Next 7 days" card (WeekAheadCard). Kept in a library file so the card does
 * not import the chart.
 */

import { TEMP_ANCHORS } from "./weather-scales";
import { blendGradientCss, valueStops } from "./scale-blend";

/** Calculate the percentage position of a temperature within the overall range */
export function tempPercent(temp: number, absMin: number, absMax: number) {
  const range = absMax - absMin;
  if (range === 0) return 50;
  return ((temp - absMin) / range) * 100;
}

/**
 * The temperature gradient of the whole week's track (absMin at the left end,
 * absMax at the right end). It BLENDS through the temperature scale
 * (weather-scales.ts, `--wx-temp-*`, cold blue to hot red) with each colour
 * unmixed at the middle of its band, so a given temperature has the same colour
 * on every row of the week; each day's pill is a window onto this one gradient
 * (see `trackWindow`), not a gradient of its own.
 */
export function tempTrackGradient(absMin: number, absMax: number) {
  const span = Math.max(absMax - absMin, 1);
  return blendGradientCss(
    valueStops(TEMP_ANCHORS, (t) => ((t - absMin) / span) * 100),
  );
}
