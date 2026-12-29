"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function LocationsError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Locations Unavailable")}
      message={tr(
        "We couldn’t load your locations right now. Please try again.",
      )}
      exhaustedMessage="Your locations are temporarily unavailable. Please try again later."
      source="locations"
      label={tr("Locations page error")}
    />
  );
}
