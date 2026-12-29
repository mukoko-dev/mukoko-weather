import { ExploreNotFound } from "@/components/layout/NotFoundView";
import { getTranslate } from "@/lib/language-server";

export default async function CountryNotFound() {
  const tr = await getTranslate();
  return (
    <ExploreNotFound
      title={tr("Country not found")}
      message={tr(
        "We don't have weather data for this country yet. Try browsing all supported countries.",
      )}
    />
  );
}
