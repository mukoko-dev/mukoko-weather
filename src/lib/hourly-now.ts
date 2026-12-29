/**
 * The "Now" cell of an hour-by-hour strip.
 *
 * The hero's numeral is the CURRENT reading (the observation); an hourly
 * series holds the FORECAST for the top of the hour. At 11:14 they can differ
 * (25.9° and 26.8° in Harare), and a strip that labels the forecast "Now"
 * then disagrees with the big number above it. Every strip that says "Now"
 * takes the current reading's temperature and sky, so there is one "now" on
 * the page.
 */

export interface NowReading {
  temperature?: number | null;
  weatherCode?: number | null;
  /** 1 by day, 0 by night (Open-Meteo `is_day`). */
  isDay?: number | null;
}

export interface HourCell {
  temperature: number;
  weatherCode: number;
  isDay: number;
}

const finite = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n);

/** `cell` with the fields `now` can say replaced; unchanged when it says none. */
export function withNowReading(
  cell: HourCell,
  now: NowReading | null | undefined,
): HourCell {
  if (!now) return cell;
  return {
    temperature: finite(now.temperature) ? now.temperature : cell.temperature,
    weatherCode: finite(now.weatherCode) ? now.weatherCode : cell.weatherCode,
    isDay: finite(now.isDay) ? now.isDay : cell.isDay,
  };
}
