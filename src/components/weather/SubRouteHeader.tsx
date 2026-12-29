import { SeasonBadge } from "@/components/weather/SeasonBadge";
import type { WeatherLocation } from "@/lib/locations";
import type { Season } from "@/lib/weather";
import { useTranslate } from "@/components/i18n/LanguageProvider";

/**
 * The heading block of `/[location]/forecast` and `/[location]/atmosphere`:
 * the title, the place line and the season badge. Everything in it is known
 * to the server before any weather, so it is part of the first byte and
 * never moves when the forecast arrives.
 *
 * A placeholder height (`elevationApproximate`: a spot, the IP fallback) is
 * left out rather than printed as a measured "0m"; the forecast's own terrain
 * height replaces it once it is known. The season is the badge's alone: the
 * place line used to name it as well, right above it.
 */
export function SubRouteHeader({
  title,
  location,
  season,
}: {
  title: string;
  location: Pick<WeatherLocation, "province" | "elevation"> & {
    elevationApproximate?: boolean;
  };
  season: Season;
}) {
  const tr = useTranslate();
  const line = [
    location.province,
    location.elevationApproximate ? "" : `${location.elevation}m`,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <h1 className="elephant">{tr(title)}</h1>
      {line && <p className="mt-1 text-base text-text-secondary">{tr(line)}</p>}

      <div className="mt-4 mb-4">
        <SeasonBadge season={season} />
      </div>
    </>
  );
}
