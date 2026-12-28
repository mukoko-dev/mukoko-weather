"use client";

import Link from "next/link";
import { LOCATIONS_HREF } from "@/lib/locations-href";
import { X } from "@/lib/icons";
import { NavigationIcon } from "@/lib/weather-icons";
import { Spinner } from "@/components/ui/spinner";
import { FLOATING_CARD_CLASS } from "@/components/ui/floating-stack";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The ONE location ask on the home page.
 *
 * The page already shows weather for the server's best guess (last visited
 * place or IP location), so nothing blocks on this: it floats above the
 * mobile nav (in the `FloatingStack` its page renders it in, so it never lies
 * on top of the weather-load notice) as a slim, dismissible card instead of a
 * full-screen loader or a banner that pushes the temperature below the fold. The browser's permission
 * prompt only appears after the visitor taps the button — never on page load —
 * so they know why it's being asked (the line under the place name says so).
 * Dismissing is "Not now", remembered on this device for a week; a block is
 * remembered for good (`device-state.ts`).
 */
export function LocationPromptCard({
  placeName,
  busy,
  message,
  onUseLocation,
  onDismiss,
}: {
  /** The place currently on screen, e.g. "Harare". */
  placeName: string;
  /** GPS / lookup in flight. */
  busy: boolean;
  /** Error or denial copy from the last attempt, if any. */
  message: string | null;
  onUseLocation: () => void;
  onDismiss: () => void;
  /** Opens location search — the way forward when GPS is blocked. */
}) {
  const tr = useTranslate();
  return (
    <section
      aria-label={tr("Use your location")}
      className={FLOATING_CARD_CLASS}
    >
      {/* On a phone the text gets the whole card width and the buttons sit
          under it; side by side they squeezed the text into a column about
          120px wide that wrapped to seven lines and covered a quarter of the
          screen. From `sm` the card is a row again. */}
      <div className="flex flex-col gap-[var(--float-gap)] sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-text-primary">
            {tr("Showing weather for ")}
            <strong>{tr(placeName)}</strong>
          </p>
          {message ? (
            <p className="mt-0.5 text-sm text-severity-moderate" role="alert">
              {tr(message)}
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-text-secondary">
              {tr(
                "Allow location to see weather where you are. It is only used to find your place.",
              )}
            </p>
          )}
        </div>
        <div className="flex items-center gap-[var(--float-gap)]">
          {message ? (
            <Link
              href={LOCATIONS_HREF}
              prefetch={false}
              className="kudu-sm flex-1 sm:flex-none"
            >
              {tr("Search")}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onUseLocation}
              disabled={busy}
              aria-busy={busy}
              className="kudu-sm flex-1 sm:flex-none"
            >
              {busy ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <NavigationIcon size={14} aria-hidden="true" />
              )}
              {tr(busy ? "Locating…" : "Use my location")}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label={tr("Dismiss")}
            className="flex min-h-[var(--touch-target-min)] min-w-[var(--touch-target-min)] shrink-0 items-center justify-center rounded-full text-text-tertiary hover:text-text-primary"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
