import { describe, it, expect } from "vitest";
import {
  hourlySummary,
  conditionGroup,
  SUMMARY_LOOKAHEAD_HOURS,
  GUST_MENTION_KMH,
  RAIN_CHANCE_MENTION_PCT,
} from "./hourly-summary";
import type { HourlyWeather } from "./weather";

function makeHourly(
  codes: number[],
  gusts?: number[],
  chances?: number[],
): HourlyWeather {
  const start = new Date();
  start.setHours(8, 0, 0, 0); // deterministic hour labels
  return {
    time: codes.map((_, i) =>
      new Date(start.getTime() + i * 3600_000).toISOString(),
    ),
    weather_code: codes,
    wind_gusts_10m: gusts ?? codes.map(() => 10),
    ...(chances ? { precipitation_probability: chances } : {}),
  } as unknown as HourlyWeather;
}

describe("conditionGroup", () => {
  it("maps WMO codes to coarse groups", () => {
    expect(conditionGroup(0)).toBe("clear");
    // "Mainly clear" is a sun in the label and the icon: the same group as 0.
    expect(conditionGroup(1)).toBe("clear");
    expect(conditionGroup(2)).toBe("partly cloudy");
    expect(conditionGroup(3)).toBe("cloudy");
    expect(conditionGroup(45)).toBe("foggy");
    expect(conditionGroup(53)).toBe("drizzly");
    expect(conditionGroup(63)).toBe("rainy");
    expect(conditionGroup(81)).toBe("rainy");
    expect(conditionGroup(73)).toBe("snowy");
    expect(conditionGroup(95)).toBe("stormy");
  });
});

describe("hourlySummary", () => {
  it("announces the first condition change with its hour", () => {
    // clear now, rain arriving at index 3 (start hour 08:00 → 11:00)
    const codes = [0, 0, 0, 63, 63, 63, 63, 63, 63, 63, 63, 63];
    const summary = hourlySummary(makeHourly(codes), 0);
    expect(summary).toContain("Rain expected around 11:00.");
  });

  it("reports continuation when nothing changes in the window", () => {
    const codes = Array(14).fill(3);
    const summary = hourlySummary(makeHourly(codes), 0);
    expect(summary).toContain(
      `Cloudy conditions will continue for the next ${SUMMARY_LOOKAHEAD_HOURS} hours.`,
    );
  });

  it("ignores fine-grained changes within the same group", () => {
    // slight rain → moderate rain → heavy rain: all "rainy", no change reported
    const codes = [61, 63, 65, 63, 61, 63, 65, 63, 61, 63, 65, 63];
    const summary = hourlySummary(makeHourly(codes), 0);
    expect(summary).toContain("will continue");
  });

  it("adds the gust clause when peak gusts reach the threshold", () => {
    const codes = Array(12).fill(0);
    const gusts = Array(12).fill(10);
    gusts[4] = 26.4;
    const summary = hourlySummary(makeHourly(codes, gusts), 0);
    expect(summary).toContain("Wind gusts are up to 26 km/h.");
  });

  it("omits the gust clause below the threshold", () => {
    const codes = Array(12).fill(0);
    const gusts = Array(12).fill(GUST_MENTION_KMH - 1);
    const summary = hourlySummary(makeHourly(codes, gusts), 0);
    expect(summary).not.toContain("Wind gusts");
  });

  it("respects the start index (same slicing as the strip)", () => {
    // change is at absolute index 6; starting at 5 it's 1 hour ahead (13:00 for 08:00 base)
    const codes = [
      0, 0, 0, 0, 0, 0, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95,
    ];
    const summary = hourlySummary(makeHourly(codes), 5);
    expect(summary).toContain("Thunderstorms expected around 14:00.");
  });

  it("returns null on missing or insufficient data", () => {
    expect(hourlySummary(makeHourly([]), 0)).toBeNull();
    expect(hourlySummary(makeHourly([0]), 0)).toBeNull();
    expect(hourlySummary(makeHourly(Array(12).fill(0)), -1)).toBeNull();
    expect(hourlySummary(makeHourly(Array(12).fill(0)), 99)).toBeNull();
  });
});

describe("hourlySummary: what a person plans around", () => {
  it("does not call clear to mainly clear a change (Harare, 2026-11-29)", () => {
    // 11:00 clear, 14:00 "Mainly clear" (code 1), drizzle (51) from 15:00:
    // the sentence said "Partly cloudy conditions expected around 14:00" and
    // never mentioned the drizzle.
    const codes = [0, 0, 0, 1, 51, 51, 51, 1, 1, 1, 1, 1];
    const chances = [3, 11, 12, 15, 30, 46, 40, 21, 15, 10, 5, 5];
    const summary = hourlySummary(makeHourly(codes, undefined, chances), 0);
    expect(summary).toContain("Drizzle expected around 12:00.");
    expect(summary).not.toContain("Partly cloudy");
    expect(summary).toContain("Chance of rain up to 46%.");
  });

  it("reports the first wet change, not an earlier cloud-cover change", () => {
    // clear, then partly cloudy at 10:00, then rain at 13:00
    const codes = [0, 0, 2, 2, 2, 63, 63, 63, 63, 63, 63, 63];
    const summary = hourlySummary(makeHourly(codes), 0);
    expect(summary).toContain("Rain expected around 13:00.");
    expect(summary).not.toContain("Partly cloudy");
  });

  it("still reports a cloud-cover change when nothing wet is coming", () => {
    const codes = [0, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
    const summary = hourlySummary(makeHourly(codes), 0);
    expect(summary).toContain(
      "Partly cloudy conditions expected around 10:00.",
    );
    expect(summary).not.toContain("Chance of");
  });

  it("leaves the chance out below the threshold or without data", () => {
    const codes = [0, 0, 0, 63, 63, 63, 63, 63, 63, 63, 63, 63];
    const low = Array(12).fill(RAIN_CHANCE_MENTION_PCT - 1);
    expect(hourlySummary(makeHourly(codes, undefined, low), 0)).not.toContain(
      "Chance of",
    );
    expect(hourlySummary(makeHourly(codes), 0)).not.toContain("Chance of");
  });

  it("says snow, not rain, for a snow chance", () => {
    const codes = [0, 0, 0, 73, 73, 73, 73, 73, 73, 73, 73, 73];
    const chances = Array(12).fill(60);
    const summary = hourlySummary(makeHourly(codes, undefined, chances), 0);
    expect(summary).toContain("Snow expected around 11:00.");
    expect(summary).toContain("Chance of snow up to 60%.");
  });

  it("gives the chance while it is already raining and keeps raining", () => {
    const codes = Array(12).fill(63);
    const chances = Array(12).fill(70);
    chances[5] = 90;
    const summary = hourlySummary(makeHourly(codes, undefined, chances), 0);
    expect(summary).toContain("Rain will continue for the next 12 hours.");
    expect(summary).toContain("Chance of rain up to 90%.");
  });

  it("does not add a chance to a dry sentence", () => {
    const codes = Array(12).fill(0);
    const chances = Array(12).fill(40);
    const summary = hourlySummary(makeHourly(codes, undefined, chances), 0);
    expect(summary).not.toContain("Chance of");
  });
});
