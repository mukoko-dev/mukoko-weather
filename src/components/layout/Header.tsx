"use client";

import { lazy, Suspense, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { MobileNav } from "@/components/layout/MobileNav";
import { NotificationsMount } from "@/components/layout/NotificationsMount";
import {
  showsQuickActions,
  useChromeClaimed,
} from "@/components/layout/chrome-context";
import { MziziHeader } from "@/components/ui/mzizi-header";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { ShareNote, useShare } from "@/components/weather/ShareControl";
import { useInAppLinks } from "@/hooks/use-in-app-links";
import { currentLocationSlug } from "@/lib/current-slug";
import {
  SEARCH_LABEL,
  headerSections,
  isDestinationActive,
  weatherMapHref,
} from "@/lib/header-nav";
import { Share2 } from "@/lib/icons";
import { profileHref, settingsHref } from "@/lib/identity-links";
import { LOCATIONS_HREF } from "@/lib/locations-href";
import { useSkyHero } from "@/lib/sky-hero";
import { useAppStore } from "@/lib/store";
import { useAlertBadge } from "@/lib/use-alerts";
import { isValidImageUrl, type PublicUser } from "@/lib/user-display";
import { useTranslate } from "@/components/i18n/LanguageProvider";

// Code-split: neither is in a page's first JavaScript.
const WeatherReportModal = lazy(() =>
  import("@/components/weather/reports/WeatherReportModal").then((m) => ({
    default: m.WeatherReportModal,
  })),
);
const SiteSidebar = lazy(() =>
  import("@/components/layout/SiteSidebar").then((m) => ({
    default: m.SiteSidebar,
  })),
);

/**
 * The page-level header. The root layout owns the real one (`SiteHeader`, via
 * `AppChrome`), so this renders nothing while that is mounted.
 */
export function Header() {
  return useChromeClaimed() ? null : <SiteHeader />;
}

/**
 * Mzizi's header, the same in every Mukoko app: the sidebar's button, the mark
 * and the name, this app's sections, then search, share and the profile. Over
 * the sky hero it is clear and takes the sky's own colour until the page is
 * scrolled (the `mzizi-header` rules in globals.css).
 */
export function SiteHeader() {
  const tr = useTranslate();
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const savedLocations = useAppStore((s) => s.savedLocations);
  const reportModalOpen = useAppStore((s) => s.reportModalOpen);
  const pathname = usePathname() ?? "";
  const place = useSkyHero()?.place ?? null;
  const share = useShare(place);
  const alerts = useAlertBadge();
  // AuthKit's `useAuth()` is hydrated via `<AuthKitProvider initialAuth={…}>`
  // in the root layout, so this renders with the right state on first paint.
  const user = useAuth().user as PublicUser | null;
  const picture = user?.profilePictureUrl;
  const onClick = useInAppLinks();
  // The widget inside other people's pages has the name and nothing to press.
  const full = showsQuickActions(pathname);
  const mapSlug = currentLocationSlug(pathname, selectedLocation);
  const mapHref = weatherMapHref(mapSlug);
  const sections = headerSections(mapHref).map((s) => ({
    ...s,
    label: tr(s.label),
  }));

  return (
    <>
      <SidebarProvider overlay className="contents">
        {/* "contents": the header stays sticky against the page, not this box. */}
        <div className="contents" onClick={onClick}>
          <MziziHeader
            appName="Mukoko Weather"
            brand="mukoko"
            navLabel={tr("Main navigation")}
            navItems={full ? sections : []}
            activeHref={
              sections.find((s) => isDestinationActive(pathname, s.href))
                ?.href ?? ""
            }
            sidebarTrigger={full ? "always" : "never"}
            themeToggle={false}
            icons={
              full
                ? {
                    search: {
                      href: LOCATIONS_HREF,
                      label: tr(SEARCH_LABEL),
                      active: pathname === LOCATIONS_HREF,
                    },
                    action: {
                      icon: Share2,
                      label: tr(share.label),
                      onClick: share.share,
                    },
                    profile: {
                      href: profileHref(),
                      active:
                        pathname === profileHref() ||
                        pathname === settingsHref(),
                      avatarUrl:
                        picture && isValidImageUrl(picture)
                          ? picture
                          : undefined,
                      unread: alerts,
                    },
                  }
                : undefined
            }
          />
          <Sidebar slug={mapSlug} />
        </div>
      </SidebarProvider>
      <ShareNote
        note={tr(share.note)}
        className="fixed right-4 top-[calc(63px+env(safe-area-inset-top,0px))] z-40 md:right-7 md:top-[calc(70px+env(safe-area-inset-top,0px))]"
      />
      <NotificationsMount />

      {/* Mobile navigation — the floating island (see MobileNav). */}
      <MobileNav
        pathname={pathname}
        savedLocations={savedLocations}
        selectedLocation={selectedLocation}
        mapHref={mapHref}
        hasMapLocation={Boolean(mapSlug)}
      />

      {reportModalOpen && (
        <Suspense>
          <WeatherReportModal />
        </Suspense>
      )}
    </>
  );
}

/** The sidebar's code is asked for the first time it is opened, then kept. */
function Sidebar({ slug }: { slug: string | null }) {
  const { openMobile } = useSidebar();
  const [wanted, setWanted] = useState(false);
  if (openMobile && !wanted) setWanted(true);
  return wanted ? (
    <Suspense>
      <SiteSidebar slug={slug} />
    </Suspense>
  ) : null;
}
