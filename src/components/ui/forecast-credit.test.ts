/**
 * ForecastCredit: the attribution an external forecast provider requires,
 * rendered for real (react-dom/server) and checked where it is used.
 *
 * Apple's terms: wherever its weather data is displayed, its trademark and the
 * legal link to its data sources; for value-added data (the baseline), also a
 * notice that the data has been modified.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ForecastCredit } from "./forecast-credit";

const LEGAL = "https://developer.apple.com/weatherkit/data-source-attribution/";

const html = (
  models: string[],
  use: "plotted" | "baseline",
  currentSource?: string | null,
) =>
  renderToStaticMarkup(
    createElement(ForecastCredit, { models, use, currentSource }),
  );

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("ForecastCredit rendered", () => {
  it("is nothing for the blend and every Open-Meteo model", () => {
    expect(html(["best_match", "ecmwf_ifs", "gfs_seamless"], "baseline")).toBe(
      "",
    );
    expect(html([], "plotted")).toBe("");
  });

  it("names Apple Weather and links the legal page, safely", () => {
    const out = html(["apple_weatherkit"], "plotted");
    expect(out).toContain("Apple Weather");
    expect(out).toContain(`href="${LEGAL}"`);
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain("Other data sources");
    // A series shown as it came needs no modified notice.
    expect(out).not.toContain("modified");
  });

  it("adds the modified notice for a baseline", () => {
    const out = html(["apple_weatherkit"], "baseline");
    expect(out).toContain("Apple Weather");
    expect(out).toContain(`href="${LEGAL}"`);
    expect(out).toContain("Data provided by Apple has been modified.");
  });

  it("renders one line however many of the provider's models are given", () => {
    const out = html(
      ["ecmwf_ifs", "apple_weatherkit", "apple_weatherkit"],
      "plotted",
    );
    expect(out.match(/data-forecast-provider=/g)).toHaveLength(1);
  });

  it("is a labelled list, with a full touch target and no hardcoded style", () => {
    const out = html(["apple_weatherkit"], "baseline");
    expect(out).toContain('aria-label="Forecast data sources"');
    expect(out).toContain("dik-dik");
    expect(out).not.toContain("style=");
    expect(out).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("source: no hex colours, no inline style", () => {
    const src = read("src/components/ui/forecast-credit.tsx");
    expect(src).not.toContain("style={{");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    // The wording comes from forecast-sources, never hand-written here.
    expect(src).not.toContain("developer.apple.com");
    expect(src).not.toContain("Data provided by Apple");
  });
});

describe("the NEA licence notice (Singapore observations in `current`)", () => {
  const LICENCE = "https://data.gov.sg/open-data-licence";

  it("names the source and links the licence when the server used NEA", () => {
    const out = html([], "plotted", "nea");
    expect(out).toContain("National Environment Agency");
    expect(out).toContain("accessed from data.gov.sg");
    expect(out).toContain(`href="${LICENCE}"`);
    expect(out).toContain(">Singapore Open Data Licence version 1.0</a>");
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain("dik-dik");
    expect(out).toContain('data-forecast-provider="nea"');
    expect(out).not.toContain("style=");
  });

  it("is nothing when no overlay was used, or the source is not one we credit", () => {
    for (const none of [undefined, null, "", "stationkit", "nea "]) {
      expect(html([], "plotted", none)).toBe("");
    }
  });

  it("sits beside an Apple credit without replacing it", () => {
    const out = html(["apple_weatherkit"], "baseline", "nea");
    expect(out.match(/data-forecast-provider=/g)).toHaveLength(2);
    expect(out).toContain("Apple Weather");
    expect(out).toContain("National Environment Agency");
  });

  it("the dashboard shows it, in an alert banner, only when the payload names the overlay", () => {
    const src = read("src/app/[location]/WeatherDashboard.tsx");
    const at = src.indexOf(
      "const dataNotice = weather.current_overlay?.source ? (",
    );
    expect(at).toBeGreaterThan(-1);
    // Nothing at all (not even the wrapper) without `current_overlay`. Read
    // inline: a helper call or a const here made the React Compiler skip the
    // component (eslint "preserve-manual-memoization").
    expect(src.slice(at, at + 200)).toContain(
      "source={weather.current_overlay.source}",
    );
    // The notice is the information banner (owner, 2026-11-23), which reads the
    // credit through ForecastCredit; the dashboard never draws it bare.
    expect(src).toContain("<DataSourceBanner");
    expect(src).not.toContain("currentSource={");
    expect(read("src/app/[location]/DataSourceBanner.tsx")).toContain(
      "currentSource={credit.id}",
    );
    // The wording lives in forecast-sources.ts, never in a component.
    expect(read("src/components/ui/forecast-credit.tsx")).not.toContain(
      "Contains information",
    );
    expect(read("src/app/[location]/DataSourceBanner.tsx")).not.toContain(
      "Contains information",
    );
  });
});

describe("where Apple's credit appears", () => {
  it("the model comparison chart credits a plotted Apple series", () => {
    const src = read("src/components/weather/charts/ModelComparisonChart.tsx");
    expect(src).toContain("<ForecastCredit");
    expect(src).toContain('use="plotted"');
    expect(src).toContain("models.map((m) => m.model)");
  });

  it("the picker credits Apple outside the radio rows (a link in a button is invalid)", () => {
    const src = read("src/components/weather/MyWeatherModal.tsx");
    expect(src).toContain("modelOptions()");
    const credit = src.indexOf("<ForecastCredit");
    expect(credit).toBeGreaterThan(-1);
    // After the rows have closed, not inside a SelectRow.
    expect(credit).toBeGreaterThan(src.lastIndexOf("</SelectRow>"));
    expect(src.slice(credit, credit + 200)).toContain('use="baseline"');
  });

  it("the dashboard credits the baseline only once the server confirmed it", () => {
    const src = read("src/app/[location]/WeatherDashboard.tsx");
    const at = src.indexOf("<ForecastCredit");
    expect(at).toBeGreaterThan(-1);
    const block = src.slice(src.lastIndexOf("{modelBaseline &&", at), at + 120);
    expect(block).toContain("{modelBaseline &&");
    // Nothing at all (not even the wrapper) for the blend or an Open-Meteo model.
    expect(block).toContain("modelIsExternal");
    expect(block).toContain('use="baseline"');
    // `modelIsExternal` is `isExternalForecastModel(model)`, computed right
    // after the model (a call placed later made the React Compiler skip the
    // component: eslint "preserve-manual-memoization").
    expect(src).toContain(
      "const modelIsExternal = isExternalForecastModel(model);",
    );
  });

  it("the footer credits Apple only while the model is offered", () => {
    const src = read("src/components/layout/Footer.tsx");
    expect(src).toContain('isFeatureEnabled("apple_weatherkit")');
    const at = src.indexOf("<ForecastCredit");
    expect(at).toBeGreaterThan(-1);
    expect(
      src.slice(src.lastIndexOf("{appleWeatherEnabled", at), at),
    ).toContain("&&");
  });
});

describe("retention: Apple data is kept 15 minutes, nowhere longer", () => {
  it("the 2-hour weather-hint cache never takes an external model's values", () => {
    const src = read("src/app/[location]/WeatherDashboard.tsx");
    expect(src).toContain(
      "modelBaseline && modelIsExternal ? seedWeather.current : weather.current",
    );
    const effect = src.slice(src.indexOf("cacheWeatherHint(location.slug"));
    const call = effect.slice(0, effect.indexOf("]);"));
    expect(call).toContain("weatherCode: hintWeatherCode");
    expect(call).toContain("temperature: hintTemperature");
    // Not the displayed baseline, which may be Apple's: only the hint values.
    expect(call).not.toMatch(/weather\.current/i);
  });

  it("the device store keeps the server seed, never a picked model's baseline", () => {
    const src = read("src/app/[location]/WeatherDashboard.tsx");
    const at = src.indexOf("void rememberPlace(");
    expect(at).toBeGreaterThan(-1);
    expect(src.slice(at, at + 300)).toContain("weather: seedWeather");
  });

  it("the service worker holds a weather answer 15 minutes at most", () => {
    const sw = read("src/app/sw.ts");
    const route = sw.slice(sw.indexOf('startsWith("/v1/weather")'));
    expect(route.slice(0, 400)).toContain("maxAgeSeconds: 15 * 60");
  });
});

describe("layering", () => {
  it("is a shared ui primitive, so charts and layout both import from below", () => {
    for (const f of [
      "src/components/weather/charts/ModelComparisonChart.tsx",
      "src/components/weather/MyWeatherModal.tsx",
      "src/components/layout/Footer.tsx",
      "src/app/[location]/WeatherDashboard.tsx",
    ]) {
      const src = read(f);
      expect(src, f).toContain('from "@/components/ui/forecast-credit"');
      expect(src, f).not.toContain("layout/ForecastCredit");
    }
  });
});

describe("Apple Weather's chart colour", () => {
  const css = read("src/app/globals.css");
  const chart = read("src/components/ui/chart-colors.ts");

  it("is a token in both themes, registered for Tailwind, with a render-time fallback", () => {
    expect(css.match(/--chart-7:/g)).toHaveLength(2);
    expect(css).toContain("--color-chart-7: var(--chart-7);");
    expect(chart.match(/"--chart-7":/g)).toHaveLength(2);
  });
});
