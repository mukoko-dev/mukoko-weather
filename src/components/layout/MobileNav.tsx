"use client";

import Link from "next/link";
import { Map as MapIcon } from "@/lib/icons";
import { ProfileSlot } from "@/components/layout/ProfileSlot";
import { PlaceLane } from "@/components/layout/PlaceLane";
import {
  MziziBottomNav,
  type BottomNavItem,
} from "@/components/ui/mzizi-bottom-nav";
import { NavigationIcon } from "@/lib/weather-icons";
import { MziziHarness } from "@/lib/harness";
import { MY_LOCATION_HREF } from "@/lib/location-pager";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface MobileNavProps {
  pathname: string;
  savedLocations: readonly string[];
  selectedLocation: string;
  /** Map route for the location on screen, or Explore when there is none. */
  mapHref: string;
  /** False when no real location is on screen yet. */
  hasMapLocation: boolean;
}

/**
 * The one pinned phone destination: Map at the start edge. My Location is the
 * lane's first chip and the profile is the lane's last slot; neither is an item.
 */
export function mobileNavItems(
  mapHref: string,
  hasMapLocation: boolean,
): { leading: BottomNavItem[] } {
  return {
    leading: [
      {
        id: "map",
        label: "Map",
        href: mapHref,
        icon: MapIcon,
        // The icon alone, no text (owner, 2026-11-23); the name is the aria-label.
        iconOnly: true,
        ariaLabel: hasMapLocation
          ? "Weather map"
          : "Choose a location for the weather map",
      },
    ],
  };
}

/**
 * What the lane shows if it ever throws: a plain My Location link, so the
 * bar can always get back to the current-location page.
 */
function LaneFallback() {
  const tr = useTranslate();
  return (
    <Link
      href={MY_LOCATION_HREF}
      prefetch={false}
      aria-label={tr("My Location")}
      className="lark press-scale min-w-[var(--touch-target-min)]"
    >
      <NavigationIcon size={18} />
    </Link>
  );
}

/**
 * Phone navigation: ONE floating bar (option B, owner 2026-11-02). The Mzizi
 * registry bottom nav (`MziziBottomNav`, vendored in
 * src/components/ui/mzizi-bottom-nav.tsx) with Map pinned at the start and the
 * lane filling the rest. The lane is the places lane (PlaceLane): My Location
 * first and pinned (the second control from the left, owner 2026-11-11), then
 * one chip per saved place, scrolling sideways; each chip is a real link (45px
 * target, the place's name as its label, `aria-current` on the current one,
 * `location_changed` method "saved" on tap) that switches place in place.
 * The lane ends with the PROFILE, at the far right: a link to the page that holds
 * everything of the person's own, as in every Mukoko app. The search and the
 * list of places are the header's. Swiping left/right on the dashboard
 * (useLocationSwipe) moves between the same places, My Location first. There is
 * no second pill above the bar.
 *
 * Page content leaves `--mobile-nav-clearance` at the bottom so nothing sits
 * under the bar; that token is the bar (4.5rem) plus the lift, the safe area
 * and a breath.
 */
export function MobileNav({
  savedLocations,
  selectedLocation,
  pathname,
  mapHref,
  hasMapLocation,
}: MobileNavProps) {
  const tr = useTranslate();
  const leading = mobileNavItems(mapHref, hasMapLocation).leading.map(
    (item) => ({
      ...item,
      label: tr(item.label),
      ariaLabel: tr(item.ariaLabel),
    }),
  );
  return (
    <MziziBottomNav
      label={tr("Mobile navigation")}
      className="sm:hidden"
      // No pinned item is ever "current": the lane marks its own chip, and the
      // Map item must not light up on Explore, where it points at /explore.
      activeId="none"
      leading={leading}
      lane={
        <div className="flex h-full min-w-0 flex-1 items-center justify-center gap-[var(--float-gap)]">
          {/* The lane is the only part with real logic; if it ever throws, the
              bar keeps Map, the profile and a plain My Location link. */}
          <MziziHarness
            name="place-lane"
            className="flex h-full min-w-0 flex-1 items-center"
            fallback={<LaneFallback />}
          >
            <PlaceLane
              pathname={pathname}
              savedLocations={savedLocations}
              selectedLocation={selectedLocation}
            />
          </MziziHarness>
          <ProfileSlot pathname={pathname} />
        </div>
      }
    />
  );
}
