/**
 * The base map: Nyuchi Maps (maps.nyuchi.com, repo nyuchi/maps), our own
 * vector tiles built from OpenStreetMap. No key. The interactive map loads
 * its MapLibre style as is; the static cards draw a few of its tiles
 * themselves (vector-picture.ts), because the service has no picture tiles.
 *
 * Streets cover Africa and South East Asia, which holds every place the app
 * lists. Anywhere else (search and GPS accept any place on Earth) the service
 * has the whole world down to OVERVIEW_MAX_ZOOM only: land, borders and large
 * cities. `withOverview` keeps that picture under the map past its last zoom,
 * so a place without streets still shows a map, not an empty canvas. Asking
 * for such a place's tiles also queues its streets to be built.
 */

import type {
  LayerSpecification,
  StyleSpecification,
  VectorSourceSpecification,
} from "maplibre-gl";
import { COVERAGE } from "./base-map-coverage";

export const BASE_MAP_ORIGIN = "https://maps.nyuchi.com";

/** What MapLibre reads first after the style: preloaded by the map page. */
export const BASE_MAP_TILEJSON_URL = `${BASE_MAP_ORIGIN}/v1/tiles.json`;

const TILE_TEMPLATE = `${BASE_MAP_ORIGIN}/v1/tiles/{z}/{x}/{y}.mvt`;

export function baseMapStyleUrl(isDark: boolean): string {
  return `${BASE_MAP_ORIGIN}/v1/styles/${isDark ? "dark" : "light"}.json`;
}

export function baseMapTileUrl(z: number, x: number, y: number): string {
  return `${BASE_MAP_ORIGIN}/v1/tiles/${z}/${x}/${y}.mvt`;
}

/** Deepest zoom the service holds for the whole world. */
export const OVERVIEW_MAX_ZOOM = 5;

/** Source id, and layer id prefix, of the overview. */
export const OVERVIEW_ID = "overview";

/** The base style's layers worth repeating from the overview tiles. */
const OVERVIEW_LAYERS: ReadonlySet<string> = new Set([
  "earth",
  "water",
  "boundaries_country",
  "boundaries",
  "places_region",
  "places_locality",
  "places_country",
]);

/** Even-odd point in polygon; `ring` is closed. */
function inRing(
  lon: number,
  lat: number,
  ring: readonly (readonly [number, number])[],
): boolean {
  let odd = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    if (
      ay > lat !== by > lat &&
      lon < ((bx - ax) * (lat - ay)) / (by - ay) + ax
    )
      odd = !odd;
  }
  return odd;
}

/** Whether the service holds streets for a place without building them first. */
export function hasStreets(lat: number, lon: number): boolean {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return COVERAGE.some((ring) => inRing(wrapped, lat, ring));
}

export interface ViewBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** Whether any corner, edge middle or the centre of a view has no streets. */
export function needsOverview(view: ViewBox): boolean {
  for (const x of [0, 0.5, 1])
    for (const y of [0, 0.5, 1])
      if (
        !hasStreets(
          view.south + (view.north - view.south) * y,
          view.west + (view.east - view.west) * x,
        )
      )
        return true;
  return false;
}

/** Ids of the overview layers in a style that `withOverview` made. */
export function overviewLayerIds(style: StyleSpecification): string[] {
  return style.layers
    .filter((l) => "source" in l && l.source === OVERVIEW_ID)
    .map((l) => l.id);
}

/**
 * The base style with the overview under it: a second source of the same tiles
 * that stops at OVERVIEW_MAX_ZOOM, which MapLibre then enlarges, and copies of
 * a few layers reading it. Shapes go below the real map, so its land and water
 * cover them where it has any. Labels go below the real labels, which win when
 * two collide. Below the overview's last zoom the base source is the overview.
 *
 * Hidden to start with: MapLibre asks for a source's tiles only while one of
 * its layers is visible, so a view inside the coverage costs nothing extra.
 */
export function withOverview(style: StyleSpecification): StyleSpecification {
  const copies = style.layers
    .filter((l) => OVERVIEW_LAYERS.has(l.id))
    .map(
      (l) =>
        ({
          ...l,
          id: `${OVERVIEW_ID}-${l.id}`,
          source: OVERVIEW_ID,
          minzoom: OVERVIEW_MAX_ZOOM + 1,
          layout: { ...l.layout, visibility: "none" },
        }) as LayerSpecification,
    );
  const overview: VectorSourceSpecification = {
    type: "vector",
    tiles: [TILE_TEMPLATE],
    minzoom: 0,
    maxzoom: OVERVIEW_MAX_ZOOM,
  };
  const isLabel = (l: LayerSpecification) => l.type === "symbol";
  const background = style.layers.filter((l) => l.type === "background");
  const rest = style.layers.filter((l) => l.type !== "background");
  const firstLabel = rest.findIndex(isLabel);
  const split = firstLabel === -1 ? rest.length : firstLabel;
  return {
    ...style,
    sources: { ...style.sources, [OVERVIEW_ID]: overview },
    layers: [
      ...background,
      ...copies.filter((l) => !isLabel(l)),
      ...rest.slice(0, split),
      ...copies.filter(isLabel),
      ...rest.slice(split),
    ],
  };
}
