// Vendored from the Mzizi registry (`mzizi-footer`, after 4.71.0:
// mzizi-dev/mzizi-registry@5a42ba92e) and only reformatted: change it there, not here.
import * as React from "react";

import { BrandMark, type BrandName } from "@/components/ui/app-brand-mark";
import {
  BookOpenIcon,
  CalendarIcon,
  CloudSunIcon,
  NewspaperIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  ExternalLink,
  Users,
  type LucideIcon,
} from "@/lib/icons";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════════════════
   MZIZI FOOTER — N7 shell: the foot of every Mukoko app

   The same footer in every app, top to bottom:

   - the apps, side by side: one press moves to another app, and the
     one a person is in is marked. Phones included, with no script;
   - the app's mark and name, one line about it, and Mukoko's accounts;
   - the app's own links, in columns, and the Ecosystem column, which
     is the same everywhere;
   - the languages and the theme button, where the app has them;
   - keyboard help (the Bundu floor), the credits an app owes for its
     data, and the company line.

   An app brings its name, its line, its links and its credits. The
   order, the sizes and the shared links are this file's, so a link
   that changes is changed here once.

   Every text is a prop (`labels`), so the footer reads in any
   language. No "use client" and no state: it draws on the server.
   The design is Mukoko Weather's (owner, 2026-12-28).
   ═══════════════════════════════════════════════════════════════ */

/*
 * The one list of Bundu apps, read by this footer, by `app-switcher` and by `AppList` on the profile
 * page, so that an app is named, coloured and linked the same everywhere. It lives here, and not in
 * the switcher, because the switcher is a client component and a server component has to read the
 * list too.
 *
 * An app goes in when people can use it, never before: nobody should tap through to something that
 * is not there. Mzizi is not in it: this list is for the people who use the apps, and Mzizi is not
 * an app.
 */

/** A Bundu app a person can move to. */
export interface BunduApp {
  id: string;
  /** The product's name, as it is written. */
  name: string;
  href: string;
  icon: LucideIcon;
  /** The palette tone behind its icon: the brand's own mineral. */
  tone: "cobalt" | "tanzanite" | "malachite" | "terracotta" | "baobab";
  /** "invited" for an app people join only when they are asked in. */
  audience: "everyone" | "invited";
}

export const BUNDU_APPS: readonly BunduApp[] = [
  {
    id: "news",
    name: "Mukoko News",
    href: "https://news.mukoko.com",
    icon: NewspaperIcon,
    tone: "tanzanite",
    audience: "everyone",
  },
  {
    id: "weather",
    name: "Mukoko Weather",
    href: "https://weather.mukoko.com",
    icon: CloudSunIcon,
    tone: "cobalt",
    audience: "everyone",
  },
  {
    id: "events",
    name: "Mukoko Events",
    href: "https://events.mukoko.com",
    icon: CalendarIcon,
    tone: "malachite",
    audience: "everyone",
  },
  {
    id: "kweli",
    name: "Mukoko Kweli",
    href: "https://kweli.mukoko.com",
    icon: ShieldCheckIcon,
    tone: "malachite",
    audience: "everyone",
  },
  {
    id: "lingo",
    name: "Mukoko Lingo",
    href: "https://lingo.mukoko.com",
    icon: BookOpenIcon,
    tone: "cobalt",
    audience: "everyone",
  },
  {
    id: "bushtrade",
    name: "BushTrade",
    href: "https://www.bushtrade.co.zw",
    icon: ShoppingBagIcon,
    tone: "terracotta",
    audience: "everyone",
  },
  {
    id: "bundu-family",
    name: "Bundu Family",
    href: "https://home.bundu.family",
    icon: Users,
    tone: "baobab",
    audience: "invited",
  },
];

/** The apps to show: everyone's, and the invited ones this person belongs to. */
export function bunduAppsFor(memberOf: readonly string[] = []): BunduApp[] {
  return BUNDU_APPS.filter(
    (app) => app.audience === "everyone" || memberOf.includes(app.id),
  );
}

export interface FooterLink {
  label: string;
  href: string;
  /** Another site: opens in a new tab, and says so. */
  external?: boolean;
  /** Anything else for the link itself, such as an analytics attribute. */
  attributes?: Record<`data-${string}`, string>;
}

