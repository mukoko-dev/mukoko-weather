import { User as UserIcon } from "@/lib/icons";

/**
 * The profile link of the bottom bar, for this app (one of the five seams in
 * astro.config.mjs).
 *
 * The real one (../../src/components/layout/ProfileSlot.tsx) reads who is
 * signed in, for their picture, so it cannot be part of a shell that is the
 * same HTML for everyone. This one is the same link with the plain icon.
 */
export function ProfileSlot(_props: { pathname: string }) {
  return (
    <a
      href="/profile"
      data-astro-reload=""
      aria-label="Profile"
      className="plover press-scale relative flex size-[var(--touch-target-min)] shrink-0 items-center justify-center rounded-full text-foreground"
    >
      <UserIcon size={20} aria-hidden="true" />
    </a>
  );
}
