"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function ProvinceDetailError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Could not load province")}
      message={tr(
        "There was a problem loading this province’s data. This is usually a temporary issue.",
      )}
      source="explore-province-detail"
      label={tr("Province detail error")}
      retryTracking={false}
      homeHref="/explore/country"
      homeLabel="Browse all countries"
    />
  );
}
