/**
 * The signed-in person's interests and activities on their own
 * `identity.persons` record, read and changed one at a time. How they are
 * stored is in `person-picks.ts`, the same in every Mukoko app. The person is
 * the verified WorkOS user id of the session, followed to the account it was
 * joined to, and the record is made at sign-in, never here.
 */

import { identityDb } from "./mongo";
import { readOwnPerson, type PersonsReader } from "./own-person";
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

const own = (workosUserId: string, fields?: Record<string, unknown>) =>
  readOwnPerson(persons() as unknown as PersonsReader, workosUserId, fields);

/** Null when the person has no active record. */
export async function readPicks(
  workosUserId: string,
): Promise<PersonPicks | null> {
  const person = await own(workosUserId, { interests: 1, activities: 1 });
  return person ? picksOf(person.doc) : null;
}

/** False when the person has no active record, so nothing was saved. */
export async function savePick(
  workosUserId: string,
  kind: PickKind,
  id: string,
  on: boolean,
): Promise<boolean> {
  const person = await own(workosUserId);
  if (!person) return false;
  const result = await persons().updateOne(
    person.filter,
    pickUpdate(kind, id, on, new Date()),
  );
  return result.matchedCount > 0;
}
