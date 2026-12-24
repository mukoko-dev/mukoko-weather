import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// mzizi-profile.css is copied whole from Mzizi, so it can't bring this app's
// tokens itself. Without them the page has no text sizes, spacing or colour on
// the profile picture.
it.each(["profile", "settings"])(
  "the %s page loads the tokens its look reads",
  (page) => {
    const source = readFileSync(`src/app/${page}/page.tsx`, "utf8");
    expect(source).toContain('import "@/app/mzizi-profile.css"');
    expect(source).toContain('import "@/app/mzizi-profile-tokens.css"');
  },
);
