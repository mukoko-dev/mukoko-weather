import { describe, expect, it, vi } from "vitest";

// index.ts imports cloudflare:workers, which vitest's node environment can't
// load; stub it so the pure helpers can be tested.
vi.mock("cloudflare:workers", () => ({ DurableObject: class {} }));

const { bridgeLocation, bridgeName } = await import("../src/index");

describe("bridge location", () => {
  it("uses a known hint as given", () => {
    expect(bridgeLocation("weur")).toBe("weur");
    expect(bridgeLocation("afr")).toBe("afr");
  });

  it("falls back to weur for a missing or unknown value", () => {
    expect(bridgeLocation(undefined)).toBe("weur");
    expect(bridgeLocation("")).toBe("weur");
    expect(bridgeLocation("frankfurt")).toBe("weur");
  });

  it("puts the hint in the object name, so a new hint is a new object", () => {
    expect(bridgeName("weur")).toBe("primary-weur");
    expect(bridgeName("afr")).not.toBe(bridgeName("weur"));
  });
});
