"use client";

/**
 * Keeps a signed-in person's activities on their profile, and adds the
 * interests chosen on this device while signed out to it once, at sign-in
 * (mukoko-dev/mukoko-weather#484). Renders nothing. Mounted once in the root
 * layout, inside the AuthKit provider, so it runs on every page and not only
 * on the home page. Inert when `PERSON_PREFERENCES_READY` is off
 * (`person-preferences-switches.ts`); anonymous visitors do nothing.
 */

import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useEffect } from "react";
import { usePersonPreferencesSync } from "@/lib/use-person-preferences-sync";
import { carryOver } from "@/lib/use-picks";
import { INTERESTS_ON_DEVICE } from "@/lib/use-shared-interests";

export function PersonPreferencesSync() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  usePersonPreferencesSync(userId);
  useEffect(() => {
    if (!userId) return;
    // What fails stays on the device, and the Interests tab tries again.
    carryOver(INTERESTS_ON_DEVICE).catch(() => {});
  }, [userId]);
  return null;
}
