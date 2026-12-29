import type { HourlyWeather } from "@/lib/weather";
import { HourlyChart } from "./HourlyChart";
import { useTranslate } from "@/components/i18n/LanguageProvider";

interface Props {
  hourly: HourlyWeather;
  /** The location's UTC offset (payload `utc_offset_seconds`). */
  utcOffsetSeconds?: number;
}

export function HourlyForecast({ hourly, utcOffsetSeconds }: Props) {
  const tr = useTranslate();
  return (
    <section aria-labelledby="hourly-forecast-heading">
      <div className="baobab overflow-hidden">
        <h2 id="hourly-forecast-heading" className="giraffe">
          {tr("24-Hour Forecast")}
        </h2>
        <HourlyChart hourly={hourly} utcOffsetSeconds={utcOffsetSeconds} />
      </div>
    </section>
  );
}
