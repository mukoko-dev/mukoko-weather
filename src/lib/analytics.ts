/**
 * Analytics — centralized event tracking for Google Analytics 4.
 *
 * Fires every event to GA4 (via gtag), the only analytics the app uses (the
 * owner removed Vercel Analytics on 2026-11-13). No-ops silently on the server
 * or if gtag hasn't loaded yet.
 *
 * Usage:
 *   import { trackEvent } from "@/lib/analytics";
 *   trackEvent("report_submitted", { type: "heavy-rain", severity: "moderate", location: "harare" });
 *
 * Privacy: Only action names and non-PII metadata (location slugs, activity IDs,
 * theme preferences) are tracked. No personally identifiable information is collected.
 */

import type { Locale } from "./i18n";
import { sanitizeEventProps } from "./location-privacy";
import type { MetricKind } from "./metric-details";

// ── Type-safe event definitions ─────────────────────────────────────────────

export type AnalyticsEvents = {
  /** Community weather report submitted (3-step wizard complete) */
  report_submitted: { type: string; severity: string; location: string };
  /** Community weather report upvoted */
  report_upvoted: { reportId: string; location: string };
  /** User changed their current location */
  location_changed: {
    from: string;
    to: string;
    method: "search" | "geolocation" | "saved";
  };
  /** User saved a location to their list */
  location_saved: { slug: string };
  /** User removed a location from their list */
  location_removed: { slug: string };
  /** User toggled an activity on/off */
  activity_toggled: { activityId: string; enabled: boolean };
  /** User changed their theme preference */
  theme_changed: { theme: "light" | "dark" | "system" };
  /** User chose the language they read the app in */
  language_changed: { language: Locale };
  /** AI weather summary loaded for a location */
  ai_summary_loaded: { location: string };
  /** User sent a message in AI chat (inline follow-up or Shamwari) */
  ai_chat_sent: { source: "inline" | "shamwari"; location?: string };
  /** User performed an explore search */
  explore_search: { query: string; resultCount: number };
  /** User triggered historical weather analysis */
  history_analysis: { location: string; days: number };
  /** Geolocation detection completed */
  geolocation_result: { status: string; location?: string };
  /** User changed the weather map layer */
  map_layer_changed: { layer: string; location: string };
  /** User completed the onboarding welcome banner */
  onboarding_completed: {
    method:
      | "personalize"
      | "continue"
      | "pwa_install_accepted"
      | "pwa_install_dismissed";
  };
  /** User switched an alert kind (frost, lightning, wildfire, flooding) on or off */
  alert_kind_toggled: { kind: string; enabled: boolean };
  /** User started a community report from an alert or the empty list */
  alert_report_started: { kind: string };
  /** User opened a modal */
  modal_opened: {
    modal:
      | "saved-locations"
      | "weather-report"
      | "pwa_install"
      | "activities"
      | "notifications";
  };
  /** A Conditions tile opened its detail sheet (#366) */
  metric_detail_opened: { metric: MetricKind | "air_quality" };
  /** The hourly strip was scrolled sideways (once each time it is on screen) */
  hourly_scrolled: Record<string, never>;
  /** A forecast card's link to the full forecast was followed */
  forecast_opened: { source: "week_ahead" | "hourly" };
  /** The invitation to pick activities was tapped */
  activities_invite_clicked: { source: "hero" | "card" };
  /**
   * The browser answered the request to turn alerts on (#289): `granted` is
   * false when the person blocked it. Shared name and shape with #438.
   */
  push_enabled: { granted: boolean };
  /** Alerts were turned off on this device */
  push_disabled: Record<string, never>;
  /**
   * The Share control was tapped (the sheet can still be dismissed, so this is
   * intent, not a completed share). Shared name and shape with #438.
   */
  share: { surface: "place" | "forecast" | "app" };
};

// ── Core tracking function ──────────────────────────────────────────────────

/**
 * Track a user interaction event to GA4.
 *
 * - No-ops on the server (typeof window === "undefined")
 * - Silently swallows errors so tracking never breaks the app
 * - GA4: fires via window.gtag("event", name, properties)
 */
export function trackEvent<K extends keyof AnalyticsEvents>(
  name: K,
  properties: AnalyticsEvents[K],
): void {
  if (typeof window === "undefined") return;
  // Fine locations (smart-slug spots) never leave the browser: see location-privacy.ts
  properties = sanitizeEventProps(properties);

  // Google Analytics 4 — gtag may not be loaded yet (ad blockers, slow network)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gtag = (window as any).gtag as
    | ((...args: unknown[]) => void)
    | undefined;

  try {
    if (typeof gtag === "function") gtag("event", name, properties);
  } catch {
    // Silent — tracking should never break the app
  }
}
