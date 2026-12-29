import { ExploreNotFound } from "@/components/layout/NotFoundView";
import { getTranslate } from "@/lib/language-server";

export default async function ProvinceNotFound() {
  const tr = await getTranslate();
  return (
    <ExploreNotFound
      title={tr("Province not found")}
      message={tr(
        "We don't have weather data for this province yet. Try browsing the country or all supported countries.",
      )}
    />
  );
}
