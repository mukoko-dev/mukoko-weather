import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import type { Locale } from "@/lib/i18n";
import { loadMessages } from "@/messages";
import { WeekAheadCard } from "./WeekAheadCard";
import type { DailyWeather } from "@/lib/weather";

const daily = {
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
} as unknown as DailyWeather;

const renderCard = (d: DailyWeather | undefined) =>
  renderToStaticMarkup(
    createElement(WeekAheadCard, { daily: d, slug: "harare" }),
  );
const render = () => renderCard(daily);
const source = readFileSync(resolve(__dirname, "WeekAheadCard.tsx"), "utf-8");

describe("WeekAheadCard", () => {
  it("is a labelled section titled 'Next 7 days' with a link to the 7-day forecast", () => {
    const html = render();
    expect(html).toContain('aria-labelledby="week-ahead-heading"');
    expect(html).toContain('id="week-ahead-heading"');
    expect(html).toContain("Next 7 days");
    expect(html).toContain('href="/harare/forecast#daily-forecast-heading"');
    expect(html).toContain("7-day forecast →");
  });

  it("draws one row per day, each named for a screen reader with its sky, high, low and rain", () => {
    const html = render();
    expect(html.match(/<li\b/g)).toHaveLength(7);
    expect(html).toContain(
      'aria-label="Today 29: Overcast, high 29 degrees, low 17 degrees, 40 percent chance of rain"',
    );
    expect(html).toContain(
      'aria-label="Fri 4: Clear sky, high 30 degrees, low 18 degrees"',
    );
    expect(html).toContain(">Today<");
    expect(html).toContain(">Mon<");
  });

  it("shows the low then the high on the week's track, and the chance of rain only when it is 20% or more", () => {
    const html = render();
    expect(html).toContain(">17°<");
    expect(html).toContain(">29°<");
    expect(html).toContain(">85%<");
    expect(html).not.toContain(">10%<");
    expect(html).not.toContain(">0%<");
  });

  it("draws nothing when the forecast cannot fill two days, never an empty box", () => {
    expect(renderCard(undefined)).toBe("");
    expect(
      renderCard({ ...daily, time: ["2026-11-29"] } as unknown as DailyWeather),
    ).toBe("");
  });

  it.each(["zh", "sn", "nd"] as const)(
    "reads each day's label whole in %s, but for a thunderstorm",
    async (language) => {
      await loadMessages(language);
      const html = renderToStaticMarkup(
        createElement(
          // The children come as the third argument below.
          LanguageProvider as React.FC<{ language: Locale }>,
          { language },
          createElement(WeekAheadCard, { daily, slug: "harare" }),
        ),
      );
      const labels = [...html.matchAll(/<li[^>]*aria-label="([^"]*)"/g)].map(
        (m) => m[1],
      );
      expect(labels).toHaveLength(7);
      const inEnglish = labels.filter((label) => /degrees/.test(label));
      expect(inEnglish.filter((label) => !/Thunderstorm/.test(label))).toEqual(
        [],
      );
    },
  );

  it("never prints NaN or undefined", () => {
    expect(render()).not.toMatch(/NaN|undefined/);
  });

  it("makes every row the same height, over the touch floor, and uses tokens, not colours", () => {
    // 3.25rem is 52px: over the 45px floor, equal with or without a rain line.
    expect(source).toContain("min-h-[3.25rem]");
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });

  it("does not import the chart: the track helpers come from the library", () => {
    expect(source).not.toContain("DailyChart");
    expect(source).not.toContain("DailyForecast");
    expect(source).not.toMatch(/chart\.js/i);
    expect(source).toContain('from "@/lib/daily-track"');
  });
});
