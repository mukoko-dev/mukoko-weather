"use client";

import * as React from "react";

import { Switch } from "@/components/ui/switch";
import { Check, ChevronRight } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/* ═══════════════════════════════════════════════════════════════
   MZIZI SETTINGS LAYOUT: the parts of a settings screen.

   A menu of sections beside the section shown, and the rows a section
   is made of. `mzizi-settings-page` composes them into a whole page;
   use the parts on their own when the app has its own shell.

   - The menu is a column from the md breakpoint, with an optional quiet
     label over each group. On a phone it is one row that scrolls
     sideways, with the current item scrolled into view, or a full
     list (`phoneLayout="list"`).
   - The current item carries aria-current="page", so it is never told
     by colour alone.
   - A row is a name, what it does, and its control. In a
     SettingsSwitchRow the whole row is the switch's label, so it can be
     pressed anywhere.
   - A switch that cannot be changed says why in words (`note`).
   ═══════════════════════════════════════════════════════════════ */

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function SettingsLayout({
  className,
  children,
  sidebar,
  landmark = true,
  ...props
}: React.ComponentProps<"div"> & {
  sidebar: React.ReactNode;
  /** Pass false inside a shell that already draws `<main>`: a page has one. */
  landmark?: boolean;
}) {
  const Content = landmark ? "main" : "div";
  return (
    <div
      data-slot="settings-layout"
      data-portal="https://mzizi.dev/components/settings-layout"
      className={cn("flex flex-col gap-5 md:flex-row md:gap-[42px]", className)}
      {...props}
    >
      <div
        data-slot="settings-layout-sidebar"
        className="w-full shrink-0 md:sticky md:top-20 md:w-56 md:self-start"
      >
        {sidebar}
      </div>
      <Content data-slot="settings-layout-content" className="min-w-0 flex-1">
        {children}
      </Content>
    </div>
  );
}

function SettingsNav({
  className,
  "aria-label": label = "Settings sections",
  phoneLayout = "row",
  ...props
}: React.ComponentProps<"nav"> & {
  /** On a phone: one row that scrolls sideways, or the full list. From the md breakpoint it is always a list. */
  phoneLayout?: "row" | "list";
}) {
  const tr = useTranslate();
  const ref = React.useRef<HTMLElement>(null);
  const shown = React.useRef<Element | null>(null);

  // On a phone the menu is one row that scrolls sideways: bring the current item into view.
  // Only the menu moves (never scrollIntoView, which can move the page as well).
  React.useEffect(() => {
    const nav = ref.current;
    const item = nav?.querySelector<HTMLElement>("[aria-current]");
    // Once per item: a redraw must not undo the person's own scrolling.
    if (!nav || !item || item === shown.current) return;
    shown.current = item;
    if (nav.scrollWidth <= nav.clientWidth) return;
    const box = nav.getBoundingClientRect();
    const at = item.getBoundingClientRect();
    if (at.left < box.left) nav.scrollLeft += at.left - box.left;
    else if (at.right > box.right) nav.scrollLeft += at.right - box.right;
  });

  return (
    <nav
      ref={ref}
      data-slot="settings-nav"
      aria-label={tr(label)}
      data-phone-layout={phoneLayout}
      className={cn(
        // The padding keeps the focus ring inside the box that scrolls.
        "group/settings-nav flex gap-2 p-1 md:flex-col md:overflow-visible",
        phoneLayout === "list" ? "flex-col" : "scrollbar-none overflow-x-auto",
        className,
      )}
      {...props}
    />
  );
}

/** A named group of menu items. The label is drawn wherever the menu is a list; it is always the group's name. */
function SettingsNavGroup({
  className,
  label,
  children,
  ...props
}: React.ComponentProps<"div"> & { label: string }) {
  const tr = useTranslate();
  const id = React.useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="settings-nav-group"
      className={cn(
        "flex shrink-0 gap-2 group-data-[phone-layout=list]/settings-nav:flex-col group-data-[phone-layout=list]/settings-nav:not-first:mt-3 md:flex-col md:not-first:mt-3",
        className,
      )}
      {...props}
    >
      <p
        id={id}
        data-slot="settings-nav-group-label"
        className="px-3 py-1 text-sm font-medium text-muted-foreground group-data-[phone-layout=row]/settings-nav:max-md:sr-only"
      >
        {tr(label)}
      </p>
      {children}
    </div>
  );
}

