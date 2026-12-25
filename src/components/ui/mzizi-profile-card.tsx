// Vendored from the Mzizi registry (`mzizi-profile-card`, 4.61.0) and only
// reformatted: change it there, not here.
"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Camera, Pencil, Settings, User } from "@/lib/icons";
import { profileInitials } from "@/lib/mzizi-identity";

export { profileInitials };

/* ═══════════════════════════════════════════════════════════════
   MZIZI PROFILE CARD: the top of a person's own pages.

   One card for both pages: the profile, with a large photo and the name,
   and Settings, the same card made shorter. One button in the same corner
   moves between them.

   - The card never reads or saves anything. The app passes the values in
     and gets a callback. A callback may return a promise: the card shows
     that it is saving, then that it saved or did not.
   - Leave a callback out and its control is not drawn, as on a TV.
   - Pass `signIn` when nobody is signed in: the card says so and offers the
     button, so that no app has to invent a guest's name.
   - No words are drawn on the hexagons; the corner button has its own
     solid surface.
   - It carries no look of its own: `styles/pattern/mzizi-profile.css`
     targets the `data-slot` names here.
   ═══════════════════════════════════════════════════════════════ */

const TONES = [
  "cobalt",
  "tanzanite",
  "malachite",
  "gold",
  "terracotta",
  "sodalite",
  "copper",
] as const;

const R = 35;
const HEXAGONS = Array.from({ length: 22 }, (_, column) =>
  Array.from({ length: 4 }, (_, row) => {
    const x = column * 1.5 * R;
    const y = (row + (column % 2) / 2) * Math.sqrt(3) * R;
    const points = [0, 1, 2, 3, 4, 5].map((corner) => {
      const angle = (Math.PI / 3) * corner;
      return `${(x + R * 0.95 * Math.cos(angle)).toFixed(1)},${(y + R * 0.95 * Math.sin(angle)).toFixed(1)}`;
    });
    return {
      points: points.join(" "),
      tone: TONES[(column * 3 + row * 2) % 7],
    };
  }),
).flat();

/** The seven minerals as a band of hexagons, from the Bundu mark. Decorative, and the same in both themes. */
function MineralHexagons() {
  return (
    <svg
      viewBox="0 0 1080 150"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      data-slot="profile-band"
    >
      {HEXAGONS.map(({ points, tone }) => (
        <polygon key={points} points={points} data-mineral={tone} />
      ))}
    </svg>
  );
}

/** A person's round photo, or their initials on the product's own colour. */
export function ProfilePhoto({
  name,
  photo,
  alt = "",
  size = "lg",
}: {
  name: string;
  photo?: string;
  /** Leave empty where the name is written beside it. */
  alt?: string;
  /** "sm" for a row, "lg" for the top of a page. */
  size?: "sm" | "lg";
}) {
  // A photo that does not load falls back to the initials, until another is passed.
  const [broken, setBroken] = React.useState<string>();
  const initials = profileInitials(name);
  return (
    <span data-slot="profile-photo" data-size={size}>
      {photo && photo !== broken ? (
        <img src={photo} alt={alt} onError={() => setBroken(photo)} />
      ) : initials ? (
        <span
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={!alt}
        >
          {initials}
        </span>
      ) : (
        <User aria-hidden="true" />
      )}
    </span>
  );
}

export interface SaveProgress {
  kind: "saving" | "saved" | "failed";
  text: string;
}

/** Runs what the app does with a change and keeps the words for it: saving, saved, or not saved. */
export function useSaveProgress() {
  const [progress, setProgress] = React.useState<SaveProgress>();
  const pending = React.useRef(0);
  const failure = React.useRef<string>(undefined);
  const run = async (
    work: () => unknown,
    saved: string,
    unsaved: string,
  ): Promise<boolean> => {
    if (!pending.current) failure.current = undefined;
    pending.current += 1;
    setProgress({ kind: "saving", text: "Saving" });
    let ok = true;
    try {
      await work();
    } catch {
      ok = false;
      failure.current = unsaved;
    }
    pending.current -= 1;
    // Changes can overlap: speak once all are done, and never let a later "Saved" hide one that failed.
    if (!pending.current)
      setProgress(
        failure.current
          ? { kind: "failed", text: failure.current }
          : { kind: "saved", text: saved },
      );
    return ok;
  };
  return {
    progress,
    saving: progress?.kind === "saving",
    run,
    // Does nothing while a change is on its way: its "Saving" must stay until it is done.
    clear: () => {
      if (!pending.current) setProgress(undefined);
    },
  };
}

