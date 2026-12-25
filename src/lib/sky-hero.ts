"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Which place the sky hero on screen shows, for the header's Share ("Share
 * weather for Harare" there, "Share this page" everywhere else). The header
 * lives in the layout and the hero in a page, so a tiny external store carries
 * it; nothing here reads the DOM.
 */

/** The place the hero shows: what Share names and links to. */
export interface SkyHeroPlace {
  name: string;
  /** Absent when the place has no canonical URL: Share then links this page. */
  slug?: string;
}

export interface SkyHero {
  /** Null for the loading skeleton, which has a hero's box but no place yet. */
  place: SkyHeroPlace | null;
}

let current: SkyHero | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

/**
 * Put a hero on the store. Returns the cleanup, which removes it only if it is
 * still the registered one (a newer hero that mounted first is never undone by
 * an older one unmounting late).
 */
export function registerSkyHero(place: SkyHeroPlace | null): () => void {
  const entry: SkyHero = { place };
  current = entry;
  emit();
  return () => {
    if (current !== entry) return;
    current = null;
    emit();
  };
}

/** Call `listener` whenever the registered hero changes. Returns the cleanup. */
export function subscribeSkyHero(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The registered hero right now, or null when the page has none. */
export function getSkyHero(): SkyHero | null {
  return current;
}

/** The registered hero, or null when the page has none. Null on the server. */
export function useSkyHero(): SkyHero | null {
  return useSyncExternalStore(subscribeSkyHero, getSkyHero, () => null);
}

/**
 * Say which place the page's sky hero shows while the calling component is
 * mounted. The loading skeleton says there is none yet.
 */
export function useRegisterSkyHero(place: SkyHeroPlace | null): void {
  const name = place?.name;
  const slug = place?.slug;
  useEffect(
    () => registerSkyHero(name === undefined ? null : { name, slug }),
    [name, slug],
  );
}
