"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function SettingsError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Settings Unavailable")}
      message={tr(
        "We couldn’t load your settings right now. Please try again.",
      )}
      exhaustedMessage="Your settings are temporarily unavailable. Please try again later."
      source="settings"
      label={tr("Settings page error")}
    />
  );
}
