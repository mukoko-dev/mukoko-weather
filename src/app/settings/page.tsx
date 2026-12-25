import "@/app/globals.css";
import "@/app/mzizi-profile-tokens.css";
import "@/app/mzizi-profile.css";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { SettingsView } from "@/components/identity/SettingsView";
import { readIdentity } from "@/lib/identity-page";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Theme, forecast model, notifications, privacy and security in mukoko weather.",
  alternates: { canonical: `${SITE_URL}/settings` },
  robots: { index: false, follow: false },
};

/** Opens without an account too: most settings are kept on the device. */
export default async function SettingsPage() {
  const identity = await readIdentity();
  return (
    <PageShell width="wide">
      <SettingsView person={identity?.person ?? null} />
    </PageShell>
  );
}
