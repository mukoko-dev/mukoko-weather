/**
 * The identity module: the Profile and Settings pages every Mukoko app shares
 * (Mzizi's parts), and what replaced the My Weather pop-up.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const page = vi.hoisted(() => ({ search: "", pathname: "/profile" }));
vi.mock("next/navigation", () => ({
  usePathname: () => page.pathname,
  useSearchParams: () => new URLSearchParams(page.search),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@workos-inc/authkit-nextjs/components", () => ({
  useAuth: () => ({ user: null, loading: false }),
}));
vi.mock("@/app/profile/actions", () => ({ updateProfileAction: vi.fn() }));
vi.mock("@/app/profile/address-actions", () => ({
  getMyAddressesAction: vi.fn(),
  saveMyAddressAction: vi.fn(),
  removeMyAddressAction: vi.fn(),
}));
vi.mock("@/lib/use-device-push", () => ({
  useDevicePush: () => ({
    row: { title: "Push", state: "Off", detail: "", status: "x" },
    busy: false,
    onAction: vi.fn(),
  }),
}));

import { ACTIVITIES } from "@/lib/activities";
import {
  PROFILE_TABS,
  SETTINGS_TABS,
  profileHref,
  settingsHref,
  signInHref,
} from "@/lib/identity-links";
import { splitFullName } from "@/lib/user-display";
import { activityList } from "@/lib/use-shared-activities";
import { SHARED_INTERESTS } from "@/lib/shared-interests";
import { inAppHref } from "@/hooks/use-in-app-links";
import { AddressRows } from "./Addresses";
import { ProfileView, allowsLine } from "./ProfileView";
import { SettingsView, deviceRow } from "./SettingsView";

const read = (p: string) =>
  readFileSync(resolve(__dirname, "../..", p), "utf-8");

const person = {
  name: "Tendai Moyo",
  email: "tendai@example.com",
  pictureUrl: null,
};
const profile = (search = "", who: typeof person | null = null, orgs = []) => {
  page.search = search;
  page.pathname = "/profile";
  return renderToStaticMarkup(
    createElement(ProfileView, { person: who, organizations: orgs }),
  );
};
const settings = (search = "", who: typeof person | null = null) => {
  page.search = search;
  page.pathname = "/settings";
  return renderToStaticMarkup(createElement(SettingsView, { person: who }));
};

beforeEach(() => {
  page.search = "";
});

describe("addresses", () => {
  it("has the agreed tabs, the first at the page's own address", () => {
    expect(PROFILE_TABS.map((t) => t.label)).toEqual([
      "You",
      "Interests",
      "Activities",
      "Places",
    ]);
    expect(SETTINGS_TABS.map((t) => t.label)).toEqual([
      "General",
      "Notifications",
      "Privacy",
      "Security",
    ]);
    expect(profileHref()).toBe("/profile");
    expect(profileHref("interests")).toBe("/profile?tab=interests");
    expect(profileHref("activities")).toBe("/profile?tab=activities");
    expect(settingsHref()).toBe("/settings");
    expect(settingsHref("security")).toBe("/settings?tab=security");
    expect(signInHref("/settings?tab=security")).toBe(
      "/auth/signin?returnTo=%2Fsettings%3Ftab%3Dsecurity",
    );
  });

  it("both pages are pages, never places", () => {
    const proxy = read("proxy.ts");
    expect(proxy).toMatch(/KNOWN_ROUTES[\s\S]*"profile"/);
    expect(proxy).toMatch(/KNOWN_ROUTES[\s\S]*"settings"/);
  });

  it("neither page asks for an account, and neither is indexed", () => {
    for (const file of ["app/profile/page.tsx", "app/settings/page.tsx"]) {
      expect(read(file)).not.toContain("requireUser");
      expect(read(file)).toContain("robots: { index: false");
    }
  });
});

describe("Profile", () => {
  it("works signed out: every tab is there, with a way to sign in and no name to edit", () => {
    const out = profile();
    for (const { label } of PROFILE_TABS) expect(out).toContain(label);
    expect(out).toContain("You are not signed in");
    expect(out).toContain('href="/auth/signin?returnTo=%2Fprofile"');
    expect(out).not.toContain("Edit your name");
    expect(out).toContain('href="/settings"');
  });

  it("shows the person's name and email, and no sign-in", () => {
    const out = profile("", person);
    expect(out).toContain("Tendai Moyo");
    expect(out).toContain("tendai@example.com");
    expect(out).not.toContain("/auth/signin");
    // An empty organizations list can also mean it was not read: say nothing.
    expect(out).not.toContain("Your organizations");
  });

  it("opens the tab in the address, and the first one for an unknown tab", () => {
    // The choices are on this device or on the account, so the browser reads them.
    expect(profile("tab=interests")).toContain("Loading. Your interests");
    const activities = profile("tab=activities");
    expect(activities).toContain("Choose an interest first");
    expect(activities).toContain("Sign in to keep these");
    expect(activities).toContain(
      "/auth/signin?returnTo=%2Fprofile%3Ftab%3Dactivities",
    );
    expect(profile("tab=places")).toContain("Saved places");
    expect(profile("tab=nonsense")).toContain("Bundu apps");
  });

  it("the Bundu apps section names this app and leaves the family app out", () => {
    const out = profile("section=apps");
    expect(out).toContain("Mukoko News");
    expect(out).toContain("You are here");
    expect(out).not.toContain("Bundu Family");
  });

  it("home and work address: rows for an adult, none for a child or before they are read", () => {
    const rows = (canSave: boolean) =>
      renderToStaticMarkup(
        createElement(AddressRows, {
          addresses: { home: "Avondale, Harare", work: "", canSave },
          onOpen: vi.fn(),
        }),
      );
    expect(rows(true)).toContain("Avondale, Harare");
    expect(rows(true)).toContain("Work address");
    expect(rows(false)).toBe("");
    expect(profile("", person)).not.toContain("Home address");
  });

  it("each address opens by its own link, and asks a visitor to sign in", () => {
    expect(profile("section=home", person)).toContain(
      "Loading. Your home address",
    );
    const visitor = profile("section=work");
    expect(visitor).toContain("Work address");
    expect(visitor).toContain("Then you can add this to your profile");
  });

  it("says what a membership allows in words", () => {
    expect(allowsLine(["entity:read"])).toBe("You can see it");
    expect(allowsLine(["entity:read", "entity:manage", "entity:members"])).toBe(
      "You can see, change and add people to it",
    );
    expect(allowsLine([])).toBe("");
  });
});

describe("Settings", () => {
  it("General: theme, forecast model, help; sign out only when signed in", () => {
    const out = settings();
    expect(out).toContain("Theme");
    expect(out).toContain("Mukoko blend");
    expect(out).toContain('href="/help"');
    expect(out).not.toContain("/auth/signout");
    expect(settings("", person)).toContain('href="/auth/signout"');
  });

  it("opens each tab by its address", () => {
    expect(settings("tab=notifications")).toContain("Quiet hours");
    expect(settings("tab=privacy")).toContain("Privacy Policy");
    expect(settings("tab=security")).toContain("/auth/signin");
    expect(settings("tab=security", person)).toContain(
      "Where you are signed in",
    );
  });

  it("offers no security setting the app does not have", () => {
    expect(settings("tab=security", person)).not.toMatch(
      /passkey|two-step|password/i,
    );
  });

  it("puts a signed-in device in plain words", () => {
    const now = Date.parse("2026-12-24T12:00:00Z");
    expect(
      deviceRow(
        {
          id: "s1",
          label: "Chrome on Android",
          os: "android",
          browser: "chrome",
          formFactor: "phone",
          current: false,
          signedInAt: "2026-12-20T12:00:00Z",
          lastActiveAt: "2026-12-24T09:00:00Z",
        } as never,
        now,
      ),
    ).toMatchObject({
      id: "s1",
      name: "Chrome on Android",
      current: false,
      detail: "Active 3 hours ago",
    });
  });
});

describe("the shared interests and activities", () => {
  it("has the 40 shared interests, each once", () => {
    expect(SHARED_INTERESTS).toHaveLength(40);
    expect(new Set(SHARED_INTERESTS.map((i) => i.id)).size).toBe(40);
  });

  it("groups activities as News and Events do, with the same names", () => {
    expect(activityList(ACTIVITIES)).toEqual(
      SHARED_INTERESTS.filter((i) => i.activities.length > 0).map((i) => ({
        ...i,
        activities: expect.arrayContaining(i.activities),
      })),
    );
  });

  it("hands the picker every activity once, under the interest it belongs to", () => {
    const list = activityList(ACTIVITIES);
    const ids = list.flatMap((g) => g.activities.map((a) => a.id));
    expect(ids.toSorted()).toEqual(ACTIVITIES.map((a) => a.id).toSorted());
    const known = new Set(SHARED_INTERESTS.map((i) => i.id));
    for (const g of list) {
      expect(known.has(g.id), g.id).toBe(true);
      expect(g.activities.length).toBeGreaterThan(0);
    }
  });

  it("the tabs are Mzizi's pickers, unchanged, and the only pickers in the app", () => {
    const src = read("components/identity/ProfileView.tsx");
    expect(src).toMatch(/<InterestPicker\s+\{\.\.\.useSharedInterests\(\)\}/);
    expect(src).toMatch(
      /<ActivityPicker\s+\{\.\.\.useSharedActivities\(\)\}\s+interests=\{useSharedInterests\(\)\.selected\}/,
    );
  });
});

describe("one name, kept in two parts", () => {
  it("takes the first word as the given name and the rest as the family name", () => {
    expect(splitFullName("  Tendai  Moyo ")).toEqual(["Tendai", "Moyo"]);
    expect(splitFullName("Rudo van der Merwe")).toEqual([
      "Rudo",
      "van der Merwe",
    ]);
    expect(splitFullName("Tendai")).toEqual(["Tendai", ""]);
    expect(splitFullName("")).toEqual(["", ""]);
    expect(splitFullName(null)).toEqual(["", ""]);
  });

  it("the save takes no person id: the id comes from the session", () => {
    const actions = read("app/profile/actions.ts");
    expect(actions).toContain("export async function updateProfileAction(");
    expect(actions).toContain("await getCurrentUser()");
    expect(actions).not.toMatch(/userId:\s*string;\s*name/);
  });
});

describe("in-app links", () => {
  const press = (href: string, over = {}, attrs: string[] = []) =>
    inAppHref({
      target: {
        closest: () => ({
          getAttribute: () => href,
          hasAttribute: (name: string) => attrs.includes(name),
        }),
      } as never,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      defaultPrevented: false,
      ...over,
    });

  it("a plain press inside the app changes page without a reload", () => {
    expect(press("/settings?tab=privacy")).toBe("/settings?tab=privacy");
  });

  it("leaves new tabs, other sites, sign-in and sign-out to the browser", () => {
    expect(press("/help", { metaKey: true })).toBeNull();
    expect(press("/help", { button: 1 })).toBeNull();
    expect(press("/help", {}, ["target"])).toBeNull();
    expect(press("https://news.mukoko.com")).toBeNull();
    expect(press("//news.mukoko.com")).toBeNull();
    expect(press("/auth/signout")).toBeNull();
    expect(press("/api/devices")).toBeNull();
  });
});

describe("My Weather is gone", () => {
  it("no control opens it and nothing names it", () => {
    for (const file of [
      "components/layout/Header.tsx",
      "components/layout/SiteSidebar.tsx",
      "components/weather/HeroDataCard.tsx",
      "components/weather/ActivityInvite.tsx",
      "app/help/FAQ.tsx",
      "lib/store.ts",
    ]) {
      expect(read(file), file).not.toMatch(/openMyWeather|My Weather/);
    }
  });
});
