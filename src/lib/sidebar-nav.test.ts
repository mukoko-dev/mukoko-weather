import { describe, expect, it } from "vitest";
import { sidebarSections } from "./sidebar-nav";

const labels = (slug: string | null, flag: boolean) =>
  sidebarSections(slug, () => flag).map((s) => s.items.map((i) => i.label));

describe("the sidebar", () => {
  it("holds what the header and the bottom bar don't, then the other Mukoko apps, Help and Privacy", () => {
    expect(labels("harare", true)).toEqual([
      [
        "Farming",
        "Air and sky",
        "Past weather",
        "Countries",
        "Aviation",
        "Ask Shamwari",
      ],
      [
        "Mukoko News",
        "Mukoko Events",
        "Mukoko Kweli",
        "Mukoko Lingo",
        "BushTrade",
      ],
      ["Help", "Privacy"],
    ]);
  });

  it("leaves out a place's own pages while no place is known, and Shamwari while it is off", () => {
    expect(labels(null, false)[0]).toEqual([
      "Past weather",
      "Countries",
      "Aviation",
    ]);
    expect(
      sidebarSections("harare", () => false)[0].items.map((i) => i.href),
    ).toContain("/harare/agriculture");
  });
});
