/**
 * The signed-in person's interests and activities on their own
 * `identity.persons` record, read and changed one at a time. How they are
 * stored is in `person-picks.ts`, the same in every Mukoko app. The person is
 * the verified WorkOS user id of the session, and the record is made at
 * sign-in, never here.
 */

import { identityDb } from "./mongo";
import {
  picksOf,
  pickUpdate,
  type PersonPicks,
  type PickKind,
} from "./person-picks";

const persons = () =>
  identityDb().collection<{ interests?: unknown; activities?: unknown }>(
    "persons",
  );

const ownRecord = (workosUserId: string) => ({
  workosUserId,
  isActive: { $ne: false },
});

/** Null when the person has no active record. */
export async function readPicks(
  workosUserId: string,
): Promise<PersonPicks | null> {
  const person = await persons().findOne(ownRecord(workosUserId), {
    projection: { interests: 1, activities: 1 },
  });
  return person ? picksOf(person) : null;
}

/** False when the person has no active record, so nothing was saved. */
export async function savePick(
  workosUserId: string,
  kind: PickKind,
  id: string,
  on: boolean,
): Promise<boolean> {
  const result = await persons().updateOne(
    ownRecord(workosUserId),
    pickUpdate(kind, id, on, new Date()),
  );
  return result.matchedCount > 0;
}
