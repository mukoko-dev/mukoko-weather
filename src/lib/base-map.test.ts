import type { StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import {
  OVERVIEW_ID,
  OVERVIEW_MAX_ZOOM,
  baseMapStyleUrl,
  baseMapTileUrl,
  hasStreets,
  needsOverview,
  overviewLayerIds,
  withOverview,
} from "./base-map";
import { LOCATIONS } from "./locations";

describe("base map URLs", () => {
  it("names the service's style for each theme, with no key", () => {
    expect(baseMapStyleUrl(false)).toBe(
      "https://maps.nyuchi.com/v1/styles/light.json",
    );
    expect(baseMapStyleUrl(true)).toBe(
      "https://maps.nyuchi.com/v1/styles/dark.json",
    );
    expect(baseMapTileUrl(9, 300, 281)).toBe(
      "https://maps.nyuchi.com/v1/tiles/9/300/281.mvt",
    );
  });
});

describe("coverage", () => {
  it("has streets for every place the app lists", () => {
    const missing = LOCATIONS.filter((l) => !hasStreets(l.lat, l.lon));
    expect(missing.map((l) => l.slug)).toEqual([]);
  });

  it("has none for places elsewhere", () => {
    for (const [lat, lon] of [
      [50.11, 8.68], // Frankfurt
      [32.72, -117.16], // San Diego
      [-0.18, -78.47], // Quito
      [39.9, 116.4], // Beijing
      [28.61, 77.21], // Delhi, inside the bounding box of the two outlines
    ])
      expect(hasStreets(lat, lon), `${lat},${lon}`).toBe(false);
  });

  it("reads a longitude past the antimeridian as the same place", () => {
    expect(hasStreets(-17.83, 31.05 + 360)).toBe(true);
    expect(hasStreets(-17.83, 31.05 - 360)).toBe(true);
  });

  it("asks for the overview only when a view reaches past the streets", () => {
    const around = (lat: number, lon: number, d: number) => ({
      south: lat - d,
      north: lat + d,
      west: lon - d,
      east: lon + d,
    });
    expect(needsOverview(around(-17.83, 31.05, 1.5))).toBe(false);
    expect(needsOverview(around(1.35, 103.82, 1.5))).toBe(false);
    expect(needsOverview(around(50.11, 8.68, 1.5))).toBe(true);
    expect(needsOverview(around(-17.83, 31.05, 60))).toBe(true);
  });
});

describe("withOverview", () => {
  const style: StyleSpecification = {
    version: 8,
    sources: {
      protomaps: { type: "vector", url: "https://maps.test/tiles.json" },
    },
    layers: [
      { id: "background", type: "background" },
      {
        id: "earth",
        type: "fill",
        source: "protomaps",
        "source-layer": "earth",
        paint: { "fill-color": "red" },
      },
      {
        id: "roads_major",
        type: "line",
        source: "protomaps",
        "source-layer": "roads",
      },
      {
        id: "roads_labels",
        type: "symbol",
        source: "protomaps",
        "source-layer": "roads",
      },
      {
        id: "places_locality",
        type: "symbol",
        source: "protomaps",
        "source-layer": "places",
        layout: { "text-field": "x" },
      },
    ],
  };
  const out = withOverview(style);

  it("adds a source of the same tiles that stops where the world does", () => {
    expect(out.sources[OVERVIEW_ID]).toEqual({
      type: "vector",
      tiles: ["https://maps.nyuchi.com/v1/tiles/{z}/{x}/{y}.mvt"],
      minzoom: 0,
      maxzoom: OVERVIEW_MAX_ZOOM,
    });
    expect(out.sources.protomaps).toBe(style.sources.protomaps);
  });

  it("puts shapes under the real map and names under the real names", () => {
    expect(out.layers.map((l) => l.id)).toEqual([
      "background",
      "overview-earth",
      "earth",
      "roads_major",
      "overview-places_locality",
      "roads_labels",
      "places_locality",
    ]);
  });

  it("copies the look, starts past the world's last zoom, and is hidden until asked for", () => {
    expect(out.layers[1]).toEqual({
      ...style.layers[1],
      id: "overview-earth",
      source: OVERVIEW_ID,
      minzoom: OVERVIEW_MAX_ZOOM + 1,
      layout: { visibility: "none" },
    });
    expect(out.layers[4]).toMatchObject({
      layout: { "text-field": "x", visibility: "none" },
    });
  });

  it("finds its own layers again", () => {
    expect(overviewLayerIds(out)).toEqual([
      "overview-earth",
      "overview-places_locality",
    ]);
    expect(overviewLayerIds(style)).toEqual([]);
  });
});
