/**
 * Draws the base map for a static card: a few vector tiles of Nyuchi Maps,
 * painted once on an offscreen 2D canvas and handed over as an image URL.
 *
 * It is a small subset of the service's own style (land, parks, water, main
 * roads, borders and place names), in the same colours, so the card looks
 * like the full map it opens. Colours, widths and the draw order follow the
 * styles at maps.nyuchi.com/v1/styles/{light,dark}.json, read 2026-12-22.
 */

import { VectorTile, type VectorTileFeature } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { OVERVIEW_MAX_ZOOM, baseMapTileUrl } from "./base-map";
import { staticMapTiles, type StaticMap, type StaticTile } from "./static-map";

interface Palette {
  land: string;
  park: string;
  water: string;
  roadCasing: string;
  road: string;
  highway: string;
  border: string;
  label: string;
  halo: string;
}

export const BASE_MAP_PALETTE: Readonly<Record<"light" | "dark", Palette>> = {
  light: {
    land: "#e2dfda",
    park: "#9cd3b4",
    water: "#80deea",
    roadCasing: "#e0e0e0",
    road: "#ffffff",
    highway: "#ffffff",
    border: "#adadad",
    label: "#5c5c5c",
    halo: "#e0e0e0",
  },
  dark: {
    land: "#1f1f1f",
    park: "#192a24",
    water: "#31353f",
    roadCasing: "#1f1f1f",
    road: "#3d3d3d",
    highway: "#474747",
    border: "#5b6374",
    label: "#7a7a7a",
    halo: "#212121",
  },
};

/** Canvas pixels per world pixel: sharp on a dense screen, 2.5 MB while drawing. */
const PICTURE_SCALE = 2;

/** A download that has not answered by then counts as failed. */
const TILE_TIMEOUT_MS = 15_000;

const PARK_KINDS: ReadonlySet<unknown> = new Set([
  "national_park",
  "park",
  "cemetery",
  "protected_area",
  "nature_reserve",
  "forest",
  "golf_course",
]);

/** World pixels around the place kept free of names, for its marker. */
const MARKER_CLEARANCE = 18;
const MAX_LABELS = 14;

/** The 2D context calls used here, so the tests can record them. */
export type PictureContext = Pick<
  CanvasRenderingContext2D,
  | "beginPath"
  | "clip"
  | "closePath"
  | "fill"
  | "fillRect"
  | "fillText"
  | "lineTo"
  | "measureText"
  | "moveTo"
  | "rect"
  | "restore"
  | "save"
  | "setLineDash"
  | "stroke"
  | "strokeText"
> & {
  fillStyle: CanvasRenderingContext2D["fillStyle"];
  strokeStyle: CanvasRenderingContext2D["strokeStyle"];
  font: string;
  globalAlpha: number;
  lineCap: CanvasLineCap;
  lineJoin: CanvasLineJoin;
  lineWidth: number;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
};

/** A tile with its data, ready to draw. */
export interface LoadedTile {
  at: StaticTile;
  tile: VectorTile;
}

export interface PlaceLabel {
  text: string;
  x: number;
  y: number;
  /** Text height in world pixels. */
  size: number;
}

/** Null when the service has nothing there (204); throws when it cannot say. */
async function fetchTile(
  at: StaticTile,
  signal: AbortSignal,
): Promise<LoadedTile | null> {
  const res = await fetch(baseMapTileUrl(at.z, at.col, at.row), { signal });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`base map tile answered ${res.status}`);
  return {
    at,
    tile: new VectorTile(new PbfReader(await res.arrayBuffer())),
  };
}

/** The tiles that arrived, and whether every one asked for did. */
async function fetchTiles(
  wanted: readonly StaticTile[],
  signal: AbortSignal,
): Promise<{ tiles: LoadedTile[]; complete: boolean }> {
  const settled = await Promise.allSettled(
    wanted.map((at) => fetchTile(at, signal)),
  );
  const tiles = settled.flatMap((r) =>
    r.status === "fulfilled" && r.value ? [r.value] : [],
  );
  return { tiles, complete: tiles.length === wanted.length };
}

