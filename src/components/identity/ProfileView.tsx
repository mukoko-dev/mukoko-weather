"use client";

/**
 * A person's Profile, in four tabs: You, Interests, Activities and Places.
 * It opens without an account too, because everything but the name works there.
 */

import { Bell, LayoutGrid } from "@/lib/icons";
import {
  ActivityPicker,
  AppList,
  InterestPicker,
  OrganizationList,
} from "@/components/ui/mzizi-profile-parts";
import {
  isAddressKind,
  type AddressKind,
  type MyAddresses,
} from "@/lib/addresses";
import { bunduAppsFor } from "@/components/ui/app-switcher";
import {
  SettingsLinkRow,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { PROFILE_TABS, profileHref, signInHref } from "@/lib/identity-links";
import type { ProfileOrganization } from "@/lib/profile";
import { useAppStore } from "@/lib/store";
import { useAlertBadge } from "@/lib/use-alerts";
import { useSharedActivities } from "@/lib/use-shared-activities";
import { useSharedInterests } from "@/lib/use-shared-interests";
import { roleLabel } from "@/lib/user-display";
import {
  ADDRESS_SECTIONS,
  AddressRows,
  AddressSection,
  useAddresses,
} from "./Addresses";
import { IdentityPage, type IdentityPerson } from "./IdentityPage";
import { PlacesTab } from "./PlacesTab";
import { useTabAddress } from "./use-tab-address";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/** What a membership lets a person do, in one line. */
export function allowsLine(
  capabilities: ProfileOrganization["capabilities"],
): string {
  const words = [
    capabilities.includes("entity:read") && "see",
    capabilities.includes("entity:manage") && "change",
    capabilities.includes("entity:members") && "add people to",
  ].filter(Boolean) as string[];
  if (words.length === 0) return "";
  const list =
    words.length === 1
      ? words[0]
      : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
  return `You can ${list} it`;
}

export function ProfileView({
  person,
  organizations,
}: {
  person: IdentityPerson | null;
  organizations: ProfileOrganization[];
}) {
  const tr = useTranslate();
  const { tab, section, openTab, openSection, closeSection } =
    useTabAddress(PROFILE_TABS);
  const apps = tab === "you" && section === "apps";
  const signedIn = person !== null;
  const address = tab === "you" && isAddressKind(section) ? section : null;

  const mine = useAddresses(signedIn);

  return (
    <IdentityPage
      view="profile"
      person={person}
      tabs={PROFILE_TABS}
      activeTab={tab}
      onTabChange={openTab}
      columns={tab === "you"}
      section={
        apps
          ? {
              id: "apps",
              title: tr("Bundu apps"),
              description: tr("One account works in all of them."),
              onBack: closeSection,
            }
          : address
            ? {
                id: address,
                title: tr(ADDRESS_SECTIONS[address].title),
                description: tr(ADDRESS_SECTIONS[address].description),
                onBack: closeSection,
              }
            : undefined
      }
    >
      {apps ? (
        <SettingsSection title={tr("Bundu apps")} hideTitle rows>
          <AppList apps={bunduAppsFor()} currentApp="weather" />
        </SettingsSection>
      ) : address ? (
        <AddressSection kind={address} signedIn={signedIn} {...mine} />
      ) : tab === "interests" ? (
        <InterestsTab signedIn={signedIn} />
      ) : tab === "activities" ? (
        <ActivitiesTab
          signedIn={signedIn}
          onAddInterest={() => openTab("interests")}
        />
      ) : tab === "places" ? (
        <PlacesTab />
      ) : (
        <YouTab
          addresses={mine.addresses}
          onOpenAddress={openSection}
          organizations={organizations}
          onOpenApps={() => openSection("apps")}
        />
      )}
    </IdentityPage>
  );
}

function YouTab({
  addresses,
  onOpenAddress,
  organizations,
  onOpenApps,
}: {
  addresses: MyAddresses | null | undefined;
  onOpenAddress: (kind: AddressKind) => void;
  organizations: ProfileOrganization[];
  onOpenApps: () => void;
}) {
  const tr = useTranslate();
  const openNotifications = useAppStore((s) => s.openNotifications);
  const alerts = useAlertBadge();
  return (
    <>
      <SettingsSection title={tr("Your account")} quiet rows>
        <AddressRows addresses={addresses} onOpen={onOpenAddress} />
        <SettingsLinkRow
          icon={<Bell />}
          label={tr("Notifications")}
          value={tr(
            alerts > 0
              ? `${alerts} ${alerts === 1 ? "alert" : "alerts"} for your places`
              : "Alerts for your places",
          )}
          highlight={alerts > 0}
          aria-haspopup="dialog"
          data-notifications-trigger
          onClick={() => openNotifications()}
        />
        <SettingsLinkRow
          icon={<LayoutGrid />}
          label={tr("Bundu apps")}
          value={tr("News, Weather and Events")}
          data-section="apps"
          onClick={onOpenApps}
        />
      </SettingsSection>
      {/* An empty list can also mean that it was not read, so nothing is said. */}
      {organizations.length > 0 && (
        <SettingsSection title={tr("Your organizations")} quiet rows>
          <OrganizationList
            organizations={organizations.map((o) => ({
              id: o.entityId,
              name: o.entityName ?? "Unnamed organization",
              role: roleLabel(o.title, o.role),
              allows: allowsLine(o.capabilities),
            }))}
          />
        </SettingsSection>
      )}
    </>
  );
}

/** Signed out, both tabs work, and this says how to keep what is chosen. */
const signInFor = (signedIn: boolean, tab: "interests" | "activities") =>
  signedIn ? undefined : { href: signInHref(profileHref(tab)) };

function InterestsTab({ signedIn }: { signedIn: boolean }) {
  return (
    <InterestPicker
      {...useSharedInterests()}
      signIn={signInFor(signedIn, "interests")}
    />
  );
}

function ActivitiesTab({
  signedIn,
  onAddInterest,
}: {
  signedIn: boolean;
  onAddInterest: () => void;
}) {
  return (
    <ActivityPicker
      {...useSharedActivities()}
      interests={useSharedInterests().selected}
      onAddInterest={onAddInterest}
      signIn={signInFor(signedIn, "activities")}
    />
  );
}
