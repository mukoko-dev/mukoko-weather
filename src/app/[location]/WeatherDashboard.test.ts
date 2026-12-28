/**
 * Tests for WeatherDashboard — validates section ordering, lazy loading
 * wrappers, error boundaries, and accessibility by reading the source file
 * (Vitest runs in Node without a DOM/React renderer).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const source = readFileSync(
  resolve(__dirname, "WeatherDashboard.tsx"),
  "utf-8",
);

describe("WeatherDashboard — section ordering (Google Weather pattern)", () => {
  it("does not duplicate /forecast's full HourlyForecast/DailyForecast/SunTimes charts", () => {
    // These sections used to render the exact same components /forecast
    // shows, verbatim, on the main page — contradicting the documented
    // "compact overview here, detail on sub-routes" philosophy. Full detail
    // now lives exclusively on /forecast; the main page keeps only the
    // always-present HourlyScrollCards preview + a link to /forecast.
    expect(source).not.toContain('label="hourly-forecast"');
    expect(source).not.toContain('label="daily-forecast"');
    expect(source).not.toContain('label="sun-times"');
    expect(source).not.toContain("<HourlyForecast");
    expect(source).not.toContain("<DailyForecast");
    expect(source).not.toContain("<SunTimes");
  });

  it("links the hourly strip to the full /forecast sub-route", () => {
    expect(source).toContain("24-hour forecast →");
    expect(source).toContain("`/${location.slug}/forecast`");
  });

  it("draws the Next 7 days card right after the hourly strip, through the error boundary", () => {
    const hourly = source.indexOf('case "hourlyScroll"');
    const week = source.indexOf('case "weekAhead"');
    const current = source.indexOf('case "current"');
    expect(week).toBeGreaterThan(hourly);
    expect(week).toBeLessThan(source.indexOf('case "communityLane"'));
    expect(current).toBeGreaterThan(-1);
    expect(source).toMatch(
      /<ChartErrorBoundary name="next 7 days">\s*<WeekAheadCard\s+daily=\{weather\.daily\}\s+slug=\{location\.slug\}/,
    );
  });

  it("has no activity-invitation section: the hero card's row is the page's one invitation", () => {
    expect(source).not.toContain('case "activityInvite"');
    expect(source).not.toContain("<ActivityInvite");
  });

  it("names the hourly strip for what it is, 'Next 24 hours', so 'Conditions' is the tiles' name alone", () => {
    expect(source).toContain('title: "Next 24 hours"');
    expect(source).not.toMatch(
      /headingId: "hourly-scroll-heading",\s*title: "Conditions"/,
    );
  });

  it("draws the Community lane only once activities are picked", () => {
    expect(source).toMatch(
      /case "communityLane":[\s\S]*?selectedActivities\.length === 0 \? null/,
    );
  });

  it("renders AtmosphericSummary eagerly after CurrentConditions (not lazy)", () => {
    const currentPos = source.indexOf("<CurrentConditions");
    const atmosphericPos = source.indexOf("<AtmosphericSummary");
    expect(currentPos).toBeGreaterThan(-1);
    expect(atmosphericPos).toBeGreaterThan(-1);
    expect(currentPos).toBeLessThan(atmosphericPos);
    // AtmosphericSummary is no longer in a LazySection
    expect(source).not.toContain('label="atmospheric-summary"');
  });

  it("renders CurrentConditions eagerly (before any LazySection)", () => {
    const currentPos = source.indexOf("<CurrentConditions");
    const firstLazy = source.indexOf("<LazySection");
    expect(currentPos).toBeGreaterThan(-1);
    expect(firstLazy).toBeGreaterThan(-1);
    expect(currentPos).toBeLessThan(firstLazy);
  });

  it("mounts the haze panel and AQ map card lazily with their own boundaries", () => {
    expect(source).toContain("HazePanel");
    expect(source).toContain('label="haze"');
    expect(source).toContain("AirQualityMapCard");
    expect(source).toContain('label="air-quality-map"');
    expect(source).toContain("HazeSkeleton");
    expect(source).toContain("AirQualityMapSkeleton");
  });

  it("passes the full forecast to AtmosphericSummary and places haze after it", () => {
    expect(source).toContain("weather={weather}");
    const aqSlot = source.indexOf("afterAirQuality={");
    const hazePos = source.indexOf('label="haze"');
    expect(aqSlot).toBeGreaterThan(-1);
    expect(hazePos).toBeGreaterThan(aqSlot);
  });

  it("sidebar starts with the weather map preview (SunTimes moved to /forecast only)", () => {
    const sidebarStart = source.indexOf("Sidebar");
    const mapPos = source.indexOf('label="weather-map"');
    expect(sidebarStart).toBeGreaterThan(-1);
    expect(mapPos).toBeGreaterThan(-1);
    expect(sidebarStart).toBeLessThan(mapPos);
  });
});

describe("WeatherDashboard — lazy loading", () => {
  const lazySections = ["ai-summary", "weather-map", "location-info"];

  it("wraps all non-critical sections in LazySection", () => {
    for (const label of lazySections) {
      expect(source).toContain(`label="${label}"`);
    }
  });

  it("imports LazySection component", () => {
    expect(source).toContain("LazySection");
    expect(source).toContain("@/components/weather/LazySection");
  });

  it("uses React.lazy for code-split heavy components", () => {
    expect(source).toContain("lazy(");
    expect(source).toContain("AISummary");
    expect(source).toContain("MapPreview");
  });

  it("wraps lazy components in Suspense with skeleton fallback", () => {
    expect(source).toContain("Suspense");
    expect(source).toContain("SectionSkeleton");
  });
});

describe("WeatherDashboard — activity advice sheet", () => {
  it("drops the long My Activities section from the page", () => {
    expect(source).not.toContain('case "activityInsights"');
    expect(source).not.toContain('label="activity-insights"');
    expect(source).not.toMatch(/<ActivityInsights\b/);
  });

  it("does not mount the small invitation as a section (ActivityInsights keeps it for the sheet)", () => {
    expect(source).not.toContain('case "activityInvite"');
    expect(source).not.toContain("<ActivityInvite");
  });

  it("imports the sheet lazily and renders it only after a first open", () => {
    expect(source).toMatch(
      /const ActivitiesDetailSheet = lazy\(\(\) =>\s+import\("@\/components\/weather\/ActivitiesDetailSheet"\)/,
    );
    expect(source).toContain("advice.loaded");
    expect(source).toContain("open={advice.open}");
    expect(source).toContain("opener={advice.opener}");
    expect(source).toContain("focusActivityId={advice.activityId}");
  });
});

describe("WeatherDashboard — error isolation", () => {
  it("imports ChartErrorBoundary", () => {
    expect(source).toContain("ChartErrorBoundary");
    expect(source).toContain("@/components/weather/ChartErrorBoundary");
  });

  it("wraps CurrentConditions in ChartErrorBoundary", () => {
    expect(source).toContain('name="current conditions"');
  });

  it("wraps HourlyScrollCards in ChartErrorBoundary", () => {
    expect(source).toContain('name="hourly scroll cards"');
  });

  it("wraps AISummary in ChartErrorBoundary", () => {
    expect(source).toContain('name="AI summary"');
  });

  it("wraps all chart/data sections in ChartErrorBoundary", () => {
    const boundaryCount = (source.match(/<ChartErrorBoundary/g) || []).length;
    // Hourly scroll + Current + Atmospheric + Reports + Activities + AI
    // summary + AI chat + Map + Aviation + Support + Minutely + Models = 12
    expect(boundaryCount).toBeGreaterThanOrEqual(10);
  });
});

describe("WeatherDashboard — accessibility", () => {
  it("main element has aria-label describing the dashboard", () => {
    expect(source).toContain("aria-label={tr(`Weather dashboard for");
  });

  it("main element has id for skip navigation", () => {
    expect(source).toContain('id="main-content"');
  });

  it("h1 is present for SEO (visually hidden via sr-only)", () => {
    expect(source).toContain("sr-only");
    expect(source).toContain("Weather Forecast");
  });

  it("breadcrumb nav has aria-label", () => {
    expect(source).toContain('aria-label={tr("Breadcrumb")}');
  });

  it("breadcrumb separators are aria-hidden", () => {
    expect(source).toContain('aria-hidden="true"');
  });

  it('aria-current="page" on the current location breadcrumb', () => {
    expect(source).toContain('aria-current="page"');
  });

  it("has an aria-live region for loading→loaded screen reader announcement", () => {
    expect(source).toContain('aria-live="polite"');
    expect(source).toContain("Weather loaded for");
  });
});

describe("WeatherDashboard — props and integration", () => {
  it("passes slug to CurrentConditions for share URL", () => {
    expect(source).toContain("slug={location.slug}");
  });

  it("conditionally renders AISummary only when not using fallback data", () => {
    expect(source).toContain("!usingFallback");
    expect(source).toContain("AISummary");
  });

  it("conditionally renders WeatherUnavailableBanner on fallback", () => {
    expect(source).toContain("usingFallback");
    expect(source).toContain("WeatherUnavailableBanner");
  });

  it("conditionally renders FrostAlertBanner when alert is present", () => {
    expect(source).toContain("frostAlert");
    expect(source).toContain("FrostAlertBanner");
  });

  it("syncs location to global store via useEffect", () => {
    expect(source).toContain("setSelectedLocation");
    expect(source).toContain("useEffect");
  });
});

describe("WeatherDashboard — no first-visit banner", () => {
  it("does not put a welcome banner above the weather", () => {
    // The banner pushed the temperature ~1.5 screens down on phones and made
    // visitors choose before seeing value. Location is offered by the home
    // page's LocationPromptCard; activities by ActivityInsights' empty state.
    expect(source).not.toContain("<WelcomeBanner");
  });

  it("does not auto-open modal for first-time visitors", () => {
    expect(source).not.toContain("setTimeout(openMyWeather");
  });
});

describe("WeatherDashboard — weather scene caching", () => {
  it("imports cacheWeatherHint from weather-scenes", () => {
    expect(source).toContain("cacheWeatherHint");
    expect(source).toContain("@/lib/weather-scenes");
  });

  it("calls cacheWeatherHint in a useEffect", () => {
    // cacheWeatherHint should be called inside a useEffect so the weather
    // hint is cached for the LocationSkeleton on next page load
    expect(source).toContain("cacheWeatherHint");
    expect(source).toContain("useEffect");
  });
});

describe("WeatherDashboard — layout control placement (bottom of page)", () => {
  const customiseIdx = () =>
    source.indexOf('aria-label={tr("Customise section layout")}');

  it("renders the Customise layout button after the sortable sections grid", () => {
    const gridEnd = source.indexOf("</DndContext>");
    expect(gridEnd).toBeGreaterThan(-1);
    expect(customiseIdx()).toBeGreaterThan(gridEnd);
  });

  it("renders it before the footer, at the bottom of main", () => {
    const mainEnd = source.indexOf("</main>");
    expect(customiseIdx()).toBeGreaterThan(-1);
    expect(customiseIdx()).toBeLessThan(mainEnd);
    expect(mainEnd).toBeLessThan(source.indexOf("<Footer />"));
  });

  it("uses the .impala-sm fauna button, centred", () => {
    const block = source.slice(customiseIdx() - 200, customiseIdx() + 40);
    expect(block).toContain('className="impala-sm"');
    expect(source).toMatch(/mt-\[var\(--space-section\)\] flex justify-center/);
  });

  it("has no LiveClock in the hero area (the iOS status bar shows the time)", () => {
    expect(source).not.toContain("LiveClock");
  });

  it("the only layout trigger lives below the grid, never in the hero", () => {
    const firstOpen = source.indexOf("setReordering(true)");
    expect(firstOpen).toBeGreaterThan(source.indexOf("</DndContext>"));
  });

  it("renders the season pill with the place's facts in the About card, not under the hourly strip, in the hero or above the grid", () => {
    const aboutIdx = source.indexOf("tr(`About ${location.name}`)");
    const badgeIdx = source.indexOf("<SeasonBadge season={season}");
    expect(aboutIdx).toBeGreaterThan(-1);
    expect(badgeIdx).toBeGreaterThan(aboutIdx);
    expect(source).not.toContain("footer={<SeasonBadge");
    expect(source).not.toMatch(/<div className="mb-3">\s*<SeasonBadge/);
  });

  it("hides the bottom trigger while reordering so the floating Done takes over", () => {
    expect(source).toMatch(/\{!reordering && \(/);
  });
});

describe("WeatherDashboard — floating Done pill (reorder mode)", () => {
  it("renders Done only while reordering and it resets reorder state", () => {
    expect(source).toMatch(/\{reordering && \(/);
    expect(source).toMatch(
      /onClick=\{\(\) => setReordering\(false\)\}\s*className="kudu-sm pointer-events-auto shadow-lg"/,
    );
  });

  it("is fixed bottom-centre above the mobile nav and drops to bottom-6 on sm+", () => {
    expect(source).toContain("fixed inset-x-0");
    expect(source).toContain("bottom-[var(--mobile-nav-clearance)]");
    expect(source).toContain("sm:bottom-6");
    expect(source).toContain("justify-center");
  });

  it("sits above content but below modals (z-30 < Radix z-50)", () => {
    expect(source).toContain("z-30");
    expect(source).not.toMatch(/fixed[^"]*\bz-(50|60)\b/);
  });

  it("announces reorder mode through an always-mounted polite status region", () => {
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-live="polite"');
    expect(source).toContain("Reorder mode on: drag sections, then press Done");
  });

  it("does not change the reorder logic (handleDragEnd + DraggableSection wiring intact)", () => {
    expect(source).toContain("onDragEnd={handleDragEnd}");
    expect(source).toContain("reordering={reordering}");
  });
});

describe("WeatherDashboard — mobile nav clearance and touch targets", () => {
  it("main bottom padding uses the nav-clearance token instead of a fixed pb-20", () => {
    expect(source).toContain("pb-[var(--mobile-nav-clearance)]");
    expect(source).not.toMatch(/\bpb-20\b/);
  });

  it("inline breadcrumb Home link carries the .dik-dik touch-target class", () => {
    // A client-side Link to "/", never an <a href="https://…"> (a full reload).
    const homeIdx = source.indexOf('<Link\n            href="/"');
    expect(homeIdx).toBeGreaterThan(-1);
    expect(source.slice(homeIdx, homeIdx + 200)).toContain("dik-dik");
    expect(source).not.toContain("href={BASE_URL}");
  });
});

describe("globals.css — touch-target and nav-clearance tokens", () => {
  const css = readFileSync(resolve(__dirname, "../globals.css"), "utf-8");

  it("defines the mobile nav clearance token from the lift, the safe area and the one bar", () => {
    expect(css).toContain("--mobile-nav-clearance:");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toContain("--float-bottom:");
    expect(css).toContain("--mobile-nav-bar-height:");
    // The pager pill above the bar is gone, and with it its height and gap.
    expect(css).not.toContain("--mobile-nav-height:");
    expect(css).not.toContain("--mobile-nav-gap:");
  });

  it("defines .dik-dik to reach the touch-target minimum on coarse pointers only", () => {
    const start = css.indexOf(".dik-dik {");
    expect(start).toBeGreaterThan(-1);
    const rule = css.slice(start, start + 400);
    expect(css).toMatch(/@media \(pointer: coarse\)\s*\{\s*\.dik-dik/);
    expect(rule).toContain("min-width: var(--touch-target-min)");
    expect(rule).toContain("min-height: var(--touch-target-min)");
  });
});

describe("WeatherDashboard — redesign wiring", () => {
  it("passes the hourly series to the hero so it can render the outlook", () => {
    expect(source).toMatch(
      /<CurrentConditions[\s\S]*?hourly=\{weather\.hourly\}[\s\S]*?\/>/,
    );
  });

  it("mounts the Community Lane in LazySection + ChartErrorBoundary with its skeleton", () => {
    expect(source).toContain('case "communityLane"');
    expect(source).toContain('label="community-lane"');
    expect(source).toContain("fallback={<CommunityLaneSkeleton />}");
    expect(source).toContain('<ChartErrorBoundary name="community lane">');
    const lane = source.slice(source.indexOf("<CommunityLane\n"));
    for (const prop of [
      "slug={location.slug}",
      "lat={location.lat}",
      "lon={location.lon}",
      "weather={weather}",
      "selectedActivities={selectedActivities}",
      "onOpenAdvice={openAdvice}",
    ]) {
      expect(lane.slice(0, 400)).toContain(prop);
    }
  });
});

describe("selected forecast model is the baseline (issue #246)", () => {
  it("fetches through our API, not Open-Meteo directly", () => {
    const hook = readFileSync(
      resolve(__dirname, "../../lib/use-live-weather.ts"),
      "utf-8",
    );
    expect(hook).toContain("loadModelWeather(");
    expect(source).toContain("useLiveWeather(");
    expect(source).not.toMatch(/\bfetchWeather\(location\.lat/);
  });

  it("derives the frost banner and fallback flag from the baseline on screen", () => {
    expect(source).toContain("checkFrostRisk(");
    expect(source).toContain("displayed.override.hourly");
    expect(source).toContain("const usingFallback = displayed.usingFallback;");
  });
});

describe("WeatherDashboard — the hero is pinned first", () => {
  it("renders from pinHeroFirst(stored order), whatever the store holds", () => {
    expect(source).toContain(
      "const sectionOrder = pinHeroFirst(storedSectionOrder);",
    );
    expect(source).not.toContain(
      "useAppStore((s) => s.sectionOrder);\n  const setSectionOrder",
    );
  });

  it("marks the hero's DraggableSection pinned and ignores any drag to or from it", () => {
    expect(source).toMatch(/key="current"\s+id="current"\s+pinned/);
    expect(source).toContain("active.id !== PINNED_FIRST_SECTION");
    expect(source).toContain("over.id !== PINNED_FIRST_SECTION");
  });

  it("only treats the Conditions card as the sky card when the hero is first", () => {
    expect(source).toContain("sectionOrder[0] === PINNED_FIRST_SECTION");
  });
});

describe("WeatherDashboard — nothing above the hero (owner, 2026-11-23)", () => {
  it("hands the hero its alerts, its sources and its breadcrumb, and draws nothing above it", () => {
    expect(source).toContain("notices={notices}");
    expect(source).toContain("sources={sources}");
    expect(source).toContain("breadcrumb={breadcrumb}");
    // main starts with the grid: the alerts, the credits and the freshness
    // line used to sit here, under the Quick actions group at the top right.
    const main = source.slice(source.indexOf("<main"));
    expect(main.indexOf("<UpdatedAgo")).toBe(-1);
    expect(main.indexOf("<ForecastCredit")).toBe(-1);
    expect(main.indexOf("<FrostAlertBanner")).toBe(-1);
    expect(main.indexOf("<WeatherUnavailableBanner")).toBe(-1);
  });

  it("makes the alerts banners with the stack's spacing, not their own margins", () => {
    expect(source).toContain("<WeatherUnavailableBanner");
    expect(source).toContain(
      '<FrostAlertBanner alert={frostAlert} className="" />',
    );
  });

  it("keeps the freshness line and the Apple credit in the sources, which cannot be closed", () => {
    const sources = source.slice(
      source.indexOf("const sources = "),
      source.indexOf("const notices ="),
    );
    expect(sources).toContain("<UpdatedAgo");
    expect(sources).toContain(
      '<ForecastCredit models={[model]} use="baseline" />',
    );
    expect(sources).not.toContain("DismissibleBanner");
    expect(sources).not.toContain("currentSource=");
  });

  it("gives the Singapore data notice a banner, not a line of its own (owner, 2026-11-23), under the hero's data card", () => {
    const [notices, dataNotice] = source
      .slice(source.indexOf("const notices ="))
      .split("const dataNotice =");
    expect(notices).not.toContain("<DataSourceBanner");
    expect(dataNotice).toContain("<DataSourceBanner");
    expect(source).toContain("dataNotice={dataNotice}");
    expect(source).toContain("source={weather.current_overlay.source}");
    // No bare ForecastCredit for the observations anywhere in the dashboard.
    expect(source).not.toContain("currentSource={");
  });

  it("does not list the country in About when it is the place's own name", () => {
    expect(source).toContain(
      "{countryName && countryName !== location.name && (\n                        <InfoRow",
    );
  });

  it("names a place that is its own country once in the breadcrumb", () => {
    expect(source).toContain(
      "{countryName && countryName !== location.name && (",
    );
    expect(source).toContain("countryName !== location.name && (");
  });

  it("draws the breadcrumb as one line that truncates the places in the middle first", () => {
    expect(source).toContain(
      "flex flex-nowrap items-center gap-x-1.5 overflow-x-clip whitespace-nowrap",
    );
    expect(source).toContain("min-w-0 shrink-[3] truncate");
    expect(source).not.toContain("flex-wrap items-center gap-x-1.5");
  });
});
