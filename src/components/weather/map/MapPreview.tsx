"use client";

import Link from "next/link";
import type { WeatherLocation } from "@/lib/locations";
import { attributionForLayer } from "@/lib/map-sources";
import { MapCredits } from "./MapCredits";
import { StaticMapImage, useStaticTileMap } from "./StaticTileMap";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** Same framing as the old interactive preview. */
const PREVIEW_ZOOM = 10;

interface MapPreviewProps {
  location: WeatherLocation;
}

/**
 * Location-page map card. The base map drawn once as a picture and placed in
 * an SVG (see src/lib/static-map.ts) instead of a MapLibre map: the
 * card is not interactive, it only links to the full map, so it needs no map
 * library, worker, style, sprites or glyphs (#266). Credits come from
 * map-sources.ts (`attributionForLayer(null)`: the base map's providers).
 */
export function MapPreview({ location }: MapPreviewProps) {
  const tr = useTranslate();
  const {
    picture: map,
    image,
    failed,
  } = useStaticTileMap({
    lat: location.lat,
    lon: location.lon,
    zoom: PREVIEW_ZOOM,
  });

  return (
    <section aria-labelledby="map-preview-heading">
      {/* mzizi-spacing-exempt: the card is edge to edge for the map picture; its header row carries the card inset (--space-card, 16 to 20px) itself */}
      <div className="baobab p-0 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-[var(--space-card)] pt-[var(--space-card)] pb-2">
          <h2 id="map-preview-heading" className="giraffe">
            {tr("Weather Map")}
          </h2>
          <Link
            href={`/${location.slug}/map`}
            className="dikdik min-h-[var(--touch-target-min)]"
          >
            {tr("Explore map →")}
          </Link>
        </div>

        <Link
          href={`/${location.slug}/map`}
          className="relative z-0 block w-full aspect-[8/5] max-h-96 bg-surface-base lg:aspect-[4/3] focus-visible:outline-2 focus-visible:outline-primary"
          aria-label={tr(`Open weather map for ${location.name}`)}
        >
          {!image && !failed && (
            <span className="chameleon absolute inset-0" aria-hidden="true" />
          )}
          {!failed ? (
            <svg
              viewBox={map.viewBox}
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <StaticMapImage picture={map} image={image} />
              {/* Location marker, coloured from the primary token. */}
              <circle
                cx={map.cx}
                cy={map.cy}
                r={11}
                className="fill-primary stroke-surface-card"
                strokeWidth={4}
              />
            </svg>
          ) : (
            <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-text-tertiary">
              {tr("Open the weather map")}
            </span>
          )}
          {/* Gradient overlay — tap-to-expand affordance */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-surface-card/80 to-transparent"
            aria-hidden="true"
          />
        </Link>
        {/* Credits outside the link (they are links themselves), generated from
            map-sources.ts like the full map's. */}
        {!failed && (
          <MapCredits
            credits={attributionForLayer(null)}
            className="mt-0 px-[var(--space-card)] py-2 text-sm"
          />
        )}
      </div>
    </section>
  );
}