export interface FooterSection {
  title: string;
  links: readonly FooterLink[];
  /** More rows after the links: a button in an <li>, with `FOOTER_LINK` as its class and no inset of its own. */
  children?: React.ReactNode;
}

export interface FooterLabels {
  /** Heads the row of apps. */
  apps: string;
  /** Under the app a person is in. */
  here: string;
  ecosystem: string;
  openMukoko: string;
  standards: string;
  /** Read out after a link to another site. */
  newTab: string;
  /** `{tab}`, `{shiftTab}` and `{enter}` become keys, and so does `{search}`, for an app with a search shortcut. */
  keyboard: string;
  /** `{year}`, `{app}` and `{mukoko}` are filled in; `{mukoko}` is the link to mukoko.com. */
  legal: string;
}

export const FOOTER_LABELS: FooterLabels = {
  apps: "Mukoko apps",
  here: "You are here",
  ecosystem: "Ecosystem",
  openMukoko: "Open the Mukoko app",
  standards: "Bundu standards",
  newTab: "opens in a new tab",
  keyboard:
    "Every page works with a keyboard alone: {tab} moves forward, {shiftTab} moves back and {enter} follows a link.",
  legal:
    "© {year} Nyuchi Africa (Private) Limited, company number 98066A0242026. {app} is part of {mukoko}.",
};

const MUKOKO = "https://www.mukoko.com";

/** Mukoko and the organisations round it: the same links under every app. */
const ecosystemLinks = (labels: FooterLabels): FooterLink[] => [
  { label: "Mukoko.com", href: MUKOKO, external: true },
  { label: labels.openMukoko, href: "https://app.mukoko.com", external: true },
  { label: "Nyuchi Africa", href: "https://www.nyuchi.com", external: true },
  { label: "Bundu Foundation", href: "https://www.bundu.org", external: true },
  {
    label: labels.standards,
    href: "https://standards.bundu.org",
    external: true,
  },
];

/** Mukoko's accounts. The two marks are their owners' and are drawn as they are. */
const ACCOUNTS = [
  {
    label: "Mukoko, X",
    href: "https://x.com/mukokoafrica",
    path: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.745l7.73-8.835L1.254 2.25H8.08l4.259 5.632zm-1.161 17.52h1.833L7.084 4.126H5.117z",
  },
  {
    label: "Mukoko, GitHub",
    href: "https://github.com/mukoko-dev",
    path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  },
] as const;

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/* Sizes and gaps are written out, not taken from a theme's own steps: the apps are not all on the
   same release of the tokens, and this part has to measure the same in each of them. */
/** Mzizi's body size, 17px. */
const TEXT = "text-[1.0625rem] leading-[1.5]";

/** The small print: 14px. */
const SMALL = "text-[0.875rem] leading-[1.5]";

/** A row in a column: 45px tall to a finger, closer together for a mouse. */
export const FOOTER_LINK = cn(
  "inline-flex min-h-[45px] cursor-pointer items-center gap-[7px] rounded-[var(--radius-sm)] text-left text-muted-foreground transition-colors hover:text-foreground md:pointer-fine:min-h-[31px]",
  TEXT,
  FOCUS,
);

/** A link inside a sentence is underlined, so that it never depends on colour alone. */
const INLINE_LINK = cn(
  "rounded-[var(--radius-sm)] underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground",
  FOCUS,
);

const HEADING =
  "font-sans text-[0.875rem] leading-[1.5] font-semibold tracking-widest text-muted-foreground uppercase";

/** Whole class names, so that Tailwind finds them. */
const TONES: Record<BunduApp["tone"], string> = {
  cobalt: "text-(--color-cobalt)",
  tanzanite: "text-(--color-tanzanite)",
  malachite: "text-(--color-malachite)",
  terracotta: "text-(--color-terracotta)",
  baobab: "text-(--color-baobab)",
};

/** `{name}` in a text becomes what `parts` holds for it. */
function fill(text: string, parts: Record<string, React.ReactNode>) {
  return text
    .split(/\{(\w+)\}/)
    .map((part, i) => (
      <React.Fragment key={i}>{i % 2 ? parts[part] : part}</React.Fragment>
    ));
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-[var(--radius-sm)] border border-border px-[7px] font-sans text-foreground">
      {children}
    </kbd>
  );
}

