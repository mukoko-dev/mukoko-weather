/** Which record a sign-in opens when accounts were joined. */
import { expect, it, vi } from "vitest";
import { followJoins, readOwnPerson } from "./own-person";

type Doc = Record<string, unknown>;
const store = (...docs: Doc[]) => ({
  findOne: vi.fn(
    async (filter: Doc) =>
      docs.find((d) => Object.entries(filter).every(([k, v]) => d[k] === v)) ??
      null,
  ),
});
const on = { isActive: { $ne: false } };
const main = { _id: "p1", workosUserId: "user_1", isActive: true };
const joined = {
  _id: "p2",
  workosUserId: "user_2",
  isActive: false,
  mergedIntoPersonId: "p1",
};

it("is the caller's own record, in one read", async () => {
  const persons = store(main, joined);
  expect(await readOwnPerson(persons, "user_1", { name: 1 })).toEqual({
    doc: main,
    filter: { workosUserId: "user_1", ...on },
  });
  expect(persons.findOne.mock.calls).toEqual([
    [
      { workosUserId: "user_1" },
      { projection: { name: 1, isActive: 1, mergedIntoPersonId: 1 } },
    ],
  ]);
});

it("is the account a joined one was joined to, through every join", async () => {
  const own = { doc: main, filter: { _id: "p1", ...on } };
  expect(await readOwnPerson(store(main, joined), "user_2")).toEqual(own);
  const first = { ...joined, _id: "p3", workosUserId: "user_3" };
  expect(
    await readOwnPerson(
      store(main, joined, { ...first, mergedIntoPersonId: "p2" }),
      "user_3",
    ),
  ).toEqual(own);
});

it("follows a joined account even when something switched it back on", async () => {
  const revived = { ...joined, isActive: true };
  expect((await readOwnPerson(store(main, revived), "user_2"))?.doc).toBe(main);
});

it.each([
  ["no record", store()],
  [
    "a closed account",
    store({ ...main, _id: "p2", workosUserId: "user_2", isActive: false }),
  ],
  [
    "one joined to a closed account",
    store({ ...main, isActive: false }, joined),
  ],
  ["one joined to a missing account", store(joined)],
  ["accounts joined in a loop", store({ ...joined, mergedIntoPersonId: "p2" })],
])("is null for %s", async (_what, persons) => {
  expect(await readOwnPerson(persons, "user_2")).toBeNull();
});

it("rejects when the record could not be read", async () => {
  const persons = { findOne: vi.fn().mockRejectedValue(new Error("down")) };
  await expect(readOwnPerson(persons, "user_1")).rejects.toThrow("down");
});

it("reads nothing to follow a record that stands for itself", async () => {
  const persons = store(main);
  expect(await followJoins(persons, main)).toBe(main);
  expect(persons.findOne).not.toHaveBeenCalled();
});
