/**
 * The phone bottom bar rendered for real (react-dom/server): what a visitor's
 * HTML contains for no places, a few and many, on each kind of page, with the
 * profile link (the person's picture, or the icon) as the lane's last slot, at the far right of the bar, and My Location as the lane's
 * first chip, second from the left after Map. Effects do not run on the server, so the scroll-into-view
 * and fade are covered by the pure maths in src/lib/location-pager.test.ts
 * and, in a real browser, by the PR's runtime check.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canonicalSlug as c } from "@/lib/slug-migration";

const nav = vi.hoisted(() => ({ pathname: "/" }));
const store = vi.hoisted(() => ({
  hiddenPresetSlugs: [] as string[],
  presetAnchor: null as unknown,
  locationLabels: {} as Record<string, string>,
  locationNames: {} as Record<string, string>,
}));
const auth = vi.hoisted(() => ({
  user: null as null | Record<string, string | null>,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
}));
vi.mock("@/lib/store", () => ({
  useAppStore: (select: (s: typeof store) => unknown) => select(store),
}));
// The AuthKit client needs the Next runtime: this test sets who is signed in.
vi.mock("@workos-inc/authkit-nextjs/components", () => ({
  useAuth: () => ({ user: auth.user }),
}));
// Suggested places depend on a geographic anchor; these tests are about the
// places a person saved.
vi.mock("@/lib/location-presets", () => ({
  visiblePresetSlugs: () => [],
}));

import { MobileNav } from "./MobileNav";

function render(
  pathname: string,
  savedLocations: string[] = [],
  extra: Record<string, unknown> = {},
) {
  nav.pathname = pathname;
  return renderToStaticMarkup(
    createElement(MobileNav, {
      pathname,
      savedLocations,
      selectedLocation: "harare",
      mapHref: "/harare/map",
      hasMapLocation: true,
      ...extra,
    }),
  );
}

/** Every `<a ...>` opening tag in the markup. */
function anchors(html: string): string[] {
  return html.match(/<a\b[^>]*>/g) ?? [];
}
const current = (html: string) =>
  (html.match(/aria-current="page"/g) ?? []).length;

beforeEach(() => {
  store.hiddenPresetSlugs = [];
  store.presetAnchor = null;
  store.locationLabels = {};
  store.locationNames = {};
  auth.user = null;
});

/** The lane's chips: from their group to the profile link. */
const placesOf = (html: string) =>
  html.slice(
    html.indexOf('aria-label="Places"'),
    html.indexOf('aria-label="Profile"'),
  );

