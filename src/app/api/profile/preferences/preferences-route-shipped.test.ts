/**
 * What ships: activities are saved for a signed-in person, saved places are
 * not, and the signed-out are refused. Nothing here mocks the switches:
 * changing one must change this file in the same pull request. How the route
 * answers with a switch off is in `preferences-route.test.ts`.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const withAuthMock = vi.hoisted(() => vi.fn());
vi.mock("@workos-inc/authkit-nextjs", () => ({ withAuth: withAuthMock }));

const rateLimitMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/user-rate-limit", () => ({ checkUserRateLimit: rateLimitMock }));

vi.mock("@/lib/observability", () => ({ logWarn: vi.fn(), logError: vi.fn() }));

const store = vi.hoisted(() => ({ read: vi.fn(), merge: vi.fn() }));
vi.mock("@/lib/person-preferences-store", () => ({
  personPreferencesStore: store,
}));

import { GET, PUT } from "./route";
import {
  PERSON_PREFERENCES_READY,
  PERSON_SAVED_PLACES_READY,
} from "@/lib/person-preferences-switches";
import { activity } from "@/lib/person-preferences-fixtures";

const SITE = "https://weather.mukoko.com";
const get = (headers: Record<string, string> = {}) =>
  new Request(`${SITE}/api/profile/preferences`, {
    method: "GET",
    headers,
  }) as never;
const put = () =>
  new Request(`${SITE}/api/profile/preferences`, {
    method: "PUT",
    headers: { "content-type": "application/json", origin: SITE },
    body: JSON.stringify({ activities: [activity()] }),
  }) as never;

beforeEach(() => {
  for (const m of [withAuthMock, rateLimitMock, store.read, store.merge])
    m.mockReset();
  withAuthMock.mockResolvedValue({ user: { id: "user_1" } });
  rateLimitMock.mockResolvedValue({ allowed: true });
});

describe("the route as shipped", () => {
  it("saves activities and not places", () => {
    expect(PERSON_PREFERENCES_READY).toBe(true);
    expect(PERSON_SAVED_PLACES_READY).toBe(false);
  });

  it("GET reads the signed-in person's own record", async () => {
    store.read.mockResolvedValue({ activities: [], savedPlaces: [] });
    const res = await GET(get());
    expect(res.status).toBe(200);
    expect(store.read).toHaveBeenCalledWith("user_1");
  });

  it("PUT merges into the signed-in person's own record", async () => {
    store.merge.mockResolvedValue({
      kind: "ok",
      stored: { activities: [activity()], savedPlaces: [] },
    });
    expect((await PUT(put())).status).toBe(200);
    expect(store.merge).toHaveBeenCalledTimes(1);
    expect(store.merge.mock.calls[0][0]).toBe("user_1");
  });

  it("is still 401 for the signed-out, and the CSRF guard still comes first", async () => {
    withAuthMock.mockResolvedValue({ user: null });
    expect((await GET(get())).status).toBe(401);
    expect((await PUT(put())).status).toBe(401);
    const crossSite = new Request(`${SITE}/api/profile/preferences`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: "{}",
    }) as never;
    expect((await PUT(crossSite)).status).toBe(403);
  });
});
