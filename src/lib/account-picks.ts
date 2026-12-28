/**
 * The browser's side of `/api/profile/picks`: reads the account's interests and
 * activities, and saves one press. Both reject when it did not work, so a page
 * never takes a failed read for "none chosen" or shows an unsaved pick.
 */

import type { PersonPicks, PickKind } from "./person-picks";

const URL = "/api/profile/picks";

export async function loadAccountPicks(): Promise<PersonPicks> {
  const res = await fetch(URL, {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Picks were not read (${res.status}).`);
  const picks = (await res.json()) as Partial<PersonPicks> | null;
  if (!Array.isArray(picks?.interests) || !Array.isArray(picks.activities)) {
    throw new Error("Picks were not read.");
  }
  return { interests: picks.interests, activities: picks.activities };
}

export async function saveAccountPick(
  kind: PickKind,
  id: string,
  on: boolean,
): Promise<void> {
  const res = await fetch(URL, {
    method: "PUT",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind, id, on }),
  });
  if (!res.ok) throw new Error(`The pick was not saved (${res.status}).`);
}