/**
 * The tiles of a picture, back to front. Where the service has no detail (a
 * place outside its coverage) or a tile is lost, the whole-world tile above it
 * is put behind, enlarged. Empty when nothing at all could be had.
 */
export async function loadPictureTiles(
  map: StaticMap,
  signal: AbortSignal,
): Promise<LoadedTile[]> {
  const detail = await fetchTiles(staticMapTiles(map), signal);
  if (detail.complete) return detail.tiles;
  const overview = await fetchTiles(
    staticMapTiles(map, OVERVIEW_MAX_ZOOM),
    signal,
  );
  return [...overview.tiles, ...detail.tiles];
}

function features({ tile }: LoadedTile, layer: string): VectorTileFeature[] {
  const l = tile.layers[layer];
  return l ? Array.from({ length: l.length }, (_, i) => l.feature(i)) : [];
}

/** Adds a feature's lines or rings to the current path, in world pixels. */
function trace(
  ctx: PictureContext,
  at: StaticTile,
  feature: VectorTileFeature,
  close: boolean,
) {
  const k = at.size / feature.extent;
  for (const line of feature.loadGeometry()) {
    line.forEach((p, i) => {
      if (i === 0) ctx.moveTo(at.x + p.x * k, at.y + p.y * k);
      else ctx.lineTo(at.x + p.x * k, at.y + p.y * k);
    });
    if (close) ctx.closePath();
  }
}

const POLYGON = 3;
const LINE = 2;

function fillAreas(
  ctx: PictureContext,
  loaded: LoadedTile,
  layer: string,
  color: string,
  keep: (f: VectorTileFeature) => boolean = () => true,
) {
  ctx.fillStyle = color;
  for (const f of features(loaded, layer)) {
    if (f.type !== POLYGON || !keep(f)) continue;
    ctx.beginPath();
    trace(ctx, loaded.at, f, true);
    ctx.fill("evenodd");
  }
}

function strokeLines(
  ctx: PictureContext,
  loaded: LoadedTile,
  layer: string,
  color: string,
  width: number,
  keep: (f: VectorTileFeature) => boolean,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const f of features(loaded, layer))
    if (f.type === LINE && keep(f)) trace(ctx, loaded.at, f, false);
  ctx.stroke();
}

/** Everything but the names, for one tile, inside that tile's square. */
function drawShapes(ctx: PictureContext, loaded: LoadedTile, colors: Palette) {
  const { at } = loaded;
  ctx.save();
  // Tiles carry a margin of their neighbours: cut it off, or parks would be
  // painted twice and show a darker band. One pixel over hides the seam.
  ctx.beginPath();
  ctx.rect(at.x, at.y, at.size + 1, at.size + 1);
  ctx.clip();
  fillAreas(ctx, loaded, "earth", colors.land);
  ctx.globalAlpha = 0.6;
  fillAreas(ctx, loaded, "landuse", colors.park, (f) =>
    PARK_KINDS.has(f.properties.kind),
  );
  ctx.globalAlpha = 1;
  fillAreas(ctx, loaded, "water", colors.water);
  strokeLines(
    ctx,
    loaded,
    "water",
    colors.water,
    1,
    (f) => f.properties.kind === "river",
  );
  const major = (f: VectorTileFeature) => f.properties.kind === "major_road";
  const highway = (f: VectorTileFeature) => f.properties.kind === "highway";
  strokeLines(ctx, loaded, "roads", colors.roadCasing, 2, major);
  strokeLines(ctx, loaded, "roads", colors.road, 1, major);
  strokeLines(ctx, loaded, "roads", colors.roadCasing, 3, highway);
  strokeLines(ctx, loaded, "roads", colors.highway, 1.6, highway);
  ctx.setLineDash([3, 1.5]);
  strokeLines(ctx, loaded, "boundaries", colors.border, 0.8, () => true);
  ctx.setLineDash([]);
  ctx.restore();
}

const numberOf = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

/**
 * The names to print: biggest places first, each only where it fits in the
 * view, clear of the names before it and of the marker in the middle.
 */