/** Always in the page, so that a screen reader hears the words when they change. */
export function SaveStatus({ progress }: { progress?: SaveProgress }) {
  return (
    <p role="status" data-slot="save-status" data-state={progress?.kind}>
      {progress?.text}
    </p>
  );
}

export interface ProfileSignIn {
  /** Where "Sign in" goes. Give this or `onSignIn`. */
  href?: string;
  onSignIn?: () => void;
  /** The line beside the button. Keep the default, so that every app says the same. */
  text?: string;
}

/** The one Sign in button of the profile and settings pages: a link when there is an address. */
export function SignInButton({
  href,
  onSignIn,
  variant,
}: Omit<ProfileSignIn, "text"> &
  Pick<React.ComponentProps<typeof Button>, "variant">) {
  return href !== undefined ? (
    <Button asChild variant={variant}>
      <a href={href} onClick={onSignIn}>
        Sign in
      </a>
    </Button>
  ) : (
    <Button type="button" variant={variant} onClick={onSignIn}>
      Sign in
    </Button>
  );
}

export interface MziziProfileCardProps extends Omit<
  React.ComponentProps<"section">,
  "title"
> {
  /** "profile" is the full card; "settings" is the same card, shorter, with the page's title. */
  view?: "profile" | "settings";
  /** The person's full name, as one field. Leave it out when nobody is signed in. */
  name?: string;
  photo?: string;
  /** One useful line under the name, such as a town or a family role. Left out when there is nothing to say. */
  detail?: React.ReactNode;
  detailIcon?: React.ReactNode;
  email?: string;
  handle?: string;
  /** A badge beside the name, such as `mzizi-verified-badge`. It must say what it means in words. */
  badge?: React.ReactNode;
  /** The title in the settings view. */
  title?: string;
  /** Where the corner button leads: Settings from the profile, and the profile from Settings. */
  switchHref?: string;
  onSwitch?: () => void;
  switchLabel?: string;
  /** Draws the camera button. Called with the picture the person chose. */
  onPhotoChange?: (file: File) => void | Promise<unknown>;
  /** Draws the pencil. Called with the new name, only when it changed. */
  onNameSave?: (name: string) => void | Promise<unknown>;
  /** Said once the name is saved, for example "Saved. Every Bundu app shows this name." */
  nameSavedText?: string;
  /** Nobody is signed in. The card says so, and draws no photo, name or pencil of a person. */
  signIn?: ProfileSignIn;
  loading?: boolean;
  /** The details could not be read. Said in words, never shown as an empty profile. */
  failed?: boolean;
  onRetry?: () => void;
}

/** Starts again when someone signs in or out, so that nothing half typed passes to the next person. */
export function MziziProfileCard(props: MziziProfileCardProps) {
  return <Card key={props.signIn ? "signed-out" : "signed-in"} {...props} />;
}

