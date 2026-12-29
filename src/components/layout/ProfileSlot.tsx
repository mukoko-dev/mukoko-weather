"use client";

import Link from "next/link";
import { useAuth } from "@workos-inc/authkit-nextjs/components";
import { User as UserIcon } from "@/lib/icons";
import { profileHref, settingsHref } from "@/lib/identity-links";
import { isValidImageUrl, type PublicUser } from "@/lib/user-display";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The profile, in the bar's last slot: a round target like the lane's chips,
 * with the person's picture when they have one.
 */
export function ProfileSlot({ pathname }: { pathname: string }) {
  const tr = useTranslate();
  const user = useAuth().user as PublicUser | null;
  const picture = user?.profilePictureUrl;
  return (
    <Link
      href={profileHref()}
      prefetch={false}
      aria-label={tr("Profile")}
      aria-current={
        pathname === profileHref() || pathname === settingsHref()
          ? "page"
          : undefined
      }
      className="plover press-scale relative flex size-[var(--touch-target-min)] shrink-0 items-center justify-center rounded-full text-foreground"
    >
      {picture && isValidImageUrl(picture) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={picture}
          alt=""
          className="size-[35px] rounded-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        <UserIcon size={20} aria-hidden="true" />
      )}
    </Link>
  );
}
