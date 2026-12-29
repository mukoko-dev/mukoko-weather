"use client";

import {
  RouteErrorBoundary,
  type RouteErrorProps,
} from "@/components/layout/RouteErrorBoundary";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export default function ProfileError(props: RouteErrorProps) {
  const tr = useTranslate();
  return (
    <RouteErrorBoundary
      {...props}
      title={tr("Profile Unavailable")}
      message={tr("We couldn’t load your profile right now. Please try again.")}
      exhaustedMessage="Your profile is temporarily unavailable. Please try again later."
      source="profile"
      label={tr("Profile page error")}
    />
  );
}
