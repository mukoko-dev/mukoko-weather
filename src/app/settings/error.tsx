"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";

export default function SettingsError(props: RouteErrorProps) {
  return (
    <RouteErrorBoundary
      {...props}
      title="Settings Unavailable"
      message="We couldn’t load your settings right now. Please try again."
      exhaustedMessage="Your settings are temporarily unavailable. Please try again later."
      source="settings"
      label="Settings page error"
    />
  );
}
