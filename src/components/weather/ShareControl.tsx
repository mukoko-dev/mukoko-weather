"use client";

import { useEffect, useState } from "react";
import { Share2 } from "@/lib/icons";
import { trackEvent, type AnalyticsEvents } from "@/lib/analytics";
import type { SkyHeroPlace } from "@/lib/sky-hero";
import { useTranslate } from "@/components/i18n/LanguageProvider";

const BASE_URL = "https://weather.mukoko.com";
const SITE_TITLE = "mukoko weather";

/** The name of the control, and its tooltip, on any page that is not a place. */
export const SHARE_PAGE_LABEL = "Share this page";

/** The control's accessible name: the place when a place is on screen. */
export function shareLabel(place: SkyHeroPlace | null | undefined): string {
  return place ? `Share weather for ${place.name}` : SHARE_PAGE_LABEL;
}

/** What the browser's share sheet is given. */
export interface ShareDetails {
  title: string;
  text?: string;
  url: string;
}

/**
 * An address with no query string and no fragment, so a shared link can never
 * carry state with it (a search, a token a redirect left in the bar, an
 * anchor). No page that shows the group reads its query or fragment (only the
 * wall display and the embed's widget do, and they have no group), so nothing
 * a visitor sees is lost. An address that will not parse is returned as it
 * was.
 */
export function pageAddress(href: string): string {
  try {
    const url = new URL(href);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return href;
  }
}

/**
 * What is shared. A place shares its own address
 * (`https://weather.mukoko.com/{slug}`, which is the same for the person who
 * receives it wherever they are; the home page's `/` is not) with the place's
 * title and a sentence. Any other page shares the address it is on, without
 * its query string or fragment, and its title: the document's, as the browser
 * shows it in a tab.
 */
export function buildShareData(
  place: SkyHeroPlace | null | undefined,
  page: { href: string; title: string },
): ShareDetails {
  const address = pageAddress(page.href);
  if (place) {
    return {
      title: `${place.name} Weather`,
      text: `Check the weather in ${place.name} on mukoko weather`,
      url: place.slug ? `${BASE_URL}/${place.slug}` : address,
    };
  }
  return { title: page.title || SITE_TITLE, url: address };
}

/**
 * What was shared, as the event names it: the place's forecast page, the
 * place's page, or any other page of the app. By path, never by place.
 */
export function shareSurface(
  place: SkyHeroPlace | null | undefined,
  pathname: string,
): AnalyticsEvents["share"]["surface"] {
  if (!place) return "app";
  return /\/forecast\/?$/.test(pathname) ? "forecast" : "place";
}

interface Props {
  /** The place on screen, if any. Without one the control shares the page. */
  place?: SkyHeroPlace | null;
}

/**
 * Sharing what is on screen: the Web Share sheet where the browser has one,
 * else the link is copied and `note` says so for two seconds (`ShareNote`).
 */
export function useShare(place: SkyHeroPlace | null | undefined) {
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(""), 2000);
    return () => clearTimeout(t);
  }, [note]);

  function share() {
    trackEvent("share", {
      surface: shareSurface(place, window.location.pathname),
    });
    const shareData = buildShareData(place, {
      href: window.location.href,
      title: document.title,
    });
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share(shareData).catch(() => undefined);
    } else if (!navigator.clipboard) {
      // Insecure origins have no clipboard: say so rather than throw.
      setNote("Copy failed");
    } else {
      navigator.clipboard
        .writeText(shareData.url)
        .then(() => setNote("Link copied"))
        .catch(() => setNote("Copy failed"));
    }
  }

  return { label: shareLabel(place), share, note };
}

/**
 * What came of a share. A polite status region, empty and for screen readers
 * only until there is something to say, on its own card surface so it reads
 * over the sky and over the cards.
 */
export function ShareNote({
  note,
  className,
}: {
  note: string;
  /** Where it hangs while it says something. */
  className: string;
}) {
  const tr = useTranslate();
  return (
    <span
      role="status"
      className={
        note
          ? `serval ${className} mt-3 whitespace-nowrap px-3 py-1.5 text-[length:var(--text-body-sm)] leading-[var(--text-body-sm-leading)] font-semibold text-text-primary`
          : "sr-only"
      }
    >
      {tr(note)}
    </span>
  );
}

/** Share as a button of its own, for the map's Quick actions. */
export function ShareControl({ place }: Props) {
  const tr = useTranslate();
  const { label, share, note } = useShare(place);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={share}
        aria-label={tr(label)}
        title={tr(label)}
        data-share-trigger
        className="bee"
      >
        <Share2 size={21} />
      </button>
      <ShareNote note={tr(note)} className="absolute top-full right-0" />
    </div>
  );
}
