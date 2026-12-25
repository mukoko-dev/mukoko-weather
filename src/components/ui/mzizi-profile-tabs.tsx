"use client";

import * as React from "react";

import { ChevronLeft } from "@/lib/icons";

/* ═══════════════════════════════════════════════════════════════
   MZIZI PROFILE TABS: the tab bar under the profile card, and the page
   shown in it. The profile and Settings use the same one.

   - The app holds the active tab and the open section, so both can live
     in the address and the Back button works. Nothing is copied here.
   - Left and right move through the tabs, Home and End go to the ends,
     and down goes into the page. A TV remote sends the same keys.
   - A row can open its section in place of the tab's page, with a way back.
   - The look is in `styles/pattern/mzizi-profile.css`.
   ═══════════════════════════════════════════════════════════════ */

export interface ProfileTab {
  id: string;
  label: string;
  /** A number after the label, such as new messages. */
  count?: number;
}

export interface ProfileOpenSection {
  /** Give the row that opens it `data-section` with the same id: focus goes back there. */
  id: string;
  title: string;
  description?: React.ReactNode;
  onBack: () => void;
  backLabel?: string;
}

export interface MziziProfileTabsProps extends Omit<
  React.ComponentProps<"div">,
  "onChange"
> {
  /** Four at most, so that all of them show on a small phone. */
  tabs: ProfileTab[];
  activeTab: string;
  /** Also called for the tab already shown: close an open section then. */
  onTabChange: (id: string) => void;
  /** The tab bar's name, for screen readers. */
  label?: string;
  section?: ProfileOpenSection;
  /** Set the tab's sections in two columns on a wide screen. Off for a page of chips. */
  columns?: boolean;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),[tabindex="0"]';

export function MziziProfileTabs({
  tabs,
  activeTab,
  onTabChange,
  label = "Profile",
  section,
  columns = false,
  className,
  children,
  ...props
}: MziziProfileTabsProps) {
  const base = React.useId();
  // An address can name a tab that is not there: the first one then takes the keyboard's place in the bar.
  const reachable = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : tabs[0]?.id;
  const list = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const sectionId = section?.id;
  const before = React.useRef(sectionId);

  // A section opens on its title and closes on the row that opened it, so focus is never lost.
  React.useEffect(() => {
    const closed = before.current;
    before.current = sectionId;
    if (sectionId === closed) return;
    if (sectionId !== undefined) {
      heading.current?.focus();
      return;
    }
    // Focus was in the section just closed; leave it alone if the person is elsewhere, such as on a tab.
    if (document.activeElement && document.activeElement !== document.body)
      return;
    const row = [
      ...(panel.current?.querySelectorAll<HTMLElement>("[data-section]") ?? []),
    ].find((element) => element.dataset.section === closed);
    (row ?? panel.current)?.focus();
  }, [sectionId]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowDown") {
      const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
      if (first) {
        event.preventDefault();
        first.focus();
      }
      return;
    }
    const at = tabs.findIndex((tab) => tab.id === activeTab);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[
      event.key
    ];
    const to =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : step === undefined
            ? undefined
            : (at + step + tabs.length) % tabs.length;
    if (to === undefined || !tabs[to]) return;
    event.preventDefault();
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus();
    onTabChange(tabs[to].id);
  };

  return (
    <div data-slot="mzizi-profile-tabs" className={className} {...props}>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        data-slot="profile-tab-list"
        onKeyDown={onKeyDown}
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-slot="profile-tab"
              data-state={active ? "active" : "inactive"}
              id={`${base}-${tab.id}`}
              aria-selected={active}
              aria-controls={`${base}-panel`}
              tabIndex={tab.id === reachable ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
            >
              {tab.label}
              {tab.count != null && (
                <span data-slot="profile-tab-count">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>
      <div
        ref={panel}
        role="tabpanel"
        data-slot="profile-tab-panel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-${activeTab}`}
        tabIndex={-1}
      >
        {section ? (
          <div data-slot="profile-section">
            <button
              type="button"
              data-slot="profile-section-back"
              onClick={section.onBack}
            >
              <ChevronLeft aria-hidden="true" />
              {section.backLabel ??
                tabs.find((tab) => tab.id === activeTab)?.label ??
                "Back"}
            </button>
            <h2 ref={heading} tabIndex={-1}>
              {section.title}
            </h2>
            {section.description && (
              <p data-slot="profile-section-description">
                {section.description}
              </p>
            )}
            {children}
          </div>
        ) : (
          <div data-slot="profile-tab-page" data-columns={columns || undefined}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
