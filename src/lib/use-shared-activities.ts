"use client";

/**
 * The Activities tab, in the shape Mzizi's `ActivityPicker` takes: every
 * interest that has activities, with the activities under it. The picker shows
 * those under the interests a person chose, then any activity still chosen
 * under another, so that it can be removed.
 *
 * It behaves as in every Mukoko app (`use-picks.ts`), but the choices are the
 * app's own `selectedActivities`, because the forecast reads them and works
 * offline. The person sync (`person-preferences-sync.ts`) already brings the
 * account's activities to this device and adds what was chosen signed out. So
 * opening the tab asks it to read the account now, and a press is saved on the
 * account first and shown after.
 */

import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveAccountPick } from "./account-picks";
import { ACTIVITIES, type Activity } from "./activities";
import { fetchActivities } from "./activities-client";
import { groupByInterest } from "./activity-interests";
import { trackEvent } from "./analytics";
import { getFeatureFlag } from "./feature-flags";
import { syncPersonNow } from "./person-preferences-state";
import { PERSON_PREFERENCES_READY } from "./person-preferences-switches";
import type { SharedInterest } from "./shared-interests";
import { useAppStore } from "./store";
import type { Picks } from "./use-picks";

/** The whole list, in the shape the picker takes. */
export function activityList(
  activities: readonly Pick<Activity, "id" | "label" | "category">[],
): SharedInterest[] {
  return groupByInterest(activities).map((g) => ({
    id: g.id,
    label: g.label,
    activities: g.activities.map(({ id, label }) => ({ id, label })),
  }));
}

/** Saves one press, on the account first when there is one. Rejects when it was not saved. */
export async function setActivity(
  id: string,
  on: boolean,
  onAccount: boolean,
): Promise<void> {
  if (onAccount) await saveAccountPick("activities", id, on);
  // The sync may have brought the change here already.
  const { selectedActivities, toggleActivity } = useAppStore.getState();
  if (selectedActivities.includes(id) !== on) toggleActivity(id);
  trackEvent("activity_toggled", { activityId: id, enabled: on });
}

export function useSharedActivities(): Picks & { groups: SharedInterest[] } {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  // The same rule as `use-person-preferences-sync.ts`.
  const onAccount =
    PERSON_PREFERENCES_READY &&
    userId !== null &&
    !getFeatureFlag("couch_sync");
  const selected = useAppStore((s) => s.selectedActivities);
  const [activities, setActivities] = useState<Activity[]>(ACTIVITIES);
  // Whose account was last read, and whether that worked.
  const [read, setRead] = useState<{ userId: string; ok: boolean } | null>(
    null,
  );
  const latest = useRef(0);

  useEffect(() => {
    let current = true;
    fetchActivities()
      .then((list) => {
        if (current && list.length > 0) setActivities(list);
      })
      // The list that comes with the app stays.
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  const readAccount = useCallback(
    async (quiet: boolean) => {
      if (!onAccount || !userId) return;
      const mine = ++latest.current;
      const ok = await syncPersonNow();
      if (mine !== latest.current) return;
      // A quiet read that fails keeps what is on screen.
      if (ok || !quiet) setRead({ userId, ok });
    },
    [onAccount, userId],
  );

  useEffect(() => {
    const start = setTimeout(() => void readAccount(false), 0);
    const again = () => {
      if (document.visibilityState === "visible") void readAccount(true);
    };
    document.addEventListener("visibilitychange", again);
    const reads = latest;
    return () => {
      clearTimeout(start);
      document.removeEventListener("visibilitychange", again);
      reads.current++;
    };
  }, [readAccount]);

  const groups = useMemo(() => activityList(activities), [activities]);
  const mine = onAccount && read?.userId === userId ? read : null;

  return {
    groups,
    selected,
    onToggle: useCallback(
      (id, on) => setActivity(id, on, onAccount),
      [onAccount],
    ),
    loading: authLoading || (onAccount && mine === null),
    failed: !authLoading && mine?.ok === false,
    onRetry: useCallback(() => {
      setRead(null);
      void readAccount(false);
    }, [readAccount]),
  };
}
