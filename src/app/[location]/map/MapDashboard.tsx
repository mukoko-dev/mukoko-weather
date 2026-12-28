"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Layers, LocateFixed, X } from "@/lib/icons";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { QuickActions } from "@/components/layout/QuickActions";
import { MapSkeleton } from "@/components/weather/map/MapSkeleton";
import {
  WeatherLayerPanel,
  LayerIcon,
} from "@/components/weather/map/WeatherLayerPanel";
import { MapTimeline } from "@/components/weather/map/MapTimeline";
import { LayerCapacityStatus } from "@/components/weather/map/LayerCapacityNote";
import { useLayerCapacity } from "@/components/weather/map/use-layer-capacity";
import { ChartErrorBoundary } from "@/components/weather/ChartErrorBoundary";
import { useMziziHarness } from "@/lib/harness";
import {
  hasFixedUtcOffset,
  resolveUtcOffsetSeconds,
} from "@/lib/location-card";
import { fetchPlaceOffset, type PlaceOffset } from "@/lib/map-timeline";
import { fallbackLayerLabel } from "@/lib/map-capacity";
import { detectUserLocation } from "@/lib/geolocation";
import { useWorkerData } from "@/lib/use-worker-data";
import {
  AQI_BAND_LABELS,
  aqBubbles,
  aqFieldRaster,
  aqiBand,
  fetchAirQualityGrid,
  withCentreReading,
  type AqGridResponse,
} from "@/lib/aq-grid";
import {
  AIR_QUALITY_LAYER_ID,
  DEFAULT_LAYER,
  forecastTimelineFrames,
  getMapChip,
  isModelLayer,
  layerSupportsTimeline,
  mapChipsFor,
  modelTimelineFrames,
  readStoredMapLayer,
  timelineAxisLabels,
  timelineDefaultIndex,
  WILDFIRE_LAYER_ID,
  writeStoredMapLayer,
  type TimelineFrame,
} from "@/lib/map-layers";
import {
  MAP_MODELS,
  attributionForLayer,
  attributionHtml,
  fetchGibsDomains,
  getGibsLayer,
  getMapModel,
  mapModelForPreference,
  overlayAttribution,
  satelliteFrames,
  utcDayLabel,
  type TimeInterval,
} from "@/lib/map-sources";
import {
  fetchModelGrid,
  modelFieldRaster,
  type ModelGridResponse,
} from "@/lib/model-grid";
import { getFeatureFlag } from "@/lib/feature-flags";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { MapCredits } from "@/components/weather/map/MapCredits";
import type { WeatherLocation } from "@/lib/locations";
import type { FieldOverlay } from "@/components/weather/map/MapLibreMap";
import { useTranslate } from "@/components/i18n/LanguageProvider";

const MapLibreMap = dynamic(
  () =>
    import("@/components/weather/map/MapLibreMap").then((m) => ({
      default: m.MapLibreMap,
    })),
  { ssr: false, loading: () => <MapSkeleton fill className="rounded-none" /> },
);

// Start downloading MapLibre as soon as this page's code runs, rather than
// after hydration mounts the dynamic map component below (#266). The browser
// guard keeps it out of the server render; the chunk is shared, so the map
// component's own import() resolves from it.
if (typeof window !== "undefined") {
  import("maplibre-gl").catch(() => {
    // The map component retries and shows its own error state.
  });
}

/** Milliseconds each loaded timeline frame stays up while playing. */
const TIMELINE_TICK_MS = 900;
/**
 * Longest a playing timeline waits for a frame's tiles before moving on
 * anyway, so one slow or failed frame cannot stall playback.
 */
const TIMELINE_MAX_WAIT_MS = 8000;

/** Storage handle, or null when the browser blocks localStorage (it can throw on access). */
function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** External store with no subscription: localStorage is read on each render. */
function subscribeNoop(): () => void {
  return () => {};
}

/** The zoom the map opens at (also the zoom its first overlay tile is asked at). */
const MAP_ZOOM = 8;

/** Puts keyboard focus on the pressed layer chip (after the busy note, and its button, went away). */
function focusActiveChip(): void {
  document
    .querySelector<HTMLElement>(
      '[role="group"][aria-label="Map layers"] [aria-pressed="true"]',
    )
    ?.focus();
}

/** Every map control icon: one size, one stroke (Lucide default). */
const ICON_CLASS = "h-5 w-5";

