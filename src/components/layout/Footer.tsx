"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useChromeClaimed } from "@/components/layout/chrome-context";
import {
  LanguageLinks,
  TranslationNote,
} from "@/components/i18n/LanguageLinks";
import { useTranslate } from "@/components/i18n/LanguageProvider";
import { ThemeToggle } from "@/components/theme-toggle";
import { ForecastCredit } from "@/components/ui/forecast-credit";
import {
  FOOTER_LABELS,
  MziziFooter,
  type FooterLink,
} from "@/components/ui/mzizi-footer";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { APPLE_WEATHERKIT_MODEL } from "@/lib/forecast-sources";
import { navDestination, type NavDestinationId } from "@/lib/nav-destinations";

const REPOSITORY = "https://github.com/mukoko-dev/mukoko-weather";

const CREDIT_LINK =
  "dik-dik underline decoration-border underline-offset-4 transition-colors hover:text-foreground";

/**
 * The page-level footer. The root layout owns the real one (`SiteFooter`, via
 * AppChrome) so there is one per app; while it is mounted this renders nothing.
 */
export function Footer() {
  return useChromeClaimed() ? null : <SiteFooter />;
}

/** The footer is on every page, so its links wait for a press to load anything. */
function QuietLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} prefetch={false} />;
}

/**
 * Mzizi's footer, the same in every Mukoko app. What is Weather's own: its
 * links, its languages and the credits its forecasts owe.
 */
export function SiteFooter() {
  const tr = useTranslate();

  // A footer link to a shared destination (lib/nav-destinations); the footer
  // reads its own short label where the page has one.
  const to = (id: NavDestinationId): FooterLink => {
    const d = navDestination(id);
    return { label: tr(d.footerLabel ?? d.label), href: d.href };
  };

  return (
    <MziziFooter
      appName="Mukoko Weather"
      currentApp="weather"
      tagline={tr(
        "Weather intelligence for Africa and beyond. Weather as a public good.",
      )}
      linkAs={QuietLink}
      className="pb-[var(--mobile-nav-clearance)] sm:pb-0"
      labels={{
        apps: tr("Mukoko apps"),
        here: tr("You are here"),
        ecosystem: tr("Ecosystem"),
        openMukoko: tr("Open the Mukoko app"),
        standards: tr("Bundu standards"),
        newTab: tr("opens in a new tab"),
        keyboard: tr(FOOTER_LABELS.keyboard),
        legal: tr(FOOTER_LABELS.legal),
      }}
      sections={[
        {
          title: tr("Weather"),
          links: [
            to("explore"),
            to("history"),
            ...(isFeatureEnabled("shamwari_chat") ? [to("shamwari")] : []),
            to("aviation"),
            to("embed"),
            to("developers"),
            to("status"),
          ],
        },
        {
          title: tr("Account"),
          links: [
            { label: tr("Profile"), href: "/profile" },
            { label: tr("Settings"), href: "/settings" },
            to("saved"),
          ],
        },
        {
          title: tr("Company"),
          links: [
            to("about"),
            to("help"),
            to("releases"),
            {
              label: tr("Docs"),
              href: "https://docs.nyuchi.com/mukoko-weather/user-guide/",
              external: true,
            },
            to("privacy"),
            to("terms"),
            { label: tr("Contact"), href: "mailto:support@mukoko.com" },
            {
              label: tr("Report an issue"),
              href: `${REPOSITORY}/issues/new/choose`,
              external: true,
            },
          ],
        },
      ]}
      languages={<LanguageLinks />}
      controls={<ThemeToggle />}
      notice={<TranslationNote className="dove" />}
      credits={<Credits />}
    />
  );
}

/**
 * Model attribution (issue #246): required by the CC BY 4.0 licences of ECMWF
 * open data, DWD and Open-Meteo.
 */
function Credits() {
  const tr = useTranslate();
  return (
    <>
      <p>
        {tr(
          "Weather data: ECMWF, NOAA, DWD, ECCC, Météo-France, UK Met Office, CMA, JMA via ",
        )}
        <a
          href="https://open-meteo.com"
          target="_blank"
          rel="noopener noreferrer"
          className={CREDIT_LINK}
        >
          Open-Meteo.com
        </a>{" "}
        (
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer license"
          className={CREDIT_LINK}
        >
          CC BY 4.0
        </a>
        {tr("); insights enrichment by ")}
        <a
          href="https://www.tomorrow.io"
          target="_blank"
          rel="noopener noreferrer"
          className={CREDIT_LINK}
        >
          Tomorrow.io
        </a>
        {tr("; when Open-Meteo is unavailable, forecast data from ")}
        <a
          href="https://www.met.no/en"
          target="_blank"
          rel="noopener noreferrer"
          className={CREDIT_LINK}
        >
          MET Norway
        </a>{" "}
        (
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer license"
          className={CREDIT_LINK}
        >
          CC BY 4.0
        </a>
        {tr("), converted to our format; climate history: ")}
        <a
          href="https://power.larc.nasa.gov"
          target="_blank"
          rel="noopener noreferrer"
          className={CREDIT_LINK}
        >
          NASA POWER
        </a>
        {tr(" (NASA LaRC POWER Project) and Open-Meteo ERA5")}
      </p>
      {/* Apple Weather's trademark and legal link: its data can be on any
          page once it is offered (the baseline notice is the strict form). */}
      {isFeatureEnabled("apple_weatherkit") && (
        <ForecastCredit models={[APPLE_WEATHERKIT_MODEL]} use="baseline" />
      )}
    </>
  );
}
