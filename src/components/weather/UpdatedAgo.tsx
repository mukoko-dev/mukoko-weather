"use client";

import { useEffect, useState } from "react";
import type { WeatherData } from "@/lib/weather";
import {
  type Freshness,
  placeClockLabel,
  updatedAgoLabel,
} from "@/lib/device-weather";
import { ClockIcon } from "@/lib/weather-icons";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface Props {
  fetchedAt: number;
  freshness: Freshness;
  weather: WeatherData;
  /**
   * The place to give the clock of ("15:01 in Singapore"). Left out where the
   * hero on the same screen already says the place and its time: one page, one
   * clock.
   */
  placeName?: string;
  /** The line's own spacing; the default leaves the gap the home page wants below it. */
  className?: string;
}

/**
 * The quiet line above a dashboard painted from the device: how old the data
 * is and, where nothing else on the screen says it, the place's own time. For data past the "current" window it says
 * the conditions shown are this hour's forecast. Client-only by design — it
 * is only rendered for device payloads, which never exist during SSR.
 */
export function UpdatedAgo({
  fetchedAt,
  freshness,
  weather,
  placeName,
  className = "mb-[var(--space-stack)]",
}: Props) {
  const tr = useTranslate();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const ago = updatedAgoLabel(fetchedAt, now);
  const clock = placeName ? placeClockLabel(weather, now) : null;
  return (
    <p
      className={`dove flex flex-wrap items-center gap-1.5 ${className}`}
      data-device-freshness={freshness}
    >
      <span aria-hidden="true" className="inline-flex">
        <ClockIcon size={14} />
      </span>
      <span>
        {tr(freshness === "forecast" ? `Forecast for this hour · ${ago}` : ago)}
      </span>
      {clock && <span>{tr(`· ${clock} in ${placeName}`)}</span>}
    </p>
  );
}
