"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function ExploreCountryError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Could not load countries")}
      message={tr(
        "There was a problem loading the country list. This is usually a temporary issue.",
      )}
      source="explore-country"
      label={tr("Country explore error")}
      retryTracking={false}
      homeHref="/explore"
      homeLabel="Back to Explore"
    />
  );
}