export interface FooterLanguage {
  /** BCP 47, for `lang` and `hreflang`. */
  code: string;
  /** The language's own name for itself. */
  name: string;
  href: string;
  current?: boolean;
}

/**
 * The languages, each under its own name: a reader who lands in one they do not read finds theirs.
 * Plain links, so they work before any script and a search engine can follow them.
 */
export function MziziFooterLanguages({
  label = "Language",
  languages,
  onClick,
}: {
  label?: string;
  languages: readonly FooterLanguage[];
  onClick?: React.MouseEventHandler<HTMLElement>;
}) {
  return (
    <nav
      aria-label={label}
      data-slot="mzizi-footer-languages"
      onClick={onClick}
    >
      <ul className="flex flex-wrap gap-x-[21px] gap-y-[7px]">
        {languages.map((language) => (
          <li key={language.code}>
            <a
              href={language.href}
              lang={language.code}
              hrefLang={language.code}
              aria-current={language.current ? "true" : undefined}
              className={cn(
                FOOTER_LINK,
                "aria-[current]:font-semibold aria-[current]:text-foreground",
              )}
            >
              {language.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export interface MziziFooterProps {
  /** The app's name, as it is written: "Mukoko Weather". */
  appName: string;
  /** Its id in `BUNDU_APPS`: marked in the row of apps, and not a link. */
  currentApp?: string;
  /** One line about the app. */
  tagline?: string;
  /** Whose mark is drawn: Mukoko's apps pass "mukoko", and one with a mark of its own passes that. */
  brand?: BrandName;
  homeHref?: string;
  /** The app's own columns. Three fit beside the name and Ecosystem on a desktop. */
  sections?: readonly FooterSection[];
  /** The apps to list. Everyone's when left out; pass `bunduAppsFor(...)` to add a person's own. */
  apps?: readonly BunduApp[];
  /** `MziziFooterLanguages`, for an app in more than one language. */
  languages?: React.ReactNode;
  /** The theme button. */
  controls?: React.ReactNode;
  /** A line under the languages: that a text was translated by machine. */
  notice?: React.ReactNode;
  /** What the app owes its sources. A licence asks for it, so it is never left out to save room. */
  credits?: React.ReactNode;
  /** The texts in the reader's language. English for each one left out. */
  labels?: Partial<FooterLabels>;
  /** The search shortcut's keys, where `labels.keyboard` names `{search}`. */
  searchKeys?: string;
  year?: number;
  /** Draws the app's own links: Next.js's `Link`, so that a page change needs no full load. */
  linkAs?: React.ElementType;
  className?: string;
}

export function MziziFooter({
  appName,
  currentApp,
  tagline,
  brand = "mukoko",
  homeHref = "/",
  sections = [],
  apps = bunduAppsFor(),
  languages,
  controls,
  notice,
  credits,
  labels: given,
  searchKeys = "Ctrl+K",
  year = new Date().getFullYear(),
  linkAs: AppLink = "a",
  className,
}: MziziFooterProps) {
  const labels = { ...FOOTER_LABELS, ...given };
  const columns: FooterSection[] = [
    ...sections,
    { title: labels.ecosystem, links: ecosystemLinks(labels) },
  ];

  return (
    <footer
      data-slot="mzizi-footer"
      data-portal="https://mzizi.dev/components/mzizi-footer"
      className={cn("mt-auto border-t border-border bg-background", className)}
    >
      <div className="mx-auto w-full max-w-7xl px-[17px] py-[42px] sm:px-[24px] md:px-[33px]">
        <nav aria-label={labels.apps} data-slot="mzizi-footer-apps">
          <h2 className={HEADING}>{labels.apps}</h2>
          <ul className="mt-[14px] grid grid-cols-2 gap-[9px] sm:grid-cols-3 xl:grid-cols-6">
            {apps.map((app) => {
              const Icon = app.icon;
              const here = app.id === currentApp;
              const inner = (
                <>
                  <Icon
                    aria-hidden="true"
                    className={cn("size-[24px] shrink-0", TONES[app.tone])}
                  />
                  <span className="min-w-0">
                    <span
                      className={cn("block font-medium text-foreground", TEXT)}
                    >
                      {/* The heading has said "Mukoko" already, and the short name fits a phone. */}
                      {app.name.replace(/^Mukoko /, "")}
                    </span>
                    {here && (
                      <span
                        className={cn("block text-muted-foreground", SMALL)}
                      >
                        {labels.here}
                      </span>
                    )}
                  </span>
                </>
              );
              const tile =
                "flex h-full min-h-[63px] items-center gap-[9px] rounded-[var(--radius-card)] border px-[12px] py-[9px]";
              return (
                <li key={app.id}>
                  {here ? (
                    <span
                      aria-current="true"
                      className={cn(tile, "border-muted-foreground")}
                    >
                      {inner}
                    </span>
                  ) : (
                    <a
                      href={app.href}
                      data-app={app.id}
                      className={cn(
                        tile,
                        "border-border transition-colors hover:bg-muted",
                        FOCUS,
                      )}
                    >
                      {inner}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-[42px] grid grid-cols-2 gap-x-[33px] gap-y-[33px] md:grid-cols-4 xl:grid-cols-5">
          <div className="col-span-2 md:col-span-4 xl:col-span-1">
            <AppLink
              href={homeHref}
              className={cn(
                "inline-flex min-h-[45px] items-center gap-[9px] rounded-[var(--radius-sm)] text-foreground",
                FOCUS,
              )}
            >
              <BrandMark brand={brand} size={28} decorative />
              <span className="font-serif text-[1.1875rem] leading-[1.4] font-bold">
                {appName}
              </span>
            </AppLink>
            {tagline && (
              <p className={cn("max-w-prose text-muted-foreground", TEXT)}>
                {tagline}
              </p>
            )}
            <ul className="mt-[5px] -ml-[14px] flex gap-[7px]">
              {ACCOUNTS.map((account) => (
                <li key={account.href}>
                  <a
                    href={account.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${account.label} (${labels.newTab})`}
                    className={cn(
                      "flex size-[45px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground",
                      FOCUS,
                    )}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="size-[18px]"
                    >
                      <path d={account.path} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {columns.map((section) => (
            <nav key={section.title} aria-label={section.title}>
              <h2 className={HEADING}>{section.title}</h2>
              <ul className="mt-[9px]">
                {section.links.map((link) => (
                  <li key={`${link.href}|${link.label}`}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener"
                        className={FOOTER_LINK}
                        {...link.attributes}
                      >
                        {link.label}
                        <ExternalLink
                          aria-hidden="true"
                          className="size-[14px] shrink-0"
                        />{" "}
                        <span className="sr-only">({labels.newTab})</span>
                      </a>
                    ) : (
                      <AppLink
                        href={link.href}
                        className={FOOTER_LINK}
                        {...link.attributes}
                      >
                        {link.label}
                      </AppLink>
                    )}
                  </li>
                ))}
                {section.children}
              </ul>
            </nav>
          ))}
        </div>

        {(languages || controls) && (
          <div
            data-slot="mzizi-footer-controls"
            className="mt-[33px] flex flex-wrap items-center justify-between gap-x-[33px] gap-y-[7px]"
          >
            {languages}
            {controls && (
              <div className="ml-auto flex items-center gap-[9px]">
                {controls}
              </div>
            )}
          </div>
        )}
        {notice && (
          <div
            className={cn("mt-[9px] max-w-prose text-muted-foreground", SMALL)}
          >
            {notice}
          </div>
        )}

        <div
          className={cn(
            "mt-[33px] flex flex-col gap-[14px] border-t border-border pt-[33px] text-muted-foreground",
            SMALL,
          )}
        >
          <p data-slot="keyboard-help" className="max-md:hidden">
            {fill(labels.keyboard, {
              tab: <Key>Tab</Key>,
              shiftTab: <Key>Shift+Tab</Key>,
              enter: <Key>Enter</Key>,
              search: <Key>{searchKeys}</Key>,
            })}
          </p>
          {credits && <div data-slot="mzizi-footer-credits">{credits}</div>}
          <p>
            {fill(labels.legal, {
              year,
              app: appName,
              mukoko: (
                <a
                  href={MUKOKO}
                  target="_blank"
                  rel="noopener"
                  className={INLINE_LINK}
                >
                  Mukoko
                </a>
              ),
            })}{" "}
            <span lang="sn" className="italic">
              Ndiri nekuti tiri.
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
