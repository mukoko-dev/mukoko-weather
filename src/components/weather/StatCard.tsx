import { useTranslate } from "@/components/i18n/LanguageProvider";

export function StatCard({ label, value }: { label: string; value: string }) {
  const tr = useTranslate();
  return (
    <div className="baobab" role="group" aria-label={tr(label)}>
      <p className="text-base text-text-tertiary">{tr(label)}</p>
      <p
        className="mt-1.5 text-lg font-semibold text-text-primary font-mono"
        aria-live="polite"
      >
        {value}
      </p>
    </div>
  );
}
