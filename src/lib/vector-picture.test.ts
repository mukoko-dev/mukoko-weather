import type { VectorTile } from "@mapbox/vector-tile";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BASE_MAP_PALETTE,
  drawPicture,
  loadPictureTiles,
  placeLabels,
  type LoadedTile,
  type PictureContext,
} from "./vector-picture";
import { staticMap, staticMapTiles } from "./static-map";

const EXTENT = 4096;
const POINT = 1;
const LINE = 2;
const POLYGON = 3;

interface FakeFeature {
  type: number;
  properties: Record<string, string | number>;
  /** Tile coordinates, 0 to 4096. */
  lines: [number, number][][];
}

/** A decoded tile with these features per layer. */
function tileOf(layers: Record<string, FakeFeature[]>): VectorTile {
  return {
    layers: Object.fromEntries(
      Object.entries(layers).map(([name, list]) => [
        name,
        {
          length: list.length,
          feature: (i: number) => ({
            extent: EXTENT,
            type: list[i].type,
            properties: list[i].properties,
            loadGeometry: () =>
              list[i].lines.map((line) => line.map(([x, y]) => ({ x, y }))),
          }),
        },
      ]),
    ),
  } as unknown as VectorTile;
}

const square: [number, number][] = [
  [0, 0],
  [EXTENT, 0],
  [EXTENT, EXTENT],
  [0, EXTENT],
];

/** Records what is painted, with the colour it is painted in. */
function recorder() {
  const calls: string[] = [];
  const points: [number, number][] = [];
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    font: "",
    globalAlpha: 1,
    beginPath: () => {},
    clip: () => calls.push("clip"),
    closePath: () => {},
    fill: () => calls.push(`fill ${ctx.fillStyle}`),
    fillRect: () => calls.push(`rect ${ctx.fillStyle}`),
    fillText: (text: string) => calls.push(`text ${text} ${ctx.fillStyle}`),
    lineTo: (x: number, y: number) => points.push([x, y]),
    measureText: (text: string) => ({ width: text.length * 6 }),
    moveTo: (x: number, y: number) => points.push([x, y]),
    rect: () => {},
    restore: () => calls.push("restore"),
    save: () => {},
    setLineDash: () => {},
    stroke: () => calls.push(`stroke ${ctx.strokeStyle}`),
    strokeText: () => {},
  };
  return { ctx: ctx as unknown as PictureContext, calls, points };
}

const map = staticMap({ lat: -17.83, lon: 31.05, zoom: 9 });
const at = staticMapTiles(map)[0];

describe("drawPicture", () => {
  const tiles: LoadedTile[] = [
    {
      at,
      tile: tileOf({
        water: [{ type: POLYGON, properties: {}, lines: [square] }],
        earth: [{ type: POLYGON, properties: {}, lines: [square] }],
        landuse: [
          { type: POLYGON, properties: { kind: "park" }, lines: [square] },
          { type: POLYGON, properties: { kind: "school" }, lines: [square] },
        ],
        roads: [
          {
            type: LINE,
            properties: { kind: "highway" },
            lines: [square.slice(0, 2)],
          },
        ],
      }),
    },
  ];

  it.each(["light", "dark"] as const)(
    "paints land, parks, water, then roads in the %s style's colours",
    (theme) => {
      const { ctx, calls } = recorder();
      drawPicture(ctx, map, tiles, theme, "sans-serif");
      const colors = BASE_MAP_PALETTE[theme];
      expect(calls[0]).toBe(`rect ${colors.land}`);
      expect(calls.filter((c) => c.startsWith("fill "))).toEqual([
        `fill ${colors.land}`,
        `fill ${colors.park}`, // the school is not a park
        `fill ${colors.water}`,
      ]);
      expect(calls.lastIndexOf(`stroke ${colors.highway}`)).toBeGreaterThan(
        calls.indexOf(`fill ${colors.water}`),
      );
    },
  );

  it("puts a tile's corners on its square in the picture", () => {
    const { ctx, points } = recorder();
    drawPicture(ctx, map, tiles, "light", "sans-serif");
    expect(points[0]).toEqual([at.x, at.y]);
    expect(points[2]).toEqual([at.x + at.size, at.y + at.size]);
  });

  it("draws each tile inside its own square", () => {
    const { ctx, calls } = recorder();
    drawPicture(ctx, map, [...tiles, ...tiles], "light", "sans-serif");
    expect(calls.filter((c) => c === "clip")).toHaveLength(2);
    expect(calls.filter((c) => c === "restore")).toHaveLength(2);
  });
});

