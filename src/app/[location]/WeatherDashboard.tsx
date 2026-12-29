"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import {
  restrictToVerticalAxis,
  restrictToParentElement,
} from "@dnd-kit/modifiers";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { useLocationSwipe } from "@/lib/use-location-pager";
import { Footer } from "@/components/layout/Footer";
import { ForecastCredit } from "@/components/ui/forecast-credit";
import { isExternalForecastModel } from "@/lib/forecast-sources";
import { CurrentConditions } from "@/components/weather/CurrentConditions";
import { AtmosphericSummary } from "@/components/weather/AtmosphericSummary";
import { HourlyScrollCards } from "@/components/weather/HourlyScrollCards";
import { SeasonBadge } from "@/components/weather/SeasonBadge";
import { WeekAheadCard } from "@/components/weather/WeekAheadCard";
import { LazySection } from "@/components/weather/LazySection";
import { PlaceKnowledgeRows } from "@/components/weather/PlaceKnowledgeRows";
import { ChartErrorBoundary } from "@/components/weather/ChartErrorBoundary";
import { CommunityLane } from "@/components/weather/CommunityLane";
import { CommunityLaneSkeleton } from "@/components/weather/CommunityLaneSkeleton";
import {
  SectionSkeleton,
  ReportsSkeleton,
  AISummarySkeleton,
  AISummaryChatSkeleton,
  EnsoOutlookSkeleton,
  MapPreviewSkeleton,
  AirQualityMapSkeleton,
  HazeSkeleton,
  AgricultureSnapshotSkeleton,
  SupportBannerSkeleton,
  LocationInfoSkeleton,
} from "@/components/weather/SectionSkeleton";
import {
  MAIN_COLUMN_CLASS,
  SECTION_STACK_CLASS,
  SIDEBAR_COLUMN_CLASS,
} from "@/lib/dashboard-layout";
import { FrostAlertBanner } from "./FrostAlertBanner";
import { DataSourceBanner } from "./DataSourceBanner";
import { WeatherUnavailableBanner } from "./WeatherUnavailableBanner";
import { useAppStore, pinHeroFirst, PINNED_FIRST_SECTION } from "@/lib/store";
import type { WeatherData, FrostAlert, Season } from "@/lib/weather";
import {
  checkFrostRisk,
  COMPARISON_MODELS,
  normalizeForecastModel,
  synthesizeOpenMeteoInsights,
} from "@/lib/weather";
import { useLiveWeather } from "@/lib/use-live-weather";
import { weatherBanner } from "@/lib/weather-banner";
import { useNearViewport } from "@/lib/use-near-viewport";
import { useIdleOnce } from "@/lib/use-idle-once";
import {
  emptyModelExtras,
  resolveDisplayedWeather,
  MODEL_EXTRAS_IDLE_TIMEOUT_MS,
  MODEL_EXTRAS_ROOT_MARGIN,
  modelExtrasKey,
  shouldFetchModelExtras,
} from "@/lib/dashboard-fetch-policy";
import type { WeatherLocation } from "@/lib/locations";
import type { AISummaryUser } from "@/components/weather/AISummary";
import { type Activity, ACTIVITIES } from "@/lib/activities";
import { InfoRow } from "@/components/ui/info-row";
import { SupportBanner } from "@/components/weather/SupportBanner";
import { WeatherBackdrop } from "@/components/weather/WeatherBackdrop";
import { EnsoOutlook } from "@/components/weather/EnsoOutlook";
import { DraggableSection } from "@/components/weather/DraggableSection";
import { cacheWeatherHint } from "@/lib/weather-scenes";
import { rememberPlace } from "@/lib/rxdb/weather-places";
import { releaseStorageAfterPaint } from "@/lib/rxdb/start-gate";
import { servedStaleAgeMs, type DeviceView } from "@/lib/device-weather";
import { UpdatedAgo } from "@/components/weather/UpdatedAgo";
import {
  backdropClock,
  type BackdropClock,
} from "@/lib/weather-scenes/backdrop-clock";

