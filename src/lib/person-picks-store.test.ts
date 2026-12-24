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
  expect(col.findOne.mock.calls[0][0]).toEqual(own);
  col.findOne.mockResolvedValue(null);
  expect(await readPicks("user_1")).toBeNull();
});

it("changes only the person's own record, never makes one, and says if it was there", async () => {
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
