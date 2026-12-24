// Vendored from the Mzizi registry (`mzizi-profile-parts`, 4.61.0) and only
// reformatted: change it there, not here.
"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ProfilePhoto,
  SaveStatus,
  SignInButton,
  useSaveProgress,
  type ProfileSignIn,
} from "@/components/ui/mzizi-profile-card";
import {
  Camera,
  Check,
  ChevronRight,
  Plus,
  Smartphone,
  type LucideIcon,
} from "@/lib/icons";
import { activityGroups } from "@/lib/mzizi-identity";

export type { ProfileSignIn };

/* ═══════════════════════════════════════════════════════════════
   MZIZI PROFILE PARTS: what goes inside the profile and settings tabs.

   Every part takes values and gives back a callback. None of them reads
   or saves anything, and none carries sample names. A callback may return
   a promise: the part then says that it is saving, saved, or not saved.

   Every part that shows something the app has to fetch takes `loading`,
   `failed` and `onRetry`. A read that failed never says "none".

   The rows are marked for a TV remote, as `use-remote-navigation` describes.

   The look is in `styles/pattern/mzizi-profile.css`.
   ═══════════════════════════════════════════════════════════════ */

export interface ProfilePartState {
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
}

/** Loading, failed or empty, in place of a part's content. Returns the content when there is some. */
function PartState({
  what,
  loading,
  failed,
  onRetry,
  empty,
  emptyText,
  children,
}: ProfilePartState & {
  /** What is being read, as in "Your devices". */
  what: string;
  empty?: boolean;
  emptyText?: string;
  children: React.ReactNode;
}) {
  if (loading)
    return (
      <div role="status" data-slot="profile-loading">
        <span data-slot="profile-spoken">Loading. {what}</span>
        <span aria-hidden="true" data-slot="profile-bone" />
        <span aria-hidden="true" data-slot="profile-bone" />
      </div>
    );
  if (failed)
    return (
      <div role="alert" data-slot="profile-failed" data-remote-row="">
        <p>{what} did not load.</p>
        {onRetry && (
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  if (empty) return <p data-slot="profile-empty">{emptyText}</p>;
  return children;
}

/* ── Theme ─────────────────────────────────────────────────── */

export type ThemeValue = "light" | "dark" | "system";

const THEMES: { value: ThemeValue; label: string }[] = [
  { value: "system", label: "Device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** The theme as three small previews, so that every choice is on the screen. */
export function ThemeChoice({
  value,
  onValueChange,
  label = "Theme",
  labels,
  className,
}: {
  value?: ThemeValue;
  onValueChange?: (value: ThemeValue) => void;
  label?: string;
  /** Replace the words under the previews, for example in another language. */
  labels?: Partial<Record<ThemeValue, string>>;
  className?: string;
}) {
  const name = React.useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-slot="theme-choice"
      data-remote-row=""
      className={className}
    >
      {THEMES.map((theme) => (
        <label key={theme.value} data-slot="theme-choice-option">
          <input
            type="radio"
            name={name}
            value={theme.value}
            checked={value === theme.value}
            onChange={() => onValueChange?.(theme.value)}
          />
          {/* A picture of the two themes, so the same black and white in both. */}
          <span aria-hidden="true" data-slot="theme-choice-preview">
            {theme.value !== "dark" && <span data-theme-preview="light" />}
            {theme.value !== "light" && <span data-theme-preview="dark" />}
          </span>
          <span data-slot="theme-choice-label">
            {labels?.[theme.value] ?? theme.label}
          </span>
        </label>
      ))}
    </div>
  );
}

/* ── Devices ───────────────────────────────────────────────── */

export interface SignedInDevice {
  id: string;
  name: string;
  /** Where and when, in the app's words, such as "Harare, today". */
  detail?: string;
  /** The device in the person's hand: it gets no sign-out here. */
  current?: boolean;
  icon?: React.ReactNode;
}

export function DeviceList({
  devices = [],
  onSignOut,
  className,
  ...state
}: ProfilePartState & {
  devices?: SignedInDevice[];
  onSignOut?: (id: string) => void | Promise<unknown>;
  className?: string;
}) {
  const { progress, saving, run } = useSaveProgress();
  return (
    <PartState
      {...state}
      what="Your devices"
      empty={!devices.length}
      emptyText="No other devices are signed in."
    >
      <ul data-slot="device-list" className={className}>
        {devices.map((device) => (
          <li key={device.id} data-slot="profile-row" data-remote-row="">
            <span aria-hidden="true" data-slot="profile-row-icon">
              {device.icon ?? <Smartphone />}
            </span>
            <span data-slot="profile-row-text">
              <span>{device.name}</span>
              <span data-slot="profile-hint">
                {[device.current && "This device", device.detail]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </span>
            {onSignOut && !device.current && (
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                aria-label={`Sign out ${device.name}`}
                onClick={() =>
                  run(
                    () => onSignOut(device.id),
                    `${device.name} is signed out`,
                    `${device.name} was not signed out. Try again.`,
                  )
                }
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      <SaveStatus progress={progress} />
    </PartState>
  );
}

/* ── Organizations ─────────────────────────────────────────── */

export interface ProfileOrganization {
  id: string;
  name: string;
  /** The role in plain words, such as "Editor". */
  role: string;
  /** What the role lets the person do, in one line. */
  allows?: string;
  logo?: string;
  href?: string;
}

export function OrganizationList({
  organizations = [],
  className,
  ...state
}: ProfilePartState & {
  organizations?: ProfileOrganization[];
  className?: string;
}) {
  return (
    <PartState
      {...state}
      what="Your organizations"
      empty={!organizations.length}
      emptyText="You are not in an organization."
    >
      <ul data-slot="organization-list" className={className}>
        {organizations.map((organization) => {
          const inner = (
            <>
              <ProfilePhoto
                name={organization.name}
                photo={organization.logo}
                size="sm"
              />
              <span data-slot="profile-row-text">
                <span>{organization.name}</span>
                <span data-slot="profile-hint">
                  <strong>{organization.role}</strong>
                  {organization.allows && `. ${organization.allows}`}
                </span>
              </span>
              {organization.href !== undefined && (
                <ChevronRight aria-hidden="true" />
              )}
            </>
          );
          return (
            <li key={organization.id} data-remote-row="">
              {organization.href !== undefined ? (
                <a href={organization.href} data-slot="profile-row">
                  {inner}
                </a>
              ) : (
                <span data-slot="profile-row">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
    </PartState>
  );
}

/* ── Interests and activities ──────────────────────────────── */

export interface ProfileOption {
  id: string;
  label: string;
}

type Toggle = (id: string, selected: boolean) => void | Promise<unknown>;

function Chips({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: ProfileOption[];
  selected: readonly string[];
  onToggle?: Toggle;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="profile-chips"
      data-remote-row=""
    >
      {options.map((option) => {
        const on = selected.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            data-slot="profile-chip"
            aria-pressed={on}
            disabled={!onToggle}
            onClick={() => void onToggle?.(option.id, !on)}
          >
            {on && <Check aria-hidden="true" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** For someone who is signed out: their choices work, and this says how to keep them. */
function SignInLine({ href, onSignIn, text }: ProfileSignIn) {
  return (
    <div data-slot="profile-sign-in">
      <p>{text ?? "Sign in to keep these in News, Events and Weather"}</p>
      <SignInButton href={href} onSignIn={onSignIn} variant="outline" />
    </div>
  );
}

/** The interests, as chips. The app keeps which are chosen and hears about each change. */
export function InterestPicker({
  interests = [],
  selected = [],
  onToggle,
  label = "Interests",
  signIn,
  className,
  ...state
}: ProfilePartState & {
  interests?: ProfileOption[];
  selected?: readonly string[];
  onToggle?: Toggle;
  label?: string;
  /** Give this while the person is signed out: draws "Sign in to keep these" above the chips. */
  signIn?: ProfileSignIn;
  className?: string;
}) {
  const { progress, run } = useSaveProgress();
  return (
    <PartState
      {...state}
      what="Your interests"
      empty={!interests.length}
      emptyText="There are no interests to choose from yet."
    >
      <div data-slot="interest-picker" className={className}>
        {signIn && <SignInLine {...signIn} />}
        <Chips
          label={label}
          options={interests}
          selected={selected}
          onToggle={
            onToggle &&
            ((id, on) =>
              run(
                () => onToggle(id, on),
                "Saved",
                "That change was not saved. Try again.",
              ))
          }
        />
        <SaveStatus progress={progress} />
      </div>
    </PartState>
  );
}

export interface ActivityGroup extends ProfileOption {
  activities: ProfileOption[];
}

/**
 * The activities under each interest the person chose, with a way back to choose another interest.
 * Pass the whole list in `groups` and the chosen interests in `interests`: headings with nothing
 * under them are left out, and activities still chosen under an interest that no longer is come
 * last, so that they can be removed.
 */
export function ActivityPicker({
  groups = [],
  interests,
  selected = [],
  onToggle,
  onAddInterest,
  signIn,
  className,
  ...state
}: ProfilePartState & {
  /** Every interest with its activities. Without `interests`, only those the person chose. */
  groups?: ActivityGroup[];
  /** The ids of the interests the person chose. */
  interests?: readonly string[];
  selected?: readonly string[];
  onToggle?: Toggle;
  onAddInterest?: () => void;
  /** Give this while the person is signed out: draws "Sign in to keep these" above the chips. */
  signIn?: ProfileSignIn;
  className?: string;
}) {
  const { progress, run } = useSaveProgress();
  const heading = React.useId();
  const chosen = interests ?? groups.map((group) => group.id);
  const shown = activityGroups(groups, chosen, selected);
  const sections = shown.others.length
    ? [
        ...shown.groups,
        {
          id: `${heading}-others`,
          label: "Other activities you chose",
          activities: shown.others,
        },
      ]
    : shown.groups;
  return (
    <PartState {...state} what="Your activities">
      <div data-slot="activity-picker" className={className}>
        {signIn && <SignInLine {...signIn} />}
        {!shown.groups.length && (
          <p data-slot="profile-hint">
            {chosen.length
              ? "The interests you chose have no activities yet. Add another to see more."
              : "Choose an interest first. Its activities show here."}
          </p>
        )}
        {sections.map((group) => (
          <div key={group.id} data-slot="activity-group">
            <h3>{group.label}</h3>
            <Chips
              label={group.label}
              options={group.activities}
              selected={selected}
              onToggle={
                onToggle &&
                ((id, on) =>
                  run(
                    () => onToggle(id, on),
                    "Saved",
                    "That change was not saved. Try again.",
                  ))
              }
            />
          </div>
        ))}
        {onAddInterest && (
          <Button type="button" variant="outline" onClick={onAddInterest}>
            <Plus aria-hidden="true" />
            Add an interest
          </Button>
        )}
        <SaveStatus progress={progress} />
      </div>
    </PartState>
  );
}

/* ── Address ───────────────────────────────────────────────── */

/** One address as one field. Save shows only once it changed. */
export function AddressForm({
  label,
  value = "",
  onSave,
  onRemove,
  onUseLocation,
  description,
  className,
  ...state
}: ProfilePartState & {
  /** "Home address" or "Work address". */
  label: string;
  value?: string;
  onSave: (address: string) => void | Promise<unknown>;
  /** Draws "Remove" while there is an address. */
  onRemove?: () => void | Promise<unknown>;
  /** Draws "Use my location". Gives back the address found; nothing is saved until the person saves it. */
  onUseLocation?: () => Promise<string>;
  /** Who can see it, in the app's words. */
  description?: string;
  className?: string;
}) {
  const id = React.useId();
  const [draft, setDraft] = React.useState(value);
  const [saved, setSaved] = React.useState(value);
  const [sent, setSent] = React.useState<{ text: string; before: string }>();
  const [finding, setFinding] = React.useState(false);
  const { progress, saving, run, clear } = useSaveProgress();
  // Follow the app's value when it changes, without losing what is being typed.
  if (saved !== value) {
    setSaved(value);
    if (draft === saved) setDraft(value);
  }
  // An app may tidy the address: once it is saved, the first new value takes the place of what was sent.
  if (sent && sent.before !== value) {
    setSent(undefined);
    if (draft.trim() === sent.text) setDraft(value);
  }
  const clean = draft.trim();
  const busy = saving || finding;

  return (
    <PartState
      {...state}
      what={`Your ${label.charAt(0).toLowerCase()}${label.slice(1)}`}
    >
      <form
        data-slot="address-form"
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          if (!clean || clean === value || busy) return;
          void run(
            () => onSave(clean),
            "Saved",
            "The address was not saved. Try again.",
          ).then((ok) => ok && setSent({ text: clean, before: value }));
        }}
      >
        <label htmlFor={id}>{label}</label>
        <Input
          id={id}
          autoComplete="street-address"
          aria-describedby={description ? `${id}-hint` : undefined}
          value={draft}
          readOnly={busy}
          onChange={(event) => {
            setDraft(event.target.value);
            if (!busy) clear();
          }}
        />
        {description && (
          <p id={`${id}-hint`} data-slot="profile-hint">
            {description}
          </p>
        )}
        <div data-slot="profile-actions">
          {clean !== "" && clean !== value && (
            <Button type="submit" disabled={busy}>
              Save
            </Button>
          )}
          {onUseLocation && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setFinding(true);
                clear();
                try {
                  setDraft(await onUseLocation());
                } catch {
                  await run(
                    () => Promise.reject(new Error("location")),
                    "",
                    "Your location was not found. You can type the address.",
                  );
                } finally {
                  setFinding(false);
                }
              }}
            >
              {finding ? "Finding your location" : "Use my location"}
            </Button>
          )}
          {onRemove && value && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={async () => {
                if (
                  await run(
                    onRemove,
                    "The address is removed",
                    "It was not removed. Try again.",
                  )
                )
                  setDraft("");
              }}
            >
              Remove
            </Button>
          )}
        </div>
        <SaveStatus progress={progress} />
      </form>
    </PartState>
  );
}

/* ── Bundu apps ────────────────────────────────────────────── */

export interface AppListItem {
  id: string;
  name: string;
  href: string;
  icon: LucideIcon;
  /** The palette tone behind its icon. */
  tone: string;
}

/** The apps a person can move to, as rows. Pass `bunduAppsFor(...)` from `app-switcher`. */
export function AppList({
  apps,
  currentApp,
  className,
}: {
  apps: readonly AppListItem[];
  /** The id of the app this is: marked, and not a link. */
  currentApp?: string;
  className?: string;
}) {
  return (
    <ul data-slot="app-list" className={className}>
      {apps.map((app) => {
        const AppIcon = app.icon;
        const here = app.id === currentApp;
        const inner = (
          <>
            <span
              aria-hidden="true"
              data-slot="app-list-icon"
              data-mineral={app.tone}
            >
              <AppIcon />
            </span>
            <span data-slot="profile-row-text">
              <span>{app.name}</span>
              {here && <span data-slot="profile-hint">You are here</span>}
            </span>
            {!here && <ChevronRight aria-hidden="true" />}
          </>
        );
        return (
          <li key={app.id} data-remote-row="">
            {here ? (
              <span aria-current="true" data-slot="profile-row">
                {inner}
              </span>
            ) : (
              <a href={app.href} data-slot="profile-row">
                {inner}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* ── Welcome ───────────────────────────────────────────────── */

/** A small square copy of a chosen picture, cut from its middle. Fails for a file the browser cannot draw. */
async function pictureOf(file: File): Promise<string> {
  const picture = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 270;
  const side = Math.min(picture.width, picture.height);
  const left = (picture.width - side) / 2;
  const top = (picture.height - side) / 2;
  canvas
    .getContext("2d")
    ?.drawImage(picture, left, top, side, side, 0, 0, 270, 270);
  picture.close();
  return canvas.toDataURL();
}

/** One screen after the first sign-in: the name, and a picture if the person wants one. Never on a TV. */
export function WelcomeStep({
  name = "",
  photo,
  onDone,
  allowPhoto = true,
  title = "Welcome",
  description = "This is how people see you.",
  submitLabel = "Continue",
  className,
}: {
  /** Filled in when it is known. */
  name?: string;
  photo?: string;
  onDone: (details: { name: string; photo?: File }) => void | Promise<unknown>;
  allowPhoto?: boolean;
  title?: string;
  description?: string;
  submitLabel?: string;
  className?: string;
}) {
  const id = React.useId();
  const file = React.useRef<HTMLInputElement>(null);
  const [draft, setDraft] = React.useState(name);
  const [known, setKnown] = React.useState(name);
  const [chosen, setChosen] = React.useState<File>();
  const [preview, setPreview] = React.useState<string>();
  const [unreadable, setUnreadable] = React.useState(false);
  const [reading, setReading] = React.useState(false);
  const { progress, saving, run, clear } = useSaveProgress();
  // A name that arrives late is filled in, without losing what is being typed.
  if (known !== name) {
    setKnown(name);
    if (draft === known) setDraft(name);
  }
  const clean = draft.trim().replace(/\s+/g, " ");

  React.useEffect(() => {
    if (!chosen) return;
    let stale = false;
    // Only the picture's pixels are drawn, never the file itself.
    pictureOf(chosen).then(
      (picture) => {
        if (stale) return;
        setPreview(picture);
        setReading(false);
      },
      () => {
        if (stale) return;
        // A picture that cannot be shown here is not sent either.
        setChosen(undefined);
        setPreview(undefined);
        setUnreadable(true);
        setReading(false);
      },
    );
    return () => {
      stale = true;
    };
  }, [chosen]);

  return (
    <form
      data-slot="welcome-step"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (clean && !saving && !reading)
          void run(
            () => onDone({ name: clean, photo: chosen }),
            "Saved",
            "Your details were not saved. Try again.",
          );
      }}
    >
      <div data-slot="welcome-step-intro">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <ProfilePhoto name={clean} photo={preview ?? photo} />
      {allowPhoto && (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => file.current?.click()}
          >
            <Camera aria-hidden="true" />
            {(preview ?? photo)
              ? "Change the photo"
              : "Add a photo, if you like"}
          </Button>
          <input
            ref={file}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const next = event.target.files?.[0];
              event.target.value = "";
              if (!next) return;
              if (next !== chosen) setReading(true);
              setUnreadable(false);
              setChosen(next);
            }}
          />
          {unreadable && (
            <p role="alert" data-slot="profile-hint">
              That photo could not be opened. Try another one.
            </p>
          )}
        </>
      )}
      <div data-slot="welcome-step-field">
        <label htmlFor={id}>Full name</label>
        <Input
          id={id}
          required
          autoComplete="name"
          value={draft}
          readOnly={saving}
          onChange={(event) => {
            setDraft(event.target.value);
            if (!saving) clear();
          }}
        />
      </div>
      <Button type="submit" size="lg" disabled={!clean || saving || reading}>
        {submitLabel}
      </Button>
      <SaveStatus progress={progress} />
    </form>
  );
}
