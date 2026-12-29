import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { join, resolve } from "path";

import { trackEvent, type AnalyticsEvents } from "./analytics";

describe("analytics", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let originalWindow: any;

  beforeEach(() => {
    originalWindow = globalThis.window;
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      // @ts-expect-error — restoring undefined for SSR simulation
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  });

  describe("trackEvent", () => {
    it("no-ops when window is undefined (server-side)", () => {
      // @ts-expect-error — simulate SSR
      delete globalThis.window;

      expect(() =>
        trackEvent("report_submitted", {
          type: "heavy-rain",
          severity: "moderate",
          location: "harare",
        }),
      ).not.toThrow();
    });

    it("fires GA4 gtag() with correct event name and properties", () => {
      const mockGtag = vi.fn();
      // @ts-expect-error — minimal window mock with gtag
      globalThis.window = { gtag: mockGtag };

      trackEvent("theme_changed", { theme: "dark" });

      expect(mockGtag).toHaveBeenCalledExactlyOnceWith(
        "event",
        "theme_changed",
        { theme: "dark" },
      );
    });

    it("sends one GA4 event per call and nothing else", () => {
      const mockGtag = vi.fn();
      // @ts-expect-error — minimal window mock with gtag
      globalThis.window = { gtag: mockGtag };

      trackEvent("activity_toggled", {
        activityId: "farming-maize",
        enabled: true,
      });

      expect(mockGtag).toHaveBeenCalledTimes(1);
      expect(mockGtag).toHaveBeenCalledWith("event", "activity_toggled", {
        activityId: "farming-maize",
        enabled: true,
      });
    });

    it("silently continues if gtag is not defined (an ad blocker)", () => {
      // @ts-expect-error — window without gtag
      globalThis.window = {};

      expect(() => {
        trackEvent("modal_opened", { modal: "activities" });
      }).not.toThrow();
    });

    it("never lets a throwing gtag break the app", () => {
      const mockGtag = vi.fn(() => {
        throw new Error("gtag blocked");
      });
      // @ts-expect-error — minimal window mock with a failing gtag
      globalThis.window = { gtag: mockGtag };

      expect(() => {
        trackEvent("explore_search", { query: "farming", resultCount: 5 });
      }).not.toThrow();
      expect(mockGtag).toHaveBeenCalledTimes(1);
    });

    it("handles all event types with correct property shapes", () => {
      const mockGtag = vi.fn();
      // @ts-expect-error — minimal window mock with gtag
      globalThis.window = { gtag: mockGtag };

      const events: {
        [K in keyof AnalyticsEvents]: AnalyticsEvents[K];
      } = {
        report_submitted: {
          type: "heavy-rain",
          severity: "severe",
          location: "harare",
        },
        report_upvoted: { reportId: "abc123", location: "bulawayo" },
        location_changed: {
          from: "harare",
          to: "bulawayo",
          method: "search",
        },
        location_saved: { slug: "mutare" },
        location_removed: { slug: "mutare" },
        activity_toggled: { activityId: "farming-maize", enabled: true },
        theme_changed: { theme: "system" },
        language_changed: { language: "zh" },
        ai_summary_loaded: { location: "harare" },
        ai_chat_sent: { source: "shamwari", location: "harare" },
        explore_search: { query: "safari", resultCount: 3 },
        history_analysis: { location: "harare", days: 30 },
        geolocation_result: { status: "success", location: "harare" },
        map_layer_changed: { layer: "precipitation", location: "harare" },
        onboarding_completed: { method: "personalize" },
        alert_kind_toggled: { kind: "frost", enabled: true },
        alert_report_started: { kind: "flooding" },
        modal_opened: { modal: "weather-report" },
        metric_detail_opened: { metric: "uv" },
        hourly_scrolled: {},
        forecast_opened: { source: "week_ahead" },
        activities_invite_clicked: { source: "hero" },
        push_enabled: { granted: true },
        push_disabled: {},
        share: { surface: "place" },
      };

      for (const [name, props] of Object.entries(events)) {
        mockGtag.mockClear();
        trackEvent(
          name as keyof AnalyticsEvents,
          props as AnalyticsEvents[keyof AnalyticsEvents],
        );
        expect(mockGtag).toHaveBeenCalledWith("event", name, props);
      }
    });
  });
});

describe("every defined event is fired somewhere", () => {
  // `location_saved` and `location_removed` were defined and never fired, so
  // GA4 could not show which places people keep (found 2026-11-29). An event
  // that nothing sends is a gap in the data that looks like a feature.
  const root = resolve(__dirname, "..");

  function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) sourceFiles(full, out);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name))
        out.push(full);
    }
    return out;
  }

  it("has a trackEvent call for each name in AnalyticsEvents", () => {
    const decl = readFileSync(join(root, "lib/analytics.ts"), "utf-8");
    const start = decl.indexOf("export type AnalyticsEvents = {");
    // The type closes with `};` at the start of a line; the nested object
    // types inside it close with an indented `};`.
    const block = decl.slice(start, decl.indexOf("\n};", start));
    const names = [...block.matchAll(/^ {2}([a-z_]+): /gm)].map((m) => m[1]);
    expect(names.length).toBeGreaterThan(10);

    const code = sourceFiles(root)
      .filter((f) => !f.endsWith("lib/analytics.ts"))
      .map((f) => readFileSync(f, "utf-8"))
      .join("\n");
    const neverFired = names.filter(
      (n) => !new RegExp(`trackEvent\\(\\s*"${n}"`).test(code),
    );
    expect(neverFired).toEqual([]);
  });
});