/** A menu item: a link when it has an `href`, otherwise a button. */
function SettingsNavItem({
  className,
  active = false,
  href,
  ...props
}: React.ComponentProps<"a"> & {
  active?: boolean;
}) {
  const shared = {
    "data-slot": "settings-nav-item",
    "data-active": active || undefined,
    "aria-current": active ? ("page" as const) : undefined,
    className: cn(
      "inline-flex min-h-[45px] shrink-0 cursor-pointer items-center gap-2 rounded-[var(--radius-md,12px)] px-3 py-1 text-left text-sm font-medium whitespace-nowrap transition-colors group-data-[phone-layout=list]/settings-nav:w-full md:w-full md:pointer-fine:min-h-[33px] [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[21px]",
      "text-muted-foreground hover:bg-muted hover:text-foreground",
      focusRing,
      active && "bg-muted text-foreground",
      className,
    ),
  };
  if (href !== undefined) return <a {...shared} href={href} {...props} />;
  return (
    <button
      type="button"
      {...shared}
      {...(props as React.ComponentProps<"button">)}
    />
  );
}

function SettingsSection({
  className,
  title,
  hideTitle = false,
  description,
  quiet = false,
  rows = false,
  children,
  ...props
}: Omit<React.ComponentProps<"section">, "title"> & {
  title: string;
  /** Keep the title for screen readers only, when the tab or page already says it. */
  hideTitle?: boolean;
  description?: React.ReactNode;
  /** A small, quiet title close to its card, for the profile and settings pages. The page spaces them. */
  quiet?: boolean;
  /** The children are SettingsRow or SettingsSwitchRow: draw them edge to edge, with a line between. */
  rows?: boolean;
}) {
  const tr = useTranslate();
  const id = React.useId();
  // An app leaves out the rows it has no use for: with none left, there is no empty card.
  if (React.Children.toArray(children).length === 0) return null;
  return (
    <section
      data-slot="settings-section"
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col",
        quiet || hideTitle ? "gap-2" : "gap-3.5 not-first:mt-[35px]",
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-2">
        <h2
          id={id}
          className={cn(
            quiet
              ? "px-1 text-sm font-semibold text-muted-foreground"
              : "text-lg font-semibold tracking-tight",
            hideTitle && "sr-only",
          )}
        >
          {tr(title)}
        </h2>
        {description && (
          <p className={cn("text-sm text-muted-foreground", quiet && "px-1")}>
            {description}
          </p>
        )}
      </div>
      <div
        data-slot="settings-section-card"
        className={cn(
          "rounded-[var(--radius-lg,14px)] bg-card ring-1 ring-foreground/10",
          rows ? "divide-y divide-border overflow-hidden" : "p-5",
        )}
      >
        {children}
      </div>
    </section>
  );
}

const rowClasses = "flex min-h-[56px] items-center gap-3.5 px-5 py-3.5";

interface SettingsRowText {
  /** What the setting is called. */
  label: React.ReactNode;
  /** What it does, in a sentence. */
  description?: React.ReactNode;
  /** Why it is as it is, for example "Set by your school". Said in words, never only by greying out. */
  note?: React.ReactNode;
}

function RowText({
  id,
  label,
  description,
  note,
}: SettingsRowText & { id: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-[7px]">
      <span
        id={`${id}-label`}
        className="text-base leading-snug font-medium text-foreground"
      >
        {label}
      </span>
      {description && (
        <span
          id={`${id}-description`}
          className="text-sm leading-normal text-muted-foreground"
        >
          {description}
        </span>
      )}
      {note && (
        <span
          id={`${id}-note`}
          className="text-sm leading-normal font-medium text-foreground"
        >
          {note}
        </span>
      )}
    </span>
  );
}

/** A setting with any control: a button, a link, a select or a value. The control names itself. */
function SettingsRow({
  className,
  label,
  description,
  note,
  children,
  ...props
}: React.ComponentProps<"div"> & SettingsRowText) {
  const id = React.useId();
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      data-slot="settings-row"
      className={cn(rowClasses, "flex-wrap", className)}
      {...props}
    >
      <RowText id={id} label={label} description={description} note={note} />
      {children != null && (
        <div
          data-slot="settings-row-control"
          className="flex shrink-0 items-center gap-2"
        >
          {children}
        </div>
      )}
    </div>
  );
}

