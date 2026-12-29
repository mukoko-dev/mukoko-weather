/**
 * Which `identity.persons` record a signed-in person's address opens.
 *
 * A person can have joined one account to another. The joined record stays,
 * switched off, with `mergedIntoPersonId` naming the one that now stands for
 * them, and it is never switched back on: every address opens that one record.
 * The caller's id is always the verified WorkOS user id of the session.
 */

type Doc = Record<string, unknown>;

/** The one read needed, so any collection (or a test's stand-in) fits. */
export interface PersonsReader {
  findOne(filter: Doc, options?: { projection?: Doc }): Promise<Doc | null>;
}

/** How many joined accounts to follow before giving up: never round a loop. */
const MAX_JOINS = 5;

/** The record this one was joined to, or null when it stands for itself. */
export function joinedTo(doc: object | null | undefined): string | null {
  const id = (doc as Doc | null | undefined)?.mergedIntoPersonId;
  return typeof id === "string" && id.trim() ? id : null;
}

/**
 * The record that stands for `doc`: itself, or the one at the end of its joins.
 * Null when that one is missing or the joins never end.
 */
export async function followJoins(
  persons: PersonsReader,
  doc: Doc | null,
  projection?: Doc,
): Promise<Doc | null> {
  let current = doc;
  for (let i = 0; i <= MAX_JOINS; i++) {
    const next = joinedTo(current);
    if (!next) return current;
    current = await persons.findOne(
      { _id: next },
      projection && { projection },
    );
  }
  return null;
}

export interface OwnPerson {
  doc: Doc;
  /** Matches this record alone, for a write that follows the read. */
  filter: Doc;
}

/**
 * The signed-in person's own active record, whichever of their addresses they
 * signed in with, or null when there is none. One read, and one more for each
 * account that was joined. Rejects when the record could not be read.
 */
export async function readOwnPerson(
  persons: PersonsReader,
  workosUserId: string,
  fields: Doc = {},
): Promise<OwnPerson | null> {
  const projection = { ...fields, isActive: 1, mergedIntoPersonId: 1 };
  const signedIn = await persons.findOne({ workosUserId }, { projection });
  const doc = await followJoins(persons, signedIn, projection);
  if (!doc || doc.isActive === false) return null;
  const which = doc === signedIn ? { workosUserId } : { _id: doc._id };
  return { doc, filter: { ...which, isActive: { $ne: false } } };
}
