"use client";

/**
 * The person's own home and work address on Profile: two rows, and a form
 * behind each. They are kept once for every Mukoko app. The rows are left out
 * for a visitor, for a child, and while the addresses can't be read.
 */

import { useEffect, useState } from "react";
import {
  getMyAddressesAction,
  removeMyAddressAction,
  saveMyAddressAction,
} from "@/app/profile/address-actions";
import { AddressForm } from "@/components/ui/mzizi-profile-parts";
import {
  SettingsLinkRow,
  SettingsSection,
} from "@/components/ui/settings-layout";
import type { AddressKind, MyAddresses } from "@/lib/addresses";
import { Briefcase, House, User } from "@/lib/icons";
import { signInHref } from "@/lib/identity-links";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export const ADDRESS_SECTIONS = {
  home: {
    title: "Home address",
    description: "Kept once for all your Bundu apps.",
  },
  work: {
    title: "Work address",
    description: "Kept once for all your Bundu apps.",
  },
} as const;

/** Undefined while they are read, null where they can't be. */
export function useAddresses(signedIn: boolean) {
  const [addresses, setAddresses] = useState<MyAddresses | null>();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    getMyAddressesAction()
      .catch(() => null)
      .then((read) => {
        if (current) setAddresses(read);
      });
    return () => {
      current = false;
    };
  }, [signedIn, tries]);
  const change = async (
    kind: AddressKind,
    text: string,
    work: Promise<{ ok: boolean }>,
  ) => {
    if (!(await work).ok) throw new Error("The address was not changed.");
    setAddresses((now) => now && { ...now, [kind]: text });
  };
  return {
    addresses,
    retry: () => {
      setAddresses(undefined);
      setTries((n) => n + 1);
    },
    save: (kind: AddressKind, text: string) =>
      change(kind, text, saveMyAddressAction(kind, text)),
    remove: (kind: AddressKind) =>
      change(kind, "", removeMyAddressAction(kind)),
  };
}

export function AddressRows({
  addresses,
  onOpen,
}: {
  addresses: MyAddresses | null | undefined;
  onOpen: (kind: AddressKind) => void;
}) {
  const tr = useTranslate();
  if (!addresses?.canSave) return null;
  return (["home", "work"] as const).map((kind) => (
    <SettingsLinkRow
      key={kind}
      icon={kind === "home" ? <House /> : <Briefcase />}
      label={tr(ADDRESS_SECTIONS[kind].title)}
      value={addresses[kind] || "Not added yet"}
      data-section={kind}
      onClick={() => onOpen(kind)}
    />
  ));
}

export function AddressSection({
  kind,
  signedIn,
  addresses,
  retry,
  save,
  remove,
}: ReturnType<typeof useAddresses> & {
  kind: AddressKind;
  signedIn: boolean;
}) {
  const tr = useTranslate();
  if (!signedIn)
    return (
      <SettingsSection title={tr(ADDRESS_SECTIONS[kind].title)} hideTitle rows>
        <SettingsLinkRow
          icon={<User />}
          label={tr("Sign in")}
          value={tr("Then you can add this to your profile")}
          href={signInHref(`/profile?section=${kind}`)}
        />
      </SettingsSection>
    );
  return (
    <AddressForm
      label={tr(ADDRESS_SECTIONS[kind].title)}
      value={addresses?.[kind]}
      loading={addresses === undefined}
      failed={addresses === null}
      onRetry={retry}
      onSave={(text) => save(kind, text)}
      onRemove={() => remove(kind)}
      description={tr(
        "Only you can see it. Another Bundu app may use the area it is in, never the address.",
      )}
    />
  );
}
