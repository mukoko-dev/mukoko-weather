"use client";

/**
 * The signed-in person's photo for the header and the phone's bottom bar: the
 * one on their Mukoko account, which the sign-in session does not carry. It is
 * asked for once the page is on screen, so no page waits for it, and once a
 * page load for both bars. Until it is here, or when it cannot be read, the
 * session's own picture stands in. Signed out, nothing is asked.
 */

import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { useEffect, useState } from "react";
import { useIdleOnce } from "./use-idle-once";
import { isValidImageUrl } from "./user-display";

const asked = new Map<string, Promise<string | null>>();

async function ask(): Promise<string | null> {
  const res = await fetch("/api/profile/picture", {
    credentials: "same-origin",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`The photo was not read (${res.status}).`);
  const body = (await res.json()) as { picture?: unknown } | null;
  return typeof body?.picture === "string" ? body.picture : null;
}

/** One request a person, shared by whoever asks. One that failed is not kept. */
export function accountPicture(userId: string): Promise<string | null> {
  let answer = asked.get(userId);
  if (!answer) {
    answer = ask();
    asked.set(userId, answer);
    answer.catch(() => asked.delete(userId));
  }
  return answer;
}

/** An address an `<img>` may show, or undefined when there is no photo. */
export function useProfilePicture(): string | undefined {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const idle = useIdleOnce();
  const [own, setOwn] = useState<{ userId: string; picture: string | null }>();

  useEffect(() => {
    if (!idle || !userId) return;
    let live = true;
    accountPicture(userId)
      .then((picture) => {
        if (live) setOwn({ userId, picture });
      })
      .catch(() => {
        // The session's picture, or the icon, stays.
      });
    return () => {
      live = false;
    };
  }, [idle, userId]);

  const saved = own && own.userId === userId ? own.picture : null;
  const picture = saved ?? user?.profilePictureUrl;
  return picture && isValidImageUrl(picture) ? picture : undefined;
}
