import { afterEach, describe, expect, it, vi } from "vitest";
import { getSkyHero, registerSkyHero, subscribeSkyHero } from "./sky-hero";

let cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.forEach((off) => off());
  cleanups = [];
});

describe("the sky hero registry", () => {
  it("starts empty, and holds the place of the hero that registered", () => {
    expect(getSkyHero()).toBeNull();
    const off = registerSkyHero({ name: "Harare", slug: "harare" });
    expect(getSkyHero()).toEqual({
      place: { name: "Harare", slug: "harare" },
    });
    off();
    expect(getSkyHero()).toBeNull();
  });

  it("holds a hero without a place (the loading skeleton)", () => {
    cleanups.push(registerSkyHero(null));
    expect(getSkyHero()).toEqual({ place: null });
  });

  it("tells its listeners about each change, until they leave", () => {
    const listener = vi.fn();
    const leave = subscribeSkyHero(listener);
    registerSkyHero(null)();
    expect(listener).toHaveBeenCalledTimes(2);
    leave();
    registerSkyHero(null)();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("is not undone by an older hero unmounting after a newer one registered (the skeleton giving way to the hero)", () => {
    const skeleton = registerSkyHero(null);
    cleanups.push(registerSkyHero({ name: "Harare" }));
    skeleton();
    expect(getSkyHero()?.place?.name).toBe("Harare");
  });
});
