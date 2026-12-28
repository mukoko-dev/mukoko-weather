"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function GlobalError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Something went wrong")}
      message={tr(
        "An unexpected error occurred. Please try again or return to the home page.",
      )}
      exhaustedMessage="This page is experiencing persistent issues. Please try a different page or check back later."
      source="global"
      label={tr("Application error")}
    />
  );
}
