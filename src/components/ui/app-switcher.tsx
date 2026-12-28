"use client";

// ── INFRASTRUCTURE HARNESS (auto-wired) ──────────────────
import { useMziziHarness } from "@/lib/harness";

import * as React from "react";
import {
  CalendarIcon,
  CloudSunIcon,
  GlobeIcon,
  LayoutGridIcon,
  NewspaperIcon,
  Users,
  type LucideIcon,
} from "@/lib/icons";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/* ═══════════════════════════════════════════════════════════════
   APP SWITCHER — Brand Shell Component (Enterprise)
   
   The ecosystem navigation hub. Lets users switch between
   Bundu apps, from the list below.
   
   ✅ L1 TOKENS — Active state uses brand accent tokens
   ✅ L2 MOTION — Grid items stagger on popover open
   ✅ L3 A11Y — Focus ring tokens, ARIA labels, 45px targets
   ✅ L4 OBSERVABILITY — useMziziHarness, scoped logging
   ✅ L5 RESILIENCE — Guards against empty app list
   ✅ L7 PLATFORM — data-slot for CSS targeting
   ═══════════════════════════════════════════════════════════════ */

interface AppItem {
  id?: string;
  name: string;
  icon?: LucideIcon;
  href: string;
  active?: boolean;
  /** The palette tone of its icon when it is the current app. */
  tone?: string;
  /** Mineral accent color for this app. Prefer `tone`. */
  mineral?: "malachite" | "cobalt" | "gold" | "tanzanite" | "terracotta";
}

interface AppSwitcherProps {
  apps?: AppItem[];
  currentApp?: string;
  className?: string;
}

/** A Bundu app a person can move to. */
export interface BunduApp {
  id: string;
  /** The product's name, as it is written. */
  name: string;
  href: string;
  icon: LucideIcon;
  /** The palette tone behind its icon. */
  tone: "cobalt" | "tanzanite" | "malachite" | "baobab";
  /** "invited" for an app people join only when they are asked in. */
  audience: "everyone" | "invited";
}

/**
 * The one list of Bundu apps, read by the switcher and by `AppList` on the profile page, so that an
 * app is named and coloured the same everywhere. Mzizi is not in it: this list is for the people who
 * use the apps, and Mzizi is not an app.
 */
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

const DEFAULT_APPS: AppItem[] = bunduAppsFor();

function AppSwitcher({
  apps = DEFAULT_APPS,
  currentApp,
  className,
}: AppSwitcherProps) {
  const tr = useTranslate();
  // ── L4: HARNESS — Observability + motion + a11y ──
  const { motion, LiveRegion } = useMziziHarness("app-switcher");

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          data-slot="app-switcher"
          data-portal="https://mzizi.dev/components/app-switcher"
          variant="ghost"
          size="icon"
          aria-label={tr("Bundu apps")}
          className={cn(
            /* L3: A11Y — Min touch target + focus ring tokens */
            "min-h-[48px] min-w-touch-min",
            "focus-visible:outline-[length:var(--focusRing-width,2px)]",
            "focus-visible:outline-[var(--color-primary)]",
            "focus-visible:outline-offset-[var(--focusRing-offset,2px)]",
            className,
          )}
        >
          <LayoutGridIcon />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-56 rounded-[var(--radius-card,14px)] p-2"
        align="end"
      >
        {LiveRegion}

        <div className="mb-2 px-2 text-xs font-medium text-muted-foreground">
          {tr("Bundu apps")}
        </div>

        <div
          className="grid grid-cols-3 gap-2"
          role="menu"
          aria-label={tr("Bundu apps")}
        >
          {/* L5: RESILIENCE — Guard against empty/undefined apps */}
          {(apps ?? []).map((app, index) => {
            const Icon = app.icon ?? GlobeIcon;
            const isCurrent =
              !!currentApp &&
              (app.id === currentApp || app.name === currentApp);

            // ── L2: MOTION — Stagger animation per grid item ──
            const itemStyle = motion.prefersReduced
              ? {}
              : {
                  animation: `nyuchi-fade-slide-up ${motion.enterDuration}ms ${motion.enterEasing} both`,
                  animationDelay: `${motion.staggerDelay(index)}ms`,
                };

            return (
              <a
                key={app.name}
                href={app.href}
                role="menuitem"
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "flex flex-col items-center gap-2 p-2.5 text-xs transition-colors",
                  /* L1: TOKENS — Radius + hover using brand tokens */
                  "rounded-[var(--radius-inner,7px)]",
                  "hover:bg-muted",
                  isCurrent &&
                    "bg-[var(--brand-accent,var(--color-primary,#00B0FF))]/10 font-medium",
                  /* L3: A11Y — Min touch target + focus ring */
                  "min-h-[48px]",
                  "focus-visible:outline-[length:var(--focusRing-width,2px)]",
                  "focus-visible:outline-[var(--color-primary)]",
                  "focus-visible:outline-offset-[var(--focusRing-offset,2px)]",
                )}
                style={itemStyle}
              >
                <Icon
                  className="size-5"
                  style={{
                    /* L1: TOKENS — Active icon uses mineral accent */
                    color: isCurrent
                      ? `var(--color-${app.tone ?? app.mineral ?? "malachite"})`
                      : undefined,
                  }}
                />
                <span className="text-center text-balance">{app.name}</span>
              </a>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { AppSwitcher };
export type { AppSwitcherProps, AppItem };
