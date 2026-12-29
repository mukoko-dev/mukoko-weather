"use client";

/**
 * Settings, in four tabs: General, Notifications, Privacy and Security. It
 * holds what this app can really do; a setting it does not have is left out.
 */

import { useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  Code2,
  Download,
  FileText,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  Shield,
  User,
} from "@/lib/icons";
import { ForecastCredit } from "@/components/ui/forecast-credit";
import { ThemeChoice } from "@/components/ui/mzizi-profile-parts";
import {
  SettingsChoice,
  SettingsLinkRow,
  SettingsRow,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { NotificationSettingsView } from "@/components/notifications/NotificationSettings";
import { trackEvent } from "@/lib/analytics";
import { isFeatureEnabled } from "@/lib/feature-flags";
import type { Locale } from "@/lib/i18n";
import { LANGUAGES, OFFERED_LANGUAGES } from "@/lib/language";
import { setLanguage } from "@/lib/set-language";
import { blockedHint, permissionWord } from "@/lib/device-display";
import { readDeviceState, type DeviceState } from "@/lib/device-state";
import { modelOptions } from "@/lib/forecast-model-options";
import {
  ACCOUNT_SECURITY_URL,
  SETTINGS_TABS,
  settingsHref,
  signInHref,
} from "@/lib/identity-links";
import { requestInstall } from "@/lib/install-app";
import { navDestination, type NavDestinationId } from "@/lib/nav-destinations";
import { useAppStore } from "@/lib/store";
import { useDevicePush } from "@/lib/use-device-push";
import { useCanInstall } from "@/lib/use-install-app";
import { normalizeForecastModel } from "@/lib/weather";
import type { ForecastModel } from "@/lib/weather";
import { IdentityPage, type IdentityPerson } from "./IdentityPage";
import { useTabAddress } from "./use-tab-address";
import { useLanguage, useTranslate } from "@/components/i18n/LanguageProvider";

export function SettingsView({ person }: { person: IdentityPerson | null }) {
  const { tab, openTab } = useTabAddress(SETTINGS_TABS);
  const signedIn = person !== null;
  return (
    <IdentityPage
      view="settings"
      person={person}
      tabs={SETTINGS_TABS}
      activeTab={tab}
      onTabChange={openTab}
      columns
    >
      {tab === "notifications" ? (
        <NotificationsTab />
      ) : tab === "privacy" ? (
        <PrivacyTab />
      ) : tab === "security" ? (
        <SecurityTab signedIn={signedIn} />
      ) : (
        <GeneralTab signedIn={signedIn} />
      )}
    </IdentityPage>
  );
}

// ── Language ───────────────────────────────────────────────────────────────

/** Each language under its own name, so a reader finds theirs in any other. */
function LanguageChoice() {
  const tr = useTranslate();
  const language = useLanguage();
  return (
    <SettingsSection title={tr("Language")} quiet rows>
      <SettingsChoice
        label={tr("Language")}
        options={LANGUAGES.filter((l) =>
          OFFERED_LANGUAGES.includes(l.code),
        ).map((l) => ({
          value: l.code,
          label: <span lang={l.tag}>{l.name}</span>,
        }))}
        value={language}
        onValueChange={(value) => {
          const next = value as Locale;
          trackEvent("language_changed", { language: next });
          void setLanguage(next);
        }}
      />
    </SettingsSection>
  );
}

// ── General ────────────────────────────────────────────────────────────────

function GeneralTab({ signedIn }: { signedIn: boolean }) {
  const tr = useTranslate();
  const language = useLanguage();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const model = useAppStore((s) => s.selectedForecastModel);
  const setModel = useAppStore((s) => s.setSelectedForecastModel);
  const canInstall = useCanInstall();
  const [installed, setInstalled] = useState("");
  const models = modelOptions();

  const install = async () => {
    // The first thing the press does, or the browser no longer counts it as one.
    const outcome = await requestInstall();
    setInstalled(
      outcome === "accepted"
        ? "The app is installed."
        : outcome === "dismissed"
          ? "The app was not installed."
          : "The app could not be installed.",
    );
  };

  return (
    <>
      <SettingsSection title={tr("Theme")} quiet rows>
        <ThemeChoice
          label={tr("Theme")}
          labels={
            language === "en"
              ? undefined
              : {
                  system: tr("Device"),
                  light: tr("Light theme"),
                  dark: tr("Dark theme"),
                }
          }
          value={theme}
          onValueChange={(next) => {
            setTheme(next);
            trackEvent("theme_changed", { theme: next });
          }}
        />
      </SettingsSection>
      {isFeatureEnabled("multi_language") && <LanguageChoice />}
      <div className="flex min-w-0 flex-col gap-2">
        <SettingsSection
          title={tr("Forecast model")}
          description={tr(
            "Which forecast this app shows. The Mukoko blend mixes the best ones for Africa.",
          )}
          quiet
          rows
        >
          <SettingsChoice
            label={tr("Forecast model")}
            options={models.map((m) => ({
              value: m.value,
              label: tr(m.label),
            }))}
            value={normalizeForecastModel(model)}
            onValueChange={(next) => setModel(next as ForecastModel)}
          />
        </SettingsSection>
        <ForecastCredit models={models.map((m) => m.value)} use="baseline" />
      </div>
      <SettingsSection title={tr("Help and about")} quiet rows>
        {canInstall && (
          <SettingsLinkRow
            icon={<Download />}
            label={tr("Install the app")}
            value={tr("Put it on your home screen")}
            onClick={() => void install()}
          />
        )}
        <DestinationRow id="help" icon={<HelpCircle />} />
        <DestinationRow id="releases" icon={<BookOpen />} />
        <DestinationRow id="status" icon={<Activity />} />
        <DestinationRow id="about" icon={<Info />} />
        <DestinationRow id="developers" icon={<Code2 />} />
        <DestinationRow id="api-keys" icon={<Lock />} />
      </SettingsSection>
      <p role="status" className="sr-only">
        {tr(installed)}
      </p>
      {signedIn && (
        <SettingsSection title={tr("Account")} quiet rows>
          <SettingsLinkRow
            icon={<LogOut />}
            label={tr("Sign out")}
            tone="danger"
            href="/auth/signout"
          />
        </SettingsSection>
      )}
    </>
  );
}

/** A row to one of the app's pages, named as everywhere else in it. */
function DestinationRow({
  id,
  icon,
}: {
  id: NavDestinationId;
  icon: React.ReactNode;
}) {
  const tr = useTranslate();
  const to = navDestination(id);
  return (
    <SettingsLinkRow
      icon={icon}
      label={tr(to.label)}
      value={tr(to.description)}
      href={to.href}
    />
  );
}

// ── Notifications ──────────────────────────────────────────────────────────

function NotificationsTab() {
  const prefs = useAppStore((s) => s.notificationPrefs);
  const setPrefs = useAppStore((s) => s.setNotificationPrefs);
  const push = useDevicePush();
  return (
    <NotificationSettingsView prefs={prefs} onChange={setPrefs} push={push} />
  );
}

// ── Privacy ────────────────────────────────────────────────────────────────

function PrivacyTab() {
  const tr = useTranslate();
  const [device, setDevice] = useState<DeviceState | null>(null);
  useEffect(() => {
    // Only the browser knows this, so it is read once the page is on screen.
    const frame = requestAnimationFrame(() => setDevice(readDeviceState()));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <SettingsSection title={tr("On this device")} quiet rows>
        <SettingsRow
          label={tr("Location")}
          description={tr(
            "Used to find the weather where you are. Your browser asks you first.",
          )}
          note={tr(device ? blockedHint(device.geolocation) : undefined)}
        >
          <span className="text-sm text-muted-foreground">
            {tr(device ? permissionWord(device.geolocation) : "")}
          </span>
        </SettingsRow>
        <SettingsRow
          label={tr("Your choices")}
          description={tr(
            "Your theme, saved places and forecast model are kept on this device.",
          )}
        />
      </SettingsSection>
      <SettingsSection title={tr("Your data")} quiet rows>
        <DestinationRow id="privacy" icon={<Shield />} />
        <DestinationRow id="terms" icon={<FileText />} />
      </SettingsSection>
    </>
  );
}

// ── Security ───────────────────────────────────────────────────────────────

/**
 * Devices, password and passkeys are on the account's own page, the same for
 * every Mukoko app. Signing out here stays in the app, so it works without it.
 */
function SecurityTab({ signedIn }: { signedIn: boolean }) {
  const tr = useTranslate();
  if (!signedIn)
    return (
      <SettingsSection title={tr("Your account")} quiet rows>
        <SettingsLinkRow
          icon={<User />}
          label={tr("Sign in")}
          value={tr("Then you can see where you are signed in")}
          href={signInHref(settingsHref("security"))}
        />
      </SettingsSection>
    );
  return (
    <>
      <SettingsSection title={tr("Your account")} quiet rows>
        <SettingsLinkRow
          icon={<Shield />}
          label={tr("Where you are signed in")}
          value={tr(
            "See your devices and sign out a lost one, on your Mukoko account",
          )}
          href={ACCOUNT_SECURITY_URL}
        />
      </SettingsSection>
      <SettingsSection title={tr("On this device")} quiet rows>
        <SettingsLinkRow
          icon={<LogOut />}
          label={tr("Sign out")}
          tone="danger"
          href="/auth/signout"
        />
      </SettingsSection>
    </>
  );
}
