/** The signed-in person's own photo, for the top bar. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  withAuth: vi.fn(),
  limit: vi.fn(),
  getMyPicture: vi.fn(),
  logWarn: vi.fn(),
}));
vi.mock("@workos-inc/authkit-nextjs", () => ({ withAuth: m.withAuth }));
vi.mock("@/lib/user-rate-limit", () => ({ checkUserRateLimit: m.limit }));
vi.mock("@/lib/observability", () => ({ logWarn: m.logWarn }));
vi.mock("@/lib/profile", () => ({ getMyPicture: m.getMyPicture }));

import { GET } from "./route";

const PHOTO = "https://profile-images.mukoko.com/person/p1/avatar-1.jpg";
const get = (headers = {}) =>
  GET(
    new Request("https://weather.mukoko.com/api/profile/picture", {
      headers,
    }) as never,
  );

beforeEach(() => {
  for (const mock of Object.values(m)) mock.mockReset();
  m.withAuth.mockResolvedValue({ user: { id: "user_1" } });
  m.limit.mockResolvedValue({ allowed: true });
});

describe("GET /api/profile/picture", () => {
  it.each([PHOTO, null])(
    "answers the signed-in person's own photo (%s), never kept by a cache",
    async (picture) => {
      m.getMyPicture.mockResolvedValue(picture);
      const res = await get();
      expect(await res.json()).toEqual({ picture });
      expect(res.headers.get("cache-control")).toBe("private, no-store");
      expect(m.getMyPicture).toHaveBeenCalledWith("user_1");
    },
  );

  it("never answers a failed read as no photo, nor logs what it said", async () => {
    m.getMyPicture.mockRejectedValue(new Error("mongodb://secret"));
    const res = await get();
    expect(res.status).toBe(503);
    expect(await res.text()).not.toContain("secret");
    expect(JSON.stringify(m.logWarn.mock.calls)).not.toContain("secret");
  });

  it("reads nothing for anyone else", async () => {
    m.withAuth.mockResolvedValue({ user: null });
    expect((await get()).status).toBe(401);
    expect((await get({ cookie: "wos-session=sealed" })).status).toBe(503);
    m.withAuth.mockResolvedValue({ user: { id: "user_1" } });
    m.limit.mockResolvedValue({ allowed: false, retryAfterSeconds: 9 });
    expect((await get()).headers.get("retry-after")).toBe("9");
    expect(m.getMyPicture).not.toHaveBeenCalled();
  });
});
