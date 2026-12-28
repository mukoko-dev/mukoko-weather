"use client";

import { useMemo } from "react";
import Link from "next/link";
import { profileHref } from "@/lib/identity-links";
import { trackEvent } from "@/lib/analytics";
import type { CurrentWeather, HourlyWeather } from "@/lib/weather";
import { HeroDayCurve, type HeroCurveSource } from "./HeroDayCurve";
import { HERO_CARD_CLASS, HERO_ROW_CLASS } from "./hero-card-classes";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** The activity the visitor picked, as the hero's clause line reads it. */
export interface HeroActivityLine {
  label: string;
  /** Static dot class for the activity's category. */
  dot: string;
  /** "good until 15:00". */
  clause: string;
}

interface Props {
  current: CurrentWeather;
  placeName: string;
  hourly?: HourlyWeather;
  /** The place's UTC offset: every hour here is read in the PLACE's time. */
  utcOffsetSeconds?: number;
  /** The place's clock; null until the hero has mounted (it is client-only). */
  now: Date | null;
  /** The visitor has activities selected. */
  hasSelection: boolean;
  /** The clause for the first selected activity with a readable series. */
  activityLine: HeroActivityLine | null;
}

/**
 * The hero's data card: the ONE surface under the open sky. It holds the
 * 24-hour curve and, last, the activities row. Every part leaves itself out
 * when its data is missing, so the card is never an empty box; the sky above
 * it carries the place, the numeral, the condition, the high and low and the
 * outlook and is never a card.
 *
 * It does not repeat what the Conditions cards below it own: the hour-by-hour
 * strip ("Next 24 hours") and Feels, Wind and UV (the tiles). A fact is on the
 * first screen once, so no two numbers on it can disagree.
 */
export function HeroDataCard({
  current,
  placeName,
  hourly,
  utcOffsetSeconds,
  now,
  hasSelection,
  activityLine,
}: Props) {
  const tr = useTranslate();
  const hasHourly = Boolean(hourly?.time?.length);
  const nowTemperature = current.temperature_2m;

  // null = the place's clock is not known yet (before mount).
  const curveSource = useMemo<HeroCurveSource | null>(
    () =>
      now
        ? { hourly, now, offsetSeconds: utcOffsetSeconds, nowTemperature }
        : null,
    [now, hourly, utcOffsetSeconds, nowTemperature],
  );

  return (
    <section
      aria-labelledby="hero-card-heading"
      data-hero-card
      className={HERO_CARD_CLASS}
    >
      <h3 id="hero-card-heading" className="sr-only">
        {tr(`Temperature over the next 24 hours in ${placeName}`)}
      </h3>

      <HeroDayCurve source={curveSource} reserve={now === null && hasHourly} />

      <ActivitiesRow hasSelection={hasSelection} activityLine={activityLine} />
    </section>
  );
}

/**
 * The card's last row. Nothing picked: "Add your activities", a full-width
 * target that opens the same place the activities invitation opens (My
 * Weather, Activities tab). Activities picked: the clause for the first one
 * with a readable forecast, as the hero has always shown it, and no
 * invitation; with nothing to say there is no row.
 */
function ActivitiesRow({
  hasSelection,
  activityLine,
}: {
  hasSelection: boolean;
  activityLine: HeroActivityLine | null;
}) {
  const tr = useTranslate();
  const row = HERO_ROW_CLASS;

  if (hasSelection) {
    if (!activityLine) return null;
    return (
      <p className={row}>
        <span
          aria-hidden="true"
          className={`size-2.5 shrink-0 rounded-full ring-2 ring-current ${activityLine.dot}`}
        />
        <span className="min-w-0">
          {tr(activityLine.label)}: {tr(activityLine.clause)}
        </span>
      </p>
    );
  }
  return (
    <Link
      href={profileHref("activities")}
      prefetch={false}
      onClick={() =>
        trackEvent("activities_invite_clicked", { source: "hero" })
      }
      className={`${row} justify-between text-left hover:text-primary`}
    >
      <span>{tr("Add your activities")}</span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}
