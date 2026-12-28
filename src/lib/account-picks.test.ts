/** The browser's side of the two tabs: what a press and a failure do. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("@workos-inc/authkit-nextjs/components", () => ({ useAuth: vi.fn() }));

import { loadAccountPicks } from "./account-picks";
import {
  SYNC_START_WAIT_MS,
  setPersonSyncPass,
  syncPersonNow,
} from "./person-preferences-state";
import { useAppStore } from "./store";
import { setActivity } from "./use-shared-activities";

const fetchMock = vi.fn();
const chosen = () => useAppStore.getState().selectedActivities;

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  useAppStore.setState({ selectedActivities: [] });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  setPersonSyncPass(null);
});

describe("a press on an activity", () => {
  it("is saved on the account first, one id at a time, and shown after", async () => {
    fetchMock.mockImplementation(async () => {
      expect(chosen()).toEqual([]);
      return new Response(null, { status: 204 });
    });
    await setActivity("running", true, true);
    expect(chosen()).toEqual(["running"]);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      kind: "activities",
      id: "running",
      on: true,
    });
  });

  it("stays as it was when the account did not save it", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
    await expect(setActivity("running", true, true)).rejects.toThrow();
    expect(chosen()).toEqual([]);
  });

  it("is kept on this device when signed out, and sends nothing", async () => {
    await setActivity("running", true, false);
    expect(chosen()).toEqual(["running"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is not undone when the sync brought it here first", async () => {
    fetchMock.mockImplementation(async () => {
      useAppStore.setState({ selectedActivities: ["running"] });
      return new Response(null, { status: 204 });
    });
    await setActivity("running", true, true);
    expect(chosen()).toEqual(["running"]);
  });
});

describe("the account's picks", () => {
  it("are an error, never an empty list, when they were not read", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));
    await expect(loadAccountPicks()).rejects.toThrow();
    fetchMock.mockResolvedValue(Response.json({}));
    await expect(loadAccountPicks()).rejects.toThrow();
  });
});

describe("asking the sync for a pass now", () => {
  it("waits for the sync to start, and answers what it answers", async () => {
    const asked = syncPersonNow();
    setPersonSyncPass(async () => true);
    expect(await asked).toBe(true);
    setPersonSyncPass(async () => false);
    expect(await syncPersonNow()).toBe(false);
  });

  it("says it failed when the sync never starts", async () => {
    vi.useFakeTimers();
    const asked = syncPersonNow();
    await vi.advanceTimersByTimeAsync(SYNC_START_WAIT_MS);
    expect(await asked).toBe(false);
  });
});
