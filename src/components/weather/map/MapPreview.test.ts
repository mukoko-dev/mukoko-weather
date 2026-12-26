/**
 * MapPreview (#266): the static, non-interactive map card on the location
 * page. Rendered for real (react-dom/server) rather than grepped, so these
 * check what a visitor's HTML actually contains: the picture, the credits and
 * the link structure. The drawing itself is vector-picture.test.ts.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WeatherLocation } from "@/lib/locations";
import { attributionForLayer } from "@/lib/map-sources";
import { MapPreview } from "./MapPreview";

const drawn = vi.hoisted(() => ({
  image: null as string | null,
  failed: false,
}));
vi.mock("./StaticTileMap", async (original) => {
  const actual = await original<typeof import("./StaticTileMap")>();
  const { staticMap } = await import("@/lib/static-map");
  return {
    ...actual,
    useStaticTileMap: (at: { lat: number; lon: number; zoom: number }) => ({
      picture: staticMap(at),
      ...drawn,
    }),
  };
});
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: unknown;
  } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children as never),
}));

const harare: WeatherLocation = {
  slug: "harare",
  name: "Harare",
  province: "Harare",
  lat: -17.8292,
  lon: 31.0522,
  elevation: 1490,
  tags: ["city"],
  country: "ZW",
};

const IMAGE = "blob:https://weather.mukoko.com/picture";

function render(state: { image?: string | null; failed?: boolean } = {}) {
  drawn.image = state.image === undefined ? IMAGE : state.image;
  drawn.failed = state.failed ?? false;
  return {
    html: renderToStaticMarkup(createElement(MapPreview, { location: harare })),
    credits: attributionForLayer(null),
  };
}

describe("MapPreview", () => {
  it("shows the drawn base map as one image that fills the view, and no map library", () => {
    const { html } = render();
    const images = [...html.matchAll(/<image[^>]*>/g)].map((m) => m[0]);
    expect(images).toHaveLength(1);
    expect(images[0]).toContain(`href="${IMAGE}"`);
    const [x, y, w, h] = /viewBox="([^"]+)"/.exec(html)![1].split(" ");
    for (const [name, value] of Object.entries({ x, y, width: w, height: h }))
      expect(images[0]).toContain(` ${name}="${value}"`);
    expect(html).not.toMatch(/maplibre|<canvas/i);
    expect(html).not.toContain("chameleon");
  });

  it("shows a skeleton with the marker while the picture is being drawn", () => {
    const { html } = render({ image: null });
    expect(html).not.toContain("<image");
    expect(html).toContain("chameleon");
    expect(html).toContain("<circle");
    expect(html).not.toContain("Open the weather map<");
  });

  it("credits come from map-sources, one linked entry per base-map provider", () => {
    const { html, credits } = render();
    expect(credits.map((c) => c.id)).toEqual(["nyuchi-maps", "osm"]);
    for (const p of credits) {
      expect(html).toContain(`href="${p.href}"`);
      expect(html).toContain(p.label);
    }
  });

  it("keeps the credit links out of the map link (no nested anchors)", () => {
    const { html, credits } = render();
    const mapLink = html.match(
      /<a [^>]*aria-label="Open weather map for Harare"[^>]*>([\s\S]*?)<\/a>/,
    );
    expect(mapLink).not.toBeNull();
    expect(mapLink![1]).not.toContain("<a ");
    for (const p of credits) expect(mapLink![1]).not.toContain(p.label);
    // ...and they are still on the page, after it.
    expect(html.indexOf(credits[0].label)).toBeGreaterThan(
      html.indexOf("</a>", html.indexOf("Open weather map")),
    );
  });

  it("links to the full map and hides the decorative picture from assistive tech", () => {
    const { html } = render();
    expect(html).toContain('href="/harare/map"');
    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
    expect(html).toContain('aria-labelledby="map-preview-heading"');
  });

  it("shows the text fallback, no picture and no base map credit when nothing could be drawn", () => {
    const { html, credits } = render({ image: null, failed: true });
    expect(html).not.toContain("chameleon");
    expect(html).not.toContain("<image");
    expect(html).toContain("Open the weather map");
    expect(html).toContain('href="/harare/map"');
    expect(html).not.toContain(credits[0].label);
  });

  it("uses tokens, not hardcoded colours or inline styles", () => {
    const { html } = render();
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(html).not.toContain("style=");
    expect(html).toContain("fill-primary");
  });
});
