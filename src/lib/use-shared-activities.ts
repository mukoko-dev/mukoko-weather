"use client";

/**
 * The Activities tab's list and choices, in the shape Mzizi's `ActivityPicker`
 * takes: every interest that has activities, with the activities under it. The
 * picker shows those under the interests a person chose, then any activity
 * still chosen under another, so that it can be removed.
 *
 * The choices are the app's own `selectedActivities`, which the forecast
 * already reads.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { ACTIVITIES, type Activity } from "./activities";
import { fetchActivities } from "./activities-client";
import { groupByInterest } from "./activity-interests";
import { trackEvent } from "./analytics";
import { useAppStore } from "./store";

export interface SharedActivityGroup {
  id: string;
  label: string;
  activities: { id: string; label: string }[];
}

/** The whole list, in the shape the picker takes. */
export function activityList(
  activities: readonly Pick<Activity, "id" | "label" | "category">[],
): SharedActivityGroup[] {
  return groupByInterest(activities).map((g) => ({
    id: g.id,
    label: g.label,
    activities: g.activities.map(({ id, label }) => ({ id, label })),
  }));
}

export function useSharedActivities() {
  const selected = useAppStore((s) => s.selectedActivities);
  const [activities, setActivities] = useState<Activity[]>(ACTIVITIES);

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

  const groups = useMemo(() => activityList(activities), [activities]);

  const onToggle = useCallback(async (id: string, on: boolean) => {
    const { selectedActivities, toggleActivity } = useAppStore.getState();
    if (selectedActivities.includes(id) === on) return;
    toggleActivity(id);
    trackEvent("activity_toggled", { activityId: id, enabled: on });
  }, []);

  return {
    groups,
    selected: selected as readonly string[],
    onToggle,
    loading: false,
    failed: false,
    onRetry: undefined as (() => void) | undefined,
  };
}
