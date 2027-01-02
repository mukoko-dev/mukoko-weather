import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const vercel = JSON.parse(
  readFileSync(resolve(__dirname, "../../vercel.json"), "utf-8"),
) as { regions?: unknown };

describe("vercel.json function region (issue 551)", () => {
  // The app's on-demand pages run as Vercel functions and read MongoDB Atlas.
  // Without `regions`, the project's default region applies (Washington DC
  // unless the project says otherwise). The Atlas cluster moves from AWS
  // af-south-1 (Cape Town) to eu-central-1 (Frankfurt) because Fly closes
  // Johannesburg compute (nyuchi/data-infra#209), so the functions follow it to
  // `fra1`, Vercel's Frankfurt region: one database round trip per read stays
  // inside one region, which matters more than the visitor's first hop.
  it("pins the functions to Frankfurt, next to the database, one region", () => {
    expect(vercel.regions).toEqual(["fra1"]);
  });
});
