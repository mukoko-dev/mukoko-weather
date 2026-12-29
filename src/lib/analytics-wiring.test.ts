/**
 * The events for the newest cards (#624) are sent from the places a person
 * acts, not somewhere nearby. The repo's tests run in node with no DOM, so each
 * of these reads the source for the call and the condition around it; the
 * "every defined event is fired somewhere" guard in analytics.test.ts then
 * stops a name from being declared and left unsent.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (path: string) =>
  readFileSync(resolve(__dirname, "..", path), "utf-8");

/** The source with its whitespace and trailing commas gone, so a test asserts
 *  the call and not where the formatter happened to wrap it. */
const flat = (text: string) =>
  text.replace(/\s+/g, "").replace(/,([)}\]])/g, "$1");
const has = (src: string, snippet: string) => flat(src).includes(flat(snippet));

describe("forecast_opened", () => {
  it("is sent when the Next 7 days link is followed, and the card is a client component to carry the handler", () => {
    const src = read("components/weather/WeekAheadCard.tsx");
    expect(src.startsWith('"use client";')).toBe(true);
    expect(
      has(
        src,
        'onClick: () => trackEvent("forecast_opened", { source: "week_ahead" })',
      ),
    ).toBe(true);
  });

  it("is sent when the hourly strip's link to the full forecast is followed", () => {
    const src = read("components/weather/HourlyScrollCards.tsx");
    expect(
      has(
        src,
        'onClick: () => trackEvent("forecast_opened", { source: "hourly" })',
      ),
    ).toBe(true);
  });

  it("reaches the link: a section header's href action passes its onClick on", () => {
    const src = read("components/ui/section-header.tsx");
    expect(src).toMatch(/<Link[^>]*onClick=\{action\.onClick\}/);
  });
});

describe("hourly_scrolled", () => {
  const src = read("components/weather/HourlyScrollCards.tsx");

  it("is sent once, from a passive scroll listener on the strip's own viewport", () => {
    expect(has(src, 'trackEvent("hourly_scrolled", {})')).toBe(true);
    expect(
      has(
        src,
        'viewport.addEventListener("scroll", onScroll, {\n      once: true,\n      passive: true,\n    })',
      ),
    ).toBe(true);
  });

  it("removes the listener when the strip unmounts", () => {
    expect(
      has(src, 'return () => viewport.removeEventListener("scroll", onScroll)'),
    ).toBe(true);
  });
});

describe("metric_detail_opened", () => {
  const src = read("components/weather/AtmosphericSummary.tsx");

  it("is sent from EdgeTile, the one place every tile opens through, before the sheet opens", () => {
    const at = src.indexOf('trackEvent("metric_detail_opened"');
    expect(at).toBeGreaterThan(-1);
    expect(src.indexOf("opener();", at)).toBeGreaterThan(at);
  });

  it("names the air-quality tile, which has no MetricKind", () => {
    expect(has(src, 'metric: metric ?? "air_quality"')).toBe(true);
  });
});

describe("activities_invite_clicked", () => {
  it("is sent from the hero's row and from the invitation card, each with its own source", () => {
    expect(
      has(
        read("components/weather/HeroDataCard.tsx"),
        'trackEvent("activities_invite_clicked", { source: "hero" })',
      ),
    ).toBe(true);
    expect(
      has(
        read("components/weather/ActivityInvite.tsx"),
        'trackEvent("activities_invite_clicked", { source: "card" })',
      ),
    ).toBe(true);
  });
});

describe("push_enabled and push_disabled", () => {
  const src = read("lib/use-device-push.ts");

  it("counts an answer to the permission prompt (a closed prompt, an iOS tab and an error are not one)", () => {
    expect(has(src, 'if (result === "enabled" || result === "denied") {')).toBe(
      true,
    );
    expect(
      has(src, 'trackEvent("push_enabled", { granted: result === "enabled" })'),
    ).toBe(true);
  });

  it("is sent when push was really turned off, not when there was nothing to turn off", () => {
    expect(
      has(src, 'if (result === "disabled") trackEvent("push_disabled", {})'),
    ).toBe(true);
  });
});