function Card({
  view = "profile",
  name = "",
  photo,
  detail,
  detailIcon,
  email,
  handle,
  badge,
  title = "Settings",
  switchHref,
  onSwitch,
  switchLabel = view === "settings" ? "Profile" : "Settings",
  onPhotoChange,
  onNameSave,
  nameSavedText = "Saved",
  signIn,
  loading = false,
  failed = false,
  onRetry,
  className,
  ...props
}: MziziProfileCardProps) {
  const settings = view === "settings";
  const [draft, setDraft] = React.useState<string>();
  const { progress, saving, run, clear } = useSaveProgress();
  const pencil = React.useRef<HTMLButtonElement>(null);
  const file = React.useRef<HTMLInputElement>(null);
  const inputId = React.useId();
  const editing = draft !== undefined;
  // Whether the card can show a person at all.
  const known = !loading && !failed && !signIn;
  const clean = (draft ?? "").trim().replace(/\s+/g, " ");
  const changed = clean !== "" && clean !== name;

  const closeEditor = () => {
    setDraft(undefined);
    // The pencil is drawn again once the form is gone.
    requestAnimationFrame(() => pencil.current?.focus());
  };

  const saveName = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!changed || saving || !onNameSave) return;
    if (
      await run(
        () => onNameSave(clean),
        nameSavedText,
        "Your name was not saved. Try again.",
      )
    )
      closeEditor();
  };

  const SwitchIcon = settings ? User : Settings;
  const cornerInner = (
    <>
      <SwitchIcon aria-hidden="true" />
      {switchLabel}
    </>
  );

  let who: React.ReactNode;
  if (loading)
    who = (
      <div role="status" data-slot="profile-loading">
        <span data-slot="profile-spoken">Loading your details</span>
        <span aria-hidden="true" data-slot="profile-bone" />
        <span aria-hidden="true" data-slot="profile-bone" />
      </div>
    );
  else if (failed)
    who = (
      <div role="alert" data-slot="profile-failed">
        <p>Your details did not load.</p>
        {onRetry && (
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  else if (signIn)
    who = (
      <>
        <h1>{settings ? title : "You are not signed in"}</h1>
        <p data-slot="profile-card-note">
          {signIn.text ??
            (settings
              ? "You are not signed in"
              : "Sign in to see your profile in every app")}
        </p>
        <div data-slot="profile-actions">
          <SignInButton href={signIn.href} onSignIn={signIn.onSignIn} />
        </div>
      </>
    );
  else if (settings)
    who = (
      <>
        <h1>{title}</h1>
        <p data-slot="profile-card-note">{name}</p>
      </>
    );
  else
    who = (
      <>
        {editing ? (
          <form
            data-slot="profile-card-form"
            onSubmit={saveName}
            onKeyDown={(event) =>
              event.key === "Escape" && !saving && closeEditor()
            }
          >
            <label htmlFor={inputId}>Full name</label>
            <Input
              id={inputId}
              autoFocus
              autoComplete="name"
              value={draft}
              readOnly={saving}
              onChange={(event) => {
                setDraft(event.target.value);
                if (!saving) clear();
              }}
            />
            <div data-slot="profile-actions">
              {changed && (
                <Button type="submit" disabled={saving}>
                  Save
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={closeEditor}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div data-slot="profile-card-name">
            <h1>{name}</h1>
            {badge}
            {onNameSave && (
              <button
                ref={pencil}
                type="button"
                data-slot="profile-card-pencil"
                aria-label="Change your name"
                disabled={saving}
                onClick={() => {
                  clear();
                  setDraft(name);
                }}
              >
                <Pencil aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        {handle && <p data-slot="profile-card-note">{handle}</p>}
        {detail && (
          <p data-slot="profile-card-detail">
            {detailIcon && <span aria-hidden="true">{detailIcon}</span>}
            <span>{detail}</span>
          </p>
        )}
        {email && <p data-slot="profile-card-note">{email}</p>}
      </>
    );

  return (
    <section
      data-slot="mzizi-profile-card"
      data-portal="https://mzizi.dev/components/mzizi-profile-card"
      data-view={view}
      aria-label={settings ? title : "Your profile"}
      aria-busy={loading || undefined}
      className={className}
      {...props}
    >
      <MineralHexagons />
      <div data-slot="profile-card-body">
        <div data-slot="profile-card-photo">
          <ProfilePhoto
            name={known ? name : ""}
            photo={known ? photo : undefined}
          />
          {!settings && onPhotoChange && known && (
            <>
              <button
                type="button"
                data-slot="profile-card-camera"
                aria-label={photo ? "Change your photo" : "Add a photo"}
                disabled={saving}
                onClick={() => file.current?.click()}
              >
                <Camera aria-hidden="true" />
              </button>
              <input
                ref={file}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  const chosen = event.target.files?.[0];
                  // Cleared so that the same picture can be chosen again after it failed.
                  event.target.value = "";
                  if (chosen)
                    void run(
                      () => onPhotoChange(chosen),
                      "Your photo is saved",
                      "Your photo was not saved. Try again.",
                    );
                }}
              />
            </>
          )}
        </div>
        <div data-slot="profile-card-text">
          {who}
          {!settings && known && <SaveStatus progress={progress} />}
        </div>
      </div>
      {switchHref !== undefined ? (
        <a data-slot="profile-card-switch" href={switchHref} onClick={onSwitch}>
          {cornerInner}
        </a>
      ) : (
        onSwitch && (
          <button
            type="button"
            data-slot="profile-card-switch"
            onClick={onSwitch}
          >
            {cornerInner}
          </button>
        )
      )}
    </section>
  );
}