interface MapDashboardProps {
  location: WeatherLocation;
}

export function MapDashboard({ location }: MapDashboardProps) {
  const tr = useTranslate();
  const router = useRouter();
  const { announce } = useMziziHarness("map-dashboard");
  // True once hydrated: clock-dependent labels wait for it, so SSR and the
  // first client render agree (the timeline reads "Now" until then).
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  // Model-field chips sit behind a flag (Open-Meteo's free API is
  // non-commercial). Read like the stored layer so SSR renders the default.
  const modelLayersOn = useSyncExternalStore(
    subscribeNoop,
    () => getFeatureFlag("model_map_layers"),
    () => false,
  );
  const chips = useMemo(
    () => mapChipsFor({ modelLayers: modelLayersOn }),
    [modelLayersOn],
  );
  // The remembered layer is read from localStorage through useSyncExternalStore:
  // the server snapshot is the default, so SSR and the first client render agree
  // and the stored choice applies without a setState-in-effect.
  const storedLayer = useSyncExternalStore(
    subscribeNoop,
    () => readStoredMapLayer(getStorage(), chips) ?? DEFAULT_LAYER,
    () => DEFAULT_LAYER,
  );
  // A choice made in this visit overrides the stored value.
  const [chosenLayer, setChosenLayer] = useState<string | null>(null);
  const requestedLayer = chosenLayer ?? storedLayer;
  // The Tomorrow.io layers (Rain, Temperature, Wind, Cloud) run on one small
  // free quota; when it is spent the tiles Worker answers with a blank tile.
  // One tile is asked for first (one verdict for all four layers, kept a
  // minute); while they are busy the default layer is shown instead and the
  // choice is kept. Nothing asks again by itself: the layer is tried again when
  // the person changes layer or place, reloads, or taps "Try again" (#542).
  const capacity = useLayerCapacity({
    layer: requestedLayer,
    lat: location.lat,
    lon: location.lon,
    mapZoom: MAP_ZOOM,
    announce,
    restoreFocus: focusActiveChip,
  });
  const recheckCapacity = capacity.recheck;
  const onRecheck = useCallback(() => {
    void recheckCapacity();
  }, [recheckCapacity]);
  const activeLayer = capacity.layer;
  const [sheetOpen, setSheetOpen] = useState(true);
  // null = the layer's default frame (Now for forecasts, newest for imagery).
  const [stepChoice, setStepChoice] = useState<number | null>(null);
  // Set once the user plays or scrubs the timeline. Only then is the next
  // frame preloaded: every preload spends real upstream tile requests.
  const [timelineEngaged, setTimelineEngaged] = useState(false);
  // Timestamp of the overlay frame that last finished loading on the map.
  const [loadedTimestamp, setLoadedTimestamp] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  // The layer on screen changed (a choice, or the swap to or from the default
  // while a layer is busy): the old frame number and playback belong to the
  // old layer. Adjusted while rendering, not in an effect.
  const [shownLayer, setShownLayer] = useState(activeLayer);
  if (shownLayer !== activeLayer) {
    setShownLayer(activeLayer);
    setStepChoice(null);
    setPlaying(false);
  }
  // Model picker: opens on the user's forecast-model preference. Picking a
  // model here only changes the map — the preference drives every location
  // page's baseline, so comparing models on the map must not switch it.
  const preferredModel = useAppStore((s) => s.selectedForecastModel);
  const [chosenModel, setChosenModel] = useState<string | null>(null);
  // Re-derive "now" for the timelines every few minutes on a long-open tab.
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 5 * 60_000);
    return () => window.clearInterval(id);
  }, []);
  const activeModel = chosenModel ?? mapModelForPreference(preferredModel);
  // The place's UTC offset, so the timeline reads in its wall clock. A
  // fixed-offset country (no DST) is exact from the table; anywhere else the
  // longitude estimate is shown as approximate until our cached weather API
  // returns the real, DST-aware offset.
  const fixedOffset = hasFixedUtcOffset(location.country);
  const estimate = resolveUtcOffsetSeconds(
    null,
    location.lon,
    location.country,
  );
  const placeKey = `${location.lat},${location.lon}`;
  const [fetchedOffset, setFetchedOffset] = useState<{
    key: string;
    offset: PlaceOffset | null;
  } | null>(null);
  useEffect(() => {
    if (fixedOffset) return;
    const controller = new AbortController();
    void fetchPlaceOffset(location.lat, location.lon, controller.signal).then(
      (offset) => {
        if (!controller.signal.aborted)
          setFetchedOffset({ key: placeKey, offset });
      },
    );
    return () => controller.abort();
  }, [fixedOffset, location.lat, location.lon, placeKey]);
  const apiOffset =
    fetchedOffset?.key === placeKey ? fetchedOffset.offset : null;
  const offsetSeconds = apiOffset?.offsetSeconds ?? estimate;
  const offsetApproximate =
    !fixedOffset && (apiOffset === null || apiOffset.estimated);
  // GIBS time domains and model grids, each tagged with what they were fetched for.
  const [domains, setDomains] = useState<{
    layer: string;
    intervals: TimeInterval[] | null;
  } | null>(null);
  const [modelGrid, setModelGrid] = useState<{
    key: string;
    grid: ModelGridResponse | null;
  } | null>(null);
  // Grid result tagged with the coordinate it was fetched for. Anything tagged
  // with another coordinate counts as loading, so no state is reset in an effect.
  const [gridResult, setGridResult] = useState<{
    key: string;
    grid: AqGridResponse | null;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateMessage, setLocateMessage] = useState<string | null>(null);

  const aqOn = activeLayer === AIR_QUALITY_LAYER_ID;
  const gibsLayer = getGibsLayer(activeLayer);
  const modelOn = isModelLayer(activeLayer);
  const wildfireOn = activeLayer === WILDFIRE_LAYER_ID;

  // NASA GIBS: look up which frames exist (DescribeDomains) while a satellite
  // layer is active. Until it answers, frames come from a fixed latency.
  useEffect(() => {
    if (!gibsLayer) return;
    const controller = new AbortController();
    void fetchGibsDomains(gibsLayer, new Date(), controller.signal).then(
      (intervals) => {
        if (controller.signal.aborted) return;
        setDomains({ layer: gibsLayer.chipId, intervals });
        // The real frames replace the fixed-latency guess: reopen on the newest.
        setStepChoice(null);
      },
    );
    return () => controller.abort();
  }, [gibsLayer]);

  // Model fields: one grid per (model, location) while a model chip is active.
  const modelKey = `${activeModel}:${location.lat},${location.lon}`;
  useEffect(() => {
    if (!modelOn) return;
    const controller = new AbortController();
    fetchModelGrid({
      lat: location.lat,
      lon: location.lon,
      model: activeModel,
      signal: controller.signal,
    })
      .then((grid) => {
        if (!controller.signal.aborted) setModelGrid({ key: modelKey, grid });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setModelGrid({ key: modelKey, grid: null });
      });
    return () => controller.abort();
  }, [modelOn, activeModel, location.lat, location.lon, modelKey]);
  const modelCurrent = modelGrid?.key === modelKey ? modelGrid : null;
  const modelGridData = modelCurrent?.grid ?? null;

  const frames: TimelineFrame[] = useMemo(() => {
    const now = new Date(clock);
    if (gibsLayer) {
      const intervals =
        domains?.layer === gibsLayer.chipId ? domains.intervals : null;
      return satelliteFrames(gibsLayer, intervals, now).map((f) => ({
        timestamp: f.time,
        label: f.label,
      }));
    }
    if (modelOn)
      return modelGridData?.available
        ? modelTimelineFrames(modelGridData.times, now)
        : [];
    if (layerSupportsTimeline(activeLayer)) return forecastTimelineFrames(now);
    return [];
  }, [gibsLayer, domains, modelOn, modelGridData, activeLayer, clock]);

  const timelineOn = layerSupportsTimeline(activeLayer) && frames.length > 1;
  const defaultStep = timelineDefaultIndex(activeLayer, frames);
  const step = Math.min(
    stepChoice ?? defaultStep,
    Math.max(frames.length - 1, 0),
  );
  const frameCount = frames.length;
  // Playback only runs while a timeline layer is showing AND its controls are
  // on screen: collapsing the sheet hides the pause button, so it stops too.
  const isPlaying = playing && timelineOn && sheetOpen;

  const handleLayerChange = useCallback(
    (id: string) => {
      setChosenLayer(id);
      setPlaying(false);
      setStepChoice(null);
      writeStoredMapLayer(getStorage(), id);
      const next = getMapChip(id);
      if (next) announce(`${next.label} layer, ${next.legend.unit}`);
    },
    [announce],
  );

  const handleModelChange = useCallback((id: string) => {
    setChosenModel(id);
    setStepChoice(null);
  }, []);

  // The raster overlay frame on screen (none for model fields or air quality).
  const rasterOverlay = !aqOn && !modelOn;
  const weatherTimestamp =
    timelineOn && !modelOn ? (frames[step]?.timestamp ?? "now") : "now";
  const prefetchTimestamp =
    rasterOverlay && timelineOn && timelineEngaged && frameCount > 1
      ? (frames[(step + 1) % frameCount]?.timestamp ?? null)
      : null;
  const frameReady = !rasterOverlay || loadedTimestamp === weatherTimestamp;

  // Playback waits for each frame to load, then shows it for one tick. The
  // next frame is preloaded meanwhile, so on a fast connection this is a
  // steady tick and on a slow one it never runs ahead of the tiles.
  useEffect(() => {
    if (!isPlaying || frameCount < 2) return;
    const id = window.setTimeout(
      () =>
        setStepChoice((s) => {
          // Continue from the frame on screen (imagery opens on the newest).
          const current = s ?? defaultStep;
          return (current + 1) % frameCount;
        }),
      frameReady ? TIMELINE_TICK_MS : TIMELINE_MAX_WAIT_MS,
    );
    return () => window.clearTimeout(id);
  }, [isPlaying, frameCount, defaultStep, step, frameReady]);

  const fieldOverlay: FieldOverlay | null = useMemo(() => {
    if (!modelOn) return null;
    // Frames skip steps that are already past, so map the frame back to the
    // grid's series index by its time.
    const seriesIndex =
      modelGridData?.times.indexOf(frames[step]?.timestamp ?? "") ?? -1;
    if (seriesIndex < 0) return null;
    const raster = modelFieldRaster(modelGridData, activeLayer, seriesIndex);
    if (!raster) return null;
    return {
      raster,
      attribution: attributionHtml(
        overlayAttribution(activeLayer, activeModel),
      ),
    };
  }, [modelOn, modelGridData, activeLayer, step, frames, activeModel]);

  const credits = attributionForLayer(activeLayer, activeModel);

  // Air quality: fetch the grid for this location while the AQ chip is active.
  const gridKey = `${location.lat},${location.lon}`;
  useEffect(() => {
    if (!aqOn) return;
    const controller = new AbortController();
    fetchAirQualityGrid({
      lat: location.lat,
      lon: location.lon,
      signal: controller.signal,
    })
      .then((res) => {
        if (!controller.signal.aborted)
          setGridResult({ key: gridKey, grid: res });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setGridResult({ key: gridKey, grid: null });
      });
    return () => controller.abort();
  }, [aqOn, location.lat, location.lon, gridKey]);

  // The place page's Air quality tile and this map say one number: the tile's
  // reading (the same shared request) sits at the grid's centre.
  const placeReading = useWorkerData<{ aqi?: number }>(
    "air-quality",
    { lat: location.lat, lon: location.lon },
    aqOn,
  );
  const placeAqi =
    placeReading.status === "ready" ? placeReading.data.aqi : null;

  const gridCurrent = gridResult?.key === gridKey ? gridResult : null;
  // Wait for that reading, so the number never changes on screen. A failed one
  // settles too, and the grid's own centre stands.
  const gridWaits = !gridCurrent || placeReading.status === "loading";
  const gridData = gridCurrent?.grid ?? null;
  const grid = useMemo(
    () =>
      gridData && !gridWaits ? withCentreReading(gridData, placeAqi) : null,
    [gridData, gridWaits, placeAqi],
  );
  const gridState: "loading" | "error" | "ready" = gridWaits
    ? "loading"
    : gridCurrent.grid
      ? "ready"
      : "error";

  // The grid as one smooth, banded picture (interpolated between the samples).
  const aqRaster = useMemo(() => aqFieldRaster(grid), [grid]);
  const bubbles = useMemo(() => (grid ? aqBubbles(grid) : null), [grid]);
  const centerAqi = grid?.center?.aqi ?? null;
  const centerBand = centerAqi === null ? null : aqiBand(centerAqi);

  // Collapsing hides the pause button, so it also clears `playing`: expanding
  // again must not restart playback on its own.
  const toggleSheet = useCallback(() => {
    setSheetOpen((open) => !open);
    setPlaying(false);
  }, []);

  const handleLocate = useCallback(async () => {
    if (locating) return;
    setLocating(true);
    setLocateMessage(null);
    const result = await detectUserLocation({ autoCreate: true });
    if (result.location) {
      if (result.location.slug === location.slug) {
        // Already on this place: a push to the same URL would not remount.
        setLocating(false);
        setLocateMessage("You are already viewing your location.");
        return;
      }
      router.push(`/${result.location.slug}/map`);
      return;
    }
    setLocating(false);
    setLocateMessage(
      result.status === "denied"
        ? "Location access is off. Allow it in your browser settings."
        : "We could not find your location. Try again.",
    );
  }, [locating, router, location.slug]);

  const chip = getMapChip(activeLayer);
  const sheetId = "map-sheet-body";
  // Forward timelines (rain, model fields) read in the place's clock;
  // observed satellite loops keep each frame's own "−3h" label.
  const now = useMemo(
    () => (hydrated ? new Date(clock) : null),
    [hydrated, clock],
  );
  const timelineZone = useMemo(
    () =>
      gibsLayer
        ? null
        : {
            offsetSeconds,
            zoneName: location.name,
            approximate: offsetApproximate,
            now,
          },
    [gibsLayer, offsetSeconds, location.name, offsetApproximate, now],
  );

  return (
    <main
      id="main-content"
      className="relative h-[100dvh] w-full overflow-hidden"
      aria-label={tr(`Weather map for ${location.name}`)}
    >
      <h1 className="sr-only">{tr(`${location.name} weather map`)}</h1>

      {/* The Quick actions group (Share, Notifications, Locations), solid on
          the map and fixed at the top right of the screen like everywhere
          else. The map has no site header to draw it, so it draws its own:
          this page and its loader are the only places that do, and a page
          that shows a header (the not-found of an unknown place) draws the
          group with the header instead, never both. */}
      <QuickActions />

      <MapLibreMap
        lat={location.lat}
        lon={location.lon}
        zoom={MAP_ZOOM}
        interactive
        weatherLayer={aqOn || modelOn || capacity.held ? null : activeLayer}
        weatherTimestamp={weatherTimestamp}
        weatherPrefetchTimestamp={prefetchTimestamp}
        onWeatherFrameLoaded={setLoadedTimestamp}
        aqiOverlay={aqOn ? aqRaster : null}
        fieldOverlay={fieldOverlay}
        aqiBubbles={aqOn ? bubbles : null}
        navigationControl={false}
        attributionControl={false}
        className="h-full w-full"
      />

      {/* Top-left: close (back to the location) and the shared breadcrumb
          trail as a compact overlay pill. The Quick actions group (Share,
          Notifications, Locations) is fixed at the top right by the layout and
          is three controls wide, so on a phone the trail drops under the
          close button, in the column that stops short of the control stack;
          from `sm` they share a row and the column leaves room for the group. */}
      <div className="pointer-events-none absolute left-[var(--float-left)] top-[var(--float-top)] z-10 flex w-[min(20rem,calc(100%-var(--float-left)-var(--float-right)-var(--touch-target-min)-var(--float-gap)))] min-w-0 flex-col items-start gap-[var(--float-gap)] sm:w-[min(20rem,calc(100%-var(--float-left)-var(--float-right)-var(--hadeda-width)-var(--float-gap)))] sm:flex-row sm:items-center">
        <Link
          href={`/${location.slug}`}
          aria-label={tr(`Close map and return to ${location.name}`)}
          className="serval duiker pointer-events-auto rounded-full text-text-primary"
        >
          <X className={ICON_CLASS} aria-hidden="true" />
        </Link>
        <Breadcrumb
          variant="overlay"
          items={[
            { label: "Home", href: "/" },
            { label: location.name, href: `/${location.slug}` },
            { label: "Map" },
          ]}
        />
      </div>

      {/* Top-right, under the Quick actions group (Share, Notifications,
          Locations: fixed at the top right by the layout, the same on every
          page, so the map has no Locations link of its own): stacked controls
          (layer sheet, my location). */}
      <div className="pointer-events-none absolute right-[var(--float-right)] top-[var(--hadeda-below)] z-10 flex flex-col items-end gap-[var(--float-gap)]">
        <div className="serval pointer-events-auto relative flex flex-col gap-[var(--float-gap)] rounded-full">
          <button
            type="button"
            onClick={toggleSheet}
            aria-expanded={sheetOpen}
            aria-controls={sheetId}
            aria-label={tr(sheetOpen ? "Hide map layers" : "Show map layers")}
            className="duiker text-text-primary"
          >
            <Layers className={ICON_CLASS} aria-hidden="true" />
          </button>
          <span
            aria-hidden="true"
            className="absolute inset-x-[var(--inset-floor)] top-1/2 h-px -translate-y-1/2 bg-[color:var(--float-border)]"
          />
          <button
            type="button"
            onClick={handleLocate}
            disabled={locating}
            aria-busy={locating}
            aria-label={tr("Centre the map on my location")}
            className="duiker text-text-primary"
          >
            <LocateFixed className={ICON_CLASS} aria-hidden="true" />
          </button>
        </div>
        {locateMessage && (
          <p
            role="status"
            className="serval pointer-events-auto max-w-[12rem] px-[var(--inset-floor)] py-2 text-sm text-text-secondary"
          >
            {tr(locateMessage)}
          </p>
        )}
      </div>

      {/* Bottom sheet: a floating card in the same language as the top
          controls. The header (active layer + legend with units) and the
          credits for every provider on screen are always shown; the layer
          chips, model picker and timeline collapse, so the sheet never has
          to hide the map entirely and the licence credit never disappears.
          Its height stops under the layers and locate controls that hang
          beneath the Quick actions group (it scrolls inside, as it always
          did). On a short (landscape phone) viewport it anchors left and
          narrows, so the map stays visible, and only the top row is clear. */}
      <section
        aria-labelledby="map-legend-title"
        data-slot="map-sheet"
        className="serval absolute left-[var(--float-left)] right-[var(--float-right)] bottom-[var(--float-bottom)] z-10 mx-auto flex max-h-[calc(100dvh-var(--hadeda-stack-bottom)-var(--float-gap)-var(--float-bottom))] max-w-xl flex-col overflow-y-auto p-[var(--space-card)] [@media(max-height:500px)]:mr-auto [@media(max-height:500px)]:max-h-[calc(100dvh-var(--float-top)-var(--touch-target-min)-var(--float-gap)-var(--float-bottom))] [@media(max-height:500px)]:max-w-md"
      >
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="hoopoe-lg mt-0.5 text-primary">
            <LayerIcon id={activeLayer} className={ICON_CLASS} />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id="map-legend-title"
              className="flex items-baseline gap-2 text-base font-semibold text-text-primary"
            >
              {tr(chip?.label ?? "Map")}
              {chip && (
                <span className="font-mono text-sm font-normal text-text-tertiary">
                  {chip.legend.unit}
                </span>
              )}
            </h2>
            {chip && chip.legend.segments.length > 0 && (
              <>
                <div
                  // mzizi-spacing-exempt: a decorative colour bar (aria-hidden, no controls); the 1px gap is the hairline between its bands
                  className="mt-1.5 flex h-2 gap-px overflow-hidden rounded-full ring-1 ring-wx-outline"
                  aria-hidden="true"
                >
                  {chip.legend.segments.map((seg) => (
                    <span
                      key={seg.label}
                      className={cn("flex-1", seg.className)}
                    />
                  ))}
                </div>
                <div
                  className="mt-1 flex justify-between font-mono text-sm text-text-tertiary"
                  aria-hidden="true"
                >
                  {chip.legend.segments.map((seg) => (
                    <span key={seg.label}>{tr(seg.label)}</span>
                  ))}
                </div>
                <p className="sr-only">
                  {tr(
                    `Legend, ${chip.legend.unit}: ${chip.legend.segments.map((seg) => seg.label).join(", ")}`,
                  )}
                </p>
              </>
            )}
            {chip?.legend.marker && (
              <p className="mt-1.5 flex items-center gap-2 text-sm text-text-primary">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-3 shrink-0 rounded-full ring-1 ring-wx-outline",
                    chip.legend.marker.className,
                  )}
                />
                {tr(chip.legend.marker.label)}
              </p>
            )}
            {chip?.legend.note && !chip.legend.limits && (
              <p className="mt-1 text-sm text-text-tertiary">
                {tr(chip.legend.note)}
              </p>
            )}
            {modelOn && (
              <p className="mt-1 text-sm text-text-secondary" role="status">
                {tr(!modelCurrent && "Loading model forecast…")}
                {tr(
                  modelCurrent &&
                    !modelGridData?.available &&
                    "This model's forecast is unavailable right now.",
                )}
                {tr(
                  modelCurrent &&
                    modelGridData?.available &&
                    `${getMapModel(activeModel)?.label ?? activeModel} · ${frames[step]?.label ?? "Now"}`,
                )}
              </p>
            )}
            {aqOn && (
              <p className="mt-1 text-sm text-text-secondary" role="status">
                {tr(gridState === "loading" && "Loading air quality…")}
                {tr(
                  gridState === "error" &&
                    "Air quality is unavailable right now.",
                )}
                {tr(
                  gridState === "ready" &&
                    centerAqi === null &&
                    "No air quality reading for this area.",
                )}
                {tr(
                  gridState === "ready" &&
                    centerAqi !== null &&
                    centerBand !== null &&
                    `${location.name}: ${Math.round(centerAqi)}, ${AQI_BAND_LABELS[centerBand]}`,
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={toggleSheet}
            aria-expanded={sheetOpen}
            aria-controls={sheetId}
            aria-label={tr(
              sheetOpen ? "Collapse map layers" : "Expand map layers",
            )}
            // mzizi-spacing-exempt: pulls the 45px collapse control into the card's own padding so its glyph meets the card edge; it overlaps padding only, never another target
            className="duiker -mr-2 -mt-1"
          >
            <ChevronDown
              className={cn(
                ICON_CLASS,
                "transition-transform",
                !sheetOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* The live layers' capacity: the note while the default layer stands in
            for a busy Tomorrow.io one, the checking line while the overlay is
            held. In the always-visible header, so it is seen with the sheet
            folded. */}
        <LayerCapacityStatus
          layerId={requestedLayer}
          fallbackLabel={fallbackLayerLabel()}
          state={capacity}
          recent={capacity.recent}
          onRetry={onRecheck}
        />

        {/* A layer with limits (wildfire) keeps its note, the day on screen and
            what the data cannot tell you together, at full width (under the
            icon and the chevron, not beside them) so they read in fewer lines
            and the sheet stays short on a small phone. Above the collapsible
            body, so they stay on screen when the sheet is folded. */}
        {chip?.legend.limits && (
          <div className="mt-2 text-sm">
            {chip.legend.note && (
              <p className="text-text-tertiary">
                {tr(chip.legend.note)}
                {wildfireOn && frames[step] && (
                  <>
                    {" · "}
                    <span role="status">
                      {tr(
                        `${utcDayLabel(frames[step].timestamp)} (UTC day)${frames[step].label === "Today" ? ", so far" : ""}`,
                      )}
                    </span>
                  </>
                )}
              </p>
            )}
            <p className="mt-1 text-text-secondary">{tr(chip.legend.limits)}</p>
          </div>
        )}

        <div id={sheetId} hidden={!sheetOpen} className="mt-3">
          <h3 className="sr-only">{tr("Map layers and time")}</h3>
          <ChartErrorBoundary name="map layers">
            <WeatherLayerPanel
              activeLayer={activeLayer}
              chosenLayer={requestedLayer}
              onLayerChange={handleLayerChange}
              onRecheck={onRecheck}
              visible={sheetOpen}
              locationSlug={location.slug}
              chips={chips}
              models={modelOn ? MAP_MODELS : undefined}
              activeModel={activeModel}
              onModelChange={handleModelChange}
            />
          </ChartErrorBoundary>
          {timelineOn && (
            <div className="mt-3 border-t border-border pt-2">
              <ChartErrorBoundary name="timeline">
                <MapTimeline
                  frames={frames}
                  step={step}
                  playing={isPlaying}
                  onStepChange={(next) => {
                    setTimelineEngaged(true);
                    setStepChoice(next);
                  }}
                  onPlayingChange={(next) => {
                    setTimelineEngaged(true);
                    setPlaying(next);
                  }}
                  zone={timelineZone}
                  inputLabel={
                    gibsLayer
                      ? (gibsLayer.timeLabel ?? "Observation time")
                      : "Forecast time"
                  }
                />
              </ChartErrorBoundary>
            </div>
          )}
        </div>

        <MapCredits credits={credits} className="text-center" />
      </section>
    </main>
  );
}
