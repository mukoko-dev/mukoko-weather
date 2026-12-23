import { describe, it, expect } from "vitest";
import {
  STATIC_TILE_SIZE,
  STATIC_TILE_ZOOM,
  STATIC_VIEW_SIZE,
  staticMap,
  staticMapTiles,
  worldPixel,
  worldRect,
} from "./static-map";

const harare = { lat: -17.8292, lon: 31.0522 };

describe("worldPixel", () => {
  it("puts (0, 0) in the middle of the world", () => {
    const p = worldPixel(0, 0, 0);
    expect(p.x).toBeCloseTo(STATIC_TILE_SIZE / 2);
    expect(p.y).toBeCloseTo(STATIC_TILE_SIZE / 2);
  });

  it("matches the standard slippy-map tile for Harare at z10", () => {
    // 512 px tiles at zoom z index like 256 px tiles at the same z.
    const p = worldPixel(harare.lat, harare.lon, 10);
    expect(Math.floor(p.x / STATIC_TILE_SIZE)).toBe(600);
    expect(Math.floor(p.y / STATIC_TILE_SIZE)).toBe(563);
  });

  it("clamps the poles instead of returning Infinity", () => {
    expect(Number.isFinite(worldPixel(90, 0, 3).y)).toBe(true);
    expect(Number.isFinite(worldPixel(-90, 0, 3).y)).toBe(true);
  });
});

describe("staticMap", () => {
  it("centres the view square on the location", () => {
    const map = staticMap({ ...harare, zoom: 10 });
    expect(map.x + map.size / 2).toBeCloseTo(map.cx);
    expect(map.y + map.size / 2).toBeCloseTo(map.cy);
    expect(map.size).toBe(STATIC_VIEW_SIZE);
    expect(map.viewBox).toBe(`${map.x} ${map.y} ${map.size} ${map.size}`);
  });

  it("keeps the view inside the world at the Mercator limit and beyond, and the marker on the real position", () => {
    const world = STATIC_TILE_SIZE * 2 ** 10;
    for (const lat of [85.05, 89, 90, -85, -85.05, -89, -90]) {
      const map = staticMap({ lat, lon: 12.3, zoom: 10 });
      expect(map.y).toBeGreaterThanOrEqual(0);
      expect(map.y + map.size).toBeLessThanOrEqual(world);
      expect(map.cy).toBe(worldPixel(lat, 12.3, 10).y);
      // The Mercator limit is a rounded constant: a hundredth of a pixel is on
      // the edge.
      expect(map.cy).toBeGreaterThanOrEqual(map.y - 0.01);
      expect(map.cy).toBeLessThanOrEqual(map.y + map.size + 0.01);
    }
  });
});

