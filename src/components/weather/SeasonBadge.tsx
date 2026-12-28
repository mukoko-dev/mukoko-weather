import type { Season } from "@/lib/weather";
import { Badge } from "@/components/ui/badge";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface SeasonBadgeProps {
  season: Season;
}

/**
 * The season line at the foot of the hero. It wraps instead of truncating, so
 * a larger text size never cuts the description off (Dynamic Type). In a
 * narrow column it nearly always wraps, and a pill round three lines is a blob,
 * so it takes the card's corners and starts at the left like the text around it.
 */
export function SeasonBadge({ season }: SeasonBadgeProps) {
  const tr = useTranslate();
  const showLocalName = season.localName && season.localName !== season.name;
  return (
    <Badge className="max-w-full flex-wrap justify-start gap-x-2 rounded-[var(--radius-card)] px-3 py-2 text-left font-normal">
      <span className="text-base font-semibold">
        {tr(showLocalName ? season.localName : season.name)}
      </span>
      <span className="text-base font-normal text-text-secondary">
        {tr(
          showLocalName
            ? `${season.name} — ${season.description}`
            : season.description,
        )}
      </span>
    </Badge>
  );
}
