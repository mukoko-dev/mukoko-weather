/** The weather map's own icon group, rendered for real (react-dom/server). */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuickActions } from "./QuickActions";

const html = renderToStaticMarkup(createElement(QuickActions));

describe("QuickActions: the header's three buttons on the map", () => {
  it("is a toolbar named Quick actions", () => {
    expect(html).toMatch(
      /^<div[^>]*role="toolbar"[^>]*aria-label="Quick actions"/,
    );
  });

  it("holds search, share and profile, in the header's order", () => {
    const names = [
      ...html.matchAll(/<(?:a|button)\b[^>]*aria-label="([^"]*)"/g),
    ].map((m) => m[1]);
    expect(names).toEqual(["Search places", "Share this page", "Profile"]);
    expect(html).toContain('href="/locations"');
    expect(html).toContain('href="/profile"');
  });

  it("gives each the same round 45px target (.bee), with no inline style", () => {
    expect(html.match(/class="bee"/g)).toHaveLength(3);
    expect(html).not.toContain("style=");
  });
});