describe("placeLabels", () => {
  /** A town at a point given in the picture's own pixels from its corner. */
  const town = (
    name: string,
    x: number,
    y: number,
    properties: Record<string, string | number> = {},
  ): FakeFeature => ({
    type: POINT,
    properties: { kind: "locality", name, min_zoom: 6, ...properties },
    lines: [
      [
        [
          ((map.x + x - at.x) / at.size) * EXTENT,
          ((map.y + y - at.y) / at.size) * EXTENT,
        ],
      ],
    ],
  });
  const names = (...places: FakeFeature[]) =>
    placeLabels(map, [{ at, tile: tileOf({ places }) }], (t) => t.length * 6);

  it("prints the bigger of two names that would collide", () => {
    const out = names(
      town("Village", 100, 100, { min_zoom: 9 }),
      town("City", 104, 102, { min_zoom: 3 }),
    );
    expect(out.map((l) => l.text)).toEqual(["City"]);
  });

  it("prints a place that two tiles both carry once", () => {
    const tile = tileOf({ places: [town("Harare", 100, 100)] });
    const out = placeLabels(
      map,
      [
        { at, tile },
        { at, tile },
      ],
      (t) => t.length * 6,
    );
    expect(out).toHaveLength(1);
  });

  it("puts the place's own name above its marker", () => {
    const [own] = names(town("Harare", 200, 200));
    expect(own.text).toBe("Harare");
    expect(own.y).toBeLessThan(map.cy - 18);
  });

  it("leaves out names that would be cut off, and neighbourhoods", () => {
    expect(
      names(town("Edgeville", 5, 100), {
        ...town("Avondale", 100, 100),
        properties: { kind: "neighbourhood", name: "Avondale" },
      }),
    ).toEqual([]);
  });

  it("prefers the English name, as the full map does", () => {
    const [label] = names(town("القاهرة", 100, 100, { "name:en": "Cairo" }));
    expect(label.text).toBe("Cairo");
  });
});

describe("loadPictureTiles", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Answers each tile by zoom; an empty body is a tile with no layers. */
  function serve(status: (z: number) => number) {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      asked.push(url);
      const code = status(Number(/tiles\/(\d+)\//.exec(url)![1]));
      return new Response(code === 200 ? new Uint8Array() : null, {
        status: code,
      });
    });
    return asked;
  }
  const load = () => loadPictureTiles(map, new AbortController().signal);

  it("uses the zoom 9 tiles alone where the service has them", async () => {
    const asked = serve(() => 200);
    const tiles = await load();
    expect(tiles.map((t) => t.at)).toEqual(staticMapTiles(map));
    expect(asked).toHaveLength(tiles.length);
    expect(asked[0]).toMatch(/^https:\/\/maps\.nyuchi\.com\/v1\/tiles\/9\//);
  });

  it("falls back to the world overview where it has no streets", async () => {
    serve((z) => (z === 9 ? 204 : 200));
    const tiles = await load();
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles.every((t) => t.at.z === 5)).toBe(true);
  });

  it("falls back the same way when the service refuses", async () => {
    serve((z) => (z === 9 ? 503 : 200));
    expect((await load()).every((t) => t.at.z === 5)).toBe(true);
  });

  it("has nothing to draw when nothing arrives", async () => {
    serve(() => 503);
    expect(await load()).toEqual([]);
  });
});
