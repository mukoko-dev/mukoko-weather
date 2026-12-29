/**
 * Source checks for the site's header and its phone bottom bar. The header is
 * Mzizi's own (src/components/ui/mzizi-header.tsx, vendored and not changed
 * here); what this app hands it is held by rendering it, in
 * chrome.render.test.ts. This file holds how the pieces are mounted, the
 * bottom bar's geometry and the header's look over the sky.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const read = (file: string) => readFileSync(resolve(__dirname, file), "utf-8");
const source = read("Header.tsx");
const nav = read("MobileNav.tsx");
const profileSlot = read("ProfileSlot.tsx");
const mount = read("NotificationsMount.tsx");
/** The notifications centre: the sheet on phones, the popover from `sm`. */
const centre = read("../notifications/NotificationsCentre.tsx");
const css = read("../../app/globals.css");
/** The body of one `@layer components` rule in globals.css. */
function rule(name: string): string {
  const m = css.match(new RegExp(`\\.${name} \\{([^}]*)\\}`));
  return m ? m[1] : "";
}

const lane = read("PlaceLane.tsx");
const bottomNav = read("../ui/mzizi-bottom-nav.tsx");

describe("SiteHeader — Mzizi's header with this app's links", () => {
  it("draws Mzizi's header and keeps none of its own", () => {
    expect(source).toContain("<MziziHeader");
    expect(source).not.toMatch(/<header[\s>]/);
    expect(source).not.toMatch(/<nav[\s>]/);
  });

  it("mounts the bottom bar and the notifications centre beside the header, never inside it (a backdrop-filter header would capture a fixed child)", () => {
    const end = source.indexOf("</SidebarProvider>");
    expect(end).toBeGreaterThan(0);
    expect(source.indexOf("<MobileNav")).toBeGreaterThan(end);
    expect(source.indexOf("<NotificationsMount")).toBeGreaterThan(end);
    expect(source).toContain("savedLocations={savedLocations}");
  });

  it("stays sticky against the page: the boxes around it draw nothing", () => {
    expect(source).toContain('<SidebarProvider overlay className="contents">');
    expect(source).toContain('<div className="contents" onClick={onClick}>');
  });

  it("asks for the sidebar's code only once it is opened", () => {
    expect(source).toContain("const SiteSidebar = lazy(");
    expect(source).not.toMatch(/import \{[^}]*\} from "[^"]*mzizi-sidebar"/);
  });

  it("the map's link follows the place on screen, and never defaults to a hardcoded city", () => {
    expect(source).not.toContain("harare");
    expect(source).toContain(
      "const mapSlug = currentLocationSlug(pathname, selectedLocation);",
    );
    expect(source).toContain("const mapHref = weatherMapHref(mapSlug);");
  });
});

