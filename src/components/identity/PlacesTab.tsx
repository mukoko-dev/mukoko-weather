"use client";

/**
 * The Places tab: the places a person saved. Each opens its forecast, and can
 * be given a name of their own ("Home", "Gogo's") or removed. Adding a place
 * is on the Locations page, which has the search.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SettingsLinkRow,
  SettingsRow,
  SettingsSection,
} from "@/components/ui/settings-layout";
import { MapPin, Plus } from "@/lib/icons";
import { displayNameFromSlug } from "@/lib/current-slug";
import { locationPath } from "@/lib/slug-migration";
import { MAX_SAVED_LOCATIONS, useAppStore } from "@/lib/store";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export function PlacesTab() {
  const tr = useTranslate();
  const saved = useAppStore((s) => s.savedLocations);
  const names = useAppStore((s) => s.locationNames);
  const labels = useAppStore((s) => s.locationLabels);
  const home = useAppStore((s) => s.homeLocation);
  const setLabel = useAppStore((s) => s.setLocationLabel);
  const remove = useAppStore((s) => s.removeLocation);
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <>
      <SettingsSection
        title={tr("Saved places")}
        description={tr(
          `${saved.length} of ${MAX_SAVED_LOCATIONS} places saved`,
        )}
        quiet
        rows
      >
        {saved.map((slug) => {
          const name = names[slug] ?? displayNameFromSlug(slug);
          const label = labels[slug];
          if (editing === slug)
            return (
              <PlaceName
                key={slug}
                place={name}
                value={label ?? ""}
                onDone={(next) => {
                  if (next !== undefined) setLabel(slug, next);
                  setEditing(null);
                }}
              />
            );
          const lines = [label && name, home === slug && "Home place"];
          return (
            <SettingsRow
              key={slug}
              label={
                <a href={locationPath(slug)} className="sunbird dik-dik">
                  {tr(label || name)}
                </a>
              }
              description={tr(lines.filter(Boolean).join(" · ") || undefined)}
            >
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={tr(`Name ${name}`)}
                onClick={() => setEditing(slug)}
              >
                {tr(label ? "Rename" : "Name it")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={tr(`Remove ${label || name}`)}
                onClick={() => remove(slug)}
              >
                {tr("Remove")}
              </Button>
            </SettingsRow>
          );
        })}
        <SettingsLinkRow
          icon={saved.length ? <Plus /> : <MapPin />}
          label={tr(saved.length ? "Add a place" : "Save your first place")}
          value={tr("Search for it, or see the weather at all your places")}
          href="/locations"
        />
      </SettingsSection>
    </>
  );
}

/** One place's own name. Saving it empty takes the name away. */
function PlaceName({
  place,
  value,
  onDone,
}: {
  place: string;
  value: string;
  onDone: (next?: string) => void;
}) {
  const tr = useTranslate();
  const [draft, setDraft] = useState(value);
  return (
    <form
      className="flex flex-wrap items-center gap-2 px-5 py-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        onDone(draft.trim());
      }}
      onKeyDown={(event) => event.key === "Escape" && onDone()}
    >
      <Input
        autoFocus
        aria-label={tr(`Your name for ${place}`)}
        placeholder={tr(place)}
        value={draft}
        maxLength={40}
        onChange={(event) => setDraft(event.target.value)}
        className="min-w-0 flex-1 basis-48"
      />
      <Button type="submit" size="sm">
        {tr("Save")}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => onDone()}>
        {tr("Cancel")}
      </Button>
    </form>
  );
}