export function placeLabels(
  map: StaticMap,
  tiles: readonly LoadedTile[],
  widthOf: (text: string, size: number) => number,
): PlaceLabel[] {
  const found = tiles.flatMap((loaded) =>
    features(loaded, "places")
      .filter((f) => f.properties.kind === "locality")
      .map((f) => {
        const [[point]] = f.loadGeometry();
        const k = loaded.at.size / f.extent;
        const rank = numberOf(f.properties.population_rank, 0);
        return {
          text: String(f.properties["name:en"] ?? f.properties.name ?? ""),
          x: loaded.at.x + point.x * k,
          y: loaded.at.y + point.y * k,
          size: rank >= 11 ? 15 : rank >= 8 ? 13 : 11,
          zoom: numberOf(f.properties.min_zoom, 99),
          rank,
        };
      }),
  );
  found.sort((a, b) => a.zoom - b.zoom || b.rank - a.rank);
  const taken = [
    {
      left: map.cx - MARKER_CLEARANCE,
      right: map.cx + MARKER_CLEARANCE,
      top: map.cy - MARKER_CLEARANCE,
      bottom: map.cy + MARKER_CLEARANCE,
    },
  ];
  const labels: PlaceLabel[] = [];
  for (const { text, x, y, size } of found) {
    if (labels.length === MAX_LABELS) break;
    const half = widthOf(text, size) / 2 + 3;
    // The place itself sits under the marker: its name goes just above.
    const atMarker = Math.hypot(x - map.cx, y - map.cy) < MARKER_CLEARANCE;
    const at = atMarker ? map.cy - MARKER_CLEARANCE - size / 2 - 1 : y;
    const box = {
      left: x - half,
      right: x + half,
      top: at - size / 2,
      bottom: at + size / 2,
    };
    if (
      !text ||
      box.left < map.x ||
      box.right > map.x + map.size ||
      box.top < map.y ||
      box.bottom > map.y + map.size ||
      taken.some(
        (t) =>
          box.left < t.right &&
          box.right > t.left &&
          box.top < t.bottom &&
          box.bottom > t.top,
      )
    )
      continue;
    taken.push(box);
    labels.push({ text, x, y: at, size });
  }
  return labels;
}

/** Paints the picture; the context is already in world pixels. */
export function drawPicture(
  ctx: PictureContext,
  map: StaticMap,
  tiles: readonly LoadedTile[],
  theme: "light" | "dark",
  fontFamily: string,
) {
  const colors = BASE_MAP_PALETTE[theme];
  const font = (size: number) => `500 ${size}px ${fontFamily}`;
  ctx.fillStyle = colors.land;
  ctx.fillRect(map.x, map.y, map.size, map.size);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const loaded of tiles) drawShapes(ctx, loaded, colors);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const labels = placeLabels(map, tiles, (text, size) => {
    ctx.font = font(size);
    return ctx.measureText(text).width;
  });
  ctx.strokeStyle = colors.halo;
  ctx.fillStyle = colors.label;
  ctx.lineWidth = 2.5;
  for (const label of labels) {
    ctx.font = font(label.size);
    ctx.strokeText(label.text, label.x, label.y);
    ctx.fillText(label.text, label.x, label.y);
  }
}

/**
 * The picture as an object URL, or null when there is nothing to show: no tile
 * arrived, or the browser has no canvas. The caller revokes the URL.
 */
export async function basePicture(
  map: StaticMap,
  theme: "light" | "dark",
  signal: AbortSignal,
): Promise<string | null> {
  const tiles = await loadPictureTiles(
    map,
    AbortSignal.any([signal, AbortSignal.timeout(TILE_TIMEOUT_MS)]),
  );
  if (tiles.length === 0 || signal.aborted) return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = map.size * PICTURE_SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(PICTURE_SCALE, PICTURE_SCALE);
  ctx.translate(-map.x, -map.y);
  drawPicture(
    ctx,
    map,
    tiles,
    theme,
    getComputedStyle(document.body).fontFamily || "sans-serif",
  );
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
  // Let go of the canvas's memory now, not when it is collected.
  canvas.width = canvas.height = 0;
  return blob && !signal.aborted ? URL.createObjectURL(blob) : null;
}
