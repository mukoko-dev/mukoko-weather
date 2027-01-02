import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DataSourceBanner } from "@/app/[location]/DataSourceBanner";
import { FrostAlertBanner } from "@/app/[location]/FrostAlertBanner";
import { WeatherUnavailableBanner } from "@/app/[location]/WeatherUnavailableBanner";
import { WeatherSky } from "@/components/weather/WeatherSky";
import { SKY_CLASS, skyTexture, type SkyFamily } from "@/lib/hero";
import {
  slimVocabulary,
  writeVocabulary,
} from "../../../scripts/critical-css/vocabulary.mjs";
import { compileStylesheet } from "../../../scripts/critical-css/compile.mjs";
import vocabulary from "./vocabulary.json";

// What the first screen can show that one recording of it does not (issue #551).
// `record.mjs` visits the page with one made-up forecast, so the vocabulary had
// the skies that forecast drew and no banner at all. In Singapore the data
// notice was therefore painted with no padding and its close button on top of
// its title until the whole stylesheet arrived, and a night sky was painted as a
// day one. These are the states the weather picks, drawn from the components
// themselves; every class they use must be in the vocabulary.
//
// After a change to one of them (or after running record.mjs again):
//
//   RECORD_STATES=1 npx vitest run src/lib/critical-css/first-screen-states.test.ts
//   npm run critical-css
//
// which adds what is missing and takes nothing away.

const FROST = { startTime: "02:00", endTime: "06:00", lowestTemp: 1 };

const STATES: Record<string, ReactElement> = {
  "the data source notice": createElement(DataSourceBanner, { source: "nea" }),
  "the weather unavailable notice": createElement(WeatherUnavailableBanner, {}),
};
for (const risk of ["moderate", "high", "severe"] as const)
  STATES[`a ${risk} frost alert`] = createElement(FrostAlertBanner, {
    alert: { ...FROST, risk, message: "Frost is likely." },
  });
for (const family of Object.keys(SKY_CLASS) as SkyFamily[])
  STATES[`the ${family} sky`] = createElement(WeatherSky, {
    family,
    texture: skyTexture(family),
  });

/** The tags and classes in a piece of markup. */
function namesIn(html: string) {
  const text = html
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
  return {
    tags: [...html.matchAll(/<([a-z][a-z0-9]*)/g)].map((m) => m[1]),
    classes: [...text.matchAll(/ class="([^"]*)"/g)].flatMap((m) =>
      m[1].split(/\s+/).filter(Boolean),
    ),
  };
}

const drawn = Object.entries(STATES).map(
  ([name, element]) => [name, namesIn(renderToStaticMarkup(element))] as const,
);

if (process.env.RECORD_STATES) {
  const css = await compileStylesheet();
  const all = drawn.map(([, names]) => names);
  await writeVocabulary(
    slimVocabulary(
      {
        tags: new Set([...vocabulary.tags, ...all.flatMap((n) => n.tags)]),
        classes: new Set([
          ...vocabulary.classes,
          ...all.flatMap((n) => n.classes),
        ]),
        ids: new Set(vocabulary.ids),
        attributes: new Set(vocabulary.attributes),
      },
      css,
    ),
  );
}

describe("the first paint styles every state the weather can put on the first screen", () => {
  it.skipIf(Boolean(process.env.RECORD_STATES)).each(drawn)(
    "%s",
    (_name, { tags, classes }) => {
      const missing = [
        ...tags.filter((t) => !vocabulary.tags.includes(t)),
        ...classes.filter((c) => !vocabulary.classes.includes(c)),
      ];
      expect(classes.length).toBeGreaterThan(0);
      expect(
        missing,
        "see the note at the top of this file: record the states, then `npm run critical-css`",
      ).toEqual([]);
    },
  );
});
