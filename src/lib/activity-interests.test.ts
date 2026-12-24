import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "./activities";
import { groupByInterest, interestOf } from "./activity-interests";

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

  it("still places an activity it has not met, by its weather category", () => {
    expect(interestOf({ id: "goat-racing", category: "sports" })).toBe(
      "other-sports",
    );
  });

  it("leaves out an interest with nothing under it", () => {
    expect(groupByInterest([])).toEqual([]);
  });
});
