"use client";

import Link from "next/link";
import { profileHref } from "@/lib/identity-links";
import type { CropAdvice } from "@/lib/agriculture";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * Deterministic, crop-aware notes for the user's farming activities. With no
 * farming activity selected, offers a link to the profile's Activities tab instead.
 */

interface Props {
  advice: readonly CropAdvice[];
  /** Farming activities the user has selected. */
  crops: readonly string[];
}

export function AgricultureCropAdvice({ advice, crops }: Props) {
  const tr = useTranslate();
  return (
    <section aria-labelledby="agri-crops" className="acacia space-y-3">
      <h2 id="agri-crops" className="giraffe">
        {tr("For your crops")}
      </h2>
      {crops.length > 0 && advice.length === 0 ? (
        <p className="gazelle">
          {tr(
            "Nothing in this week's forecast needs special action for your crops. The windows and charts on this page still apply.",
          )}
        </p>
      ) : advice.length === 0 ? (
        <p className="gazelle">
          {tr(
            "Tell us what you farm to see advice for your crops and livestock. ",
          )}
          <Link
            href={profileHref("activities")}
            prefetch={false}
            className="sunbird dik-dik"
          >
            {tr("Pick your crops")}
          </Link>
        </p>
      ) : (
        <ul className="space-y-4">
          {advice.map((c) => (
            <li key={c.id}>
              <h3 className="text-base font-semibold text-mineral-malachite">
                {tr(c.label)}
              </h3>
              <ul className="gazelle mt-1 list-disc space-y-1 pl-5">
                {c.tips.map((t) => (
                  <li key={t}>{tr(t)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
