import { describe, expect, it } from "vitest";
import { seaLevelPressure } from "./pressure";

describe("seaLevelPressure", () => {
  it("reads a highland station at sea level (Harare, 1,490 m, 25.9 °C)", () => {
    // The forecast said 859.6 hPa at the station; a sea-level barometer says
    // about 1,016 there.
    const p = seaLevelPressure(859.6, 1490, 25.9);
    expect(p).toBeGreaterThan(1012);
    expect(p).toBeLessThan(1020);
  });

  it("gives back the standard atmosphere's 1,013 hPa for the standard station value", () => {
    // The International Standard Atmosphere: station pressure at height h with
    // 15 °C at sea level, and the temperature the standard lapse gives there.
    for (const h of [300, 1000, 1495, 2500, 3500]) {
      const station = 1013.25 * Math.pow(1 - 2.25577e-5 * h, 5.25588);
      const p = seaLevelPressure(station, h, 15 - 0.0065 * h);
      expect(Math.abs(p - 1013.25)).toBeLessThan(1.5);
    }
  });

  it("leaves a place at sea level, below it or with no elevation alone", () => {
    expect(seaLevelPressure(1012, 0, 25)).toBe(1012);
    expect(seaLevelPressure(1012, -20, 25)).toBe(1012);
    expect(seaLevelPressure(1012, undefined, 25)).toBe(1012);
    expect(seaLevelPressure(1012, null, 25)).toBe(1012);
  });

  it("stands the standard atmosphere in for a missing temperature", () => {
    const p = seaLevelPressure(900, 1000);
    expect(p).toBeGreaterThan(1000);
    expect(p).toBeLessThan(1030);
  });

  it("passes through a value that is not a number", () => {
    expect(Number.isNaN(seaLevelPressure(Number.NaN, 1000, 20))).toBe(true);
  });

  it("does not run away on an absurd elevation", () => {
    const p = seaLevelPressure(900, 90000, 20);
    expect(Number.isFinite(p)).toBe(true);
    expect(p).toBeLessThan(2000);
  });
});
