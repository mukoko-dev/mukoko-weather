"use client";

import Link from "next/link";
import { ShareControl } from "@/components/weather/ShareControl";
import { SEARCH_LABEL } from "@/lib/header-nav";
import { Search, User } from "@/lib/icons";
import { profileHref } from "@/lib/identity-links";
import { LOCATIONS_HREF } from "@/lib/locations-href";
import { useSkyHero } from "@/lib/sky-hero";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export const QUICK_ACTIONS_LABEL = "Quick actions";

/**
 * The header's three buttons (search, share, profile, in that order) for the
 * weather map, which takes the whole screen and has no header. Every other
 * page has them in Mzizi's header (SiteHeader).
 */
export function QuickActions() {
  const tr = useTranslate();
  const place = useSkyHero()?.place ?? null;
  return (
    <div
      role="toolbar"
      aria-label={tr(QUICK_ACTIONS_LABEL)}
      data-quick-actions
      className="hadeda"
    >
      <Link
        href={LOCATIONS_HREF}
        prefetch={false}
        aria-label={tr(SEARCH_LABEL)}
        title={tr(SEARCH_LABEL)}
        className="bee"
      >
        <Search size={21} />
      </Link>
      <ShareControl place={place} />
      <Link
        href={profileHref()}
        prefetch={false}
        aria-label={tr("Profile")}
        title={tr("Profile")}
        className="bee"
      >
        <User size={21} />
      </Link>
    </div>
  );
}
