/**
 * Air pressure on the page is read at SEA LEVEL.
 *
 * The forecast gives surface (station) pressure: 859.6 hPa in Harare
 * (1,490 m) on 2026-11-29. The barometer's scale (960 to 1,050 hPa), the
 * "rising or falling" thresholds and every weather app a person has used are
 * sea-level numbers (about 1,016 for that reading), so a highland place showed
 * a gauge off its own scale and a trend measured in the wrong units. This
 * reduces the station value with the standard barometric formula.
 */

/** The highest terrain the formula is trusted for (m); above it the input is returned. */
const MAX_ELEVATION_M = 5000;

const finite = (n: number | null | undefined): n is number =>
  typeof n === "number" && Number.isFinite(n);

/**
 * Station pressure reduced to sea level, in hPa (not rounded).
 *
 * `tempC` is the air temperature at the station; without it the standard
 * atmosphere (15 °C at sea level) stands in. A place at or below sea level, or
 * with no elevation, is returned unchanged.
 */
export function seaLevelPressure(
  stationHPa: number,
  elevationM?: number | null,
  tempC?: number | null,
): number {
  if (!finite(stationHPa)) return stationHPa;
  if (!finite(elevationM) || elevationM <= 0) return stationHPa;
  const h = Math.min(elevationM, MAX_ELEVATION_M);
  const lapse = 0.0065 * h;
  const t = finite(tempC) ? tempC : 15 - lapse;
  return stationHPa * Math.pow(1 - lapse / (t + lapse + 273.15), -5.257);
}
