/**
 * The addresses of a person's Profile and Settings pages, tab by tab. The same
 * two pages, tabs and addresses are in every Mukoko app, so a link here is
 * written once and never as a literal in a component.
 */
export const PROFILE_TABS = [
  { id: "you", label: "You" },
  { id: "interests", label: "Interests" },
  { id: "activities", label: "Activities" },
  { id: "places", label: "Places" },
] as const;

export const SETTINGS_TABS = [
  { id: "general", label: "General" },
  { id: "notifications", label: "Notifications" },
  { id: "privacy", label: "Privacy" },
  { id: "security", label: "Security" },
] as const;

export type ProfileTabId = (typeof PROFILE_TABS)[number]["id"];
export type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];

/** The first tab has the page's own address. */
export const profileHref = (tab: ProfileTabId = "you") =>
  tab === "you" ? "/profile" : `/profile?tab=${tab}`;

export const settingsHref = (tab: SettingsTabId = "general") =>
  tab === "general" ? "/settings" : `/settings?tab=${tab}`;

/** Sign in, then come back to the page the person was on. */
export const signInHref = (returnTo: string) =>
  `/auth/signin?returnTo=${encodeURIComponent(returnTo)}`;

/**
 * The one Security page of the Mukoko account, for every app: the devices a
 * person is signed in on, their password, passkeys and authenticator app. The
 * name says which app to ask who is signed in (`account-handover.ts`).
 */
export const ACCOUNT_SECURITY_URL =
  "https://identity.mukoko.com/security?app=weather";
