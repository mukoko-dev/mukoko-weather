"use client";

/**
 * Settings, in four tabs: General, Notifications, Privacy and Security. It
 * holds what this app can really do; a setting it does not have is left out.
 */

import { useCallback, useEffect, useState } from "react";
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
  Monitor,
  Shield,
  Smartphone,
  Tablet,
  User,
} from "@/lib/icons";
import { ForecastCredit } from "@/components/ui/forecast-credit";
import {
  DeviceList,
  ThemeChoice,
  type SignedInDevice as DeviceRow,
} from "@/components/ui/mzizi-profile-parts";
import {
  SettingsChoice,
  SettingsLinkRow,
  SettingsRow,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { NotificationSettingsView } from "@/components/notifications/NotificationSettings";
import { trackEvent } from "@/lib/analytics";
import {
  blockedHint,
  lastActiveLabel,
  permissionWord,
} from "@/lib/device-display";
import type { SignedInDevice } from "@/lib/device-sessions";
import { readDeviceState, type DeviceState } from "@/lib/device-state";
import { fetchJsonOrThrow } from "@/lib/fetch-json";
import { modelOptions } from "@/lib/forecast-model-options";
import { SETTINGS_TABS, settingsHref, signInHref } from "@/lib/identity-links";
import { requestInstall } from "@/lib/install-app";
import { navDestination, type NavDestinationId } from "@/lib/nav-destinations";
import { useAppStore } from "@/lib/store";
import { useDevicePush } from "@/lib/use-device-push";
import { useCanInstall } from "@/lib/use-install-app";
import { normalizeForecastModel } from "@/lib/weather";
import type { ForecastModel } from "@/lib/weather";
import { IdentityPage, type IdentityPerson } from "./IdentityPage";
import { useTabAddress } from "./use-tab-address";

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

// ── General ────────────────────────────────────────────────────────────────

function GeneralTab({ signedIn }: { signedIn: boolean }) {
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
      <SettingsSection title="Theme" quiet rows>
        <ThemeChoice
          value={theme}
          onValueChange={(next) => {
            setTheme(next);
            trackEvent("theme_changed", { theme: next });
          }}
        />
      </SettingsSection>
      <div className="flex min-w-0 flex-col gap-2">
        <SettingsSection
          title="Forecast model"
          description="Which forecast this app shows. The Mukoko blend mixes the best ones for Africa."
          quiet
          rows
        >
          <SettingsChoice
            label="Forecast model"
            options={models.map((m) => ({ value: m.value, label: m.label }))}
            value={normalizeForecastModel(model)}
            onValueChange={(next) => setModel(next as ForecastModel)}
          />
        </SettingsSection>
        <ForecastCredit models={models.map((m) => m.value)} use="baseline" />
      </div>
      <SettingsSection title="Help and about" quiet rows>
        {canInstall && (
          <SettingsLinkRow
            icon={<Download />}
            label="Install the app"
            value="Put it on your home screen"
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
        {installed}
      </p>
      <SettingsSection title="Account" quiet rows>
        {signedIn ? (
          <SettingsLinkRow
            icon={<LogOut />}
            label="Sign out"
            tone="danger"
            href="/auth/signout"
          />
        ) : (
          <SettingsLinkRow
            icon={<User />}
            label="Sign in"
            href={signInHref(settingsHref())}
          />
        )}
      </SettingsSection>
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
  const to = navDestination(id);
  return (
    <SettingsLinkRow
      icon={icon}
      label={to.label}
      value={to.description}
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
  const [device, setDevice] = useState<DeviceState | null>(null);
  useEffect(() => {
    // Only the browser knows this, so it is read once the page is on screen.
    const frame = requestAnimationFrame(() => setDevice(readDeviceState()));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <SettingsSection title="On this device" quiet rows>
        <SettingsRow
          label="Location"
          description="Used to find the weather where you are. Your browser asks you first."
          note={device ? blockedHint(device.geolocation) : undefined}
        >
          <span className="text-sm text-muted-foreground">
            {device ? permissionWord(device.geolocation) : ""}
          </span>
        </SettingsRow>
        <SettingsRow
          label="Your choices"
          description="Your theme, saved places and forecast model are kept on this device."
        />
      </SettingsSection>
      <SettingsSection title="Your data" quiet rows>
        <DestinationRow id="privacy" icon={<Shield />} />
        <DestinationRow id="terms" icon={<FileText />} />
      </SettingsSection>
    </>
  );
}

// ── Security ───────────────────────────────────────────────────────────────

/** The person's signed-in devices; throws on any failure. */
async function readDevices(): Promise<SignedInDevice[]> {
  const body = await fetchJsonOrThrow<{ devices?: SignedInDevice[] }>(
    "/api/devices",
    { init: { credentials: "same-origin" } },
  );
  return body.devices ?? [];
}

const DEVICE_ICONS = {
  phone: <Smartphone />,
  tablet: <Tablet />,
  desktop: <Monitor />,
};

/** A signed-in device in the words Mzizi's list shows. */
export function deviceRow(device: SignedInDevice, now: number): DeviceRow {
  return {
    id: device.id,
    name: device.label,
    current: device.current,
    detail: lastActiveLabel(device.lastActiveAt, now),
    icon: DEVICE_ICONS[device.formFactor],
  };
}

function SecurityTab({ signedIn }: { signedIn: boolean }) {
  if (signedIn) return <Devices />;
  return (
    <SettingsSection title="Your account" quiet rows>
      <SettingsLinkRow
        icon={<User />}
        label="Sign in"
        value="Then you can see where you are signed in"
        href={signInHref(settingsHref("security"))}
      />
    </SettingsSection>
  );
}

function Devices() {
  const [devices, setDevices] = useState<DeviceRow[]>();
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    // Only the newest answer counts, and none after the tab is left.
    let current = true;
    readDevices().then(
      (list) => {
        if (!current) return;
        const now = Date.now();
        setDevices(list.map((d) => deviceRow(d, now)));
        setFailed(false);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [asked]);

  const signOut = useCallback(async (id: string) => {
    const res = await fetch(`/api/devices/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
    });
    // A device that is already gone is signed out, which is what was asked for.
    if (!res.ok && res.status !== 404) throw new Error("bad status");
    setDevices((list) => list?.filter((d) => d.id !== id));
  }, []);

  return (
    <SettingsSection title="Where you are signed in" quiet rows>
      <DeviceList
        devices={devices}
        loading={!devices && !failed}
        failed={!devices && failed}
        onRetry={() => {
          setFailed(false);
          setAsked((n) => n + 1);
        }}
        onSignOut={signOut}
      />
    </SettingsSection>
  );
}