// ── Code-split heavy components ─────────────────────────────────────────────
// These use React.lazy() so their JS chunks (Chart.js, ReactMarkdown, etc.)
// are only downloaded when the LazySection IntersectionObserver fires.
// This dramatically reduces the initial JS parse/compile on iOS PWA.
const AISummary = lazy(() =>
  import("@/components/weather/AISummary").then((m) => ({
    default: m.AISummary,
  })),
);
// The full activity advice lives in a sheet opened from the Community lane;
// its chunk loads on first open and its cards mount only while it is open.
const ActivitiesDetailSheet = lazy(() =>
  import("@/components/weather/ActivitiesDetailSheet").then((m) => ({
    default: m.ActivitiesDetailSheet,
  })),
);
const MapPreview = lazy(() =>
  import("@/components/weather/map/MapPreview").then((m) => ({
    default: m.MapPreview,
  })),
);
const AirQualityMapCard = lazy(() =>
  import("@/components/weather/AirQualityMapCard").then((m) => ({
    default: m.AirQualityMapCard,
  })),
);
const AgricultureSnapshot = lazy(() =>
  import("@/components/weather/AgricultureSnapshot").then((m) => ({
    default: m.AgricultureSnapshot,
  })),
);
const HazePanel = lazy(() =>
  import("@/components/weather/HazePanel").then((m) => ({
    default: m.HazePanel,
  })),
);
const AviationWeather = lazy(() =>
  import("@/components/weather/AviationWeather").then((m) => ({
    default: m.AviationWeather,
  })),
);
const AISummaryChat = lazy(() =>
  import("@/components/weather/AISummaryChat").then((m) => ({
    default: m.AISummaryChat,
  })),
);
const RecentReports = lazy(() =>
  import("@/components/weather/reports/RecentReports").then((m) => ({
    default: m.RecentReports,
  })),
);
const MinutelyNowcast = lazy(() =>
  import("@/components/weather/MinutelyNowcast").then((m) => ({
    default: m.MinutelyNowcast,
  })),
);
const ModelComparisonChart = lazy(() =>
  import("@/components/weather/charts/ModelComparisonChart").then((m) => ({
    default: m.ModelComparisonChart,
  })),
);

import { formatCoords } from "@/lib/utils";
import { fetchActivities } from "@/lib/activities-client";
import { seasonLabel } from "@/lib/season-names";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface WeatherDashboardProps {
  weather: WeatherData;
  location: WeatherLocation;
  usingFallback: boolean;
  frostAlert: FrostAlert | null;
  season: Season;
  /** Resolved country name — shown in breadcrumbs for non-ZW locations */
  countryName?: string;
  /**
   * Signed-in WorkOS user (id + email subset) or `null` when anonymous.
   * Drives the AI summary auth gate — anon users see a sign-in CTA in
   * place of the AI summary and follow-up chat.
   */
  user: AISummaryUser | null;
  /**
   * True when this dashboard is showing the visitor's GPS-confirmed current
   * location (the silent-URL home) — renders the MY LOCATION eyebrow above
   * the hero, Apple Weather style.
   */
  isCurrentLocation?: boolean;
  /**
   * Set when this payload was painted from the device (issue #269) rather
   * than fetched for this render: shows "Updated N min ago" and is never
   * written back to the device store.
   */
  device?: Pick<DeviceView, "fetchedAt" | "freshness"> | null;
}

