"use client";

/** The Interests tab, in the shape Mzizi's `InterestPicker` takes. */

import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { loadAccountPicks, saveAccountPick } from "./account-picks";
import {
  isInterestId,
  SHARED_INTERESTS,
  type SharedInterest,
} from "./shared-interests";
import { usePicks, type Picks, type PicksSource } from "./use-picks";

export const INTERESTS_ON_DEVICE: Pick<
  PicksSource,
  "storageKey" | "isKnown" | "save"
> = {
  storageKey: "mukoko-interests",
  isKnown: isInterestId,
  save: (id, on) => saveAccountPick("interests", id, on),
};

const load = async () => (await loadAccountPicks()).interests;

/** Everything the Interests tab needs. The same in every Mukoko app. */
export function useSharedInterests(): Picks & { interests: SharedInterest[] } {
  const { user, loading } = useAuth();
  const picks = usePicks({
    ...INTERESTS_ON_DEVICE,
    userId: user?.id ?? null,
    authLoading: loading,
    load,
  });
  return { interests: SHARED_INTERESTS as SharedInterest[], ...picks };
}