/** A setting that is on or off. Pressing anywhere on the row changes it. */
function SettingsSwitchRow({
  className,
  label,
  description,
  note,
  disabled,
  ...props
}: Omit<React.ComponentProps<typeof Switch>, "children" | "asChild"> &
  SettingsRowText) {
  const id = React.useId();
  const describedBy = [description && `${id}-description`, note && `${id}-note`]
    .filter(Boolean)
    .join(" ");
  return (
    <label
      data-slot="settings-switch-row"
      data-disabled={disabled || undefined}
      className={cn(
        rowClasses,
        disabled ? "cursor-default" : "cursor-pointer",
        className,
      )}
    >
      <RowText id={id} label={label} description={description} note={note} />
      <Switch
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy || undefined}
        disabled={disabled}
        {...props}
      />
    </label>
  );
}

const iconSize = "shrink-0 [&_svg:not([class*='size-'])]:size-[21px]";

interface SettingsLinkRowProps extends Omit<
  React.ComponentProps<"a">,
  "title"
> {
  label: React.ReactNode;
  /** What it is set to now. Drawn under the label, so a long value never squeezes it. */
  value?: React.ReactNode;
  icon?: React.ReactNode;
  /** Draw the value in the product's colour, for something new. */
  highlight?: boolean;
  /** "danger" for signing out or removing something. */
  tone?: "default" | "danger";
  /** The arrow says the row opens something. Off for "danger" unless set. */
  chevron?: boolean;
  disabled?: boolean;
}

/** A row that opens something: a link when it has an `href`, otherwise a button. */
function SettingsLinkRow({
  className,
  label,
  value,
  icon,
  highlight = false,
  tone = "default",
  chevron = tone === "default",
  href,
  disabled,
  ...props
}: SettingsLinkRowProps) {
  const shared = {
    "data-slot": "settings-link-row",
    "data-tone": tone,
    className: cn(
      "flex min-h-[63px] w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-muted disabled:opacity-50",
      "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
      tone === "danger" ? "text-destructive" : "text-foreground",
      className,
    ),
  };
  const inner = (
    <>
      {icon && (
        <span aria-hidden="true" className={iconSize}>
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="text-base leading-snug break-words">{label}</span>
        {value != null && value !== "" && (
          <span
            data-slot="settings-link-row-value"
            className={cn(
              "text-sm leading-snug break-words",
              highlight
                ? "font-semibold text-primary"
                : "text-muted-foreground",
            )}
          >
            {value}
          </span>
        )}
      </span>
      {chevron && (
        <ChevronRight aria-hidden="true" className="size-[17px] shrink-0" />
      )}
    </>
  );
  if (href !== undefined && !disabled)
    return (
      <a {...shared} href={href} {...props}>
        {inner}
      </a>
    );
  return (
    <button
      type="button"
      {...shared}
      disabled={disabled}
      {...(props as React.ComponentProps<"button">)}
    >
      {inner}
    </button>
  );
}

interface SettingsChoiceOption {
  value: string;
  label: React.ReactNode;
  description?: React.ReactNode;
}

/** One choice from a short list, as rows. Arrow keys move between them, as in any set of radio buttons. */
function SettingsChoice({
  className,
  label,
  options,
  value,
  onValueChange,
  disabled,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange"> & {
  /** The group's name, for screen readers: the section's title is already on the screen. */
  label: string;
  options: SettingsChoiceOption[];
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}) {
  const tr = useTranslate();
  const name = React.useId();
  return (
    <div
      role="radiogroup"
      aria-label={tr(label)}
      data-slot="settings-choice"
      className={cn("divide-y divide-border", className)}
      {...props}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex min-h-[56px] items-center gap-3 px-3.5 py-2 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-ring",
            disabled
              ? "cursor-default opacity-50"
              : "cursor-pointer hover:bg-muted",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onValueChange?.(option.value)}
            disabled={disabled}
            className="peer sr-only"
          />
          <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <span className="text-base leading-snug">{option.label}</span>
            {option.description && (
              <span className="text-sm leading-snug text-muted-foreground">
                {option.description}
              </span>
            )}
          </span>
          <Check
            aria-hidden="true"
            className="invisible size-[21px] shrink-0 text-primary peer-checked:visible"
          />
        </label>
      ))}
    </div>
  );
}

export {
  SettingsChoice,
  SettingsLayout,
  SettingsLinkRow,
  SettingsNav,
  SettingsNavGroup,
  SettingsNavItem,
  SettingsRow,
  SettingsSection,
  SettingsSwitchRow,
};
