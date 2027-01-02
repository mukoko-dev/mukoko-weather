import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The root layout's title template ends every page's title with
// "| mukoko weather". A page that writes the name itself is shown in the tab
// with it twice ("Explore Weather | mukoko weather | mukoko weather").

const APP = __dirname;

function pages(dir = APP): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? pages(join(dir, entry.name))
      : entry.name === "page.tsx"
        ? [join(dir, entry.name)]
        : [],
  );
}

/** The titles a page gives itself: not the ones inside openGraph, twitter or a feed. */
function ownTitles(source: string): string[] {
  const metadata =
    source.match(/export const metadata: Metadata = \{\n {2}title: (.*),\n/) ??
    null;
  const generated = [
    ...source.matchAll(/return \{\s+title: (.*?)(?:,\n| \};)/g),
  ].map((m) => m[1]);
  return [...(metadata ? [metadata[1]] : []), ...generated];
}

describe("page titles", () => {
  const titles = pages().flatMap((file) =>
    ownTitles(readFileSync(file, "utf-8")).map(
      (title) => [file.slice(APP.length), title] as const,
    ),
  );

  it("finds the pages that set a title", () => {
    expect(titles.length).toBeGreaterThan(15);
  });

  it.each(titles)("%s does not repeat the product's name: %s", (_, title) => {
    expect(title).not.toMatch(/mukoko weather/i);
  });
});
