"use client";

import { Button } from "@/components/ui/button";
import {
  SettingsRow,
  SettingsSection,
  SettingsSwitchRow,
} from "@/components/ui/settings-layout";
import { ALERT_KINDS, ALERT_KIND_ABOUT, ALERT_KIND_LABELS } from "@/lib/alerts";
import {
  COMING_SOON_CHANNELS,
  DELIVERY_BEST_EFFORT,
  IN_APP_DELIVERY,
  type PushRow,
} from "@/lib/notification-delivery";
import {
  QUIET_HOUR_CHOICES,
  quietEndPatch,
  quietModeOf,
  quietSwitchPatch,
  type NotificationPrefs,
} from "@/lib/notification-prefs";
import { trackEvent } from "@/lib/analytics";
import { useTranslate } from "@/components/i18n/LanguageProvider";

export interface NotificationSettingsViewProps {
  prefs: NotificationPrefs;
  onChange: (patch: Partial<NotificationPrefs>) => void;
  push: { row: PushRow; busy: boolean; onAction: () => void };
}

/**
 * The Notifications tab of Settings: which alerts, quiet hours, and how they
 * reach the person. A store-free view (the page wires the store and the push
 * hook), so it renders and tests on its own.
 *
 * Honest by construction: the push row is `pushRow()`'s answer and shows a
 * button only when there is something to do; Campfire is a plain "Coming
 * soon" row with no control.
 */
export function NotificationSettingsView({
  prefs,
  onChange,
  push,
}: NotificationSettingsViewProps) {
  const tr = useTranslate();
  const quietOn = quietModeOf(prefs) !== "off";
  return (
    <>
      <SettingsSection
        title={tr("Alerts")}
        description={tr(
          "Choose what to be told about at your places. Your choices are saved on this device.",
        )}
        quiet
        rows
      >
        {ALERT_KINDS.map((kind) => (
          <SettingsSwitchRow
            key={kind}
            id={`alert-kind-${kind}`}
            label={tr(ALERT_KIND_LABELS[kind])}
            description={tr(ALERT_KIND_ABOUT[kind])}
            checked={prefs[kind]}
            onCheckedChange={(next) => {
              onChange({ [kind]: next });
              trackEvent("alert_kind_toggled", { kind, enabled: next });
            }}
          />
        ))}
      </SettingsSection>

      <SettingsSection
        title={tr("Quiet hours")}
        description={tr(
          "On this device’s clock. Quiet hours pause the dot on the bell; the list still shows your alerts.",
        )}
        quiet
        rows
      >
        <SettingsSwitchRow
          id="quiet-hours"
          label={tr("Use quiet hours")}
          description={tr("Off unless you switch them on.")}
          checked={quietOn}
          onCheckedChange={(next) => onChange(quietSwitchPatch(next))}
        />
        {quietOn && (
          <HourPicker
            id="quiet-from"
            label={tr("From")}
            value={prefs.quietStart as number}
            onPick={(hour) => onChange(quietEndPatch(prefs, "start", hour))}
          />
        )}
        {quietOn && (
          <HourPicker
            id="quiet-to"
            label={tr("To")}
            value={prefs.quietEnd as number}
            onPick={(hour) => onChange(quietEndPatch(prefs, "end", hour))}
          />
        )}
      </SettingsSection>

      <SettingsSection
        title={tr("Delivery")}
        description={tr(
          `${DELIVERY_BEST_EFFORT} An alert can arrive late or not at all.`,
        )}
        quiet
        rows
      >
        <SettingsRow
          label={tr(IN_APP_DELIVERY.title)}
          description={tr(IN_APP_DELIVERY.detail)}
          note={tr(IN_APP_DELIVERY.status)}
        />
        <SettingsRow
          data-delivery-status={push.row.status}
          label={tr(push.row.title)}
          description={tr(push.row.detail)}
          note={tr(push.row.state)}
        >
          {push.row.action ? (
            <Button
              type="button"
              variant={push.row.action === "enable" ? "default" : "outline"}
              onClick={push.onAction}
              disabled={push.busy}
              aria-busy={push.busy}
            >
              {tr(push.busy ? "Working…" : push.row.actionLabel)}
            </Button>
          ) : null}
        </SettingsRow>
        {COMING_SOON_CHANNELS.map((channel) => (
          <SettingsRow
            key={channel.id}
            label={tr(channel.title)}
            description={tr(channel.detail)}
            note={tr("Coming soon")}
          />
        ))}
      </SettingsSection>
    </>
  );
}

function HourPicker({
  id,
  label,
  value,
  onPick,
}: {
  id: string;
  label: string;
  value: number;
  onPick: (hour: number) => void;
}) {
  const tr = useTranslate();
  return (
    <SettingsRow label={<label htmlFor={id}>{tr(label)}</label>}>
      <select
        id={id}
        value={value}
        onChange={(e) => onPick(Number(e.target.value))}
        className="crane min-h-[var(--touch-target-min)] px-[var(--inset-floor)]"
      >
        {QUIET_HOUR_CHOICES.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {tr(choice.label)}
          </option>
        ))}
      </select>
    </SettingsRow>
  );
}
