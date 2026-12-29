/** Which record is read and written. What the update does is tested in Events. */
import { beforeEach, expect, it, vi } from "vitest";

const col = vi.hoisted(() => ({ findOne: vi.fn(), updateOne: vi.fn() }));
vi.mock("./mongo", () => ({ identityDb: () => ({ collection: () => col }) }));

import { readPicks, savePick } from "./person-picks-store";

const own = { workosUserId: "user_1", isActive: { $ne: false } };

beforeEach(() => {
  col.findOne.mockReset();
  col.updateOne.mockReset();
});

it("reads the person's own record, without removed activities", async () => {
  col.findOne.mockResolvedValue({
    interests: ["agriculture"],
    activities: [
      { activityId: "running", tombstone: false },
      { activityId: "golf", tombstone: true },
    ],
  });
  expect(await readPicks("user_1")).toEqual({
    interests: ["agriculture"],
    activities: ["running"],
  });
  expect(col.findOne.mock.calls[0][0]).toEqual({ workosUserId: "user_1" });
  col.findOne.mockResolvedValue(null);
  expect(await readPicks("user_1")).toBeNull();
});

it("changes only the person's own record, never makes one, and says if it was there", async () => {
  col.findOne.mockResolvedValue({ _id: "p1" });
  col.updateOne.mockResolvedValue({ matchedCount: 1 });
  expect(await savePick("user_1", "interests", "agriculture", true)).toBe(true);
  const [filter, update, options] = col.updateOne.mock.calls[0];
  expect(filter).toEqual(own);
  expect(Object.keys(update[0].$set)).toEqual(["interests", "updatedAt"]);
  expect(options).toBeUndefined();
  col.updateOne.mockResolvedValue({ matchedCount: 0 });
  expect(await savePick("user_1", "interests", "agriculture", true)).toBe(
    false,
  );
});

it("changes the account a joined one was joined to", async () => {
  col.findOne
    .mockResolvedValueOnce({ _id: "p2", mergedIntoPersonId: "p1" })
    .mockResolvedValueOnce({ _id: "p1" });
  col.updateOne.mockResolvedValue({ matchedCount: 1 });
  expect(await savePick("user_2", "interests", "agriculture", true)).toBe(true);
  expect(col.updateOne.mock.calls[0][0]).toEqual({
    _id: "p1",
    isActive: { $ne: false },
  });
});

it("writes nothing when the person has no record", async () => {
  col.findOne.mockResolvedValue(null);
  expect(await savePick("user_9", "interests", "agriculture", true)).toBe(
    false,
  );
  expect(col.updateOne).not.toHaveBeenCalled();
});
