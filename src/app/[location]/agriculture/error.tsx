"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function AgricultureError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Agriculture Insights Unavailable")}
      message={tr(
        "We couldn’t load the farm weather for this place right now. This is usually a temporary issue with our data providers.",
      )}
      exhaustedMessage="Farm weather for this place is temporarily unavailable. Try again later or check the weather on the home page."
      source="agriculture"
      label={tr("Agriculture page error")}
      homeLabel="Go to the weather home page"
    />
  );
}
