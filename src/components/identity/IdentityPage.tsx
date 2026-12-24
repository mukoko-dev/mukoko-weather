"use client";

/**
 * The frame Profile and Settings share: Mzizi's card, tab bar and the tab's
 * sections. Everything a person sees here comes from Mzizi's identity parts,
 * the same in every Mukoko app; this file only passes this app's values in.
 */

import { useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MziziProfileCard } from "@/components/ui/mzizi-profile-card";
import {
  MziziProfileTabs,
  type ProfileOpenSection,
  type ProfileTab,
} from "@/components/ui/mzizi-profile-tabs";
import { updateProfileAction } from "@/app/profile/actions";
import { profileHref, settingsHref } from "@/lib/identity-links";
import { isValidImageUrl } from "@/lib/user-display";

export interface IdentityPerson {
  name: string;
  email: string | null;
  pictureUrl: string | null;
}

/**
 * Mzizi's rows and buttons are plain links. Inside the app a plain press on
 * one is a page change without a reload; a new tab, a download, sign-in and
 * other sites stay the browser's own business.
 */
export function inAppHref(event: {
  target: EventTarget | null;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
}): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const link = (event.target as Element | null)?.closest?.("a[href]");
  const href = link?.getAttribute("href");
  if (!link || !href?.startsWith("/") || href.startsWith("//")) return null;
  if (link.hasAttribute("target") || link.hasAttribute("download")) return null;
  if (href.startsWith("/auth/") || href.startsWith("/api/")) return null;
  return href;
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
  const router = useRouter();
  // The page was drawn with the old name; show what was just saved.
  const [savedName, setSavedName] = useState<string>();

  const saveName = async (name: string) => {
    const result = await updateProfileAction({ name });
    if (!result.ok) throw new Error(result.error);
    setSavedName(name);
  };

  const onClick = (event: MouseEvent) => {
    const href = inAppHref(event);
    if (!href) return;
    event.preventDefault();
    router.push(href);
  };

  return (
    <div onClick={onClick} className="flex min-w-0 flex-col gap-2">
      <MziziProfileCard
        view={view}
        name={person ? (savedName ?? person.name) : "Guest"}
        photo={
          person && isValidImageUrl(person.pictureUrl)
            ? (person.pictureUrl ?? undefined)
            : undefined
        }
        detail={person ? undefined : "You are not signed in"}
        email={person?.email ?? undefined}
        switchHref={view === "profile" ? settingsHref() : profileHref()}
        onNameSave={person ? saveName : undefined}
        nameSavedText="Saved. Every Mukoko app shows this name."
      />
      <MziziProfileTabs
        tabs={[...tabs]}
        activeTab={activeTab}
        onTabChange={onTabChange}
        label={view === "profile" ? "Profile" : "Settings"}
        section={section}
        columns={columns}
      >
        {children}
      </MziziProfileTabs>
    </div>
  );
}
