"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { MapCredits } from "./map/MapCredits";
import { StaticMapImage, useStaticTileMap } from "./map/StaticTileMap";
import {
  AQI_BAND_BG_CLASS,
  AQI_BAND_FILL_CLASS,
  AQI_BAND_LABELS,
  aqiBand,
  aqFieldRaster,
  fetchAirQualityGrid,
  withCentreReading,
  type AqGridResponse,
  type AqiBand,
} from "@/lib/aq-grid";
import { aqStaticCells, aqStaticField } from "@/lib/aq-static-cells";
import { rasterDataUrl, rasterPalette } from "@/lib/field-raster-image";
import { attributionForLayer, overlayAttribution } from "@/lib/map-sources";
import { useWorkerData } from "@/lib/use-worker-data";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** Grid shape requested from the API: 7×7 points across ±40 km. */
const GRID_RADIUS_KM = 40;
const GRID_N = 7;
/** Zoom that fits ±40 km inside a card-width map on phone and desktop. */
const MAP_ZOOM = 9;
/**
 * Opacity of the data picture over the base map: the same 0.55 the full map's
 * air quality layer uses (AQI_OVERLAY_OPACITY in MapLibreMap.tsx; the card's
 * test compares the two). The picture's own alpha is only its edge fade.
 */
export const AQI_FIELD_OPACITY = 0.55;

type CardState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "ready"; data: AqGridResponse };

interface AirQualityMapCardProps {
  lat: number;
  lon: number;
  /** Human place name used in the accessible summary, e.g. "Harare". */
  placeName: string;
}

/**
 * Apple-Weather-style "AIR QUALITY MAP": a picture of the AQI grid around the
 * place, plus a centred "{aqi} · {band}" bubble. Renders nothing when the
 * grid is unavailable so a provider outage never shows an empty card.
 *
 * The bubble is the Air quality tile's own reading (the same shared request,
 * so it costs nothing), put at the grid's centre: one place, one number.
 *
 * The picture is the base map, drawn once as an image, with the grid over it as
 * the same smooth banded image the full map shows (`aqFieldRaster`, painted to
 * an offscreen canvas and placed as an SVG `<image>`, with the band outlines as
 * paths; src/lib/static-map.ts, src/lib/aq-static-cells.ts), not a MapLibre map
 * (#476). Where the raster cannot be painted it falls back to one square per
 * grid point. The card cannot be panned or zoomed, and as a map it
 * cost a WebGL context, web workers, about 1.2 MB of script and 40 to 50 MB
 * of the tab's memory (measured: scripts/browser-check/memory-budget.mjs), the
 * single largest thing on the place page. The full, interactive map is
 * `/[location]/map`.
 */
export function AirQualityMapCard({
  lat,
  lon,
  placeName,
}: AirQualityMapCardProps) {
  const tr = useTranslate();
  const [state, setState] = useState<CardState>({ status: "loading" });
  const reading = useWorkerData<{ aqi?: number }>("air-quality", { lat, lon });

  useEffect(() => {
    const controller = new AbortController();
    fetchAirQualityGrid({
      lat,
      lon,
      radiusKm: GRID_RADIUS_KM,
      n: GRID_N,
      signal: controller.signal,
    })
      .then((data) => {
        const aqi = data.center?.aqi;
        if (!data.available || aqi === null || aqi === undefined) {
          setState({ status: "unavailable" });
          return;
        }
        setState({ status: "ready", data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "unavailable" });
      });
    return () => controller.abort();
  }, [lat, lon]);

  const gridData = state.status === "ready" ? state.data : null;
  const placeAqi = reading.status === "ready" ? reading.data.aqi : null;
  const data = useMemo(
    () => (gridData ? withCentreReading(gridData, placeAqi) : null),
    [gridData, placeAqi],
  );

  if (state.status === "unavailable") return null;

  // Wait for the tile's reading too, so the number never changes on screen. A
  // failed one settles as well, and the grid's own centre stands.
  if (state.status === "loading" || reading.status === "loading") {
    return (
      <div
        role="status"
        aria-label={tr("Loading")}
        className="chameleon aspect-[8/5] max-h-96 w-full lg:aspect-[4/3]"
      />
    );
  }

  const aqi = data?.center?.aqi;
  if (!data || aqi === null || aqi === undefined) return null;

  return (
    <AirQualityMapView
      lat={lat}
      lon={lon}
      placeName={placeName}
      data={data}
      aqi={aqi}
      band={aqiBand(aqi)}
    />
  );
}

