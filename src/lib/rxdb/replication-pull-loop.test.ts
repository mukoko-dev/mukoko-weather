import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PREFS_PULL_BATCH_SIZE } from "./device-profile";

/**
 * RxDB ends a pull round only when a batch is SMALLER than the batch size, and
 * asks again at once when it is exactly as big. The preferences pull returns
 * one document, so a batch size of 1 made it repeat for as long as the tab was
 * open: about three GET /v1/devices/{id} a second on the live site (#639).
 */
describe("the preferences pull ends after one read", () => {
  const source = readFileSync(resolve(__dirname, "replication.ts"), "utf-8");
  const pullBlock = source.slice(source.indexOf("pull: {"));

  it("has a batch size above the one document its handler returns", () => {
    expect(PREFS_PULL_BATCH_SIZE).toBeGreaterThan(1);
  });

  it("the pull uses that batch size, not a literal 1", () => {
    expect(pullBlock).toMatch(/batchSize:\s*PREFS_PULL_BATCH_SIZE/);
    expect(pullBlock).not.toMatch(/batchSize:\s*1\b/);
  });

  it("the handler never returns more than one document per call", () => {
    // Both exits return an array of zero or one documents.
    const returns = [...pullBlock.matchAll(/documents:\s*(\[[^\]]*\])/g)].map(
      (m) => m[1],
    );
    expect(returns.length).toBeGreaterThan(0);
    for (const r of returns) expect(r).toMatch(/^\[(doc)?\]$/);
  });
});
