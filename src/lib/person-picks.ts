/**
 * How a person's interests and activities are stored on their
 * `identity.persons` record, and the update that adds or removes one of them.
 * Pure, so it is tested without a database. This file is the same in every app.
 *
 * One press changes one id. The whole list is never written back, so two open
 * apps cannot undo each other.
 *
 *   interests:  ["agriculture", ...]
 *   activities: [{ activityId, createdAt, updatedAt, tombstone }]
 *
 * `activities` is the shape Mukoko Weather syncs (mukoko-weather#484). A removal
 * is kept as a tombstone, so a phone that was offline learns of it.
 */

import { isActivityId, isInterestId } from "./shared-interests";

export type PickKind = "interests" | "activities";

export interface PersonPicks {
  interests: string[];
  activities: string[];
}

export const isPickKind = (kind: unknown): kind is PickKind =>
  kind === "interests" || kind === "activities";

/** Only what the shared list holds can be added. Anything can be removed. */
export function canPick(kind: PickKind, id: string): boolean {
  return kind === "interests" ? isInterestId(id) : isActivityId(id);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** The ids a stored record holds. Removed activities are left out. */
export function picksOf(person: {
  interests?: unknown;
  activities?: unknown;
}): PersonPicks {
  const interests = Array.isArray(person.interests) ? person.interests : [];
  const activities = Array.isArray(person.activities) ? person.activities : [];
  return {
    interests: interests.filter((i): i is string => typeof i === "string"),
    activities: activities.flatMap((a: unknown) =>
      isRecord(a) && typeof a.activityId === "string" && a.tombstone === false
        ? [a.activityId]
        : [],
    ),
  };
}

/**
 * The record's `updatedAt`, always moved forward: Mukoko Weather writes only
 * when it has not changed since its read, and that is how it notices this one.
 */
const nextUpdatedAt = (now: Date) => ({
  $max: [now, { $add: [{ $ifNull: ["$updatedAt", now] }, 1] }],
});

const listAt = (path: string) => ({
  $cond: [{ $isArray: path }, path, []],
});

/** The MongoDB update (an aggregation pipeline) that turns one pick on or off. */
export function pickUpdate(
  kind: PickKind,
  id: string,
  on: boolean,
  now: Date,
): Record<string, unknown>[] {
  const value = { $literal: id };
  if (kind === "interests") {
    const others = {
      $filter: {
        input: listAt("$interests"),
        cond: { $ne: ["$$this", value] },
      },
    };
    return [
      {
        $set: {
          interests: on ? { $concatArrays: [others, [value]] } : others,
          updatedAt: nextUpdatedAt(now),
        },
      },
    ];
  }

  const entries = listAt("$activities");
  const stored = {
    $first: {
      $filter: {
        input: entries,
        cond: { $eq: ["$$this.activityId", value] },
      },
    },
  };
  const others = {
    $filter: {
      input: entries,
      cond: { $ne: ["$$this.activityId", value] },
    },
  };
  return [
    {
      $set: {
        activities: {
          $let: {
            vars: { stored, others },
            in: {
              $concatArrays: [
                "$$others",
                {
                  // Removing one that was never there leaves no trace.
                  $cond: [
                    { $or: [on, { $gt: ["$$stored", null] }] },
                    [
                      {
                        activityId: value,
                        createdAt: { $ifNull: ["$$stored.createdAt", now] },
                        updatedAt: {
                          $max: [
                            now,
                            {
                              $add: [
                                { $ifNull: ["$$stored.updatedAt", now] },
                                1,
                              ],
                            },
                          ],
                        },
                        tombstone: !on,
                      },
                    ],
                    [],
                  ],
                },
              ],
            },
          },
        },
        updatedAt: nextUpdatedAt(now),
      },
    },
  ];
}
