"use client";

import Link from "next/link";
import { trackEvent } from "@/lib/analytics";
import { profileHref } from "@/lib/identity-links";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * A quiet, in-context invitation to pick activities. This replaced the old
 * first-visit welcome banner: activities are optional, so they are offered
 * where their payoff is, not above the temperature. The location page shows
 * it only while nothing is selected; once activities are picked the advice
 * lives in the Community lane's sheet (ActivitiesDetailSheet).
 */
export function ActivityInvite() {
  const tr = useTranslate();
  return (
    <section
      aria-labelledby="activity-insights-empty-heading"
      className="acacia"
    >
      <h2 id="activity-insights-empty-heading" className="giraffe">
        {tr("Advice for what you do")}
      </h2>
      <p className="mt-1 gazelle">
        {tr(
          "Farming, football, a braai, the school run — pick a few activities and we'll tell you how today's weather affects them.",
        )}
      </p>
      <Link
        href={profileHref("activities")}
        prefetch={false}
        onClick={() =>
          trackEvent("activities_invite_clicked", { source: "card" })
        }
        className="impala-sm mt-3"
      >
        {tr("Choose activities")}
      </Link>
    </section>
  );
}
