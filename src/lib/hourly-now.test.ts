import { describe, expect, it } from "vitest";
import { withNowReading, type HourCell } from "./hourly-now";

const hour: HourCell = { temperature: 26.8, weatherCode: 1, isDay: 1 };

describe("withNowReading", () => {
  it("takes the current reading over the forecast for the hour", () => {
    // Harare 11:14: observation 25.9, forecast for 11:00 is 26.8.
    const cell = withNowReading(hour, {
      temperature: 25.9,
      weatherCode: 0,
      isDay: 1,
    });
    expect(Math.round(cell.temperature)).toBe(26);
    expect(cell.weatherCode).toBe(0);
  });

  it("keeps the forecast for any field the reading does not give", () => {
    expect(withNowReading(hour, { temperature: 20 })).toEqual({
      temperature: 20,
      weatherCode: 1,
      isDay: 1,
    });
    expect(withNowReading(hour, { temperature: Number.NaN })).toEqual(hour);
  });

  it("is the forecast when there is no reading", () => {
    expect(withNowReading(hour, null)).toBe(hour);
    expect(withNowReading(hour, undefined)).toBe(hour);
  });
});
