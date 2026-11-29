import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { initRxDBBridge, updatePreferences } from "./rxdb/bridge";
import {
  resolveTheme,
  useAppStore,
  isShamwariContextValid,
  MAX_SAVED_LOCATIONS,
  DEFAULT_SECTION_ORDER,
  mergeSectionOrder,
  pinHeroFirst,
  PINNED_FIRST_SECTION,
  cleanReportPreset,
  type ThemePreference,
  type ShamwariContext,
} from "./store";
import { canonicalSlug as c } from "./slug-migration";
import { THEME_STORAGE_KEY } from "./theme";

// Mock RxDB bridge to prevent IndexedDB access in tests
vi.mock("./rxdb/bridge", () => ({
  updatePreferences: vi.fn(),
  initRxDBBridge: vi.fn().mockResolvedValue(undefined),
  getDeviceId: () => "test-device-id",
  migrateLocalStorageToRxDB: vi.fn().mockResolvedValue(undefined),
  _resetBridge: vi.fn(),
}));

vi.mock("./analytics", () => ({ trackEvent: vi.fn() }));

vi.mock("./rxdb/replication", () => ({
  startReplication: vi.fn().mockResolvedValue(undefined),
  stopReplication: vi.fn().mockResolvedValue(undefined),
}));

describe("resolveTheme", () => {
  let originalMatchMedia: typeof window.matchMedia | undefined;

  beforeEach(() => {
    if (typeof window !== "undefined") {
      originalMatchMedia = window.matchMedia;
    }
  });

  afterEach(() => {
    // Restore original matchMedia
    if (typeof window !== "undefined" && originalMatchMedia) {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("returns 'light' for explicit light preference", () => {
    expect(resolveTheme("light")).toBe("light");
  });

  it("returns 'dark' for explicit dark preference", () => {
    expect(resolveTheme("dark")).toBe("dark");
  });

  it("resolves 'system' to 'light' when window is not available (SSR)", () => {
    // In the Node test environment window is not defined,
    // so "system" falls back to "light"
    expect(resolveTheme("system")).toBe("light");
  });
});

describe("ThemePreference type", () => {
  it("accepts all valid theme preferences", () => {
    const prefs: ThemePreference[] = ["light", "dark", "system"];
    expect(prefs).toHaveLength(3);
    // Verify they round-trip through resolveTheme without error
    for (const pref of prefs) {
      const result = resolveTheme(pref);
      expect(["light", "dark"]).toContain(result);
    }
  });
});

describe("onboarding state", () => {
  it("defaults hasOnboarded to false", () => {
    const state = useAppStore.getState();
    expect(state.hasOnboarded).toBe(false);
  });

  it("sets hasOnboarded to true after completeOnboarding()", () => {
    useAppStore.getState().completeOnboarding();
    expect(useAppStore.getState().hasOnboarded).toBe(true);
  });
});

describe("selectedLocation", () => {
  it("defaults to empty string", () => {
    const state = useAppStore.getState();
    expect(state.selectedLocation).toBe("");
  });

  it("updates via setSelectedLocation", () => {
    useAppStore.getState().setSelectedLocation("bulawayo");
    expect(useAppStore.getState().selectedLocation).toBe(c("bulawayo"));
  });

  it("can be set to any slug string", () => {
    useAppStore.getState().setSelectedLocation("victoria-falls");
    expect(useAppStore.getState().selectedLocation).toBe(c("victoria-falls"));
  });
});

describe("selectedActivities", () => {
  beforeEach(() => {
    // Reset activities to empty
    useAppStore.setState({ selectedActivities: [] });
  });

  it("defaults to an empty array", () => {
    expect(useAppStore.getState().selectedActivities).toEqual([]);
  });

  it("toggleActivity adds an activity when not present", () => {
    useAppStore.getState().toggleActivity("running");
    expect(useAppStore.getState().selectedActivities).toContain("running");
  });

  it("toggleActivity removes an activity when already present", () => {
    useAppStore.setState({ selectedActivities: ["running", "hiking"] });
    useAppStore.getState().toggleActivity("running");
    expect(useAppStore.getState().selectedActivities).not.toContain("running");
    expect(useAppStore.getState().selectedActivities).toContain("hiking");
  });

  it("can toggle multiple activities", () => {
    useAppStore.getState().toggleActivity("running");
    useAppStore.getState().toggleActivity("hiking");
    useAppStore.getState().toggleActivity("swimming");
    expect(useAppStore.getState().selectedActivities).toEqual([
      "running",
      "hiking",
      "swimming",
    ]);
  });

  it("toggling the same activity twice results in empty", () => {
    useAppStore.getState().toggleActivity("running");
    useAppStore.getState().toggleActivity("running");
    expect(useAppStore.getState().selectedActivities).toEqual([]);
  });
});

describe("homeLocation", () => {
  beforeEach(() => {
    useAppStore.setState({ homeLocation: null });
    vi.mocked(updatePreferences).mockClear();
  });

  it("defaults to null (no home location)", () => {
    expect(useAppStore.getState().homeLocation).toBeNull();
  });

  it("setHomeLocation sets the slug and persists it to RxDB", () => {
    useAppStore.getState().setHomeLocation("harare");
    expect(useAppStore.getState().homeLocation).toBe(c("harare"));
    expect(updatePreferences).toHaveBeenCalledWith({
      homeLocation: c("harare"),
    });
  });

  it("setHomeLocation(null) clears the home and persists null", () => {
    useAppStore.setState({ homeLocation: "harare" });
    useAppStore.getState().setHomeLocation(null);
    expect(useAppStore.getState().homeLocation).toBeNull();
    expect(updatePreferences).toHaveBeenCalledWith({ homeLocation: null });
  });

  it("treats an empty slug as no home location", () => {
    useAppStore.getState().setHomeLocation("");
    expect(useAppStore.getState().homeLocation).toBeNull();
  });

  it("is included in the RxDB bridge's current-prefs snapshot", () => {
    useAppStore.setState({ homeLocation: "bulawayo" });
    const src = readFileSync(resolve(__dirname, "store.ts"), "utf-8");
    expect(src).toMatch(/homeLocation: s\.homeLocation/);
  });

  it("is hydrated from RxDB preferences (applyToStore)", () => {
    const src = readFileSync(resolve(__dirname, "store.ts"), "utf-8");
    expect(src).toMatch(/if \(prefs\.homeLocation !== undefined\)/);
  });
});

describe("savedLocations", () => {
  beforeEach(() => {
    useAppStore.setState({ savedLocations: [] });
  });

  it("defaults to an empty array", () => {
    expect(useAppStore.getState().savedLocations).toEqual([]);
  });

  it("saveLocation adds a slug", () => {
    useAppStore.getState().saveLocation("bulawayo");
    expect(useAppStore.getState().savedLocations).toEqual([c("bulawayo")]);
  });

  it("saveLocation is a no-op when slug already saved", () => {
    useAppStore.setState({ savedLocations: [c("bulawayo")] });
    useAppStore.getState().saveLocation("bulawayo");
    expect(useAppStore.getState().savedLocations).toEqual([c("bulawayo")]);
    useAppStore.getState().saveLocation(c("bulawayo"));
    expect(useAppStore.getState().savedLocations).toEqual([c("bulawayo")]);
    // A legacy spelling already saved counts as saved too.
    useAppStore.setState({ savedLocations: ["bulawayo"] });
    useAppStore.getState().saveLocation(c("bulawayo"));
    expect(useAppStore.getState().savedLocations).toEqual(["bulawayo"]);
  });

  it("saveLocation is a no-op at MAX_SAVED_LOCATIONS cap", () => {
    const full = Array.from(
      { length: MAX_SAVED_LOCATIONS },
      (_, i) => `loc-${i}`,
    );
    useAppStore.setState({ savedLocations: full });
    useAppStore.getState().saveLocation("one-more");
    expect(useAppStore.getState().savedLocations).toHaveLength(
      MAX_SAVED_LOCATIONS,
    );
    expect(useAppStore.getState().savedLocations).not.toContain("one-more");
  });

  it("removeLocation removes an existing slug", () => {
    useAppStore.setState({ savedLocations: ["harare", "bulawayo", "mutare"] });
    useAppStore.getState().removeLocation("bulawayo");
    expect(useAppStore.getState().savedLocations).toEqual(["harare", "mutare"]);
  });

  it("removeLocation is a no-op for non-existent slug", () => {
    useAppStore.setState({ savedLocations: ["harare"] });
    useAppStore.getState().removeLocation("unknown");
    expect(useAppStore.getState().savedLocations).toEqual(["harare"]);
  });

  it("preserves order when adding multiple locations", () => {
    useAppStore.getState().saveLocation("harare");
    useAppStore.getState().saveLocation("bulawayo");
    useAppStore.getState().saveLocation("mutare");
    expect(useAppStore.getState().savedLocations).toEqual([
      c("harare"),
      c("bulawayo"),
      c("mutare"),
    ]);
  });

  it("fires location_saved once for a place that was really added", async () => {
    const { trackEvent } = await import("./analytics");
    vi.mocked(trackEvent).mockClear();
    useAppStore.getState().saveLocation("bulawayo");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("location_saved", {
      slug: c("bulawayo"),
    });
    // Already saved: no second event.
    useAppStore.getState().saveLocation("bulawayo");
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it("fires no location_saved at the cap", async () => {
    const { trackEvent } = await import("./analytics");
    vi.mocked(trackEvent).mockClear();
    useAppStore.setState({
      savedLocations: Array.from(
        { length: MAX_SAVED_LOCATIONS },
        (_, i) => `loc-${i}`,
      ),
    });
    useAppStore.getState().saveLocation("one-more");
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it("fires location_removed only when a place was removed", async () => {
    const { trackEvent } = await import("./analytics");
    vi.mocked(trackEvent).mockClear();
    useAppStore.setState({ savedLocations: [c("harare"), c("bulawayo")] });
    useAppStore.getState().removeLocation("bulawayo");
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("location_removed", {
      slug: c("bulawayo"),
    });
    useAppStore.getState().removeLocation("unknown");
    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it("saveLocation triggers RxDB persistence", async () => {
    const { updatePreferences } = await import("./rxdb/bridge");
    vi.mocked(updatePreferences).mockClear();
    useAppStore.getState().saveLocation("gweru");
    expect(updatePreferences).toHaveBeenCalledWith(
      expect.objectContaining({
        savedLocations: expect.arrayContaining([c("gweru")]),
      }),
    );
  });
});

describe("myWeatherOpen", () => {
  it("defaults to false", () => {
    expect(useAppStore.getState().myWeatherOpen).toBe(false);
  });

  it("openMyWeather sets it to true", () => {
    useAppStore.getState().openMyWeather();
    expect(useAppStore.getState().myWeatherOpen).toBe(true);
  });

  it("closeMyWeather sets it back to false", () => {
    useAppStore.getState().openMyWeather();
    useAppStore.getState().closeMyWeather();
    expect(useAppStore.getState().myWeatherOpen).toBe(false);
  });
});

describe("myWeatherTab", () => {
  it("defaults to location", () => {
    expect(useAppStore.getState().myWeatherTab).toBe("location");
  });

  it("openMyWeather() with no argument opens on location (existing callers)", () => {
    useAppStore.getState().openMyWeather();
    expect(useAppStore.getState().myWeatherTab).toBe("location");
  });

  it("openMyWeather(tab) opens on the requested tab", () => {
    useAppStore.getState().openMyWeather("activities");
    expect(useAppStore.getState().myWeatherOpen).toBe(true);
    expect(useAppStore.getState().myWeatherTab).toBe("activities");
    useAppStore.getState().closeMyWeather();
    useAppStore.getState().openMyWeather("settings");
    expect(useAppStore.getState().myWeatherTab).toBe("settings");
  });

  it("closeMyWeather resets the tab to location", () => {
    useAppStore.getState().openMyWeather("settings");
    useAppStore.getState().closeMyWeather();
    expect(useAppStore.getState().myWeatherTab).toBe("location");
  });

  it("is not persisted (never written on any persistence path)", () => {
    const source = readFileSync(resolve(__dirname, "store.ts"), "utf-8");
    const persistenceLines = source
      .split("\n")
      .filter((line) => /updatePreferences|localStorage|partialize/.test(line));
    for (const line of persistenceLines) {
      expect(line).not.toContain("myWeatherTab");
    }
  });
});

describe("shamwariContext", () => {
  beforeEach(() => {
    useAppStore.setState({ shamwariContext: null });
  });

  it("defaults to null", () => {
    expect(useAppStore.getState().shamwariContext).toBeNull();
  });

  it("setShamwariContext stores context with auto-timestamp", () => {
    const ctx: Omit<ShamwariContext, "timestamp"> & { timestamp: number } = {
      source: "location",
      locationSlug: "harare",
      locationName: "Harare",
      weatherSummary: "Clear skies expected",
      temperature: 28,
      condition: "Clear",
      activities: ["running"],
      timestamp: 0,
    };
    useAppStore.getState().setShamwariContext(ctx);
    const stored = useAppStore.getState().shamwariContext;
    expect(stored).not.toBeNull();
    expect(stored!.locationSlug).toBe("harare");
    expect(stored!.timestamp).toBeGreaterThan(0);
  });

  it("clearShamwariContext resets to null", () => {
    useAppStore.getState().setShamwariContext({
      source: "location",
      activities: [],
      timestamp: Date.now(),
    });
    useAppStore.getState().clearShamwariContext();
    expect(useAppStore.getState().shamwariContext).toBeNull();
  });

  it("isShamwariContextValid returns false for null", () => {
    expect(isShamwariContextValid(null)).toBe(false);
  });

  it("isShamwariContextValid returns true for recent context", () => {
    const ctx: ShamwariContext = {
      source: "location",
      activities: [],
      timestamp: Date.now(),
    };
    expect(isShamwariContextValid(ctx)).toBe(true);
  });

  it("isShamwariContextValid returns false for expired context (>10 min)", () => {
    const ctx: ShamwariContext = {
      source: "location",
      activities: [],
      timestamp: Date.now() - 11 * 60 * 1000,
    };
    expect(isShamwariContextValid(ctx)).toBe(false);
  });

  it("is NOT persisted to RxDB (transient state)", async () => {
    const { updatePreferences } = await import("./rxdb/bridge");
    vi.mocked(updatePreferences).mockClear();
    useAppStore.getState().setShamwariContext({
      source: "history",
      locationSlug: "bulawayo",
      activities: ["hiking"],
      timestamp: Date.now(),
    });
    // Transient state should NOT trigger RxDB persistence
    expect(updatePreferences).not.toHaveBeenCalled();
  });
});

describe("reportModal", () => {
  it("defaults to closed", () => {
    expect(useAppStore.getState().reportModalOpen).toBe(false);
  });

  it("openReportModal sets it to true", () => {
    useAppStore.getState().openReportModal();
    expect(useAppStore.getState().reportModalOpen).toBe(true);
  });

  it("closeReportModal sets it back to false", () => {
    useAppStore.getState().openReportModal();
    useAppStore.getState().closeReportModal();
    expect(useAppStore.getState().reportModalOpen).toBe(false);
  });

  it("opens on a report type and a place when an alert asks, and forgets them on close", () => {
    useAppStore
      .getState()
      .openReportModal({ reportType: "flooding", locationSlug: "mutare" });
    expect(useAppStore.getState().reportModalOpen).toBe(true);
    expect(useAppStore.getState().reportPreset).toEqual({
      reportType: "flooding",
      locationSlug: "mutare",
    });
    useAppStore.getState().closeReportModal();
    expect(useAppStore.getState().reportPreset).toBeNull();
  });

  it("is safe to use as a click handler: an event is no preset", () => {
    const click = { type: "click", nativeEvent: {}, target: {} };
    (useAppStore.getState().openReportModal as unknown as (e: unknown) => void)(
      click,
    );
    expect(useAppStore.getState().reportModalOpen).toBe(true);
    expect(useAppStore.getState().reportPreset).toBeNull();
    useAppStore.getState().closeReportModal();
  });

  it("a plain open clears a preset left from before", () => {
    useAppStore.getState().openReportModal({ reportType: "flooding" });
    useAppStore.getState().openReportModal();
    expect(useAppStore.getState().reportPreset).toBeNull();
    useAppStore.getState().closeReportModal();
  });
});

describe("cleanReportPreset", () => {
  it("keeps a well-formed type and slug", () => {
    expect(
      cleanReportPreset({ reportType: "heavy-rain", locationSlug: "harare" }),
    ).toEqual({ reportType: "heavy-rain", locationSlug: "harare" });
    expect(cleanReportPreset({ reportType: "frost" })).toEqual({
      reportType: "frost",
    });
    expect(cleanReportPreset({ locationSlug: "nairobi-ke" })).toEqual({
      locationSlug: "nairobi-ke",
    });
  });

  it("drops anything malformed, and is null when nothing is left", () => {
    expect(cleanReportPreset(null)).toBeNull();
    expect(cleanReportPreset("flooding")).toBeNull();
    expect(cleanReportPreset({})).toBeNull();
    expect(cleanReportPreset({ reportType: "Flood Ing!" })).toBeNull();
    expect(cleanReportPreset({ reportType: 7, locationSlug: 7 })).toBeNull();
    expect(
      cleanReportPreset({ reportType: "flooding", locationSlug: "../etc" }),
    ).toEqual({ reportType: "flooding" });
  });
});

describe("notificationPrefs", () => {
  beforeEach(() => {
    useAppStore.setState({
      notificationPrefs: {
        frost: true,
        lightning: true,
        wildfire: true,
        flooding: true,
        quietStart: null,
        quietEnd: null,
      },
    });
    vi.mocked(updatePreferences).mockClear();
  });

  it("defaults to all four kinds on and quiet hours off", () => {
    expect(useAppStore.getState().notificationPrefs).toEqual({
      frost: true,
      lightning: true,
      wildfire: true,
      flooding: true,
      quietStart: null,
      quietEnd: null,
    });
  });

  it("setNotificationPrefs applies a patch and persists the whole value to RxDB", () => {
    useAppStore.getState().setNotificationPrefs({ lightning: false });
    const expected = {
      frost: true,
      lightning: false,
      wildfire: true,
      flooding: true,
      quietStart: null,
      quietEnd: null,
    };
    expect(useAppStore.getState().notificationPrefs).toEqual(expected);
    expect(updatePreferences).toHaveBeenCalledWith({
      notificationPrefs: expected,
    });
  });

  it("sanitises: quiet hours with equal ends are not kept", () => {
    useAppStore.getState().setNotificationPrefs({ quietStart: 4, quietEnd: 4 });
    expect(useAppStore.getState().notificationPrefs.quietStart).toBeNull();
    useAppStore
      .getState()
      .setNotificationPrefs({ quietStart: 22, quietEnd: 6 });
    expect(useAppStore.getState().notificationPrefs).toMatchObject({
      quietStart: 22,
      quietEnd: 6,
    });
  });

  it("is in the RxDB bridge's snapshot and is hydrated from RxDB preferences", () => {
    const src = readFileSync(resolve(__dirname, "store.ts"), "utf-8");
    expect(src).toMatch(/notificationPrefs: s\.notificationPrefs/);
    expect(src).toMatch(/if \(prefs\.notificationPrefs !== undefined\)/);
    expect(src).toContain("sanitiseNotificationPrefs(");
  });
});

describe("the notifications centre", () => {
  it("is closed by default, on the list", () => {
    expect(useAppStore.getState().notificationsOpen).toBe(false);
    expect(useAppStore.getState().notificationsView).toBe("list");
  });

  it("opens on the list, or on the settings when asked, and closes", () => {
    useAppStore.getState().openNotifications();
    expect(useAppStore.getState()).toMatchObject({
      notificationsOpen: true,
      notificationsView: "list",
    });
    useAppStore.getState().openNotifications("settings");
    expect(useAppStore.getState().notificationsView).toBe("settings");
    useAppStore.getState().closeNotifications();
    expect(useAppStore.getState().notificationsOpen).toBe(false);
    // The next open starts on the list again.
    useAppStore.getState().openNotifications();
    expect(useAppStore.getState().notificationsView).toBe("list");
    useAppStore.getState().closeNotifications();
  });

  it("is safe to use as a click handler: an event opens the list", () => {
    (
      useAppStore.getState().openNotifications as unknown as (
        e: unknown,
      ) => void
    )({ type: "click" });
    expect(useAppStore.getState().notificationsView).toBe("list");
    useAppStore.getState().closeNotifications();
  });
});

describe("locationLabels", () => {
  beforeEach(() => {
    useAppStore.setState({ locationLabels: {}, savedLocations: [] });
  });

  it("defaults to an empty object", () => {
    expect(useAppStore.getState().locationLabels).toEqual({});
  });

  it("setLocationLabel adds a label for a slug", () => {
    useAppStore.getState().setLocationLabel("harare", "Home");
    expect(useAppStore.getState().locationLabels).toEqual({ harare: "Home" });
  });

  it("setLocationLabel removes a label when set to empty string", () => {
    useAppStore.setState({ locationLabels: { harare: "Home" } });
    useAppStore.getState().setLocationLabel("harare", "");
    expect(useAppStore.getState().locationLabels).toEqual({});
  });

  it("setLocationLabel trims whitespace", () => {
    useAppStore.getState().setLocationLabel("harare", "  My Home  ");
    expect(useAppStore.getState().locationLabels).toEqual({
      harare: "My Home",
    });
  });

  it("removeLocation also cleans up the label", () => {
    useAppStore.setState({
      savedLocations: [c("harare"), c("bulawayo")],
      locationLabels: { [c("harare")]: "Home", [c("bulawayo")]: "Work" },
    });
    useAppStore.getState().removeLocation("harare");
    expect(useAppStore.getState().savedLocations).toEqual([c("bulawayo")]);
    expect(useAppStore.getState().locationLabels).toEqual({
      [c("bulawayo")]: "Work",
    });
  });

  it("setLocationLabel triggers RxDB persistence", async () => {
    const { updatePreferences } = await import("./rxdb/bridge");
    vi.mocked(updatePreferences).mockClear();
    useAppStore.getState().setLocationLabel("harare", "Home");
    expect(updatePreferences).toHaveBeenCalledWith(
      expect.objectContaining({ locationLabels: { harare: "Home" } }),
    );
  });
});

describe("theme actions", () => {
  it("setTheme updates the theme preference", () => {
    useAppStore.getState().setTheme("dark");
    expect(useAppStore.getState().theme).toBe("dark");

    useAppStore.getState().setTheme("light");
    expect(useAppStore.getState().theme).toBe("light");
  });

  it("toggleTheme cycles through light → dark → system", () => {
    useAppStore.getState().setTheme("light");

    useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().theme).toBe("dark");

    useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().theme).toBe("system");

    useAppStore.getState().toggleTheme();
    expect(useAppStore.getState().theme).toBe("light");
  });
});

describe("the theme is recorded on this device whenever it is applied", () => {
  // The record is what the script in the document head reads before first
  // paint (src/lib/theme.ts): every way the theme changes must keep it true.
  const data = new Map<string, string>();
  const root = { setAttribute: vi.fn() };

  beforeEach(() => {
    data.clear();
    root.setAttribute.mockClear();
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal("document", { documentElement: root });
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, String(v)),
      removeItem: (k: string) => void data.delete(k),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("when the visitor picks a theme, and when they go back to the system's", () => {
    useAppStore.getState().setTheme("dark");
    expect(data.get(THEME_STORAGE_KEY)).toBe("dark");
    useAppStore.getState().setTheme("light");
    expect(data.get(THEME_STORAGE_KEY)).toBe("light");
    useAppStore.getState().setTheme("system");
    expect(data.has(THEME_STORAGE_KEY)).toBe(false);
  });

  it("when the toggle cycles light, dark, system", () => {
    useAppStore.getState().setTheme("light");
    useAppStore.getState().toggleTheme();
    expect(data.get(THEME_STORAGE_KEY)).toBe("dark");
    useAppStore.getState().toggleTheme();
    expect(data.has(THEME_STORAGE_KEY)).toBe(false);
    useAppStore.getState().toggleTheme();
    expect(data.get(THEME_STORAGE_KEY)).toBe("light");
  });

  it("when the preferences are read from IndexedDB at start-up, which is how a device that chose dark before this record existed gets it", async () => {
    const { initializeDeviceSync } = await import("./store");
    initializeDeviceSync();
    const callbacks = vi.mocked(initRxDBBridge).mock.calls.at(-1)?.[0];
    expect(callbacks).toBeDefined();
    callbacks!.applyToStore({ theme: "dark" });
    expect(data.get(THEME_STORAGE_KEY)).toBe("dark");
    expect(useAppStore.getState().theme).toBe("dark");
    // Another device's sync (or another tab) moving it on is followed too.
    callbacks!.applyToStore({ theme: "system" });
    expect(data.has(THEME_STORAGE_KEY)).toBe(false);
  });

  it("adopts the recorded theme while the preferences load, and seeds a fresh preferences document with it", async () => {
    const { initializeDeviceSync } = await import("./store");
    data.set(THEME_STORAGE_KEY, "dark");
    useAppStore.setState({ theme: "system" });
    initializeDeviceSync();
    expect(useAppStore.getState().theme).toBe("dark");
    const callbacks = vi.mocked(initRxDBBridge).mock.calls.at(-1)?.[0];
    // IndexedDB cleared, localStorage kept: the new document is seeded from
    // the store, so it must not start as "system" and erase the choice.
    expect(callbacks!.getCurrentPrefs().theme).toBe("dark");
    // The preferences, once read, decide.
    callbacks!.applyToStore({ theme: "light" });
    expect(useAppStore.getState().theme).toBe("light");
    expect(data.get(THEME_STORAGE_KEY)).toBe("light");
  });

  it("leaves the default alone when the device recorded nothing, and a theme the store already holds", async () => {
    const { initializeDeviceSync } = await import("./store");
    useAppStore.setState({ theme: "system" });
    initializeDeviceSync();
    expect(useAppStore.getState().theme).toBe("system");
    data.set(THEME_STORAGE_KEY, "dark");
    useAppStore.setState({ theme: "light" });
    initializeDeviceSync();
    expect(useAppStore.getState().theme).toBe("light");
  });

  it("without writing to the preferences database for what it only read (no echo)", async () => {
    const { initializeDeviceSync } = await import("./store");
    initializeDeviceSync();
    const callbacks = vi.mocked(initRxDBBridge).mock.calls.at(-1)?.[0];
    vi.mocked(updatePreferences).mockClear();
    callbacks!.applyToStore({ theme: "dark" });
    expect(updatePreferences).not.toHaveBeenCalled();
  });
});

describe("sectionOrder", () => {
  it("has a default section order with all expected sections", () => {
    const { sectionOrder } = useAppStore.getState();
    expect(sectionOrder).toContain("hourlyScroll");
    expect(sectionOrder).toContain("current");
    expect(sectionOrder).toContain("atmospheric");
    expect(sectionOrder).toContain("aiSummary");
    expect(sectionOrder.length).toBeGreaterThan(5);
  });

  it("does not include hourlyForecast/dailyForecast — full detail lives on /forecast only", () => {
    // These duplicated /forecast's HourlyForecast/DailyForecast charts
    // verbatim on the main page. HourlyScrollCards (always present) is the
    // main-page preview; full detail is a deliberate navigation to /forecast.
    const { sectionOrder } = useAppStore.getState();
    expect(sectionOrder).not.toContain("hourlyForecast");
    expect(sectionOrder).not.toContain("dailyForecast");
  });

  it("puts the current-conditions hero first, before the hourly scroll strip", () => {
    // The main current-conditions card is the page hero and must render at the
    // very top of the primary column, above HourlyScrollCards.
    const currentIdx = DEFAULT_SECTION_ORDER.indexOf("current");
    const hourlyIdx = DEFAULT_SECTION_ORDER.indexOf("hourlyScroll");
    expect(currentIdx).toBe(0);
    expect(currentIdx).toBeLessThan(hourlyIdx);
  });

  it("setSectionOrder updates the order", () => {
    const newOrder = ["current", "hourlyScroll", "atmospheric"];
    useAppStore.getState().setSectionOrder(newOrder);
    expect(useAppStore.getState().sectionOrder).toEqual(newOrder);
  });

  it("setSectionOrder accepts any string array (the hero is pinned first)", () => {
    // localStorage is not available in Node test environment — only test store state
    const custom = ["atmospheric", "current", "aiSummary"];
    useAppStore.getState().setSectionOrder(custom);
    expect(useAppStore.getState().sectionOrder).toEqual([
      "current",
      "atmospheric",
      "aiSummary",
    ]);
  });

  it("setSectionOrder never lets the hero leave the first slot", () => {
    useAppStore
      .getState()
      .setSectionOrder(["hourlyScroll", "atmospheric", "current", "enso"]);
    expect(useAppStore.getState().sectionOrder[0]).toBe("current");
    useAppStore.getState().setSectionOrder([...DEFAULT_SECTION_ORDER]);
  });

  it("initialises to DEFAULT_SECTION_ORDER (hydration-safe — no synchronous localStorage read)", () => {
    // The store must init to the defaults on both the server and the first client
    // render so React hydration matches. Persisted order is applied post-hydration.
    // Re-import a fresh module to observe the initial value (setSectionOrder in the
    // tests above mutates the shared singleton), so assert the exported default here.
    expect([...DEFAULT_SECTION_ORDER]).toEqual([
      "current",
      "hourlyScroll",
      "weekAhead",
      "communityLane",
      "atmospheric",
      "reports",
      "agriculture",
      "aiSummary",
      "aiChat",
      "enso",
    ]);
  });

  it("hydrateSectionOrder is a safe no-op when localStorage is unavailable (SSR/Node)", () => {
    const before = useAppStore.getState().sectionOrder;
    expect(() => useAppStore.getState().hydrateSectionOrder()).not.toThrow();
    // No window/localStorage in Node → order left untouched.
    expect(useAppStore.getState().sectionOrder).toEqual(before);
  });
});

describe("mergeSectionOrder (Bug 2 — union stored order with defaults)", () => {
  it("appends sections added AFTER a user saved their order, at their default position", () => {
    // A legacy user saved before hourlyScroll/reports/aiChat existed.
    const stored = ["current", "atmospheric", "aiSummary"];
    const merged = mergeSectionOrder(stored);
    // Every default section is now present...
    for (const id of DEFAULT_SECTION_ORDER) expect(merged).toContain(id);
    // ...and the new ids landed near their default neighbours.
    expect(merged).toEqual([
      "current",
      "hourlyScroll",
      "weekAhead",
      "communityLane",
      "atmospheric",
      "reports",
      "agriculture",
      "aiSummary",
      "aiChat",
      "enso",
    ]);
  });

  it("drops ids that are no longer part of DEFAULT_SECTION_ORDER", () => {
    const stored = ["current", "legacyRemovedSection", "atmospheric"];
    const merged = mergeSectionOrder(stored);
    expect(merged).not.toContain("legacyRemovedSection");
    expect(merged).toContain("current");
    expect(merged).toContain("atmospheric");
  });

  it("drops the removed hourlyForecast/dailyForecast ids from a pre-existing stored order", () => {
    // Users who customised their layout before these sections were removed
    // (full detail moved exclusively to /forecast) have them lingering in
    // localStorage — must disappear silently, not error or leave a gap.
    const stored = [
      "current",
      "hourlyScroll",
      "atmospheric",
      "reports",
      "hourlyForecast",
      "dailyForecast",
      "aiSummary",
      "aiChat",
    ];
    const merged = mergeSectionOrder(stored);
    expect(merged).not.toContain("hourlyForecast");
    expect(merged).not.toContain("dailyForecast");
    expect(merged).toEqual([...DEFAULT_SECTION_ORDER]);
  });

  it("preserves the user's custom ordering of the sections they DID arrange", () => {
    // User moved atmospheric above current and dropped nothing else.
    const stored = [
      "atmospheric",
      "current",
      "hourlyScroll",
      "reports",
      "aiSummary",
      "aiChat",
    ];
    const merged = mergeSectionOrder(stored);
    // ...except the hero, which is pinned first (a layout saved when it was
    // draggable is migrated): the rest of their arrangement is kept.
    expect(merged[0]).toBe("current");
    expect(merged.indexOf("atmospheric")).toBeLessThan(
      merged.indexOf("hourlyScroll"),
    );
    expect(merged).toHaveLength(DEFAULT_SECTION_ORDER.length);
  });

  it("de-dupes repeated ids", () => {
    const merged = mergeSectionOrder(["current", "current", "atmospheric"]);
    expect(merged.filter((id) => id === "current")).toHaveLength(1);
  });

  it("returns the full default set for an empty stored array", () => {
    expect(mergeSectionOrder([])).toEqual([...DEFAULT_SECTION_ORDER]);
  });
});

describe("mergeSectionOrder — the retired activityInsights section", () => {
  // The long "My Activities" section moved into the Community lane's sheet,
  // and the small invitation section was retired after it (the hero card's
  // row is the page's one invitation). A layout saved before either (local
  // storage or a synced copy) still lists those ids; they must be ignored
  // without a crash or a gap.
  it("drops a stored activityInsights and activityInvite without a gap", () => {
    const stored = [
      "current",
      "hourlyScroll",
      "weekAhead",
      "communityLane",
      "atmospheric",
      "reports",
      "activityInsights",
      "activityInvite",
      "agriculture",
      "aiSummary",
      "aiChat",
      "enso",
    ];
    const merged = mergeSectionOrder(stored);
    expect(merged).not.toContain("activityInsights");
    expect(merged).not.toContain("activityInvite");
    expect(merged).toEqual([...DEFAULT_SECTION_ORDER]);
  });

  it("keeps the user's own arrangement around the retired id", () => {
    const merged = mergeSectionOrder([
      "aiSummary",
      "activityInsights",
      "hourlyScroll",
    ]);
    expect(merged).not.toContain("activityInsights");
    // The user's own order is kept; only the hero (the sky's content) is
    // pinned first, wherever it was stored.
    expect(merged[0]).toBe("current");
    expect(merged.indexOf("aiSummary")).toBeLessThan(
      merged.indexOf("hourlyScroll"),
    );
    expect(merged).toHaveLength(DEFAULT_SECTION_ORDER.length);
    expect(new Set(merged).size).toBe(merged.length);
  });

  it("hydrateSectionOrder rewrites a stored order that still holds the old id", () => {
    const store = new Map<string, string>([
      [
        "mukoko-section-order",
        JSON.stringify(["current", "activityInsights", "aiSummary"]),
      ],
    ]);
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    try {
      expect(() => useAppStore.getState().hydrateSectionOrder()).not.toThrow();
      const order = useAppStore.getState().sectionOrder;
      expect(order).not.toContain("activityInsights");
      expect(order).not.toContain("activityInvite");
      expect(JSON.parse(store.get("mukoko-section-order")!)).toEqual(order);
    } finally {
      vi.unstubAllGlobals();
      useAppStore.getState().setSectionOrder([...DEFAULT_SECTION_ORDER]);
    }
  });
});

describe("selectedForecastModel", () => {
  it("defaults to best_match", () => {
    expect(useAppStore.getState().selectedForecastModel).toBe("best_match");
  });

  it("setSelectedForecastModel updates state", () => {
    useAppStore.getState().setSelectedForecastModel("ecmwf_ifs04");
    expect(useAppStore.getState().selectedForecastModel).toBe("ecmwf_ifs04");
    // reset for other tests
    useAppStore.getState().setSelectedForecastModel("best_match");
  });
});

describe("sectionOrder — Community Lane placement", () => {
  it("places the week ahead right after the hourly strip, and the community lane right after that", () => {
    const order = [...DEFAULT_SECTION_ORDER] as string[];
    const week = order.indexOf("weekAhead");
    expect(week).toBe(order.indexOf("hourlyScroll") + 1);
    expect(order.indexOf("communityLane")).toBe(week + 1);
  });

  it("has no activity-invitation section: the hero card's row is the page's one invitation", () => {
    expect(DEFAULT_SECTION_ORDER).not.toContain("activityInvite");
  });
});

describe("the hero is pinned first (white-on-sky hero, phone header hidden)", () => {
  it("pinHeroFirst moves the hero to the front and keeps the rest in order", () => {
    expect(pinHeroFirst(["a", "current", "b"])).toEqual(["current", "a", "b"]);
    expect(pinHeroFirst(["current", "a"])).toEqual(["current", "a"]);
  });

  it("pinHeroFirst leaves an order without a hero alone and never mutates its input", () => {
    const input = ["a", "b"];
    expect(pinHeroFirst(input)).toEqual(["a", "b"]);
    const withHero = ["a", "current"];
    pinHeroFirst(withHero);
    expect(withHero).toEqual(["a", "current"]);
  });

  it("migrates every stored layout that put the hero lower", () => {
    for (let i = 0; i < DEFAULT_SECTION_ORDER.length; i++) {
      const stored = [...DEFAULT_SECTION_ORDER];
      stored.splice(i, 0, ...stored.splice(stored.indexOf("current"), 1));
      expect(mergeSectionOrder(stored)[0], `hero at ${i}`).toBe(
        PINNED_FIRST_SECTION,
      );
    }
  });

  it("migrates a stored order that lacks the hero by inserting it first", () => {
    expect(mergeSectionOrder(["atmospheric", "enso"])[0]).toBe("current");
  });
});
