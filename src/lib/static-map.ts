/**
 * Geometry of the static map cards (#266, #476).
 *
 * The location page's map card and the air quality card are pictures, not
 * maps: they cannot be panned, so they need no map library. Rendering one
 * with MapLibre cost ~285 KB (gzip) of JavaScript, a 147 KB worker, a WebGL
 * context and 40 to 50 MB of the tab's memory. Instead one to four vector
 * tiles of the base map are drawn once to an image (vector-picture.ts), and
 * the card puts it in an SVG with its marker or data on top.
 *
 * Pure geometry: given a centre and zoom, the square to show and the tiles
 * that touch it, all in world pixels at that zoom.
 */

/** World pixels per tile side, as MapLibre counts them: zoom z has 512 * 2^z. */
export const STATIC_TILE_SIZE = 512;

/** World-pixel width of the preview square (≈ the card width on a phone). */
export const STATIC_VIEW_SIZE = 400;

/**
 * Deepest tiles a card is drawn from. The two cards sit on one page at zoom 9
 * and 10; both use zoom 9 tiles, so the second one downloads nothing new.
 */
export const STATIC_TILE_ZOOM = 9;

export interface StaticMap {
  /** Zoom the picture is drawn at. */
  zoom: number;
  /** Top-left corner of the view square, in world pixels. */
  x: number;
  y: number;
  /** Side of the view square. */
  size: number;
  /** SVG viewBox ("minX minY width height") of the view square. */
  viewBox: string;
  /** The location in world pixels (where the marker goes). */
  cx: number;
  cy: number;
}

/** One vector tile and where it goes, in world pixels at the picture's zoom. */
export interface StaticTile {
  z: number;
  /** Column, wrapped into the world. */
  col: number;
  row: number;
  /** Top-left corner and side of the tile in the picture's world pixels. */
  x: number;
  y: number;
  size: number;
}

/** Web Mercator world pixel for a coordinate at `zoom` (512 px tiles). */
export function worldPixel(
  lat: number,
  lon: number,
  zoom: number,
): { x: number; y: number } {
  const scale = STATIC_TILE_SIZE * 2 ** zoom;
  // Mercator is undefined at the poles; clamp to its usual limit.
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const sin = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lon + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

/**
 * A lon/lat box as a rectangle in world pixels at `zoom`: where a picture that
 * covers the box goes in the static map's SVG. The vertical edges are the box's
 * north and south PROJECTED (Web Mercator), never linear latitude, because a
 * field raster has its rows spaced evenly in Mercator y (field-raster.ts), which
 * is also how MapLibre stretches an image over its corners.
 */
export function worldRect(
  box: { west: number; east: number; south: number; north: number },
  zoom: number,
): { x: number; y: number; width: number; height: number } {
  const northWest = worldPixel(box.north, box.west, zoom);
  const southEast = worldPixel(box.south, box.east, zoom);
  return {
    x: northWest.x,
    y: northWest.y,
    width: southEast.x - northWest.x,
    height: southEast.y - northWest.y,
  };
}

/**
 * The view square, centred on the location. Near the poles that would reach
 * past the top or bottom of the world, where there is no tile, so the square
 * is kept inside it (the marker stays on the real position).
 */
export function staticMap(opts: {
  lat: number;
  lon: number;
  zoom: number;
  viewSize?: number;
}): StaticMap {
  const size = opts.viewSize ?? STATIC_VIEW_SIZE;
  const zoom = Math.max(0, Math.round(opts.zoom));
  const world = STATIC_TILE_SIZE * 2 ** zoom;
  const half = size / 2;
  const { x: cx, y: cy } = worldPixel(opts.lat, opts.lon, zoom);
  const x = cx - half;
  const y = Math.max(half, Math.min(world - half, cy)) - half;
  return { zoom, x, y, size, viewBox: `${x} ${y} ${size} ${size}`, cx, cy };
}

/**
 * The tiles that touch the view, from zoom `maxZoom` or shallower: a view
 * deeper than that is drawn from enlarged tiles, which vector data survives.
 * Columns wrap around the antimeridian; rows stay inside the world.
 */
export function staticMapTiles(
  map: StaticMap,
  maxZoom: number = STATIC_TILE_ZOOM,
): StaticTile[] {
  const z = Math.min(map.zoom, maxZoom);
  const size = STATIC_TILE_SIZE * 2 ** (map.zoom - z);
  const n = 2 ** z;
  const last = (edge: number) => Math.ceil(edge / size) - 1;
  const tiles: StaticTile[] = [];
  for (
    let row = Math.max(0, Math.floor(map.y / size));
    row <= Math.min(n - 1, last(map.y + map.size));
    row++
  )
    for (
      let column = Math.floor(map.x / size);
      column <= last(map.x + map.size);
      column++
    )
      tiles.push({
        z,
        col: ((column % n) + n) % n,
        row,
        x: column * size,
        y: row * size,
        size,
      });
  return tiles;
}