describe("the header over the sky hero", () => {
  const over =
    'body:has([data-sky-hero]) [data-slot="mzizi-header"]:not([data-scrolled])';

  it("takes the sky's colour until the page is scrolled, at every width", () => {
    const at = css.indexOf(`${over} {`);
    expect(at).toBeGreaterThan(-1);
    const body = css.slice(at, css.indexOf("}", at));
    for (const token of ["foreground", "muted-foreground", "ring"]) {
      expect(body).toContain(`--${token}: var(--sky-fg);`);
    }
    // It is never hidden: the phone hero has no top row of its own.
    expect(css).not.toMatch(
      /\[data-sky-hero\][^{]*mzizi-header[^{]*\{[^}]*display:\s*none/,
    );
  });

  it("draws the three buttons clear there: no brand pill, the sky's icons", () => {
    const flat = css.replace(/\s+/g, " ");
    const at = flat.indexOf(`${over} [data-slot="mzizi-header-icons"] {`);
    expect(at).toBeGreaterThan(-1);
    const body = flat.slice(at, flat.indexOf("}", at));
    expect(body).toContain("--brand-accent: transparent;");
    expect(body).toContain("--background: var(--sky-fg);");
  });
});

describe("MobileNav — the Mzizi registry bottom nav", () => {
  it("uses the vendored registry MziziBottomNav, not a hand-rolled island", () => {
    expect(nav).toContain('from "@/components/ui/mzizi-bottom-nav"');
    expect(nav).toContain("<MziziBottomNav");
    expect(nav).not.toContain("lourie");
    expect(css).not.toContain(".lourie {");
    expect(bottomNav).toContain('data-slot="mzizi-bottom-nav"');
    expect(bottomNav).toContain(
      'data-portal="https://mzizi.dev/components/mzizi-bottom-nav"',
    );
  });

  it("floats like mukoko-news's island: inset from the edges, lifted, max-w-md, pill, token border, shadow, blur", () => {
    // The same inset on the sides and the bottom, from the one float grid.
    expect(bottomNav).toContain(
      "fixed left-[var(--float-left)] right-[var(--float-right)]",
    );
    expect(bottomNav).toContain("bottom-[var(--float-bottom)]");
    expect(bottomNav).toContain("z-50 mx-auto");
    expect(bottomNav).toContain("max-w-md");
    // Never docked: no full-width edge-to-edge bar, no top-border-only bar.
    const code = bottomNav.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toContain("inset-x-0 bottom-0");
    expect(code).not.toMatch(/\bborder-t\b/);
    expect(bottomNav).toContain("rounded-full");
    expect(bottomNav).toContain("border-[length:var(--border-width-rest)]");
    expect(bottomNav).toContain("shadow-lg");
    expect(bottomNav).toContain("backdrop-blur-xl");
  });

  it("is 4.5rem tall; --mobile-nav-clearance is the bar plus the lift, the safe area and a breath", () => {
    expect(bottomNav).toContain("h-[var(--mobile-nav-bar-height)]");
    expect(css).toContain("--mobile-nav-bar-height: 4.5rem;");
    // The lift is the grid's bottom (inset plus the safe area), so the bar
    // sits as far from the bottom edge as from the sides, and there is no
    // second token for it.
    expect(css).not.toContain("--mobile-nav-inset");
    expect(css).toContain("--float-inset: 1rem;");
    // The inset plus a small lift (owner, 2026-11-04), safe area included.
    expect(css.replace(/\s+/g, " ")).toContain(
      "--float-bottom: calc( env(safe-area-inset-bottom, 0px) + var(--float-inset) + var(--float-lift) );",
    );
    expect(css.replace(/\s+/g, " ")).toContain(
      "--mobile-nav-clearance: calc( var(--float-bottom) + var(--mobile-nav-bar-height) + 0.5rem );",
    );
  });

  it("gives the pinned items one preset width, wide enough for the longest label (owner, 2026-11-05; Map alone since 2026-11-11)", () => {
    expect(css).toContain("--mobile-nav-item-width: 4rem;");
    expect(bottomNav).toContain("w-[var(--mobile-nav-item-width)]");
    // Rem, so it follows the label's text size; the real browser check
    // (scripts/browser-check/bottom-bar.mjs) measures that "Map" fits.
    expect(css).toMatch(/--mobile-nav-item-width:\s*[\d.]+rem;/);
  });

  it("is in proportion (owner, 2026-11-04): 14px labels, 18px icons, pill-sized targets, 8px between them", () => {
    // At 16px labels and 21px icons the content filled the 64px bar edge to
    // edge: 56px of item in 64px, and chips 48px in 64px, with 4px between.
    expect(css).toContain("--text-nav-label: 0.875rem;");
    expect(css).not.toContain("--text-nav-label: 1rem;");
    expect(bottomNav).toContain("size-[18px]");
    expect(bottomNav).not.toContain("size-[21px]");
    // A pinned item is a pill about as tall as a chip, not a bar-high oval
    // (its focus ring and hover follow its shape); the bar-high part is the
    // tappable area, from .plover.
    const link = bottomNav.match(/"(plover [^"]*)",\s*hasLane/);
    expect(link).not.toBeNull();
    expect(link?.[1]).toContain("min-h-[var(--touch-target-min)]");
    expect(link?.[1]).not.toMatch(/(^|\s)h-full(\s|$)/);
    expect(bottomNav).toContain(
      '"gap-[var(--float-gap)] px-[var(--float-gap)]"',
    );
  });

  it("every target's tappable area is the bar's height, derived from the token, and fits inside the bar", () => {
    // One rule serves the pinned items (.plover) and the lane's chips (.lark).
    const hit = css.match(/\.plover::after,\s*\.lark::after\s*\{([^}]*)\}/);
    expect(hit).not.toBeNull();
    const body = hit?.[1] ?? "";
    // Stretched to exactly the bar, centred on the link: no hard-coded px or
    // rem guess at the bar's size, so changing the token moves the area too.
    expect(body).toContain(
      "inset-block: calc((100% - var(--mobile-nav-bar-height)) / 2);",
    );
    expect(body).toMatch(/inset-inline:\s*0;/);
    // The link's own box is a touch target tall and its content fits the bar,
    // so the area is an extension and never a shrink.
    const bar = css.match(/--mobile-nav-bar-height:\s*([\d.]+)rem;/);
    const touch = css.match(/--target-floor:\s*(\d+)px;/);
    expect(bar).not.toBeNull();
    expect(touch).not.toBeNull();
    expect(Number(bar?.[1]) * 16).toBeGreaterThan(Number(touch?.[1]));
    expect(rule("lark")).toContain("min-h-[var(--touch-target-min)]");
    // Both kinds of target carry it.
    expect(bottomNav).toMatch(/"plover relative /);
  });

  it("the current item is a soft pill fill (Apple's tab bars), not a line on the bar's top edge", () => {
    // No accent bar span and no hand-set colour: the look is one shared rule.
    const code = bottomNav.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toContain("h-[2.5px]");
    expect(code).not.toContain("text-[var(--brand-accent");
    expect(bottomNav).not.toContain("-top-[3px]");
    // The rule serves a pinned item and a lane chip alike: ONE "you are here".
    const at = css.indexOf(
      '.plover:is([aria-current]:not([aria-current="false"])),',
    );
    expect(at).toBeGreaterThan(-1);
    const rule = css.slice(at, css.indexOf("}", at));
    expect(rule).toContain(
      '.lark:is([aria-current]:not([aria-current="false"]))',
    );
    expect(rule).toContain("bg-container-cobalt");
    expect(rule).toContain("text-on-container-cobalt");
  });

  it("is ONE surface: the nav landmark is the pill, with no second pill and no leftover tokens", () => {
    const code = bottomNav.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code.match(/FLOATING_SURFACE/g)).toHaveLength(2); // the const and its one use
    expect(code).not.toContain("indicator");
    expect(code).not.toContain("--mobile-nav-gap");
    expect(code).not.toContain("--mobile-nav-height");
    expect(code).not.toContain("flex-col items-center gap-");
    expect(css).not.toContain("--mobile-nav-gap");
    expect(css).not.toContain("--mobile-nav-height");
  });

  it("items are next/link with aria-current and the 48px touch-target floor", () => {
    expect(bottomNav).toContain('import Link from "next/link"');
    expect(bottomNav).not.toMatch(/<a\s/);
    expect(bottomNav).toContain('aria-current={active ? "page" : undefined}');
    expect(bottomNav).toContain("min-h-[var(--touch-target-min)]");
  });

  it("uses tokens, not the upstream hex/rgba fallbacks", () => {
    expect(bottomNav).not.toMatch(/#[0-9A-Fa-f]{3,6}\b/);
    expect(bottomNav).not.toContain("rgba(");
  });

  it("is phone-only and keeps its landmark label", () => {
    expect(nav).toContain('label={tr("Mobile navigation")}');
    expect(nav).toContain('className="sm:hidden"');
    expect(bottomNav).toContain("aria-label={label}");
  });
});

describe("MobileNav — pinned items and the places lane", () => {
  it("pins Map at the start and nothing at the end, with the lane after it", () => {
    expect(nav.indexOf('id: "map"')).toBeGreaterThan(0);
    expect(nav).toContain("leading={leading}");
    expect(nav).not.toContain("trailing");
    expect(nav).toContain("lane={");
    // My Location is the lane's first chip, the profile the lane's last
    // slot and Places is in the header: none is a bar item.
    expect(nav).not.toContain('id: "my-location"');
    expect(nav).not.toContain('id: "account"');
    expect(nav).not.toContain('id: "locations"');
    expect(nav).toContain("href: mapHref");
    expect(nav).not.toContain('href: "/locations"');
    expect(nav).toContain('? "Weather map"');
  });

  it("marks no pinned item as current (Map never lights up on /explore)", () => {
    expect(nav).toContain('activeId="none"');
    expect(nav).not.toContain("mobileNavActiveId");
  });

  it("shows the place sequence as tappable chips in the lane, behind a harness boundary that keeps a My Location link", () => {
    expect(nav).toContain("<PlaceLane");
    expect(nav).toMatch(/<MziziHarness\s+name="place-lane"/);
    expect(nav).toContain("fallback={<LaneFallback />}");
    expect(nav).not.toContain("LocationPager");
    expect(lane).toContain("<Link");
    expect(lane).toContain('aria-current={isActive ? "page" : undefined}');
    expect(lane).toContain("trackPlaceChange(chip.href, chip.slug, from)");
    // The chips are .lark: one touch target tall (see globals.css).
    expect(rule("lark")).toContain("min-h-[var(--touch-target-min)]");
  });

  it("ends the lane with the profile, a plain link in a round target of the bar's own look", () => {
    expect(nav.indexOf("<PlaceLane")).toBeLessThan(nav.indexOf("<ProfileSlot"));
    expect(profileSlot).toContain("href={profileHref()}");
    const slot = profileSlot.match(/className="(plover [^"]*)"/)?.[1] ?? "";
    expect(slot).toContain("size-[var(--touch-target-min)]");
    expect(slot).toContain("rounded-full");
  });

  it("labels use the 14px (Mzizi body-sm) --text-nav-label token, not upstream's 10px or the 16px that read as too large", () => {
    expect(bottomNav).toContain("text-[length:var(--text-nav-label)]");
    expect(bottomNav).not.toContain("text-[10px]");
  });

  it("uses only token radii (the alignment guard skips src/components/ui/)", () => {
    // mzizi-alignment.test.ts exempts ui/ primitives; the vendored nav is
    // held to the same radius rule here instead.
    expect(bottomNav).not.toMatch(
      /\brounded(-(sm|md|lg|xl|2xl|3xl))?(?=[\s"`])/,
    );
    expect(bottomNav).not.toMatch(/rounded-\[\d/);
  });
});

describe("the notifications centre (issue #95, #289)", () => {
  it("announces as a dialog, not a menu (it has no menuitems)", () => {
    expect(centre).toContain('role="dialog"');
    expect(centre).not.toContain('role="menu"');
  });

  it("closes on Escape and returns focus to the row that opened it", () => {
    expect(centre).toContain('e.key !== "Escape"');
    expect(centre).toContain("NOTIFICATIONS_TRIGGER_ATTR");
    expect(centre).toContain(".focus()");
    expect(read("../identity/ProfileView.tsx")).toContain(
      "data-notifications-trigger",
    );
  });

  it("cleans up both the outside-press and keydown listeners", () => {
    expect(centre).toContain(
      'document.removeEventListener("pointerdown", onPointerDown)',
    );
    expect(centre).toContain(
      'document.removeEventListener("keydown", onKeyDown)',
    );
    // iOS Safari sends no mouse events for a tap on a non-clickable element.
    expect(centre).not.toContain('"mousedown"');
  });

  it("is loaded on demand, and a failed chunk never reaches the page's error boundary", () => {
    expect(mount).toContain("const NotificationsCentre = lazy(");
    expect(mount).toContain("if (!open) return null;");
    // The boundary sits outside the Suspense that loads the lazy centre.
    expect(mount.indexOf("<NotificationsBoundary")).toBeLessThan(
      mount.indexOf("<Suspense>"),
    );
    expect(mount.indexOf("<Suspense>")).toBeLessThan(
      mount.indexOf("<NotificationsCentre anchorRef"),
    );
    const boundary = read("../notifications/NotificationsBoundary.tsx");
    expect(boundary).toContain("static getDerivedStateFromError");
    expect(boundary).toContain('role="alert"');
    expect(boundary).toContain("reportErrorToAnalytics(");
    expect(boundary).toContain("this.props.onClose");
    expect(boundary).toContain("impala-sm");
  });
});
