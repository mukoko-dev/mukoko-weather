/**
 * What the Profile and Settings pages read on the server: the person who is
 * signed in, from `identity.persons` first (the record every Mukoko app shows)
 * and the sign-in session where that has nothing. Null when nobody is.
 */

import { getCurrentUser } from "@/lib/auth";
import { getMyProfile } from "@/lib/profile";

export async function readIdentity(): Promise<{
  personId: string | null;
  person: { name: string; email: string | null; pictureUrl: string | null };
} | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const profile = await getMyProfile(user);
  return {
    personId: profile.personId,
    person: {
      name:
        [profile.givenName, profile.familyName].filter(Boolean).join(" ") ||
        user.email ||
        "Signed in",
      email: user.email ?? null,
      pictureUrl: profile.picture,
    },
  };
}