describe("staticMapTiles", () => {
  it("draws the zoom 9 and the zoom 10 card of a place from the same zoom 9 tiles", () => {
    const ids = (zoom: number) =>
      staticMapTiles(staticMap({ ...harare, zoom })).map(
        (t) => `${t.z}/${t.col}/${t.row}`,
      );
    const wide = ids(9);
    expect(STATIC_TILE_ZOOM).toBe(9);
    expect(ids(10).length).toBeGreaterThan(0);
    for (const id of ids(10)) expect(wide).toContain(id);
  });

  it("asks only for tiles that touch the view: never more than four", () => {
    for (let lon = -180; lon < 180; lon += 7.3) {
      const map = staticMap({ lat: -17.8, lon, zoom: 9 });
      const tiles = staticMapTiles(map);
      expect(tiles.length).toBeLessThanOrEqual(4);
      for (const t of tiles) {
        expect(t.x).toBeLessThan(map.x + map.size);
        expect(t.x + t.size).toBeGreaterThan(map.x);
        expect(t.y).toBeLessThan(map.y + map.size);
        expect(t.y + t.size).toBeGreaterThan(map.y);
      }
    }
  });

  it("enlarges the world's last zoom when told to stop there", () => {
    const map = staticMap({ ...harare, zoom: 9 });
    const tiles = staticMapTiles(map, 5);
    expect(tiles.every((t) => t.z === 5)).toBe(true);
    expect(tiles[0].size).toBe(STATIC_TILE_SIZE * 2 ** 4);
    expect(tiles.map((t) => `${t.col}/${t.row}`)).toContain("18/17");
  });

  it("wraps columns across the antimeridian and leaves the picture unbroken", () => {
    const map = staticMap({ lat: 0, lon: 179.99, zoom: 3 });
    const tiles = staticMapTiles(map);
    expect(tiles.every((t) => t.col >= 0 && t.col < 8)).toBe(true);
    expect(tiles.map((t) => t.col)).toContain(0);
    expect(Math.max(...tiles.map((t) => t.x))).toBe(8 * STATIC_TILE_SIZE);
  });

  it("covers the view, from rows inside the world, on a sweep of lat/lon/zoom", () => {
    for (let zoom = 0; zoom <= 14; zoom += 1)
      for (let lat = -90; lat <= 90; lat += 15)
        for (let lon = -180; lon <= 180; lon += 45) {
          const map = staticMap({ lat, lon, zoom });
          const tiles = staticMapTiles(map);
          const at = `${lat},${lon} z${zoom}`;
          expect(
            tiles.every((t) => t.row >= 0 && t.row < 2 ** t.z),
            at,
          ).toBe(true);
          const area = tiles.reduce((sum, t) => {
            const w =
              Math.min(t.x + t.size, map.x + map.size) - Math.max(t.x, map.x);
            const h =
              Math.min(t.y + t.size, map.y + map.size) - Math.max(t.y, map.y);
            return sum + w * h;
          }, 0);
          expect(area, at).toBeCloseTo(map.size ** 2, 0);
        }
  });
});

describe("worldRect: a lon/lat box as a rectangle in world pixels (#476)", () => {
  const box = { west: 30.4, east: 31.7, south: -18.4, north: -17.3 };

  it("is the box's corners projected: x from the west, y from the PROJECTED north", () => {
    const rect = worldRect(box, 9);
    const northWest = worldPixel(box.north, box.west, 9);
    const southEast = worldPixel(box.south, box.east, 9);
    expect(rect.x).toBe(northWest.x);
    expect(rect.y).toBe(northWest.y);
    expect(rect.width).toBeCloseTo(southEast.x - northWest.x, 9);
    expect(rect.height).toBeCloseTo(southEast.y - northWest.y, 9);
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThan(0);
  });

  it("spaces latitude in Mercator, not linearly: the middle latitude is not the middle row", () => {
    // At 50 to 60 degrees north a degree is taller further north, so the 55th
    // parallel sits below the picture's vertical middle (y grows southward).
    const high = { west: 0, east: 10, south: 50, north: 60 };
    const rect = worldRect(high, 9);
    const middle = worldPixel(55, 5, 9).y - rect.y;
    expect(middle).toBeGreaterThan(rect.height / 2 + 5);
    // And its edges are exactly the projected parallels.
    expect(rect.y + rect.height).toBeCloseTo(worldPixel(50, 5, 9).y, 9);
  });

  it("scales by 2 per zoom level", () => {
    const a = worldRect(box, 8);
    const b = worldRect(box, 9);
    expect(b.x).toBeCloseTo(a.x * 2, 6);
    expect(b.y).toBeCloseTo(a.y * 2, 6);
    expect(b.width).toBeCloseTo(a.width * 2, 6);
    expect(b.height).toBeCloseTo(a.height * 2, 6);
  });

  it("gives a box that is 360 degrees wide the width of the world", () => {
    const rect = worldRect({ west: -180, east: 180, south: -10, north: 10 }, 3);
    expect(rect.width).toBeCloseTo(STATIC_TILE_SIZE * 2 ** 3, 6);
  });
});