export function WeatherDashboard({
  weather: seedWeather,
  location,
  usingFallback: seedUsingFallback,
  frostAlert: seedFrostAlert,
  season,
  countryName,
  user,
  isCurrentLocation = false,
  device = null,
}: WeatherDashboardProps) {
  const tr = useTranslate();
  // A user-picked forecast model (Settings → General) becomes the
  // baseline the whole dashboard renders (issue #246). Null = the server
  // seed, which is the Africa-weighted multi-model blend.
  //
  // The baseline, nowcast and comparison series are stored together with
  // the place + model they were fetched for, and only used while that is
  // still the place + model on screen (selectModelExtras). Switching back
  // to the blend therefore drops the old model's baseline, frost banner and
  // series at once, before any new fetch.
  const selectedForecastModel = useAppStore((s) => s.selectedForecastModel);
  const model = normalizeForecastModel(selectedForecastModel);
  // A model another provider serves (Apple Weather), not Open-Meteo: its data
  // carries a credit and is not kept longer than that provider allows.
  const modelIsExternal = isExternalForecastModel(model);
  const extrasKey = modelExtrasKey(location.lat, location.lon, model);

  // The client fetch of /v1/weather: the model comparison + minutely nowcast,
  // a picked model's baseline, and the live forecast that replaces a seasonal
  // estimate the server could only send (#414). With the default blend the
  // comparison is the heaviest payload on the page and feeds cards at the END
  // of the main column, so it waits for the first idle moment after load
  // (capped at MODEL_EXTRAS_IDLE_TIMEOUT_MS) or for that end to come near,
  // whichever is first; starting at idle means the cards are in long before a
  // reader reaches them, so nothing is inserted above what they are reading
  // (Safari has no scroll anchoring). A picked model swaps the whole
  // dashboard, and a page showing the seasonal estimate wants live data
  // before anything else, so both fetch at once (shouldFetchModelExtras).
  const extrasSentinelRef = useRef<HTMLDivElement>(null);
  const extrasNear = useNearViewport(
    extrasSentinelRef,
    MODEL_EXTRAS_ROOT_MARGIN,
    true,
    location.slug,
  );
  const afterIdle = useIdleOnce(MODEL_EXTRAS_IDLE_TIMEOUT_MS, location.slug);
  const fetchExtras = shouldFetchModelExtras(model, extrasNear || afterIdle);
  const live = useLiveWeather({
    enabled: fetchExtras || seedUsingFallback,
    recover: seedUsingFallback || model !== "best_match",
    extrasKey,
    slug: location.slug,
    lat: location.lat,
    lon: location.lon,
    model,
    modelsKey: COMPARISON_MODELS.join(","),
  });
  const extras = live.extras ?? emptyModelExtras(extrasKey);
  // The picked model's forecast, when the server confirmed it served that model
  // for the place on screen; null for the blend (and while a pick is still
  // loading, or answered with the blend).
  const modelBaseline = extras.baseline;
  // What is on screen: the seed, a picked model's baseline, or (when the seed
  // was the seasonal estimate) the first live forecast a fetch brought. The
  // banner and everything derived from the forecast follow it, so a recovery
  // clears the banner and a GFS baseline cannot keep the blend's frost banner.
  const displayed = resolveDisplayedWeather(
    seedWeather,
    seedUsingFallback,
    extras,
  );
  const weather = displayed.weather;
  const serverStaleAge = servedStaleAgeMs(displayed.weather);
  const frostAlert = useMemo(
    () =>
      displayed.override
        ? checkFrostRisk(
            displayed.override.hourly,
            displayed.override.utc_offset_seconds,
          )
        : seedFrostAlert,
    [displayed.override, seedFrostAlert],
  );
  const usingFallback = displayed.usingFallback;
  const serverStale = !usingFallback && serverStaleAge !== null;
  const banner = weatherBanner({
    fallback: usingFallback,
    stale: device?.freshness === "forecast",
    serverStale,
    live: live.state,
  });
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const selectedActivities = useAppStore((s) => s.selectedActivities);
  const storedSectionOrder = useAppStore((s) => s.sectionOrder);
  // The hero is painted white on the page sky and the phone header is not
  // drawn over it, so it can never leave the first slot: whatever the store
  // holds (a layout saved before it was pinned), the page renders it first.
  const sectionOrder = pinHeroFirst(storedSectionOrder);
  const setSectionOrder = useAppStore((s) => s.setSectionOrder);
  const hydrateSectionOrder = useAppStore((s) => s.hydrateSectionOrder);
  // The dashboard stays mounted when the visitor moves to another place (the
  // place stage swaps `location` in place), so state that belongs to ONE
  // place is stored with its slug and ignored for any other. The sections
  // themselves are re-created per place (`key={location.slug}` on the grid).
  const [aiSummaryFor, setAiSummaryFor] = useState<{
    slug: string;
    text: string;
  } | null>(null);
  const aiSummary =
    aiSummaryFor?.slug === location.slug ? aiSummaryFor.text : null;
  const placeSlug = location.slug;
  const setAiSummary = useCallback(
    (text: string | null) =>
      setAiSummaryFor(text === null ? null : { slug: placeSlug, text }),
    [placeSlug],
  );
  // Location-local clock for the backdrop's dawn/dusk sky. Client-only (after
  // mount, then every 5 min) so SSR and hydration agree and it tracks time.
  const [skyClock, setSkyClock] = useState<BackdropClock | null>(null);
  useEffect(() => {
    const tick = () => setSkyClock(backdropClock(weather, location));
    const raf = requestAnimationFrame(tick);
    const id = window.setInterval(tick, 5 * 60_000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, [weather, location]);
  const [reordering, setReordering] = useState(false);
  // Activity advice sheet: opened from the Community lane (whole card, "All
  // advice", or one activity's row). `loaded` keeps it mounted after the first
  // open so the close animation plays; its content mounts only while open.
  const [adviceState, setAdvice] = useState<{
    slug: string;
    loaded: boolean;
    open: boolean;
    activityId?: string;
    opener: HTMLElement | null;
  }>({ slug: location.slug, loaded: false, open: false, opener: null });
  // An advice sheet opened for the previous place is not this place's.
  const advice =
    adviceState.slug === location.slug
      ? adviceState
      : { ...adviceState, loaded: false, open: false, opener: null };
  const openAdvice = useCallback(
    (activityId: string | undefined, opener: HTMLElement) =>
      setAdvice({
        slug: placeSlug,
        loaded: true,
        open: true,
        activityId,
        opener,
      }),
    [placeSlug],
  );
  const closeAdvice = useCallback(
    () => setAdvice((a) => ({ ...a, open: false })),
    [],
  );
  // Swipe left/right between the visitor's locations (off while reordering).
  const swipe = useLocationSwipe({ enabled: !reordering });
  // Windy-style ADDITIONAL data — multi-model comparison + minutely nowcast.
  // Fetched client-side after mount so it never blocks the server-rendered
  // base forecast. Re-fetched when the user changes model.
  const minutely = extras.minutely;
  const modelSeries = extras.series;
  const modelsTime = extras.time;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 5 },
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (
      over &&
      active.id !== over.id &&
      active.id !== PINNED_FIRST_SECTION &&
      over.id !== PINNED_FIRST_SECTION
    ) {
      const oldIndex = sectionOrder.indexOf(active.id as string);
      const newIndex = sectionOrder.indexOf(over.id as string);
      if (oldIndex !== -1 && newIndex !== -1) {
        setSectionOrder(arrayMove(sectionOrder, oldIndex, newIndex));
      }
    }
  }

  // Seed with static ACTIVITIES for instant rendering, then upgrade from MongoDB.
  // This prevents a blank ActivityInsights section on slow connections or cold starts.
  const [allActivities, setAllActivities] = useState<Activity[]>(ACTIVITIES);
  useEffect(() => {
    if (selectedActivities.length === 0) return;
    // Cached for 10 minutes with in-flight sharing (activities-client).
    fetchActivities()
      .then((list) => {
        if (list.length) setAllActivities(list);
      })
      .catch(() => {});
  }, [selectedActivities.length]);

  // Apply the persisted section order AFTER hydration. The store initialises to
  // DEFAULT_SECTION_ORDER on the server and first client render (so hydration
  // matches); this effect reads localStorage and applies the saved/reconciled
  // order once mounted, avoiding a React hydration mismatch + flash.
  useEffect(() => {
    hydrateSectionOrder();
  }, [hydrateSectionOrder]);

  // Sync the URL-driven location to the global store so other pages
  // (history, etc.) can use it as their default.
  useEffect(() => {
    setSelectedLocation(location.slug);
  }, [location.slug, setSelectedLocation]);

  // The dashboard is only mounted with a forecast on hand: once it has been
  // presented and the browser is idle, the database may start (on the home page
  // it has been held back for this, src/lib/rxdb/start-gate.ts).
  useEffect(() => releaseStorageAfterPaint(), []);

  // Cache weather hint for the loading skeleton — enables weather-aware
  // Three.js animation on subsequent visits to this location. The hint is kept
  // for 2 hours, longer than an external provider's data may be retained
  // (Apple Weather: 15 minutes), so it is taken from the seeded blend, never
  // from an external model's baseline.
  const hintCurrent =
    modelBaseline && modelIsExternal ? seedWeather.current : weather.current;
  const hintWeatherCode = hintCurrent.weather_code;
  const hintIsDay = hintCurrent.is_day;
  const hintTemperature = hintCurrent.temperature_2m;
  const hintWindSpeed = hintCurrent.wind_speed_10m;
  useEffect(() => {
    cacheWeatherHint(location.slug, {
      weatherCode: hintWeatherCode,
      isDay: hintIsDay === 1,
      temperature: hintTemperature,
      windSpeed: hintWindSpeed,
      timestamp: Date.now(),
    });
  }, [
    location.slug,
    hintWeatherCode,
    hintIsDay,
    hintTemperature,
    hintWindSpeed,
  ]);

  // Keep the last good payload for this place on the device so the next
  // visit (and the offline page) paints at once — issue #269. Only a payload
  // fetched for this render is stored, never the seasonal fallback and never
  // a copy that was itself read from the device.
  const fromDevice = device !== null;
  useEffect(() => {
    if (fromDevice || seedUsingFallback) return;
    const { savedLocations, homeLocation, selectedLocation } =
      useAppStore.getState();
    void rememberPlace(
      {
        location,
        weather: seedWeather,
        usingFallback: seedUsingFallback,
        frostAlert: seedFrostAlert,
        season,
        countryName: countryName ?? "",
      },
      {
        pinned: [
          ...savedLocations,
          ...(homeLocation ? [homeLocation] : []),
          ...(selectedLocation ? [selectedLocation] : []),
        ],
      },
    );
  }, [
    fromDevice,
    location,
    seedWeather,
    seedUsingFallback,
    seedFrostAlert,
    season,
    countryName,
  ]);

  // The Conditions card is the translucent sky card only while it sits
  // directly under the hero; moved lower it is an ordinary card.
  const skyCard =
    sectionOrder[0] === PINNED_FIRST_SECTION &&
    sectionOrder[1] === "hourlyScroll";

  // The breadcrumb is the hero's last row, under its data card (owner,
  // 2026-11-23: it took too much room at the top, and the hero already says
  // where you are). One line, never wrapped: the places in the middle give way
  // first (truncated), Home and the current place stay.
  const breadcrumb = (
    <nav aria-label={tr("Breadcrumb")} data-breadcrumb>
      <ol className="flex flex-nowrap items-center gap-x-1.5 overflow-x-clip whitespace-nowrap">
        <li className="shrink-0">
          <Link
            href="/"
            prefetch={false}
            className="dik-dik hover:underline transition-colors"
          >
            {tr("Home")}
          </Link>
        </li>
        <li aria-hidden="true" className="shrink-0">
          /
        </li>
        {/* Country — skip only if identical to location name (Singapore) */}
        {countryName && countryName !== location.name && (
          <>
            <li className="min-w-0 shrink-[3] truncate">
              <span>{tr(countryName)}</span>
            </li>
            <li aria-hidden="true" className="shrink-0">
              /
            </li>
          </>
        )}
        {/* Province — skip if identical to location name, or if the place is
            its own country: "Central Region / Singapore" reads upside down */}
        {location.province &&
          location.province !== location.name &&
          countryName !== location.name && (
            <>
              <li className="min-w-0 shrink-[3] truncate">
                <span>{tr(location.province)}</span>
              </li>
              <li aria-hidden="true" className="shrink-0">
                /
              </li>
            </>
          )}
        <li aria-current="page" className="min-w-0 truncate">
          <span>{tr(location.name)}</span>
        </li>
      </ol>
    </nav>
  );

  // What the page owes its sources, under the hero's data card. None of it can
  // be closed: it is a trademark duty or the data's own age.
  //  - how old the data is, for a page painted from the device;
  //  - the credit an external forecast provider requires, while the server has
  //    confirmed its forecast as the baseline on screen (Apple Weather:
  //    trademark, legal link and the notice that its data was modified); nothing
  //    for the blend or an Open-Meteo model.
  // (The licence notice for observations the server used in `current`, NEA in
  // Singapore, is an information banner of its own, below.)
  const hasSources = Boolean(device || (modelBaseline && modelIsExternal));
  const sources = hasSources ? (
    <>
      {device && (
        <UpdatedAgo
          fetchedAt={device.fetchedAt}
          freshness={device.freshness}
          weather={weather}
          placeName={location.name}
          className=""
        />
      )}
      {modelBaseline && modelIsExternal && (
        <ForecastCredit models={[model]} use="baseline" />
      )}
    </>
  ) : null;

  // Banners a person can close, drawn under the hero's top row: the weather
  // being unavailable and the frost warning.
  const notices =
    banner.show || frostAlert ? (
      <>
        {banner.show && (
          <WeatherUnavailableBanner
            banner={banner}
            onRetry={live.retryNow}
            className=""
          />
        )}
        {frostAlert && <FrostAlertBanner alert={frostAlert} className="" />}
      </>
    ) : null;

  // The data source notice (NEA in Singapore, when the server used its
  // observations), a banner a person can close, under the data card: it says
  // where the numbers come from, so the numbers come first.
  // (Read inline, with no helper call or const: that made the React Compiler
  // skip this component. The banner itself draws nothing for a source with no
  // credit due.)
  const dataNotice = weather.current_overlay?.source ? (
    <DataSourceBanner source={weather.current_overlay.source} className="" />
  ) : null;

  return (
    <>
      {/* Full-viewport condition-aware sky behind the whole page (Apple
          Weather style) — strongest behind the de-carded hero at the top,
          fading to the normal surface background further down. Fixed and
          -z-10, so every card/section paints over it. */}
      <WeatherBackdrop
        weatherCode={weather.current.weather_code}
        windSpeed={weather.current.wind_speed_10m}
        isDay={weather.current.is_day === 1}
        currentTime={skyClock?.currentTime}
        sunrise={skyClock?.sunrise}
        sunset={skyClock?.sunset}
      />
      {/* Everything above the backdrop — an explicit positive stacking layer.
          Negative z-index on the backdrop was invisible on iOS Safari (fixed
          negative-z + overflow-x:hidden body paints behind the background),
          so the layering is expressed positively: backdrop z-0, content z-10. */}
      <div className="relative z-10">
        <Header />

        {/* Mobile bottom padding clears the floating nav (token includes the
          safe-area inset); sm:pb-6 restores normal padding where the nav is hidden. */}
        <main
          id="main-content"
          className="animate-fade-in mx-auto max-w-7xl overflow-x-clip px-4 pt-[var(--space-section)] pb-[var(--mobile-nav-clearance)] sm:px-6 sm:pb-6 md:px-8"
          aria-label={tr(`Weather dashboard for ${location.name}`)}
          {...swipe}
        >
          {/* H1 for SEO — visually integrated but semantically correct */}
          <h1 className="sr-only">
            {tr(
              `${location.name} Weather Forecast — Current Conditions and 7-Day Outlook`,
            )}
          </h1>

          {/* Screen reader announcement for loading→loaded transition (WCAG) */}
          <div aria-live="polite" className="sr-only">
            {tr(`Weather loaded for ${location.name}`)}
          </div>

          {/* Nothing is drawn above the hero: alerts, credits and the
              freshness line are the hero's own rows (`notices` and `sources`
              below), so none of them can sit under the Quick actions group
              at the top right. */}

          {/* Main grid: mobile = 1 col, lg = 3 col (2+1), xl = 4 col (3+1) */}
          <div
            key={location.slug}
            className="grid gap-[var(--space-section)] lg:grid-cols-3 xl:grid-cols-4"
          >
            {/* Primary content — lg:col-span-2, xl:col-span-3, DnD sortable.
                `relative` anchors the out-of-flow sentinel at its end. */}
            <div className={`relative ${MAIN_COLUMN_CLASS}`}>
              {/* End-of-column sentinel for the deferred model/nowcast fetch.
                  Absolutely positioned, so it never adds a .herd gap. */}
              <div
                ref={extrasSentinelRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-px w-px"
              />
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={sectionOrder}
                  strategy={verticalListSortingStrategy}
                >
                  <div className={SECTION_STACK_CLASS}>
                    {sectionOrder.map((sectionId) => {
                      switch (sectionId) {
                        case "hourlyScroll":
                          return (
                            <DraggableSection
                              key="hourlyScroll"
                              id="hourlyScroll"
                              reordering={reordering}
                            >
                              <ChartErrorBoundary name="hourly scroll cards">
                                <section aria-labelledby="hourly-scroll-heading">
                                  <HourlyScrollCards
                                    hourly={weather.hourly}
                                    utcOffsetSeconds={
                                      weather.utc_offset_seconds
                                    }
                                    variant={skyCard ? "sky" : "card"}
                                    now={{
                                      temperature:
                                        weather.current.temperature_2m,
                                      weatherCode: weather.current.weather_code,
                                      isDay: weather.current.is_day,
                                    }}
                                    heading={{
                                      headingId: "hourly-scroll-heading",
                                      title: "Next 24 hours",
                                      action: {
                                        label: "24-hour forecast →",
                                        href: `/${location.slug}/forecast`,
                                      },
                                    }}
                                  />
                                </section>
                              </ChartErrorBoundary>
                            </DraggableSection>
                          );
                        case "weekAhead":
                          return (
                            <DraggableSection
                              key="weekAhead"
                              id="weekAhead"
                              reordering={reordering}
                            >
                              <ChartErrorBoundary name="next 7 days">
                                <WeekAheadCard
                                  daily={weather.daily}
                                  slug={location.slug}
                                />
                              </ChartErrorBoundary>
                            </DraggableSection>
                          );
                        case "current":
                          return (
                            <DraggableSection
                              key="current"
                              id="current"
                              pinned
                              reordering={reordering}
                            >
                              <ChartErrorBoundary name="current conditions">
                                <CurrentConditions
                                  current={weather.current}
                                  locationName={location.name}
                                  countryName={countryName}
                                  daily={weather.daily}
                                  hourly={weather.hourly}
                                  utcOffsetSeconds={weather.utc_offset_seconds}
                                  slug={location.slug}
                                  isCurrentLocation={isCurrentLocation}
                                  notices={notices}
                                  sources={sources}
                                  dataNotice={dataNotice}
                                  breadcrumb={breadcrumb}
                                />
                              </ChartErrorBoundary>
                            </DraggableSection>
                          );
                        case "communityLane":
                          // Nothing to show until activities are picked: the
                          // hero card's "Add your activities" row is the
                          // page's one invitation to pick them.
                          return selectedActivities.length === 0 ? null : (
                            <DraggableSection
                              key="communityLane"
                              id="communityLane"
                              reordering={reordering}
                            >
                              <LazySection
                                label="community-lane"
                                fallback={<CommunityLaneSkeleton />}
                              >
                                <ChartErrorBoundary name="community lane">
                                  <CommunityLane
                                    slug={location.slug}
                                    lat={location.lat}
                                    lon={location.lon}
                                    weather={weather}
                                    selectedActivities={selectedActivities}
                                    onOpenAdvice={openAdvice}
                                  />
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          );
                        case "atmospheric":
                          return (
                            <DraggableSection
                              key="atmospheric"
                              id="atmospheric"
                              reordering={reordering}
                            >
                              <ChartErrorBoundary name="atmospheric conditions">
                                <AtmosphericSummary
                                  current={weather.current}
                                  weather={weather}
                                  lat={location.lat}
                                  lon={location.lon}
                                  afterAirQuality={
                                    <LazySection
                                      label="haze"
                                      fallback={<HazeSkeleton />}
                                    >
                                      <ChartErrorBoundary name="haze outlook">
                                        <Suspense fallback={<HazeSkeleton />}>
                                          <HazePanel
                                            lat={location.lat}
                                            lon={location.lon}
                                          />
                                        </Suspense>
                                      </ChartErrorBoundary>
                                    </LazySection>
                                  }
                                />
                              </ChartErrorBoundary>
                            </DraggableSection>
                          );
                        case "reports":
                          return (
                            <DraggableSection
                              key="reports"
                              id="reports"
                              reordering={reordering}
                            >
                              <LazySection
                                label="community-reports"
                                fallback={<ReportsSkeleton />}
                              >
                                <ChartErrorBoundary name="community reports">
                                  <Suspense fallback={<ReportsSkeleton />}>
                                    <RecentReports
                                      locationSlug={location.slug}
                                    />
                                  </Suspense>
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          );
                        case "agriculture":
                          return (
                            <DraggableSection
                              key="agriculture"
                              id="agriculture"
                              reordering={reordering}
                            >
                              <LazySection
                                label="agriculture-snapshot"
                                fallback={<AgricultureSnapshotSkeleton />}
                              >
                                <ChartErrorBoundary name="agriculture snapshot">
                                  <Suspense
                                    fallback={<AgricultureSnapshotSkeleton />}
                                  >
                                    <AgricultureSnapshot
                                      location={location}
                                      user={user}
                                    />
                                  </Suspense>
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          );
                        case "aiSummary":
                          return (
                            <DraggableSection
                              key="aiSummary"
                              id="aiSummary"
                              reordering={reordering}
                            >
                              <LazySection
                                label="ai-summary"
                                fallback={<AISummarySkeleton />}
                              >
                                <ChartErrorBoundary name="AI summary">
                                  <Suspense fallback={<AISummarySkeleton />}>
                                    {!usingFallback && (
                                      <AISummary
                                        weather={weather}
                                        location={location}
                                        user={user}
                                        onSummaryLoaded={setAiSummary}
                                      />
                                    )}
                                  </Suspense>
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          );
                        case "aiChat":
                          return aiSummary && !usingFallback ? (
                            <DraggableSection
                              key="aiChat"
                              id="aiChat"
                              reordering={reordering}
                            >
                              <LazySection
                                label="ai-followup-chat"
                                fallback={<AISummaryChatSkeleton />}
                              >
                                <ChartErrorBoundary name="AI follow-up chat">
                                  <Suspense
                                    fallback={<AISummaryChatSkeleton />}
                                  >
                                    <AISummaryChat
                                      weather={weather}
                                      location={location}
                                      initialSummary={aiSummary}
                                      season={seasonLabel(season)}
                                      user={user}
                                    />
                                  </Suspense>
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          ) : null;
                        case "enso":
                          return (
                            <DraggableSection
                              key="enso"
                              id="enso"
                              reordering={reordering}
                            >
                              <LazySection
                                label="enso-outlook"
                                fallback={<EnsoOutlookSkeleton />}
                              >
                                <ChartErrorBoundary name="ENSO outlook">
                                  <Suspense fallback={<EnsoOutlookSkeleton />}>
                                    <EnsoOutlook
                                      lat={location.lat}
                                      lon={location.lon}
                                      countryCode={location.country}
                                    />
                                  </Suspense>
                                </ChartErrorBoundary>
                              </LazySection>
                            </DraggableSection>
                          );
                        default:
                          return null;
                      }
                    })}
                  </div>
                </SortableContext>
              </DndContext>
              {advice.loaded && selectedActivities.length > 0 && (
                <Suspense fallback={null}>
                  <ActivitiesDetailSheet
                    open={advice.open}
                    onClose={closeAdvice}
                    focusActivityId={advice.activityId}
                    opener={advice.opener}
                    insights={
                      weather.insights ?? synthesizeOpenMeteoInsights(weather)
                    }
                    activities={allActivities}
                    weather={weather}
                  />
                </Suspense>
              )}
              {/* Windy-style additions — the last items of the main column
                    (not full-width below the grid), so the main column and the
                    sidebar end together instead of leaving a dead band of
                    backdrop. Not draggable: they only exist when Open-Meteo
                    returned data. */}
              {minutely && (
                <LazySection
                  label="minutely-nowcast"
                  fallback={<SectionSkeleton />}
                >
                  <ChartErrorBoundary name="minutely nowcast">
                    <Suspense fallback={<SectionSkeleton />}>
                      <MinutelyNowcast minutely={minutely} />
                    </Suspense>
                  </ChartErrorBoundary>
                </LazySection>
              )}

              {modelSeries.length > 0 && modelsTime.length > 0 && (
                <LazySection
                  label="model-comparison"
                  fallback={<SectionSkeleton />}
                >
                  <ChartErrorBoundary name="model comparison">
                    <Suspense fallback={<SectionSkeleton />}>
                      <ModelComparisonChart
                        models={modelSeries}
                        time={modelsTime}
                      />
                    </Suspense>
                  </ChartErrorBoundary>
                </LazySection>
              )}
            </div>

            {/* Sidebar — stacks below on mobile, col-span-1 on lg and xl */}
            <div className={SIDEBAR_COLUMN_CLASS}>
              <LazySection
                label="air-quality-map"
                fallback={<AirQualityMapSkeleton />}
              >
                <ChartErrorBoundary name="air quality map">
                  <Suspense fallback={<AirQualityMapSkeleton />}>
                    <AirQualityMapCard
                      lat={location.lat}
                      lon={location.lon}
                      placeName={location.name}
                    />
                  </Suspense>
                </ChartErrorBoundary>
              </LazySection>

              <LazySection
                label="weather-map"
                fallback={<MapPreviewSkeleton />}
              >
                <ChartErrorBoundary name="weather map">
                  <Suspense fallback={<MapPreviewSkeleton />}>
                    <MapPreview location={location} />
                  </Suspense>
                </ChartErrorBoundary>
              </LazySection>

              <LazySection
                label="aviation-weather"
                fallback={<SectionSkeleton />}
              >
                <ChartErrorBoundary name="aviation weather">
                  <Suspense fallback={<SectionSkeleton />}>
                    <AviationWeather
                      slug={location.slug}
                      lat={location.lat}
                      lon={location.lon}
                    />
                  </Suspense>
                </ChartErrorBoundary>
              </LazySection>

              <LazySection
                label="support-banner"
                fallback={<SupportBannerSkeleton />}
              >
                <ChartErrorBoundary name="support banner">
                  <SupportBanner />
                </ChartErrorBoundary>
              </LazySection>

              {/* Location info card */}
              <LazySection
                label="location-info"
                fallback={<LocationInfoSkeleton />}
              >
                <section aria-labelledby={`about-${location.slug}`}>
                  <div className="baobab">
                    <h2 id={`about-${location.slug}`} className="giraffe">
                      {tr(`About ${location.name}`)}
                    </h2>
                    <dl className="mt-[var(--space-stack)] space-y-2 text-base">
                      {countryName && countryName !== location.name && (
                        <InfoRow label={tr("Country")} value={countryName} />
                      )}
                      <InfoRow
                        label={tr("Province")}
                        value={location.province}
                      />
                      <InfoRow
                        label={tr("Elevation")}
                        value={`${location.elevation}m`}
                      />
                      <InfoRow
                        label={tr("Coordinates")}
                        value={
                          <span className="tabular-nums">
                            {tr(formatCoords(location.lat, location.lon))}
                          </span>
                        }
                      />
                      {location.nominatimAddress?.displayName && (
                        <InfoRow
                          label={tr("Address")}
                          value={location.nominatimAddress.displayName}
                        />
                      )}
                    </dl>
                    {/* The season and what it means for the place: here, with
                        the place's facts, not under the hourly strip. */}
                    <div className="mt-[var(--space-stack)] flex justify-center">
                      <SeasonBadge season={season} />
                    </div>
                    <ChartErrorBoundary name="place knowledge">
                      <PlaceKnowledgeRows
                        key={location.slug}
                        slug={location.slug}
                        lat={location.lat}
                        lon={location.lon}
                        country={location.country}
                        labelledBy={`about-${location.slug}`}
                      />
                    </ChartErrorBoundary>
                  </div>
                </section>
              </LazySection>
            </div>
          </div>

          {/* Layout control — bottom of the page, out of the way of the header.
            While reordering, the floating Done pill below takes over. */}
          {!reordering && (
            <div className="mt-[var(--space-section)] flex justify-center">
              <button
                type="button"
                onClick={() => setReordering(true)}
                className="impala-sm"
                aria-label={tr("Customise section layout")}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M5 3a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2zM5 7a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2zM5 11a1 1 0 100 2 1 1 0 000-2zm6 0a1 1 0 100 2 1 1 0 000-2z" />
                </svg>
                {tr("Customise layout")}
              </button>
            </div>
          )}

          {/* Announces reorder mode to screen readers (always mounted so the change is spoken). */}
          <div role="status" aria-live="polite" className="sr-only">
            {tr(
              reordering
                ? "Reorder mode on: drag sections, then press Done"
                : "",
            )}
          </div>

          {/* Floating Done — reachable from anywhere in the list without scrolling.
            Sits above the mobile nav; on sm+ the nav is hidden so it drops to bottom-6. */}
          {reordering && (
            <div className="pointer-events-none fixed inset-x-0 bottom-[var(--mobile-nav-clearance)] z-30 flex justify-center sm:bottom-6">
              <button
                type="button"
                onClick={() => setReordering(false)}
                className="kudu-sm pointer-events-auto shadow-lg"
              >
                {tr("Done")}
              </button>
            </div>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
}
