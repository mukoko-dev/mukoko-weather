/**
 * Loads a language's catalog. English has none. A catalog is its own chunk, so
 * only its readers download it; the server holds it in memory after the first
 * request that needs it.
 */
import type { Locale } from "@/lib/i18n";
import type { Messages } from "@/lib/translate";

const LOADERS: Partial<Record<Locale, () => Promise<Messages>>> = {
  zh: () => import("./zh.json").then((m) => m.default as Messages),
  sn: () => import("./sn.json").then((m) => m.default as Messages),
  nd: () => import("./nd.json").then((m) => m.default as Messages),
};

const NONE: Messages = {};

/**
 * Shared through `globalThis` because Next builds the server's two layers
 * (server components, and the HTML of client components) as separate copies of
 * this module: what the root layout loads must be there, without a wait, when
 * the client components render.
 */
const store = globalThis as typeof globalThis & {
  __weatherMessages?: Partial<Record<Locale, Messages>>;
};
const loaded = (store.__weatherMessages ??= {});
const loading: Partial<Record<Locale, Promise<Messages>>> = {};

/** The catalog if it is already in memory. */
export function messagesNow(locale: Locale): Messages | null {
  return LOADERS[locale] ? (loaded[locale] ?? null) : NONE;
}

/** The catalog; the same promise for every caller, as React's `use` needs. */
export function loadMessages(locale: Locale): Promise<Messages> {
  return (loading[locale] ??= (
    LOADERS[locale]?.() ?? Promise.resolve(NONE)
  ).then(
    (messages) => (loaded[locale] = messages),
    (error: unknown) => {
      // A failed download must not be remembered, or a retry could never work.
      delete loading[locale];
      throw error;
    },
  ));
}
