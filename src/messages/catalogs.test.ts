/**
 * A language is offered only when it reads from start to finish (issue #694).
 *
 * The first test reads every phrase written inside `tr()` or `<Tr>` and looks
 * for it in the catalog, so new English text without its translation fails
 * here rather than reaching a reader as a page in two languages. The rest run
 * the modules that write safety text and check that none of it stays English.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  ALERT_KINDS,
  ALERT_KIND_ABOUT,
  ALERT_KIND_LABELS,
  collectAlerts,
  type AlertPlace,
} from "@/lib/alerts";
import { ACTIVITIES, ACTIVITY_CATEGORIES } from "@/lib/activities";
import { COUNTRIES } from "@/lib/countries";
import { OFFERED_LANGUAGES } from "@/lib/language";
import { EMERGENCY_NOTICE, WILDFIRE_SENT_NOTE } from "@/lib/report-types";
import { createTranslator, type Messages } from "@/lib/translate";
import { weatherCodeToInfo, type WeatherData } from "@/lib/weather";

const ROOT = process.cwd();

/** Names, codes and symbols that read the same in every language. */
const SAME_EVERYWHERE = new Set(["mukoko weather", "Campfire", "Shamwari"]);

function componentFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`;
    if (e.isDirectory()) return componentFiles(path);
    return /\.tsx$/.test(path) && !/\.test\./.test(path) ? [path] : [];
  });
}

/** The phrases an argument of `tr()` can be, with `{}` for each value in it. */
function phrases(node: ts.Expression): string[] {
  if (ts.isStringLiteralLike(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return phrases(node.expression);
  if (ts.isConditionalExpression(node)) {
    return [...phrases(node.whenTrue), ...phrases(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node)) {
    // `a ?? "b"`, `a || "b"`; a comparison or a sum is not text of its own.
    const kind = node.operatorToken.kind;
    return kind === ts.SyntaxKind.QuestionQuestionToken ||
      kind === ts.SyntaxKind.BarBarToken
      ? [...phrases(node.left), ...phrases(node.right)]
      : [];
  }
  if (ts.isTemplateExpression(node)) {
    // A plural written in place (`${n === 1 ? "" : "s"}`) is two phrases.
    return node.templateSpans.reduce(
      (all, span) => {
        const inner = ts.isConditionalExpression(span.expression)
          ? phrases(span.expression)
          : [];
        const fills = inner.length === 2 ? inner : ["{}"];
        return all.flatMap((s) => fills.map((f) => s + f + span.literal.text));
      },
      [node.head.text],
    );
  }
  return [];
}

const shape = (text: string) =>
  text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\{[^}]*\}/g, "{}");

function writtenPhrases(): Map<string, string> {
  const found = new Map<string, string>();
  const add = (text: string, file: string) => {
    const s = shape(text);
    // Only blanks and marks: what goes in the blank is checked where it is
    // written.
    if (/[A-Za-z]{2}/.test(s)) found.set(s, file);
  };
  for (const file of [
    ...componentFiles("src/components"),
    ...componentFiles("src/app"),
  ]) {
    const text = readFileSync(join(ROOT, file), "utf8");
    if (!/\btr\(|<Tr>/.test(text)) continue;
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const visit = (node: ts.Node): void => {
      if (
        ts.isCallExpression(node) &&
        node.expression.getText() === "tr" &&
        node.arguments.length > 0
      ) {
        for (const p of phrases(node.arguments[0])) add(p, file);
      }
      if (
        ts.isJsxElement(node) &&
        node.openingElement.tagName.getText() === "Tr"
      ) {
        for (const child of node.children) {
          if (ts.isJsxText(child)) add(child.text, file);
        }
      }
      // A sentence kept in a constant or a state on its way to `tr()`.
      if (
        ts.isStringLiteralLike(node) &&
        /^[A-Z][^{}<>=]* [^{}<>=]*[.!?…]$/.test(node.text)
      ) {
        add(node.text, file);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return found;
}

const NOW = new Date("2026-07-10T14:05:00Z");

/** A place whose next 24 hours hold every kind of advisory. */
function stormyPlace(
  temp: number,
  mm: number,
  storms: number,
  reports: string[],
): AlertPlace {
  const hours = Array.from({ length: 24 * 8 }, (_, i) => i);
  return {
    slug: "harare",
    name: "Harare",
    fetchedAt: NOW.getTime() - 600_000,
    reports: reports.map((reportType) => ({
      reportType,
      severity: "severe",
      reportedAt: new Date(NOW.getTime() - 3_600_000).toISOString(),
    })),
    weather: {
      utc_offset_seconds: 7200,
      hourly: {
        time: hours.map((i) =>
          new Date(Date.UTC(2026, 6, 10) + i * 3_600_000)
            .toISOString()
            .slice(0, 16),
        ),
        temperature_2m: hours.map(() => temp),
        weather_code: hours.map((i) => (i > 18 && i < 30 ? storms : 0)),
        precipitation: hours.map((i) => (i > 18 && i < 24 ? mm : 0)),
      },
      insights: { thunderstormProbability: 90 },
    } as unknown as WeatherData,
  };
}

const offered = OFFERED_LANGUAGES.filter((code) => code !== "en");

describe.each(offered)("the %s catalog", (code) => {
  const messages = JSON.parse(
    readFileSync(join(ROOT, `src/messages/${code}.json`), "utf8"),
  ) as Messages;
  const tr = createTranslator(messages);
  const untranslated = (texts: Iterable<string>) =>
    [...new Set(texts)].filter(
      (text) =>
        /[A-Za-z]{2}/.test(text) &&
        !SAME_EVERYWHERE.has(text) &&
        !Object.hasOwn(messages, text) &&
        tr(text) === text,
    );

  it("holds every phrase written in the components", () => {
    const have = new Set(Object.keys(messages).map(shape));
    const missing = [...writtenPhrases()].filter(([phrase]) => {
      if (have.has(phrase)) return false;
      const lower = phrase[0].toLowerCase() + phrase.slice(1);
      return !have.has(lower) && !SAME_EVERYWHERE.has(phrase);
    });
    expect(missing.map((m) => m.join(" @ "))).toEqual([]);
  });

  it("fills only the blanks its English has", () => {
    const names = (text: string) =>
      [...text.matchAll(/\{[#*]?(\w+)\}/g)].map((m) => m[1]);
    for (const [from, to] of Object.entries(messages)) {
      expect(to.trim(), from).not.toBe("");
      expect(names(from), from).toEqual(expect.arrayContaining(names(to)));
    }
  });

  it("covers every alert, from its title to what to do", () => {
    const alerts = [
      stormyPlace(1, 0, 0, []),
      stormyPlace(-3, 0, 0, []),
      stormyPlace(18, 30, 95, ["flooding"]),
      stormyPlace(18, 70, 99, ["flooding", "flooding", "wildfire"]),
      stormyPlace(18, 0, 96, ["wildfire", "wildfire"]),
    ].flatMap((place) => collectAlerts([place], NOW).alerts);
    expect(new Set(alerts.map((a) => a.kind)).size).toBe(ALERT_KINDS.length);

    expect(
      untranslated(
        alerts.flatMap((a) => [
          a.headline,
          a.message,
          a.when,
          a.asOf,
          a.source,
        ]),
      ),
    ).toEqual([]);
    expect(
      untranslated([
        ...Object.values(ALERT_KIND_ABOUT),
        ...Object.values(ALERT_KIND_LABELS),
        EMERGENCY_NOTICE,
        WILDFIRE_SENT_NOTE,
      ]),
    ).toEqual([]);
  });

  it("covers every kind of weather, activity and country", () => {
    const codes = Array.from({ length: 100 }, (_, i) => i);
    expect(
      untranslated([
        ...codes.map((c) => weatherCodeToInfo(c).label),
        ...ACTIVITIES.flatMap((a) => [a.label, a.description]),
        ...ACTIVITY_CATEGORIES.map((c) => c.label),
        ...COUNTRIES.flatMap((c) => [c.name, c.region]),
      ]),
    ).toEqual([]);
  });

  it("covers the advice the server sends for each activity", () => {
    const rules = JSON.parse(
      readFileSync(
        join(
          ROOT,
          "workers/crates/weather-core/data/reference/suitability-rules.json",
        ),
        "utf8",
      ),
    ) as unknown;
    const advice: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === "string") {
        if (/ /.test(value) && !/text-|bg-/.test(value)) {
          advice.push(value.replace(/\{\{?\w+\}?\}/g, "12"));
        }
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(walk);
      }
    };
    walk(rules);
    expect(advice.length).toBeGreaterThan(50);
    expect(untranslated(advice)).toEqual([]);
  });
});
