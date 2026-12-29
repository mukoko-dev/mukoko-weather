import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const source = readFileSync(resolve(__dirname, "Breadcrumb.tsx"), "utf-8");

/**
 * Breadcrumb — shared trail for location sub-routes (atmosphere, forecast,
 * map). Centralizes the Home / Location / Current-page pattern previously
 * hand-rolled separately in each sub-route dashboard.
 */

describe("Breadcrumb structure", () => {
  it("exports Breadcrumb", () => {
    expect(source).toContain("export function Breadcrumb");
  });

  it("uses a nav labelled Breadcrumb, in the reader's language", () => {
    expect(source).toContain("<TrailNav");
    const nav = readFileSync(resolve(__dirname, "TrailNav.tsx"), "utf-8");
    expect(nav).toContain('<nav aria-label={useTranslate()("Breadcrumb")}');
  });

  it("marks the current page with aria-current and no link", () => {
    expect(source).toContain('aria-current={isCurrent ? "page" : undefined}');
    expect(source).toContain("const isCurrent = !item.href && !item.plain;");
  });

  it("supports a non-current plain-text item kind in secondary text", () => {
    expect(source).toContain("plain?: boolean");
    expect(source).toContain('<span className="text-text-secondary">');
  });

  it("composes classes with cn() instead of filter(Boolean).join", () => {
    expect(source).toContain('import { cn } from "@/lib/utils"');
    expect(source).not.toContain("filter(Boolean)");
    expect(source).not.toContain(".join(");
  });

  it("accepts a className for the container", () => {
    expect(source).toContain("className?: string");
    expect(source).toMatch(/<TrailNav[\s\S]*?className=\{cn\(/);
  });

  it("hides separators from assistive tech", () => {
    expect(source).toContain('aria-hidden="true"');
  });

  it("uses global styles only — no hardcoded colors", () => {
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}[^)]/);
    expect(source).not.toContain("style={{");
  });
});

describe("Breadcrumb usage sites", () => {
  const usageFiles = [
    "../../app/[location]/atmosphere/AtmosphereDashboard.tsx",
    "../../app/[location]/forecast/ForecastDashboard.tsx",
    "../../app/[location]/agriculture/AgricultureDashboard.tsx",
  ];

  it("is reached by the atmosphere, forecast and agriculture dashboards through PageShell's breadcrumb prop", () => {
    for (const file of usageFiles) {
      const dashboardSource = readFileSync(resolve(__dirname, file), "utf-8");
      expect(dashboardSource).toContain("@/components/layout/PageShell");
      expect(dashboardSource).toContain("<PageShell");
      expect(dashboardSource).toContain("breadcrumb={[");
    }
  });

  it("MapDashboard renders the shared trail as a compact overlay beside its close button", () => {
    const mapSource = readFileSync(
      resolve(__dirname, "../../app/[location]/map/MapDashboard.tsx"),
      "utf-8",
    );
    expect(mapSource).toContain("@/components/layout/Breadcrumb");
    expect(mapSource).toContain("<Breadcrumb");
    expect(mapSource).toContain('variant="overlay"');
    // Home / {location} / Map — the last item is the current page.
    expect(mapSource).toContain('{ label: "Home", href: "/" }');
    expect(mapSource).toContain(
      "{ label: location.name, href: `/${location.slug}` }",
    );
    expect(mapSource).toContain('{ label: "Map" }');
    // The close button stays, and the old floating pill never comes back.
    expect(mapSource).not.toContain("Back to weather");
    expect(mapSource).toContain("href={`/${location.slug}`}");
    expect(mapSource).toContain("Close map and return to");
  });
});

describe("Breadcrumb overlay variant", () => {
  const source = readFileSync(resolve(__dirname, "Breadcrumb.tsx"), "utf-8");
  // The overlay branch: from its `if` to the default trail's `return (`.
  const overlay = source.slice(
    source.indexOf('if (variant === "overlay")'),
    source.lastIndexOf("return ("),
  );

  it("is a single-line card-surface pill that works in light and dark", () => {
    expect(overlay).toContain("bg-surface-card");
    expect(overlay).toContain("ring-border");
    expect(overlay).toContain("flex-nowrap");
    expect(overlay).toContain("truncate");
    expect(overlay).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|style=\{\{/);
  });

  it("keeps links at the touch-target minimum", () => {
    expect(overlay).toContain("min-h-[var(--touch-target-min)]");
  });

  it("is a labelled nav with aria-current on the current page", () => {
    expect(overlay).toContain("<TrailNav");
    expect(overlay).toContain('aria-current={isCurrent ? "page" : undefined}');
  });
});

describe("BreadcrumbSkeleton (issue #104)", () => {
  const source = readFileSync(resolve(__dirname, "Breadcrumb.tsx"), "utf-8");

  it("exports a skeleton matching the real trail's container classes", () => {
    expect(source).toContain("export function BreadcrumbSkeleton");
    // Same outer classes as the real Breadcrumb nav — no layout shift on hydrate.
    const occurrences =
      source.split("mx-auto max-w-5xl px-4 pt-4 sm:px-6 md:px-8").length - 1;
    expect(occurrences).toBe(2); // skeleton + real component
  });

  it("is announced as a loading status", () => {
    expect(source).toContain('role="status"');
    expect(source).toContain('aria-label="Loading"');
  });

  it("replaces the hand-rolled skeletons in all three sub-route loading files", () => {
    for (const file of [
      "../../app/[location]/atmosphere/loading.tsx",
      "../../app/[location]/forecast/loading.tsx",
      "../../app/[location]/agriculture/loading.tsx",
    ]) {
      const loadingSource = readFileSync(resolve(__dirname, file), "utf-8");
      expect(loadingSource).toContain("<PageShellSkeleton");
      expect(loadingSource).toContain("breadcrumb");
      expect(loadingSource).not.toContain(
        '<span className="text-text-tertiary/30">/</span>',
      );
    }
  });
});

describe("Breadcrumb touch targets", () => {
  it("links carry the .dik-dik class so they reach 48px on coarse pointers", () => {
    expect(source).toMatch(/<Link[\s\S]*?className="dik-dik /);
  });
});

describe("trail and HOME_CRUMB", () => {
  it("HOME_CRUMB links Home to /", async () => {
    const { HOME_CRUMB } = await import("./Breadcrumb");
    expect(HOME_CRUMB).toEqual({ label: "Home", href: "/" });
  });

  it("trail puts Home first, then the given items", async () => {
    const { trail } = await import("./Breadcrumb");
    expect(
      trail({ label: "Explore", href: "/explore" }, { label: "Map" }),
    ).toEqual([
      { label: "Home", href: "/" },
      { label: "Explore", href: "/explore" },
      { label: "Map" },
    ]);
  });
});
