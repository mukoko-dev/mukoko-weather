/** A person's address goes to the Servers API and nowhere else. */
import { beforeEach, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({
  current: {} as { user?: { id: string }; accessToken?: string },
}));
vi.mock("@workos-inc/authkit-nextjs", () => ({
  withAuth: async () => session.current,
}));
vi.mock("@/lib/user-rate-limit", () => ({
  checkUserRateLimit: async () => ({ allowed: true }),
}));
const logged = vi.hoisted(() => vi.fn());
vi.mock("@/lib/observability", () => ({ logError: logged }));

import { areasOf } from "@/lib/addresses";
import {
  getMyAddressesAction,
  removeMyAddressAction,
  saveMyAddressAction,
} from "./address-actions";

const ADDRESS = "12 Acacia Avenue, Avondale, Harare";
const fetched = vi.fn();
const answer = (home: string | null) =>
  Response.json({
    data: { home: home && { address: home }, work: null, can_save: true },
  });
const apiCalls = () =>
  fetched.mock.calls.filter(([url]) => String(url).includes("nyuchiservers"));

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SERVERS_API_PERSON_KEY = "nyk_weather.nys_test";
  session.current = { user: { id: "user_1" }, accessToken: "token-1" };
  vi.stubGlobal("fetch", fetched);
});

it("reads them as the person, with this app's key", async () => {
  fetched.mockResolvedValue(answer(ADDRESS));
  expect(await getMyAddressesAction()).toEqual({
    home: ADDRESS,
    work: "",
    canSave: true,
  });
  const [url, init] = fetched.mock.calls[0];
  expect(url).toMatch(/\/v1\/identity\/person\/me\/addresses$/);
  expect(init).toMatchObject({
    cache: "no-store",
    headers: {
      Authorization: "Bearer token-1",
      "x-nyuchi-internal-key": "nyk_weather.nys_test",
    },
  });
});

it("asks nobody when signed out or without the key", async () => {
  session.current = {};
  expect(await getMyAddressesAction()).toBeNull();
  session.current = { user: { id: "user_1" }, accessToken: "token-1" };
  delete process.env.SERVERS_API_PERSON_KEY;
  expect(await getMyAddressesAction()).toBeNull();
  expect(await saveMyAddressAction("home", ADDRESS)).toEqual({ ok: false });
  expect(fetched).not.toHaveBeenCalled();
});

it("saves the address with a point, and tells the map only the area", async () => {
  fetched.mockImplementation(async (url: URL | string) => {
    if (String(url).includes("nyuchiservers")) return answer(ADDRESS);
    return new URL(url).searchParams.get("q") === "Avondale, Harare"
      ? Response.json([{ lat: "-17.8", lon: "31.03" }])
      : Response.json([]);
  });
  expect(await saveMyAddressAction("home", ` ${ADDRESS} `)).toEqual({
    ok: true,
  });
  const map = fetched.mock.calls.filter(([url]) => url instanceof URL);
  expect(map.map(([url]) => url.searchParams.get("q"))).toEqual([
    "Acacia Avenue, Avondale, Harare",
    "Avondale, Harare",
  ]);
  for (const [, init] of map) expect(init.cache).toBe("no-store");
  const [url, init] = apiCalls()[0];
  expect(url).toMatch(/addresses\/home$/);
  expect(init.method).toBe("PUT");
  expect(JSON.parse(init.body)).toEqual({
    address: ADDRESS,
    latitude: -17.8,
    longitude: 31.03,
  });
});

it("still saves when the map doesn't answer, and logs no address", async () => {
  fetched.mockImplementation(async (url: URL | string) => {
    if (url instanceof URL) throw new Error("down");
    return answer(ADDRESS);
  });
  expect(await saveMyAddressAction("work", ADDRESS)).toEqual({ ok: true });
  expect(JSON.parse(apiCalls()[0][1].body)).toEqual({ address: ADDRESS });

  fetched.mockResolvedValue(new Response(null, { status: 403 }));
  expect(await saveMyAddressAction("work", ADDRESS)).toEqual({ ok: false });
  expect(JSON.stringify(logged.mock.calls)).not.toContain("Acacia");
});

it("removes one", async () => {
  fetched.mockResolvedValue(answer(null));
  expect(await removeMyAddressAction("home")).toEqual({ ok: true });
  expect(fetched.mock.calls[0][1].method).toBe("DELETE");
});

it.each([
  ["another kind", "../profile", ADDRESS],
  ["an object", "home", { $ne: "" }],
  ["nothing", "home", "  "],
  ["too much", "home", "x".repeat(301)],
])("refuses %s", async (_what, kind, address) => {
  expect(await saveMyAddressAction(kind as "home", address as string)).toEqual({
    ok: false,
  });
  expect(fetched).not.toHaveBeenCalled();
});

it("has nothing to ask a map about one line with no town", () => {
  expect(areasOf("12 Acacia Avenue")).toEqual([]);
  expect(areasOf("Flat 3, 12, Harare")).toEqual(["Flat, Harare", "Harare"]);
});