/** The card once the grid has arrived (exported for the rendered tests). */
export function AirQualityMapView({
  lat,
  lon,
  placeName,
  data,
  aqi,
  band,
}: AirQualityMapCardProps & {
  data: AqGridResponse;
  aqi: number;
  band: AqiBand;
}) {
  const tr = useTranslate();
  const headingId = useId();
  const { picture, image, failed } = useStaticTileMap({
    lat,
    lon,
    zoom: MAP_ZOOM,
  });
  // The smooth picture the full map shows. Pure up to the data URL, which
  // needs a canvas: null on the server or where the browser has none, and the
  // card then draws one square per grid point instead.
  const raster = useMemo(() => aqFieldRaster(data), [data]);
  const field = useMemo(
    () => (raster ? aqStaticField(raster, MAP_ZOOM) : null),
    [raster],
  );
  const imageUrl = useMemo(
    () => (raster ? rasterDataUrl(raster, rasterPalette(raster)) : null),
    [raster],
  );
  const cells = useMemo(
    () => (imageUrl ? [] : aqStaticCells(data, MAP_ZOOM)),
    [data, imageUrl],
  );
  const summary = `Air quality around ${placeName}: ${AQI_BAND_LABELS[band].toLowerCase()} (${aqi})`;

  return (
    <section aria-labelledby={headingId} className="baobab overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-[var(--space-card)] pt-[var(--space-card)] pb-2">
        <h2 id={headingId} className="giraffe">
          {tr("Air Quality Map")}
        </h2>
        <span className="dove text-sm">{tr(data.source)}</span>
      </div>

      {!failed ? (
        <div
          role="img"
          aria-label={tr(summary)}
          className="relative mx-auto aspect-[8/5] max-h-96 w-full bg-surface-base lg:aspect-[4/3]"
        >
          <svg
            viewBox={picture.viewBox}
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <StaticMapImage picture={picture} image={image} />
            {imageUrl && field ? (
              <>
                {/* One smooth banded image over the map, stretched between
                    its corners (north and south projected, not linear). */}
                <image
                  href={imageUrl}
                  x={field.x}
                  y={field.y}
                  width={field.width}
                  height={field.height}
                  preserveAspectRatio="none"
                  opacity={AQI_FIELD_OPACITY}
                />
                {/* Thin outlines where one band ends and the next starts: the
                    contrast the official fills cannot carry (see the full map). */}
                {field.contours.map((contour) => (
                  <path
                    key={contour.level}
                    d={contour.d}
                    fill="none"
                    className="stroke-wx-outline"
                    strokeWidth={1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </>
            ) : (
              // No canvas to paint the picture on: one square per grid point.
              cells.map((cell) => (
                <polygon
                  key={cell.id}
                  points={cell.points}
                  className={`${AQI_BAND_FILL_CLASS[cell.band]} stroke-wx-outline`}
                  fillOpacity={AQI_FIELD_OPACITY}
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))
            )}
          </svg>
          <AqiBubble
            aqi={aqi}
            band={band}
            className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
          />
        </div>
      ) : (
        // The base map could not be drawn: cells over nothing say nothing,
        // so the reading stands alone, as MapPreview's text does.
        <div
          role="img"
          aria-label={tr(summary)}
          className="flex flex-col items-center gap-2 px-[var(--space-card)] py-8 text-center"
        >
          <AqiBubble aqi={aqi} band={band} />
          <span className="dove text-sm">
            {tr("The map could not be loaded")}
          </span>
        </div>
      )}
      {/* Credits outside the picture (they are links), generated from
          map-sources.ts like the full map's: the base map and the air quality
          data, or only the data when no base map is drawn. */}
      <MapCredits
        credits={
          failed
            ? overlayAttribution("airQuality")
            : attributionForLayer("airQuality")
        }
        className="mt-0 px-[var(--space-card)] py-2 text-sm"
      />
    </section>
  );
}

/** The "{aqi} · {band}" bubble: the band's EPA fill, the printed number and its
 *  name. Not "My Location": the card is drawn for any place, visited or not. */
function AqiBubble({
  aqi,
  band,
  className,
}: {
  aqi: number;
  band: AqiBand;
  className?: string;
}) {
  const tr = useTranslate();
  return (
    <div
      aria-hidden="true"
      className={`flex w-max max-w-[90%] items-center gap-1.5 rounded-[var(--radius-button)] border border-border bg-surface-card/95 px-3 py-1.5 text-sm font-medium text-text-primary shadow-lg backdrop-blur-sm ${className ?? ""}`}
    >
      <span
        aria-hidden="true"
        className={`size-3 shrink-0 rounded-full ring-1 ring-wx-outline ${AQI_BAND_BG_CLASS[band]}`}
      />
      <span className="text-base font-semibold text-text-primary">{aqi}</span>
      <span>· {tr(AQI_BAND_LABELS[band])}</span>
    </div>
  );
}
