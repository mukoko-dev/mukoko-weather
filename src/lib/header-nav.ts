/**
 * What the site header offers, as data, so the header and the phone bar can
 * never drift apart: the text-nav destinations, the
 * weather-map link and the notifications copy live here once.
 *
 * Pure (no React, no store): the header passes in the pathname,
 * the current place slug and the feature-flag lookup.
 */

import type { FLAGS } from "@/lib/feature-flags";
import { LOCATIONS_HREF } from "@/lib/locations-href";
import { navDestination, type NavDestinationId } from "@/lib/nav-destinations";

export interface HeaderDestination {
  href: string;
  label: string;
  /** Shown only while this feature flag is on (Shamwari is paused). */
  flag?: keyof typeof FLAGS;
}

/**
 * A header entry for a destination in `lib/nav-destinations` (the one list of
 * routes, labels and hrefs the header, footer, profile and `/locations` menu
 * all read): only the order and the flag are decided here.
 */
function headerDestination(
  id: NavDestinationId,
  flag?: keyof typeof FLAGS,
): HeaderDestination {
  const { href, label } = navDestination(id);
  return flag ? { href, label, flag } : { href, label };
}

/** The header's text-nav destinations, in display order. */
export const HEADER_DESTINATIONS: readonly HeaderDestination[] = [
  headerDestination("explore"),
  headerDestination("shamwari", "shamwari_chat"),
  headerDestination("history"),
  headerDestination("aviation"),
];

/** The destinations visible right now (flagged ones only while enabled). */
export function visibleHeaderDestinations(
  isEnabled: (flag: keyof typeof FLAGS) => boolean,
): HeaderDestination[] {
  return HEADER_DESTINATIONS.filter((d) => !d.flag || isEnabled(d.flag));
}

/** Whether `pathname` is on (or under, for Explore) a destination. */
export function isDestinationActive(pathname: string, href: string): boolean {
  if (href === "/explore") {
    return pathname === "/explore" || pathname.startsWith("/explore/");
  }
  return pathname === href;
}

/**
 * The weather map for the place on screen; with no real place yet, Explore so
 * the visitor can pick one rather than being sent to a guessed city.
 */
export function weatherMapHref(slug: string | null): string {
  return slug ? `/${slug}/map` : "/explore";
}

/** The name of the notifications centre, on the profile's row and on itself. */
export const NOTIFICATIONS_LABEL = "Notifications";

/** The header's search: the Locations page, which searches every place. */
export const SEARCH_LABEL = "Search places";

/**
 * The sections in the middle of the header, from the `md` breakpoint: what the
 * bottom bar holds on a phone, then Explore. Everything else is in the sidebar.
 */
export function headerSections(
  mapHref: string,
): { label: string; href: string }[] {
  const explore = navDestination("explore").href;
  return [
    // With no place yet the map's own link is Explore, which is here already.
    ...(mapHref === explore ? [] : [{ label: "Map", href: mapHref }]),
    { label: "Places", href: LOCATIONS_HREF },
    { label: "Explore", href: explore },
  ];
}
