import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "./activities";
import { groupByInterest, interestOf } from "./activity-interests";
import { SHARED_INTERESTS } from "./shared-interests";

describe("activities under the shared interests", () => {
  it("offers every activity once", () => {
    const listed = groupByInterest(ACTIVITIES).flatMap((g) => g.activities);
    expect(listed).toHaveLength(ACTIVITIES.length);
    expect(new Set(listed)).toEqual(new Set(ACTIVITIES));
  });

  it("puts maize under Agriculture and keeps the shared order", () => {
    const groups = groupByInterest(ACTIVITIES);
    expect(groups.map((g) => g.label).slice(0, 3)).toEqual([
      "Technology",
      "Business",
      "Agriculture",
    ]);
    expect(
      groups.find((g) => g.id === "agriculture")?.activities.map((a) => a.id),
    ).toContain("crop-farming");
  });

  it("keeps the shared order when the database sends them by name", () => {
    const byName = [...ACTIVITIES].sort((a, b) =>
      a.label.localeCompare(b.label),
    );
    const extra = { id: "goat-keeping", category: "farming" } as const;
    const ids = groupByInterest([extra, ...byName])
      .find((g) => g.id === "agriculture")
      ?.activities.map((a) => a.id);
    const shared = SHARED_INTERESTS.find((i) => i.id === "agriculture");
    expect(ids).toEqual([
      ...(shared?.activities.map((a) => a.id) ?? []),
      "goat-keeping",
    ]);
  });

  it("still places an activity it has not met, by its weather category", () => {
    expect(interestOf({ id: "goat-racing", category: "sports" })).toBe(
      "other-sports",
    );
  });

  it("leaves out an interest with nothing under it", () => {
    expect(groupByInterest([])).toEqual([]);
  });
});
