import "@/app/globals.css";
import "@/app/mzizi-profile-tokens.css";
import "@/app/mzizi-profile.css";
import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { ProfileView } from "@/components/identity/ProfileView";
import { readIdentity } from "@/lib/identity-page";
import { getMyOrganizations } from "@/lib/profile";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Profile",
  description:
    "Your name, interests, activities and saved places in mukoko weather.",
  alternates: { canonical: `${SITE_URL}/profile` },
  robots: { index: false, follow: false },
};

/** Opens without an account too: interests, activities and places work there. */
export default async function ProfilePage() {
  const identity = await readIdentity();
  const organizations = identity
    ? await getMyOrganizations(identity.personId)
    : [];
  return (
    <PageShell width="wide">
      <ProfileView
        person={identity?.person ?? null}
        organizations={organizations}
      />
    </PageShell>
  );
}
