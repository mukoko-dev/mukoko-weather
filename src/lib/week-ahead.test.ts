import { describe, expect, it } from "vitest";
import { weekAhead, WEEK_AHEAD_DAYS } from "./week-ahead";
import type { DailyWeather } from "./weather";

/** Harare, from 2026-11-29 (a Sunday): seven days, as the payload has them. */
function week(over: Partial<DailyWeather> = {}): DailyWeather {
  return {
    time: [
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ],
    weather_code: [3, 61, 80, 2, 1, 0, 95],
    temperature_2m_max: [28.8, 26.4, 24.1, 27.6, 29.2, 30.4, 25.0],
    temperature_2m_min: [17.4, 16.9, 15.2, 16.0, 17.1, 18.3, 16.5],
    precipitation_probability_max: [40, 70, 85, 10, 5, 0, 60],
    ...over,
  } as unknown as DailyWeather;
}

describe("weekAhead", () => {
  it("is seven rows, the first 'Today', the rest the place's weekdays", () => {
    const w = weekAhead(week());
    expect(w?.rows).toHaveLength(WEEK_AHEAD_DAYS);
    expect(w?.rows.map((r) => r.dayName)).toEqual([
      "Today",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
    expect(w?.rows[1].dateNum).toBe(30);
  });

  it("rounds the high and low, and the track runs from the coolest low to the warmest high", () => {
    const w = weekAhead(week())!;
    expect(w.rows[0]).toMatchObject({ high: 29, low: 17 });
    expect(w.min).toBe(15);
    expect(w.max).toBe(30);
    // The coolest day's pill starts at the left end of the track.
    expect(w.rows[2].window.left).toBe(0);
  });

  it("says the day's sky in words and keeps its icon", () => {
    const w = weekAhead(week())!;
    expect(w.rows[0]).toMatchObject({ label: "Overcast", icon: "cloud" });
    expect(w.rows[6].label).toBe("Thunderstorm");
  });

  it("gives the chance of rain only when it is worth saying (20% and over)", () => {
    const rows = weekAhead(week())!.rows;
    expect(rows.map((r) => r.rainPct)).toEqual([
      40,
      70,
      85,
      null,
      null,
      null,
      60,
    ]);
  });

  it("reads a day as the place's calendar day, wherever the viewer is", () => {
    // 2026-12-01 is a Tuesday in every zone: the date is read as a UTC date.
    const w = weekAhead(week())!;
    expect(w.rows[2].dayName).toBe("Tue");
    expect(w.rows[2].date).toBe("2026-12-01");
  });

  it("leaves a day out when its high or low is not a number, never NaN", () => {
    const w = weekAhead(
      week({
        temperature_2m_max: [28, Number.NaN, 24, 27, 29, 30, 25],
      }),
    )!;
    expect(w.rows).toHaveLength(6);
    expect(w.rows.map((r) => r.date)).not.toContain("2026-11-30");
    expect(JSON.stringify(w)).not.toMatch(/NaN|null,"low"/);
  });

  it("is not 'Today' when the forecast's own first day is the one left out", () => {
    const w = weekAhead(
      week({ temperature_2m_min: [Number.NaN, 16, 15, 16, 17, 18, 16] }),
    )!;
    expect(w.rows[0].date).toBe("2026-11-30");
    expect(w.rows[0].dayName).toBe("Mon");
  });

  it("is null for a forecast that cannot fill two days", () => {
    expect(weekAhead(undefined)).toBeNull();
    expect(weekAhead(null)).toBeNull();
    expect(weekAhead(week({ time: [] }))).toBeNull();
    expect(weekAhead(week({ time: ["2026-11-29"] }))).toBeNull();
    expect(
      weekAhead(week({ temperature_2m_max: [], temperature_2m_min: [] })),
    ).toBeNull();
  });

  it("draws fewer than seven days when the forecast has fewer", () => {
    const short = week({
      time: ["2026-11-29", "2026-11-30", "2026-12-01"],
    });
    expect(weekAhead(short)?.rows).toHaveLength(3);
  });

  it("holds a flat week on the middle of the track, not a broken bar", () => {
    const flat = week({
      temperature_2m_max: Array(7).fill(25),
      temperature_2m_min: Array(7).fill(25),
    });
    const w = weekAhead(flat)!;
    for (const r of w.rows) {
      expect(Number.isFinite(r.window.left)).toBe(true);
      expect(Number.isFinite(r.window.width)).toBe(true);
    }
  });
});
