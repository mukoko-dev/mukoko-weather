"use client";

import { createContext, useContext } from "react";

/**
 * Routes that take the whole viewport and carry their own controls: the
 * weather map (`/{slug}/map`) and the wall display (`/display`). The site
 * chrome stays away from them.
 */
const IMMERSIVE_PATHS: readonly RegExp[] = [/^\/[^/]+\/map$/, /^\/display$/];

export function isImmersivePath(pathname: string): boolean {
  return IMMERSIVE_PATHS.some((re) => re.test(pathname));
}

/**
 * Where the header has its name and nothing to press: the iframe views under
 * `/embed/` (the weather widget lives inside other people's pages) and the wall
 * display, a kiosk nobody taps. `/embed` itself (the page that explains the
 * widget) is an ordinary page.
 */
const NO_QUICK_ACTIONS_PATHS: readonly RegExp[] = [
  /^\/embed\/.+/,
  /^\/display$/,
];

/** Whether the header has its menu, sections and three buttons on this path. */
export function showsQuickActions(pathname: string): boolean {
  return !NO_QUICK_ACTIONS_PATHS.some((re) => re.test(pathname));
}

/** True while the root layout's persistent chrome is on screen. */
export const ChromeContext = createContext(false);

/** Whether the layout already renders the header and bottom nav. */
export function useChromeClaimed(): boolean {
  return useContext(ChromeContext);
}
