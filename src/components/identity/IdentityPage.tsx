"use client";

/**
 * The frame Profile and Settings share: Mzizi's card, tab bar and the tab's
 * sections. Everything a person sees here comes from Mzizi's identity parts,
 * the same in every Mukoko app; this file only passes this app's values in.
 */

import { useState, type ReactNode } from "react";
import { MziziProfileCard } from "@/components/ui/mzizi-profile-card";
import {
  MziziProfileTabs,
  type ProfileOpenSection,
  type ProfileTab,
} from "@/components/ui/mzizi-profile-tabs";
import { useInAppLinks } from "@/hooks/use-in-app-links";
import { updateProfileAction } from "@/app/profile/actions";
import {
  profileHref,
  settingsHref,
  signInHref,
  type ProfileTabId,
  type SettingsTabId,
} from "@/lib/identity-links";
import { isValidImageUrl } from "@/lib/user-display";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export interface IdentityPerson {
  name: string;
  email: string | null;
  pictureUrl: string | null;
}

export function IdentityPage({
  view,
  person,
  tabs,
  activeTab,
  onTabChange,
  section,
  columns,
  children,
}: {
  view: "profile" | "settings";
  /** Null while nobody is signed in: both pages work without an account. */
  person: IdentityPerson | null;
  tabs: readonly ProfileTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  section?: ProfileOpenSection;
  columns?: boolean;
  children: ReactNode;
}) {
  const tr = useTranslate();
  const onClick = useInAppLinks();
  // The page was drawn with the old name; show what was just saved.
  const [savedName, setSavedName] = useState<string>();

  const saveName = async (name: string) => {
    const result = await updateProfileAction({ name });
    if (!result.ok) throw new Error(result.error);
    setSavedName(name);
  };

  return (
    <div onClick={onClick} className="flex min-w-0 flex-col gap-2">
      <MziziProfileCard
        view={view}
        title={tr("Settings")}
        name={person ? (savedName ?? person.name) : undefined}
        photo={
          person && isValidImageUrl(person.pictureUrl)
            ? (person.pictureUrl ?? undefined)
            : undefined
        }
        email={person?.email ?? undefined}
        signIn={
          person
            ? undefined
            : {
                href: signInHref(
                  view === "profile"
                    ? profileHref(activeTab as ProfileTabId)
                    : settingsHref(activeTab as SettingsTabId),
                ),
                text: tr(
                  view === "profile"
                    ? "Sign in to see your profile in every app"
                    : "You are not signed in",
                ),
              }
        }
        switchHref={view === "profile" ? settingsHref() : profileHref()}
        onNameSave={person ? saveName : undefined}
        nameSavedText={tr("Saved. Every Mukoko app shows this name.")}
      />
      <MziziProfileTabs
        tabs={tabs.map((t) => ({ ...t, label: tr(t.label) }))}
        activeTab={activeTab}
        onTabChange={onTabChange}
        label={tr(view === "profile" ? "Profile" : "Settings")}
        section={section}
        columns={columns}
      >
        {children}
      </MziziProfileTabs>
    </div>
  );
}
