/**
 * Saves the reader's language on this device and shows the page in it
 * (issue #694). A whole page load, not a redraw: the server writes most of the
 * text, and the pages the service worker keeps are in the old language.
 */
import type { Locale } from "./i18n";
import {
  LANGUAGE_COOKIE,
  LANGUAGE_COOKIE_MAX_AGE_S,
  LANGUAGE_PARAM,
} from "./language";
import { PAGES_CACHE_PREFIX } from "./sw-navigation";

async function dropStoredPages(): Promise<void> {
  try {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith(PAGES_CACHE_PREFIX))
        .map((name) => caches.delete(name)),
    );
  } catch {
    // No Cache Storage (an old browser, a private window): nothing is stored.
  }
}

export async function setLanguage(language: Locale): Promise<void> {
  document.cookie = `${LANGUAGE_COOKIE}=${language}; path=/; max-age=${LANGUAGE_COOKIE_MAX_AGE_S}; samesite=lax`;
  await dropStoredPages();
  // A `?lang=` still in the address would win over the choice just made.
  const url = new URL(window.location.href);
  url.searchParams.delete(LANGUAGE_PARAM);
  window.history.replaceState(null, "", url);
  window.location.reload();
}
