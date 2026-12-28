"use client";

import Image from "next/image";
import Link from "next/link";
import { useChromeClaimed } from "@/components/layout/chrome-context";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { ForecastCredit } from "@/components/ui/forecast-credit";
import { APPLE_WEATHERKIT_MODEL } from "@/lib/forecast-sources";
import { navDestination, type NavDestinationId } from "@/lib/nav-destinations";
import {
  LanguageLinks,
  TranslationNote,
} from "@/components/i18n/LanguageLinks";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The page-level footer. The root layout owns the real one (`SiteFooter`, via
 * AppChrome) so there is one per app; while it is mounted this renders nothing.
 */
export function Footer() {
  return useChromeClaimed() ? null : <SiteFooter />;
}

export function SiteFooter() {
  const tr = useTranslate();
  const year = new Date().getFullYear();
  const shamwariEnabled = isFeatureEnabled("shamwari_chat");
  const appleWeatherEnabled = isFeatureEnabled("apple_weatherkit");

  const col = "flex flex-col gap-1";
  const heading =
    "mb-2 text-sm font-semibold uppercase tracking-widest text-text-tertiary";
  const link =
    "text-base text-text-secondary transition-colors hover:text-text-primary";

  // A footer link to a shared destination (lib/nav-destinations); the footer
  // reads its own short label where the page has one.
  const navLink = (id: NavDestinationId) => {
    const d = navDestination(id);
    return (
      <Link key={id} href={d.href} prefetch={false} className={link}>
        {tr(d.footerLabel ?? d.label)}
      </Link>
    );
  };

  return (
    <footer
      className="border-t border-text-tertiary/10 bg-surface-base pb-[var(--mobile-nav-clearance)] sm:pb-0"
      role="contentinfo"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:px-8">
        {/* ── Main columns ── */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4 sm:gap-y-12">
          {/* Brand */}
          <div className={`${col} col-span-2 sm:col-span-1`}>
            <Link
              href="/"
              className="flex items-center gap-2"
              aria-label={tr("mukoko weather home")}
            >
              <Image
                src="/logo-light.svg"
                alt="mukoko mark"
                width={28}
                height={28}
                className="h-7 w-7 dark:hidden"
              />
              <Image
                src="/logo-dark.svg"
                alt="mukoko mark"
                width={28}
                height={28}
                className="h-7 w-7 hidden dark:block"
              />
              <span className="font-heading font-bold text-text-primary">
                {tr("weather")}
              </span>
            </Link>
            <p className="text-base text-text-secondary leading-relaxed max-w-[220px]">
              {tr(
                "Weather intelligence for Africa and beyond. Weather as a public good.",
              )}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://twitter.com/mukokoafrica"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter"
                className="dik-dik text-text-tertiary hover:text-text-primary transition-colors"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.745l7.73-8.835L1.254 2.25H8.08l4.259 5.632zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://github.com/nyuchi/mukoko-weather"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="dik-dik text-text-tertiary hover:text-text-primary transition-colors"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
            </div>
          </div>

          {/* Weather */}
          <div className={col}>
            <p className={heading}>{tr("Weather")}</p>
            {navLink("explore")}
            {navLink("history")}
            {shamwariEnabled && navLink("shamwari")}
            {navLink("aviation")}
            {navLink("embed")}
            {navLink("developers")}
            {navLink("status")}
          </div>

          {/* Company */}
          <div className={col}>
            <p className={heading}>{tr("Company")}</p>
            {navLink("about")}
            {navLink("help")}
            {navLink("releases")}
            <a
              href="https://docs.nyuchi.com/mukoko-weather/user-guide/"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              {tr("Docs")}
            </a>
            {navLink("privacy")}
            {navLink("terms")}
            <a href="mailto:support@mukoko.com" className={link}>
              {tr("Contact")}
            </a>
            <a
              href="https://github.com/nyuchi/mukoko-weather/issues/new/choose"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              {tr("Report an issue")}
            </a>
          </div>

          {/* Ecosystem: alone in its row on a phone, so it uses both columns */}
          <div
            className={`${col} max-sm:col-span-2 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-8`}
          >
            <p className={`${heading} max-sm:col-span-2`}>{tr("Ecosystem")}</p>
            <a
              href="https://www.nyuchi.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Nyuchi Africa
            </a>
            <a
              href="https://www.bundu.org"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Bundu Foundation
            </a>
            <a
              href="https://standards.bundu.org"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              {tr("Bundu standards")}
            </a>
            <a
              href="https://mukoko.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Mukoko.com
            </a>
            <a
              href="https://news.mukoko.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Mukoko News
            </a>
            <a
              href="https://events.mukoko.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Mukoko Events
            </a>
            <a
              href="https://kweli.mukoko.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Kweli
            </a>
            <a
              href="https://lingo.mukoko.com"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              Mukoko Lingo
            </a>
            <a
              href="https://www.bushtrade.co.zw"
              target="_blank"
              rel="noopener noreferrer"
              className={link}
            >
              BushTrade
            </a>
          </div>
        </div>

        <LanguageLinks className="mt-10 text-base text-text-tertiary" />
        <TranslationNote className="dove mt-2 max-w-prose" />

        {/* ── Bottom bar ── */}
        <div className="mt-14 flex flex-col gap-4 border-t border-text-tertiary/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base text-text-tertiary">
            {tr(`© ${year} Mukoko Africa — a division of `)}
            <a
              href="https://www.nyuchi.com"
              target="_blank"
              rel="noopener noreferrer"
              className="dik-dik transition-colors hover:text-text-secondary"
            >
              Nyuchi Africa (PVT) Ltd
            </a>
            . <span className="italic">Ndiri nekuti tiri.</span>
          </p>
          {/* Model attribution (issue #246) — required by the CC BY 4.0
              licences of ECMWF open data, DWD and Open-Meteo. */}
          <p className="text-sm text-text-tertiary">
            {tr(
              "Weather data: ECMWF, NOAA, DWD, ECCC, Météo-France, UK Met Office, CMA, JMA via ",
            )}
            <a
              href="https://open-meteo.com"
              target="_blank"
              rel="noopener noreferrer"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              Open-Meteo.com
            </a>{" "}
            (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer license"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              CC BY 4.0
            </a>
            {tr("); insights enrichment by ")}
            <a
              href="https://www.tomorrow.io"
              target="_blank"
              rel="noopener noreferrer"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              Tomorrow.io
            </a>
            {tr("; when Open-Meteo is unavailable, forecast data from ")}
            <a
              href="https://www.met.no/en"
              target="_blank"
              rel="noopener noreferrer"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              MET Norway
            </a>{" "}
            (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer license"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              CC BY 4.0
            </a>
            {tr("), converted to our format; climate history: ")}
            <a
              href="https://power.larc.nasa.gov"
              target="_blank"
              rel="noopener noreferrer"
              className="dik-dik hover:text-text-secondary transition-colors"
            >
              NASA POWER
            </a>
            {tr(" (NASA LaRC POWER Project) and Open-Meteo ERA5")}
          </p>
          {/* Apple Weather's trademark and legal link: its data can be on any
              page once it is offered (the baseline notice is the strict form). */}
          {appleWeatherEnabled && (
            <ForecastCredit models={[APPLE_WEATHERKIT_MODEL]} use="baseline" />
          )}
        </div>
      </div>
    </footer>
  );
}
