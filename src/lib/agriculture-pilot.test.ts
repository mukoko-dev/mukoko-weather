import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { selectPilotCropContext } from "./agriculture-pilot-context";

const fixture = JSON.parse(
  readFileSync("tests/fixtures/agriculture-context-harare-maize.json", "utf8"),
);

describe("Harare maize pilot fixture (test only)", () => {
  it("uses the exact Bundu crop mapping, not the Zea mays plant concept", () => {
    expect(fixture.crop).toEqual({
      label: "Maize",
      conceptId: "c_12332",
      conceptUri: "http://aims.fao.org/aos/agrovoc/c_12332",
      match: "skos:exactMatch",
    });
    expect(fixture.provenance.mapping).toMatchObject({
      repository: "bundu-labs/bundu-standards",
      path: "register/mappings/agrovoc-mapping.csv",
      blobSha: "40e56d75c9d0f386b375f85cb329f1a970eaebc3",
    });
  });

  it("keeps sample geography and crop dates explicitly unsuitable for advice", () => {
    expect(fixture.synthetic).toBe(true);
    expect(fixture.place).toEqual({
      id: "00000000-0000-4000-8000-000000000001",
      displayName: "Harare (demo)",
      countryCode: "ZW",
      timeZone: "Africa/Harare",
    });
    expect(fixture.provenance.calendar).toEqual({
      method: "synthetic",
      usableForFarmAdvice: false,
      validFrom: "2026-12-01T00:00:00.000Z",
      validUntil: "2027-01-01T00:00:00.000Z",
    });
    for (const months of Object.values(fixture.calendar)) {
      expect(months).toBeInstanceOf(Array);
      for (const month of months as number[]) {
        expect(Number.isInteger(month) && month >= 1 && month <= 12).toBe(true);
      }
    }
  });
});

describe("selectPilotCropContext", () => {
  const request = {
    mode: "preview",
    placeId: "00000000-0000-4000-8000-000000000001",
    cropConceptId: "c_12332",
    nowMs: Date.parse("2026-12-14T12:00:00Z"),
  } as const;

  it("returns the exact context and only allowlisted source fields", () => {
    const input = structuredClone(fixture);
    input.provenance.mapping.sourceUrl = "https://untrusted.example";
    const result = selectPilotCropContext(input, request);
    expect(result?.crop.conceptId).toBe("c_12332");
    expect(result?.provenance.calendar.usableForFarmAdvice).toBe(false);
    expect(result?.calendar).toEqual(fixture.calendar);
    expect(result?.provenance.mapping).not.toHaveProperty("sourceUrl");
    expect(result?.calendar).not.toBe(input.calendar);
  });

  it("returns no context for production, unknown keys or stale data", () => {
    for (const override of [
      { mode: "production" as const },
      { placeId: "harare--ksy4dd1" },
      { cropConceptId: "c_8504" },
      { nowMs: Date.parse("2027-01-01T00:00:00Z") },
      { nowMs: Date.parse("2026-11-30T23:59:59Z") },
      { nowMs: NaN },
    ]) {
      expect(
        selectPilotCropContext(fixture, { ...request, ...override }),
      ).toBeNull();
    }
  });

  it("rejects malformed or unpinned evidence", () => {
    for (const change of [
      (x: typeof fixture) => (x.synthetic = false),
      (x: typeof fixture) => (x.crop.conceptUri = "javascript:alert(1)"),
      (x: typeof fixture) => (x.crop.match = "skos:closeMatch"),
      (x: typeof fixture) => (x.provenance.mapping.blobSha = "unpinned"),
      (x: typeof fixture) => (x.provenance.calendar.usableForFarmAdvice = true),
      (x: typeof fixture) => (x.provenance.calendar.validUntil = "not a date"),
      (x: typeof fixture) => (x.calendar.plantingMonths = [13]),
    ]) {
      const input = structuredClone(fixture);
      change(input);
      expect(selectPilotCropContext(input, request)).toBeNull();
    }
  });
});
