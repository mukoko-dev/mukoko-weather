"use client";

import { useEffect, useState } from "react";
import { staticMap, type StaticMap } from "@/lib/static-map";
import { useMapIsDark } from "./use-map-style";

export interface StaticTileMapState {
  /** The picture's geometry (viewBox, the place in world pixels). */
  picture: StaticMap;
  /** The drawn base map, once it is there. */
  image: string | null;
  /** Nothing could be drawn: the caller shows its own fallback. */
  failed: boolean;
}

/**
 * The state behind a static, non-interactive map card (MapPreview, the air
 * quality card): the base map around a place, drawn once as an image in the
 * theme's colours (src/lib/vector-picture.ts) instead of a MapLibre map (#266,
 * #476): no WebGL context, no worker, no map library. The drawing code is a
 * chunk of its own, so the page does not wait for it.
 */
export function useStaticTileMap(opts: {
  lat: number;
  lon: number;
  zoom: number;
}): StaticTileMapState {
  const { lat, lon, zoom } = opts;
  const theme = useMapIsDark() ? "dark" : "light";
  const key = `${theme}:${zoom}:${lat},${lon}`;
  // The outcome, and what it is a picture of: after a theme change the old
  // one no longer counts and the card is loading again.
  const [drawn, setDrawn] = useState<{ key: string; url: string | null }>();

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    import("@/lib/vector-picture")
      .then((m) =>
        m.basePicture(staticMap({ lat, lon, zoom }), theme, controller.signal),
      )
      .catch(() => null)
      .then((result) => {
        if (controller.signal.aborted) {
          if (result) URL.revokeObjectURL(result);
          return;
        }
        url = result;
        setDrawn({ key, url: result });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, lat, lon, zoom, theme]);

  const current = drawn?.key === key ? drawn : undefined;
  return {
    picture: staticMap({ lat, lon, zoom }),
    image: current?.url ?? null,
    failed: current?.url === null,
  };
}

/** The base map, as an SVG `<image>` in world pixels; render inside the picture's `<svg>`. */
export function StaticMapImage({
  picture,
  image,
}: {
  picture: StaticMap;
  image: string | null;
}) {
  if (!image) return null;
  return (
    <image
      href={image}
      x={picture.x}
      y={picture.y}
      width={picture.size}
      height={picture.size}
      preserveAspectRatio="none"
    />
  );
}
