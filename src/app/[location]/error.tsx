"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function LocationError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Weather Unavailable")}
      message={tr(
        "We couldn’t load weather data right now. This is usually a temporary issue with our weather providers.",
      )}
      exhaustedMessage="This location’s weather data is temporarily unavailable. Try a different location or check back later."
      source="location"
      label={tr("Weather page error")}
      homeLabel="Go to Harare weather"
      extraLinks={[{ label: "View historical data instead", href: "/history" }]}
    />
  );
}
