/**
 * The languages this app can be read in, and how one is chosen (issue #694).
 * Pure: no React and no request, so the edge proxy, the server and the browser
 * share one rule.
 *
 * `FLAGS.multi_language` turns the choice on. While it is off every reader gets
 * English, whatever their browser asks for.
 */
import type { Locale } from "./i18n";

export interface Language {
  code: Locale;
  /** BCP 47 tag for the page's `lang`, which also picks the right glyphs. */
  tag: string;
  /** The language's own name for itself: it is never translated. */
  name: string;
}

export const LANGUAGES: readonly Language[] = [
  { code: "en", tag: "en", name: "English" },
  { code: "zh", tag: "zh-Hans", name: "简体中文" },
  { code: "sn", tag: "sn", name: "chiShona" },
  { code: "nd", tag: "nd", name: "isiNdebele" },
];

/**
 * The languages a reader can pick. One is added here only when its catalog
 * covers the whole app (`src/messages/catalogs.test.ts` holds it to that).
 */
export const OFFERED_LANGUAGES: readonly Locale[] = ["en", "zh"];

/** The reader's choice, kept on this device for a year. Not personal data. */
export const LANGUAGE_COOKIE = "mukoko-lang";
export const LANGUAGE_COOKIE_MAX_AGE_S = 365 * 24 * 60 * 60;
/** `?lang=zh` opens any page in that language, so a link can be shared. */
export const LANGUAGE_PARAM = "lang";
/** Request header the edge proxy sets from `?lang=`, for that same request. */
export const LANGUAGE_HEADER = "x-mukoko-lang";

/** The offered language a tag stands for: `zh-CN`, `zh-Hans` and `ZH` are `zh`. */
export function asLanguage(tag: string | null | undefined): Locale | null {
  const base = tag?.trim().toLowerCase().split(/[-_]/)[0];
  return OFFERED_LANGUAGES.find((code) => code === base) ?? null;
}

/**
 * The first language in an `Accept-Language` header that the app offers. The
 * order is the reader's own, so someone who lists English before Chinese keeps
 * English.
 */
export function languageFromHeader(header: string | null): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.split(";");
      const q = params
        .map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1])
        .find(Boolean);
      return { tag, q: q === undefined ? 1 : Number(q), index };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { tag } of ranked) {
    const language = asLanguage(tag);
    if (language) return language;
  }
  return null;
}

/** What to render: the link's language, then the saved one, then the browser's. */
export function chooseLanguage(asked: {
  enabled: boolean;
  link?: string | null;
  saved?: string | null;
  accept?: string | null;
}): Locale {
  if (!asked.enabled) return "en";
  return (
    asLanguage(asked.link) ??
    asLanguage(asked.saved) ??
    languageFromHeader(asked.accept ?? null) ??
    "en"
  );
}

export function languageTag(code: Locale): string {
  return LANGUAGES.find((language) => language.code === code)?.tag ?? "en";
}
