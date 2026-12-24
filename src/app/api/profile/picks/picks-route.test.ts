/** One person's interests and activities, one press at a time. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  withAuth: vi.fn(),
  limit: vi.fn(),
  readPicks: vi.fn(),
  savePick: vi.fn(),
  logWarn: vi.fn(),
}));
vi.mock("@workos-inc/authkit-nextjs", () => ({ withAuth: m.withAuth }));
vi.mock("@/lib/user-rate-limit", () => ({ checkUserRateLimit: m.limit }));
vi.mock("@/lib/observability", () => ({
  logWarn: m.logWarn,
  logError: vi.fn(),
}));
vi.mock("@/lib/person-picks-store", () => ({
  readPicks: m.readPicks,
  savePick: m.savePick,
}));

import { GET, PUT } from "./route";

const URL = "https://weather.mukoko.com/api/profile/picks";
const get = (headers = {}) => GET(new Request(URL, { headers }) as never);
const put = (body: unknown, headers = {}) =>
  PUT(
    new Request(URL, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        origin: "https://weather.mukoko.com",
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }) as never,
  );
const pick = { kind: "activities", id: "crop-farming", on: true };

beforeEach(() => {
  for (const mock of Object.values(m)) mock.mockReset();
  m.withAuth.mockResolvedValue({ user: { id: "user_1" } });
  m.limit.mockResolvedValue({ allowed: true });
  m.savePick.mockResolvedValue(true);
});

describe("reading", () => {
  it("answers the signed-in person's own picks, never kept by a cache", async () => {
    const picks = { interests: ["agriculture"], activities: ["running"] };
    m.readPicks.mockResolvedValue(picks);
    const res = await get();
    expect(await res.json()).toEqual(picks);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(m.readPicks).toHaveBeenCalledWith("user_1");
  });

  it("never answers a failed read as an empty list", async () => {
    m.readPicks.mockRejectedValue(new Error("mongodb://secret"));
    const res = await get();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("secret");
    expect(JSON.stringify(m.logWarn.mock.calls)).not.toContain("secret");
    m.readPicks.mockResolvedValue(null);
    expect((await get()).status).toBe(404);
  });
});

describe("saving", () => {
  it("saves the one pick on the signed-in person's record", async () => {
    expect((await put(pick)).status).toBe(204);
    expect(m.savePick.mock.calls).toEqual([
      ["user_1", "activities", "crop-farming", true],
    ]);
  });

  it("adds only what the shared list has, and removes anything", async () => {
    expect((await put({ ...pick, id: "made-up" })).status).toBe(400);
    expect((await put({ ...pick, kind: "interests" })).status).toBe(400);
    expect(m.savePick).not.toHaveBeenCalled();
    expect((await put({ ...pick, id: "made-up", on: false })).status).toBe(204);
  });

  it.each([
    "not json",
    "null",
    {},
    { ...pick, kind: "name" },
    { ...pick, id: 7 },
    { ...pick, id: "" },
    { ...pick, on: "yes" },
    { ...pick, on: false, id: "x".repeat(81) },
  ])("refuses %j", async (body) => {
    expect((await put(body)).status).toBe(400);
    expect(m.savePick).not.toHaveBeenCalled();
  });

  it("says so when it was not saved", async () => {
    m.savePick.mockResolvedValue(false);
    expect((await put(pick)).status).toBe(404);
    m.savePick.mockRejectedValue(new Error("down"));
    expect((await put(pick)).status).toBe(503);
  });

  it("refuses another site, a large body and too many presses", async () => {
    expect((await put(pick, { origin: "https://evil.example" })).status).toBe(
      403,
    );
    expect((await put({ ...pick, more: "x".repeat(2000) })).status).toBe(413);
    m.limit.mockResolvedValue({ allowed: false, retryAfterSeconds: 9 });
    const res = await put(pick);
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("9");
    expect(m.savePick).not.toHaveBeenCalled();
  });
});

it("is for signed-in people only", async () => {
  m.withAuth.mockResolvedValue({ user: null });
  expect((await get()).status).toBe(401);
  expect((await put(pick)).status).toBe(401);
  // A cookie that could not be read is not the same as signed out.
  expect((await get({ cookie: "wos-session=x" })).status).toBe(503);
  expect(m.readPicks).not.toHaveBeenCalled();
  expect(m.savePick).not.toHaveBeenCalled();
});