describe("MobileNav render — one bar, one landmark", () => {
  it("renders exactly one <nav>, labelled, with no second pager pill", () => {
    const html = render("/", ["harare", "nairobi-ke"]);
    expect(html.match(/<nav\b/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Mobile navigation"');
    expect(html).not.toContain("mzizi-bottom-nav-indicator");
    expect(html).not.toContain("Location pages");
    expect(html).not.toContain("mzizi-bottom-nav-bar");
  });

  it("is phone-only and sits on the one floating surface", () => {
    const html = render("/");
    expect(html).toContain("sm:hidden");
    expect(html).toContain("bg-card/90");
    expect(html).toContain("backdrop-blur-xl");
    expect(html).toContain("h-[var(--mobile-nav-bar-height)]");
  });

  it("has Map first, then My Location and the places lane, and the profile last", () => {
    const html = render("/", ["harare"]);
    const map = html.indexOf('aria-label="Weather map"');
    const lane = html.indexOf('data-slot="mzizi-bottom-nav-lane"');
    const group = html.indexOf('aria-label="Places"');
    const home = html.indexOf('aria-label="My Location"');
    const profile = html.indexOf('aria-label="Profile"');
    expect(map).toBeGreaterThan(0);
    expect(lane).toBeGreaterThan(map);
    expect(group).toBeGreaterThan(lane);
    expect(home).toBeGreaterThan(group);
    expect(profile).toBeGreaterThan(home);
    // The list of places is the header's.
    expect(html).not.toContain('aria-label="All locations"');
    expect(html).not.toContain('href="/locations"');
  });

  it("points Map at the map route of the location on screen, or at Explore with none", () => {
    expect(render("/")).toContain('href="/harare/map"');
    const none = render("/", [], {
      mapHref: "/explore",
      hasMapLocation: false,
    });
    expect(none).toContain('href="/explore"');
    expect(none).toContain(
      'aria-label="Choose a location for the weather map"',
    );
  });

  it("draws Map as the icon alone, in a round 45px target, named by its aria-label (owner, 2026-11-23: no text on the Map icon)", () => {
    const html = render("/");
    const map = html.match(
      /<a\b[^>]*aria-label="Weather map"[^>]*>[\s\S]*?<\/a>/,
    )![0];
    expect(map).toContain("size-[var(--touch-target-min)]");
    expect(map).toContain("rounded-full");
    expect(map).toContain("plover");
    // No visible label: the link holds the glyph and nothing else.
    expect(map).toMatch(/^<a\b[^>]*><svg\b[\s\S]*<\/svg><\/a>$/);
    expect(map).not.toContain("<span");
    expect(map).not.toContain("text-[length:var(--text-nav-label)]");
  });

  it("keeps Map's name for a screen reader when there is no location to map", () => {
    const html = render("/", [], {
      mapHref: "/explore",
      hasMapLocation: false,
    });
    const map = html.match(
      /<a\b[^>]*aria-label="Choose a location for the weather map"[^>]*>/,
    )![0];
    expect(map).toContain('href="/explore"');
    expect(html).not.toContain(">Map</span>");
  });
});

describe("MobileNav render — the profile, last in the lane", () => {
  const link = (html: string) =>
    html.match(/<a\b[^>]*aria-label="Profile"[^>]*>[\s\S]*?<\/a>/)![0];

  it("is a link in a round 45px target, after every place, with no menu to open", () => {
    const html = render("/", ["harare"]);
    expect(link(html)).toContain('href="/profile"');
    expect(link(html)).toContain("plover");
    expect(link(html)).toContain("size-[var(--touch-target-min)]");
    expect(link(html)).toContain("<svg");
    expect(html).not.toContain("<details");
  });

  it("shows the person's picture when they have one", () => {
    auth.user = { profilePictureUrl: "https://example.com/t.png" };
    expect(link(render("/"))).toContain('src="https://example.com/t.png"');
  });

  it("is current on Profile and on Settings", () => {
    for (const page of ["/profile", "/settings"]) {
      const html = render(page, ["harare"]);
      expect(current(html), page).toBe(1);
      expect(link(html), page).toContain('aria-current="page"');
    }
  });
});

describe("MobileNav render — the places lane", () => {
  it("puts My Location first, then the places in order, each a real link", () => {
    const html = render("/", ["harare", "nairobi-ke", "lagos-ng"]);
    const hrefs = anchors(placesOf(html)).map(
      (a) => a.match(/href="([^"]*)"/)?.[1],
    );
    // Saved places are canonical URLs (#317).
    expect(hrefs).toEqual([
      "/",
      `/${c("harare")}`,
      `/${c("nairobi-ke")}`,
      `/${c("lagos-ng")}`,
    ]);
  });

  it("names the chips: My Location by label, places by their visible name", () => {
    const html = render("/", ["harare", "nairobi-ke"]);
    expect(html).toContain('aria-label="My Location"');
    expect(html).toContain(">Harare</span>");
    expect(html).toContain(">Nairobi</span>");
  });

  it("is never empty: with no places it is My Location alone, spelled out, and the profile stays", () => {
    const html = render("/");
    const chips = html.match(/class="lark[^"]*"/g) ?? [];
    expect(chips).toHaveLength(1);
    expect(html).toContain(">My Location</span>");
    expect(html).toContain('aria-label="Profile"');
  });

  it("shows My Location as the glyph alone once places sit beside it", () => {
    const html = render("/explore", ["harare"]);
    expect(html).not.toContain(">My Location</span>");
    expect(html).toContain('aria-label="My Location"');
    // The glyph chip is one touch target wide through `min-w` alone; it keeps
    // `.lark`'s own 14px inline inset (no `px-0`, which `mzizi check` refuses).
    expect(html).toContain(
      'class="lark press-scale shrink-0 min-w-[var(--touch-target-min)]"',
    );
    // mzizi-spacing-exempt: names the class this asserts is gone
    expect(html).not.toContain("px-0");
  });

  it("pins My Location outside the scroller and lets the places scroll beside it", () => {
    const html = render("/", ["harare", "nairobi-ke"]);
    expect(html.indexOf('aria-label="My Location"')).toBeLessThan(
      html.indexOf("sanderling"),
    );
    // The profile follows the scroller: the far right of the bar.
    expect(html.indexOf("sanderling")).toBeLessThan(
      html.indexOf('aria-label="Profile"'),
    );
    expect(html).not.toContain("sticky");
    expect(html).toContain("overflow-x-auto");
    expect(html).toContain("scrollbar-hide");
    expect(html).not.toContain("snap-");
  });

  it("gives every chip a 48px target through the .lark class, not a smaller hit area", () => {
    const html = render("/", ["harare", "a-b", "c-d"]);
    const chips = (html.match(/class="lark[^"]*"/g) ?? []).length;
    expect(chips).toBe(4);
    expect(html).not.toContain("h-8");
    expect(html).not.toContain("h-10");
  });

  it("renders up to MAX_PAGER_PLACES places, all reachable", () => {
    const many = Array.from({ length: 10 }, (_, i) => `place-${i}`);
    const html = render("/", many);
    expect((html.match(/class="lark[^"]*"/g) ?? []).length).toBe(11);
  });
});

describe("MobileNav render — aria-current is on exactly the current item", () => {
  it("is My Location on /", () => {
    const html = render("/", ["harare", "nairobi-ke"]);
    expect(current(html)).toBe(1);
    const tag = anchors(html).find((a) => a.includes('aria-current="page"'))!;
    expect(tag).toContain('href="/"');
    expect(tag).toContain('aria-label="My Location"');
  });

  it("is the place's chip on its page", () => {
    const html = render(`/${c("nairobi-ke")}`, ["harare", "nairobi-ke"]);
    expect(current(html)).toBe(1);
    expect(anchors(html).find((a) => a.includes("aria-current"))).toContain(
      `href="/${c("nairobi-ke")}"`,
    );
    // A legacy URL a stored page can still show is the same place.
    expect(current(render("/nairobi-ke", ["harare", "nairobi-ke"]))).toBe(1);
  });

  it("is the place's chip on a sub-route like its map", () => {
    const html = render("/harare/map", ["harare"], { mapHref: "/harare/map" });
    expect(current(html)).toBe(1);
  });

  it("is nothing on /locations: the list of places is the header's, not in the bar", () => {
    const html = render("/locations", ["harare"]);
    expect(current(html)).toBe(0);
  });

  it("is nothing on /explore (Map never lights up there, even though it links to Explore)", () => {
    const html = render("/explore", ["harare"], {
      mapHref: "/explore",
      hasMapLocation: false,
    });
    expect(current(html)).toBe(0);
  });

  it("marks the active chip with the lark class that the CSS fills, not a colour in markup", () => {
    const html = render("/", ["harare"]);
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
    expect(html).not.toContain("style=");
  });
});

describe("MobileNav render — what a chip says", () => {
  it("shows the person's own label, then a name seen this session, then the slug's name", () => {
    store.locationLabels = { [c("harare")]: "Home" };
    store.locationNames = { [c("nairobi-ke")]: "Nairobi CBD" };
    const html = render("/", ["harare", "nairobi-ke", "lagos-ng"]);
    expect(html).toContain(">Home</span>");
    expect(html).toContain(">Nairobi CBD</span>");
    expect(html).toContain(">Lagos</span>");
    expect(html).not.toContain(">Harare</span>");
  });

  it("reads a coordinate spot as its coordinates, never as slug fragments", () => {
    const html = render("/", ["12-35n-45-62e--ksy4dd7"]);
    expect(html).toMatch(/>\d{1,2}\.\d{2}°[NS] \d{1,3}\.\d{2}°[EW]<\/span>/);
    // The slug is in the href; the TEXT of the chip is the coordinates.
    const text = [
      ...html.matchAll(/<span class="truncate">([^<]*)<\/span>/g),
    ].map((m) => m[1]);
    expect(text.some((t) => /62e|35n/.test(t))).toBe(false);
  });

  it("names the places list so My Location (the link before it) is not counted as one of its items", () => {
    const html = render("/", ["harare"]);
    expect(html).toContain('aria-label="Saved places and suggestions"');
  });

  it("gives the chips the press feedback class", () => {
    expect(render("/", ["harare"])).toContain("lark press-scale");
  });
});
