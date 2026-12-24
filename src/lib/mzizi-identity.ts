/* ═══════════════════════════════════════════════════════════════
   MZIZI IDENTITY: the rules behind a person's own pages.

   "A person is the same person in every app, and what others see is
   theirs to choose."

   Plain functions with no screen, network or storage in them, so every
   app and every server can give the same answer. They hold no person's
   data and no sign-in: the app passes values in and gets an answer back.
   ═══════════════════════════════════════════════════════════════ */

/* ── Names ─────────────────────────────────────────────────── */

export interface PersonName {
  name?: string | null;
  givenName?: string | null;
  familyName?: string | null;
}

/** A name as typed, without the spaces around it or doubled inside it. */
export function cleanName(name: string | null | undefined): string {
  return (name ?? "").trim().split(/\s+/).join(" ");
}

/** The one name every app shows. `name` wins; the two parts are used only when it is empty. */
export function personName({
  name,
  givenName,
  familyName,
}: PersonName): string {
  return cleanName(name) || cleanName(`${givenName ?? ""} ${familyName ?? ""}`);
}

/** Up to two initials: the first letter of the first word and of the last. */
export function profileInitials(name: string): string {
  const words = cleanName(name).split(" ").filter(Boolean);
  const letters =
    words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase();
}

/* ── Who can see a profile ─────────────────────────────────── */

/** Everyone, only the people someone is connected to, or only themselves. */
export type ProfileVisibility = "public" | "connections" | "private";

/** Who is looking: the person themselves, someone they are connected to, or anyone else. */
export type ProfileViewer = "self" | "connection" | "anyone";

const ADULT_AGE = 18;

/**
 * Whether someone is under 18 on the day given. `birthdate` is `YYYY-MM-DD`. Returns undefined when
 * there is no readable birthdate, so the app has to decide what not knowing means.
 */
export function isChild(
  birthdate: string | null | undefined,
  today: Date,
): boolean | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthdate ?? "");
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  const born = new Date(Date.UTC(year, month - 1, day));
  if (born.getUTCMonth() !== month - 1 || born.getUTCDate() !== day)
    return undefined;
  const adultFrom = Date.UTC(year + ADULT_AGE, month - 1, day);
  return (
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) <
    adultFrom
  );
}

/**
 * Who a profile is open to.
 *
 * - A child's profile is never public, whatever was chosen.
 * - A value this version does not know is private.
 * - `whenUnset` is what your service does for a person who never chose. It has no default, so a
 *   settings page can't say one thing while the server does another.
 */
export function profileVisibility(
  chosen: string | null | undefined,
  { child, whenUnset }: { child: boolean; whenUnset: ProfileVisibility },
): ProfileVisibility {
  const value = chosen || whenUnset;
  if (value === "public") return child ? "connections" : "public";
  return value === "connections" ? "connections" : "private";
}

export function canSeeProfile(
  visibility: ProfileVisibility,
  viewer: ProfileViewer,
): boolean {
  if (viewer === "self" || visibility === "public") return true;
  return visibility === "connections" && viewer === "connection";
}

/* ── Interests and activities ──────────────────────────────── */

export interface IdentityOption {
  id: string;
  label: string;
}

export interface IdentityActivityGroup extends IdentityOption {
  activities: IdentityOption[];
}

/** The choices after one press. One id is added or removed, and the rest stay as they were. */
export function withChoice(
  selected: readonly string[],
  id: string,
  on: boolean,
): string[] {
  if (on) return selected.includes(id) ? [...selected] : [...selected, id];
  return selected.filter((one) => one !== id);
}

/**
 * The headings of the Activities page: each chosen interest that has activities, in the order of
 * the list, then the activities still chosen under an interest that no longer is, so that they can
 * be removed. `others` is empty when there are none.
 */
export function activityGroups<Group extends IdentityActivityGroup>(
  list: readonly Group[],
  interests: readonly string[],
  selected: readonly string[],
): { groups: Group[]; others: Group["activities"] } {
  const groups = list.filter(
    (group) => interests.includes(group.id) && group.activities.length > 0,
  );
  const seen = new Set(
    groups.flatMap((group) => group.activities.map(({ id }) => id)),
  );
  const others: Group["activities"] = [];
  for (const activity of list.flatMap((group) => group.activities)) {
    if (!selected.includes(activity.id) || seen.has(activity.id)) continue;
    seen.add(activity.id);
    others.push(activity);
  }
  return { groups, others };
}
