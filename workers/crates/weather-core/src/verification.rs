//! Forecast verification (#634): the forecast we served at 00Z and 12Z for
//! +6, +24 and +48 hours, set beside the METAR that later happened.
//!
//! One snapshot is a few hundred forecasts, not a track record: it cannot say
//! how good tomorrow's forecast is, or whether "60% chance of rain" comes
//! true 60% of the time. This module is the pure half of the answer (what to
//! record, and how a METAR is turned into the same variables the forecast
//! carries); the `mukoko-weather-jobs` Worker does the fetching and the
//! storing, and a later step turns the stored pairs into the published
//! scoreboard.
//!
//! The method, and its limits, are the published text, so they are written
//! here once:
//!
//! - **What is scored.** The hourly series the app serves (`/weather`): the
//!   blend of the models, as a person sees it in the hourly strip. Not one
//!   model, and not the `current` block.
//! - **Which airports.** A fixed set ([`AIRPORTS`]) of airports that publish a
//!   METAR about every hour. The set does not change, so a number this month
//!   can be compared with a number next month. An airport is not a city
//!   centre: its elevation, its distance from the city and the sea breeze all
//!   show up as error that is not the forecast's.
//! - **When.** The forecast is requested at the 00Z and 12Z slot and read at
//!   +6, +24 and +48 hours. The request is made a few minutes after the slot,
//!   so the forecast is the one a person would have got then, not a model run
//!   re-created afterwards.
//! - **Observed values.** From the METAR nearest the valid time, within 30
//!   minutes. METAR temperature and dew point are whole degrees (so humidity
//!   from them carries up to a few points of rounding), wind is the ten-minute
//!   mean in whole knots, and the sky is the greatest cover of the layers
//!   reported: automated stations do not see cloud above 12,000 ft.
//! - **Rain.** The hourly probability is the chance of 0.1 mm or more in the
//!   hour before the valid time, so it is scored against whether any METAR in
//!   that hour reported rain, drizzle, showers, snow or hail at the station. A
//!   METAR is a snapshot: rain between two reports is missed, and the rain
//!   flag is left empty when no METAR falls in the hour at all.
//! - **Pairing.** A forecast is paired once its valid time is an hour old, and
//!   given up on after four days. A forecast with no METAR stays in the table
//!   unpaired, so the share of forecasts that could be checked is itself
//!   published.

use chrono::{DateTime, Duration, NaiveDateTime, Timelike, Utc};
use serde_json::Value;

use crate::aviation::{airports, Airport, MetarObs};

/// Lead times scored, in hours after the 00Z or 12Z slot.
pub const LEADS_HOURS: [i64; 3] = [6, 24, 48];

/// The fixed set of airports. Each published a METAR about every hour over
/// the five days to 2026-12-05 (checked against aviationweather.gov, 100 or
/// more reports in 120 hours), and together they span the highveld, the
/// coast, the lakes and the tropics. The five places named in the 2026-11-29
/// audit as worst for humidity are in it (Harare, Mauritius, Lusaka, Accra,
/// Cape Town).
///
/// Zimbabwe is thin here, and that is a finding, not a choice: of the
/// country's airports only Harare reports hourly (Victoria Falls, Masvingo and
/// Kariba report a few times a day, Bulawayo not at all).
pub const AIRPORTS: [&str; 18] = [
    "FVRG", // Harare
    "FAOR", // Johannesburg
    "FACT", // Cape Town
    "FALE", // Durban
    "FLKK", // Lusaka
    "FQMA", // Maputo
    "FQBR", // Beira
    "FIMP", // Mauritius
    "FMMI", // Antananarivo
    "HKJK", // Nairobi
    "HTDA", // Dar es Salaam
    "HRYR", // Kigali
    "HAAB", // Addis Ababa
    "DGAA", // Accra
    "DNMM", // Lagos
    "GOBD", // Dakar
    "FNLU", // Luanda
    "HUEN", // Entebbe
];

/// A METAR counts as "at" the valid time when it is this close, in minutes.
pub const INSTANT_TOLERANCE_MIN: i64 = 30;
/// The hour before the valid time, in minutes: the span the hourly rain
/// probability is about.
pub const RAIN_WINDOW_MIN: i64 = 60;
/// A forecast is paired once its valid time is this old, in minutes.
pub const PAIR_AFTER_MIN: i64 = 60;
/// A forecast with no METAR is given up on after this many hours.
pub const GIVE_UP_AFTER_HOURS: i64 = 96;
/// The most hours of history aviationweather.gov serves for one station.
pub const AWC_HISTORY_MAX_HOURS: i64 = 120;

/// A run more than this many minutes after its slot (a queue backed up for
/// hours) is not recorded: the forecast it would read is not the one a person
/// would have got at the slot, and the lead would be wrong.
pub const MAX_SLOT_AGE_MIN: i64 = 180;

/// Knots to kilometres an hour.
const KNOTS_TO_KMH: f64 = 1.852;

/// The airports of [`AIRPORTS`] in the catalogue (name and coordinates). An
/// entry missing from the catalogue is skipped; a test fails if one is.
pub fn verification_airports() -> Vec<&'static Airport> {
    AIRPORTS
        .iter()
        .filter_map(|icao| airports().iter().find(|a| a.icao == *icao))
        .collect()
}

/// The catalogue entry for one ICAO code of [`AIRPORTS`].
pub fn verification_airport(icao: &str) -> Option<&'static Airport> {
    AIRPORTS
        .contains(&icao)
        .then(|| airports().iter().find(|a| a.icao == icao))
        .flatten()
}

/// Whether a run at `now` is still close enough to its slot to record.
pub fn slot_is_fresh(issued: DateTime<Utc>, now: DateTime<Utc>) -> bool {
    let age = (now - issued).num_minutes();
    (0..=MAX_SLOT_AGE_MIN).contains(&age)
}

/// The METAR history of one airport, `hours` back, as aviationweather.gov
/// serves it. One station per request: a query for several stations is cut at
/// 400 reports in all, which is about the last ten hours.
pub fn awc_history_url(icao: &str, hours: i64) -> String {
    format!(
        "{}?ids={icao}&format=json&hours={}",
        crate::aviation::AWC_METAR_URL,
        hours.clamp(1, AWC_HISTORY_MAX_HOURS)
    )
}

/// The 00Z or 12Z slot a run at `now` belongs to.
pub fn issue_slot(now: DateTime<Utc>) -> DateTime<Utc> {
    let hour = now.hour() / 12 * 12;
    now.date_naive()
        .and_hms_opt(hour, 0, 0)
        .map_or(now, |slot| slot.and_utc())
}

/// One forecast, read at one lead, ready to store.
#[derive(Debug, Clone, PartialEq)]
pub struct Snapshot {
    pub icao: String,
    /// Epoch ms of the 00Z or 12Z slot.
    pub issued_ms: i64,
    pub lead_hours: i64,
    /// Epoch ms the forecast is for: `issued_ms` plus the lead.
    pub valid_ms: i64,
    /// The provider that answered (`X-Weather-Provider`), so rows from a
    /// failover can be told apart.
    pub provider: String,
    pub temp_c: Option<f64>,
    pub humidity_pct: Option<f64>,
    pub wind_kmh: Option<f64>,
    pub cloud_pct: Option<f64>,
    pub rain_prob_pct: Option<f64>,
    pub precip_mm: Option<f64>,
}

/// The hourly timestamps of a forecast payload, read as the place's local
/// wall-clock times (`timezone=auto`), which `utc_offset_seconds` turns into
/// UTC.
fn local_times(hourly: &Value) -> Vec<Option<NaiveDateTime>> {
    hourly["time"]
        .as_array()
        .map(|times| {
            times
                .iter()
                .map(|t| {
                    let s = t.as_str()?;
                    NaiveDateTime::parse_from_str(s.get(..16)?, "%Y-%m-%dT%H:%M").ok()
                })
                .collect()
        })
        .unwrap_or_default()
}

fn at(hourly: &Value, key: &str, index: usize) -> Option<f64> {
    hourly[key]
        .get(index)
        .and_then(Value::as_f64)
        .filter(|v| v.is_finite())
}

/// The forecast in `data` (the `/weather` payload) read at each of
/// [`LEADS_HOURS`] after `issued`. A lead the payload does not reach, or has
/// nothing for, is left out.
pub fn snapshots(icao: &str, issued: DateTime<Utc>, provider: &str, data: &Value) -> Vec<Snapshot> {
    let hourly = &data["hourly"];
    let offset = data["utc_offset_seconds"].as_i64().unwrap_or(0);
    let times = local_times(hourly);
    LEADS_HOURS
        .iter()
        .filter_map(|&lead| {
            let valid = issued + Duration::hours(lead);
            let local = (valid + Duration::seconds(offset)).naive_utc();
            let index = times.iter().position(|t| *t == Some(local))?;
            let snapshot = Snapshot {
                icao: icao.to_owned(),
                issued_ms: issued.timestamp_millis(),
                lead_hours: lead,
                valid_ms: valid.timestamp_millis(),
                provider: provider.to_owned(),
                temp_c: at(hourly, "temperature_2m", index),
                humidity_pct: at(hourly, "relative_humidity_2m", index),
                wind_kmh: at(hourly, "wind_speed_10m", index),
                cloud_pct: at(hourly, "cloud_cover", index),
                rain_prob_pct: at(hourly, "precipitation_probability", index),
                precip_mm: at(hourly, "precipitation", index),
            };
            let any = [
                snapshot.temp_c,
                snapshot.humidity_pct,
                snapshot.wind_kmh,
                snapshot.cloud_pct,
                snapshot.rain_prob_pct,
                snapshot.precip_mm,
            ]
            .iter()
            .any(Option::is_some);
            any.then_some(snapshot)
        })
        .collect()
}

/// What a METAR says, in the forecast's variables and units.
#[derive(Debug, Clone, PartialEq)]
pub struct Observed {
    /// Epoch ms of the METAR the values come from.
    pub at_ms: i64,
    pub temp_c: Option<f64>,
    pub humidity_pct: Option<f64>,
    pub wind_kmh: Option<f64>,
    pub cloud_pct: Option<f64>,
    /// Whether any METAR in the hour before the valid time reported
    /// precipitation; `None` when no METAR falls in that hour.
    pub rain: Option<bool>,
    /// The report text, so a row can be checked by hand.
    pub raw: String,
}

fn metar_time(m: &MetarObs) -> Option<DateTime<Utc>> {
    DateTime::parse_from_rfc3339(&m.time)
        .ok()
        .map(|t| t.with_timezone(&Utc))
}

/// Relative humidity from air temperature and dew point (Magnus-Tetens,
/// Alduchov and Eskridge constants), one decimal, never above 100. `None` when
/// either is missing.
pub fn relative_humidity(temp_c: Option<f64>, dew_point_c: Option<f64>) -> Option<f64> {
    let (t, td) = (temp_c?, dew_point_c?);
    let sat = |x: f64| (17.625 * x / (243.04 + x)).exp();
    let rh = (100.0 * sat(td) / sat(t)).clamp(0.0, 100.0);
    Some((rh * 10.0).round() / 10.0)
}

/// Sky cover in percent from a METAR's layers: the greatest cover reported,
/// each class at the middle of its oktas (few 1-2, scattered 3-4, broken 5-7,
/// overcast 8). A report with no layers is clear when it says so (CAVOK, SKC,
/// CLR, NSC, NCD) and unknown otherwise.
pub fn cloud_cover_pct(m: &MetarObs) -> Option<f64> {
    let layers = m.clouds.iter().filter_map(|c| match c.cover.as_str() {
        "SKC" | "CLR" | "NSC" | "NCD" | "CAVOK" => Some(0.0),
        "FEW" => Some(18.75),
        "SCT" => Some(43.75),
        "BKN" => Some(75.0),
        "OVC" | "VV" | "OVX" => Some(100.0),
        _ => None,
    });
    let greatest = layers.fold(None, |best: Option<f64>, c| {
        Some(best.map_or(c, |b| b.max(c)))
    });
    if greatest.is_some() {
        return greatest;
    }
    m.raw
        .split_whitespace()
        .any(|w| matches!(w, "CAVOK" | "SKC" | "CLR" | "NSC" | "NCD"))
        .then_some(0.0)
}

/// Whether a decoded present-weather string (`Light Rain, Mist`) reports
/// precipitation at the station. Anything "nearby" is not at the station, and
/// thunder alone is not rain.
pub fn precipitation_reported(weather: Option<&str>) -> bool {
    const PRECIPITATION: [&str; 6] = [
        "Rain",
        "Drizzle",
        "Snow",
        "Hail",
        "Showers",
        "Unknown Precip",
    ];
    weather.is_some_and(|w| {
        w.split(',').map(str::trim).any(|token| {
            !token.starts_with("Nearby")
                && !token.ends_with("Nearby")
                && PRECIPITATION.iter().any(|p| token.contains(p))
        })
    })
}

/// The METARs of one airport read against `valid`: the nearest within
/// [`INSTANT_TOLERANCE_MIN`] for the instantaneous variables, and the rain
/// flag from every METAR in the hour before. `None` when no METAR is close
/// enough, so the row stays unpaired.
pub fn observe(valid: DateTime<Utc>, metars: &[MetarObs]) -> Option<Observed> {
    let timed: Vec<(DateTime<Utc>, &MetarObs)> = metars
        .iter()
        .filter_map(|m| Some((metar_time(m)?, m)))
        .collect();
    let (at, nearest) = timed
        .iter()
        .filter(|(t, _)| (*t - valid).num_minutes().abs() <= INSTANT_TOLERANCE_MIN)
        .min_by_key(|(t, _)| ((*t - valid).num_seconds().abs(), *t))?;

    let window_start = valid - Duration::minutes(RAIN_WINDOW_MIN);
    let in_hour: Vec<&MetarObs> = timed
        .iter()
        .filter(|(t, _)| *t > window_start && *t <= valid)
        .map(|(_, m)| *m)
        .collect();
    let rain = (!in_hour.is_empty()).then(|| {
        in_hour
            .iter()
            .any(|m| precipitation_reported(m.weather.as_deref()))
    });

    Some(Observed {
        at_ms: at.timestamp_millis(),
        temp_c: nearest.temp,
        humidity_pct: relative_humidity(nearest.temp, nearest.dewp),
        wind_kmh: nearest
            .wind_speed
            .map(|kt| (kt as f64 * KNOTS_TO_KMH * 10.0).round() / 10.0),
        cloud_pct: cloud_cover_pct(nearest),
        rain,
        raw: nearest.raw.clone(),
    })
}

/// Hours of METAR history to ask for so that every forecast valid at or after
/// `oldest_valid` is covered, with a margin; never more than the service
/// serves and never fewer than three.
pub fn history_hours(oldest_valid: DateTime<Utc>, now: DateTime<Utc>) -> i64 {
    let hours = (now - oldest_valid).num_hours() + 2;
    hours.clamp(3, AWC_HISTORY_MAX_HOURS)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::aviation::CloudLayer;
    use chrono::TimeZone;
    use serde_json::json;

    fn utc(y: i32, mo: u32, d: u32, h: u32, mi: u32) -> DateTime<Utc> {
        Utc.with_ymd_and_hms(y, mo, d, h, mi, 0).unwrap()
    }

    fn metar(time: &str, temp: f64, dewp: f64, kt: i64, weather: Option<&str>) -> MetarObs {
        MetarObs {
            time: time.to_owned(),
            temp: Some(temp),
            dewp: Some(dewp),
            wind_dir: Some(90),
            wind_speed: Some(kt),
            wind_variable: false,
            visibility: None,
            clouds: Vec::new(),
            weather: weather.map(str::to_owned),
            pressure_hpa: None,
            flight_category: "VFR".to_owned(),
            change: None,
            raw: format!("METAR TEST {time}"),
        }
    }

    fn layers(covers: &[&str]) -> Vec<CloudLayer> {
        covers
            .iter()
            .map(|c| CloudLayer {
                cover: (*c).to_owned(),
                base_ft: Some(3000),
            })
            .collect()
    }

    /// An hourly block of 72 local hours from 2026-12-05T00:00, at UTC+2,
    /// where every value is its own hour index so a wrong read shows.
    fn payload() -> Value {
        let times: Vec<String> = (0..72)
            .map(|h| {
                let t = utc(2026, 12, 5, 0, 0) + Duration::hours(h);
                t.format("%Y-%m-%dT%H:%M").to_string()
            })
            .collect();
        let series = |scale: f64| -> Vec<f64> { (0..72).map(|h| h as f64 * scale).collect() };
        json!({
            "utc_offset_seconds": 7200,
            "hourly": {
                "time": times,
                "temperature_2m": series(1.0),
                "relative_humidity_2m": series(0.5),
                "wind_speed_10m": series(0.25),
                "cloud_cover": series(1.0),
                "precipitation_probability": series(1.0),
                "precipitation": series(0.1),
            }
        })
    }

    #[test]
    fn only_a_run_near_its_slot_is_recorded() {
        let slot = utc(2026, 12, 5, 12, 0);
        assert!(slot_is_fresh(slot, utc(2026, 12, 5, 12, 5)));
        assert!(slot_is_fresh(slot, utc(2026, 12, 5, 15, 0)));
        assert!(!slot_is_fresh(slot, utc(2026, 12, 5, 15, 1)));
        assert!(!slot_is_fresh(slot, utc(2026, 12, 5, 11, 59)));
    }

    #[test]
    fn the_history_url_asks_for_one_station_within_the_limit() {
        assert_eq!(
            awc_history_url("FVRG", 30),
            "https://aviationweather.gov/api/data/metar?ids=FVRG&format=json&hours=30"
        );
        assert!(awc_history_url("FVRG", 999).ends_with("hours=120"));
        assert!(awc_history_url("FVRG", 0).ends_with("hours=1"));
    }

    #[test]
    fn the_fixed_set_is_unique_and_in_the_catalogue() {
        assert_eq!(AIRPORTS.len(), 18);
        let mut sorted = AIRPORTS.to_vec();
        sorted.sort_unstable();
        sorted.dedup();
        assert_eq!(sorted.len(), AIRPORTS.len(), "a duplicate ICAO code");
        assert_eq!(verification_airports().len(), AIRPORTS.len());
        assert!(AIRPORTS
            .iter()
            .all(|c| c.len() == 4 && c.bytes().all(|b| b.is_ascii_uppercase())));
        assert_eq!(
            verification_airport("FVRG").map(|a| a.icao.as_str()),
            Some("FVRG")
        );
        assert!(verification_airport("EGLL").is_none());
    }

    #[test]
    fn a_run_belongs_to_the_slot_it_is_in() {
        assert_eq!(issue_slot(utc(2026, 12, 5, 0, 5)), utc(2026, 12, 5, 0, 0));
        assert_eq!(issue_slot(utc(2026, 12, 5, 11, 59)), utc(2026, 12, 5, 0, 0));
        assert_eq!(issue_slot(utc(2026, 12, 5, 12, 5)), utc(2026, 12, 5, 12, 0));
        assert_eq!(
            issue_slot(utc(2026, 12, 5, 23, 59)),
            utc(2026, 12, 5, 12, 0)
        );
    }

    #[test]
    fn snapshots_read_the_hour_the_lead_lands_on_in_the_places_time() {
        // Issued 00Z at UTC+2: +6 h is 06Z = 08:00 local, hour index 8.
        let s = snapshots("FVRG", utc(2026, 12, 5, 0, 0), "open-meteo", &payload());
        assert_eq!(s.len(), 3);
        let by_lead = |lead: i64| s.iter().find(|x| x.lead_hours == lead).unwrap();
        assert_eq!(by_lead(6).temp_c, Some(8.0));
        assert_eq!(by_lead(6).humidity_pct, Some(4.0));
        assert_eq!(by_lead(6).wind_kmh, Some(2.0));
        assert_eq!(by_lead(24).temp_c, Some(26.0));
        assert_eq!(by_lead(48).temp_c, Some(50.0));
        assert_eq!(by_lead(48).rain_prob_pct, Some(50.0));
        assert_eq!(
            by_lead(6).valid_ms,
            utc(2026, 12, 5, 6, 0).timestamp_millis()
        );
        assert_eq!(
            by_lead(6).issued_ms,
            utc(2026, 12, 5, 0, 0).timestamp_millis()
        );
        assert!(s
            .iter()
            .all(|x| x.provider == "open-meteo" && x.icao == "FVRG"));
    }

    #[test]
    fn a_lead_the_payload_does_not_reach_is_left_out() {
        // Issued at 12Z, +48 h is 12Z on the 7th = 14:00 local, hour 62 of 72:
        // reached. Issued three days later, nothing is.
        let reached = snapshots("FVRG", utc(2026, 12, 5, 12, 0), "x", &payload());
        assert_eq!(reached.len(), 3);
        // Issued 12Z on the 7th, only +6 h (20:00 local, hour 68) is inside
        // the 72 hours; +24 h and +48 h fall past the end.
        let late = snapshots("FVRG", utc(2026, 12, 7, 12, 0), "x", &payload());
        assert_eq!(late.len(), 1);
        assert_eq!(late[0].lead_hours, 6);
        assert!(snapshots("FVRG", utc(2026, 12, 5, 0, 0), "x", &json!({})).is_empty());
    }

    #[test]
    fn a_row_with_no_values_is_not_recorded() {
        let mut data = payload();
        for key in [
            "temperature_2m",
            "relative_humidity_2m",
            "wind_speed_10m",
            "cloud_cover",
            "precipitation_probability",
            "precipitation",
        ] {
            data["hourly"][key] = json!(vec![Value::Null; 72]);
        }
        assert!(snapshots("FVRG", utc(2026, 12, 5, 0, 0), "x", &data).is_empty());
    }

    #[test]
    fn a_missing_value_is_empty_not_zero() {
        let mut data = payload();
        data["hourly"]["relative_humidity_2m"] = json!(vec![Value::Null; 72]);
        let s = snapshots("FVRG", utc(2026, 12, 5, 0, 0), "x", &data);
        assert!(s
            .iter()
            .all(|x| x.humidity_pct.is_none() && x.temp_c.is_some()));
    }

    #[test]
    fn humidity_from_the_dew_point() {
        // Equal temperature and dew point is saturation.
        assert_eq!(relative_humidity(Some(20.0), Some(20.0)), Some(100.0));
        // 18 C with a 14 C dew point (Harare, 2026-12-05 02Z): about 77%.
        let rh = relative_humidity(Some(18.0), Some(14.0)).unwrap();
        assert!((rh - 77.0).abs() < 1.5, "{rh}");
        // A dew point above the temperature (rounding) cannot exceed 100.
        assert_eq!(relative_humidity(Some(20.0), Some(21.0)), Some(100.0));
        assert_eq!(relative_humidity(None, Some(5.0)), None);
        assert_eq!(relative_humidity(Some(5.0), None), None);
    }

    #[test]
    fn sky_cover_is_the_greatest_layer() {
        let mut m = metar("2026-12-05T06:00:00+00:00", 20.0, 10.0, 5, None);
        m.clouds = layers(&["FEW", "BKN"]);
        assert_eq!(cloud_cover_pct(&m), Some(75.0));
        m.clouds = layers(&["SCT"]);
        assert_eq!(cloud_cover_pct(&m), Some(43.75));
        m.clouds = layers(&["FEW", "SCT", "OVC"]);
        assert_eq!(cloud_cover_pct(&m), Some(100.0));
        m.clouds = layers(&["FEW"]);
        assert_eq!(cloud_cover_pct(&m), Some(18.75));
    }

    #[test]
    fn a_report_with_no_layers_is_clear_only_when_it_says_so() {
        let mut m = metar("2026-12-05T06:00:00+00:00", 20.0, 10.0, 5, None);
        m.raw = "METAR FVRG 050200Z 01003KT CAVOK 18/14 Q1017 NOSIG".into();
        assert_eq!(cloud_cover_pct(&m), Some(0.0));
        m.raw = "METAR FVRG 050200Z 01003KT 9999 NSC 18/14 Q1017".into();
        assert_eq!(cloud_cover_pct(&m), Some(0.0));
        // No layers and no word for it: unknown, never clear.
        m.raw = "METAR FVRG 050200Z 01003KT 9999 18/14 Q1017".into();
        assert_eq!(cloud_cover_pct(&m), None);
    }

    #[test]
    fn precipitation_is_what_falls_at_the_station() {
        assert!(precipitation_reported(Some("Light Rain")));
        assert!(precipitation_reported(Some("Mist, Heavy Rain Showers")));
        assert!(precipitation_reported(Some("Thunderstorm Rain")));
        assert!(precipitation_reported(Some("Drizzle")));
        assert!(!precipitation_reported(Some("Mist")));
        // Thunder alone is not rain, and nearby is not at the station.
        assert!(!precipitation_reported(Some("Thunderstorm")));
        assert!(!precipitation_reported(Some("Nearby Thunderstorm")));
        assert!(!precipitation_reported(Some("Showers Nearby")));
        assert!(!precipitation_reported(Some("Nearby SH")));
        assert!(!precipitation_reported(None));
        assert!(!precipitation_reported(Some("")));
    }

    #[test]
    fn the_nearest_metar_within_the_tolerance_is_the_observation() {
        let valid = utc(2026, 12, 5, 6, 0);
        let metars = vec![
            metar("2026-12-05T05:00:00+00:00", 16.0, 12.0, 3, None),
            metar("2026-12-05T06:20:00+00:00", 21.0, 15.0, 10, None),
            metar("2026-12-05T05:55:00+00:00", 19.0, 13.0, 8, None),
        ];
        let o = observe(valid, &metars).unwrap();
        assert_eq!(o.at_ms, utc(2026, 12, 5, 5, 55).timestamp_millis());
        assert_eq!(o.temp_c, Some(19.0));
        // 8 kt is 14.8 km/h.
        assert_eq!(o.wind_kmh, Some(14.8));
        assert!(o.humidity_pct.is_some());
        assert!(o.raw.contains("05:55") || o.raw.contains("T05:55"));
    }

    #[test]
    fn a_metar_further_than_the_tolerance_is_no_observation() {
        let valid = utc(2026, 12, 5, 6, 0);
        let metars = vec![
            metar("2026-12-05T05:00:00+00:00", 16.0, 12.0, 3, None),
            metar("2026-12-05T07:00:00+00:00", 21.0, 15.0, 10, None),
        ];
        assert!(observe(valid, &metars).is_none());
        assert!(observe(valid, &[]).is_none());
    }

    #[test]
    fn calm_wind_is_zero_not_missing() {
        let valid = utc(2026, 12, 5, 6, 0);
        let o = observe(
            valid,
            &[metar("2026-12-05T06:00:00+00:00", 20.0, 10.0, 0, None)],
        )
        .unwrap();
        assert_eq!(o.wind_kmh, Some(0.0));
    }

    #[test]
    fn rain_is_any_report_in_the_hour_before() {
        let valid = utc(2026, 12, 5, 6, 0);
        let metars = vec![
            // Rain at 05:20 is inside the hour (05:00, 06:00].
            metar(
                "2026-12-05T05:20:00+00:00",
                18.0,
                17.0,
                5,
                Some("Light Rain"),
            ),
            metar("2026-12-05T06:00:00+00:00", 19.0, 15.0, 5, None),
        ];
        assert_eq!(observe(valid, &metars).unwrap().rain, Some(true));

        let dry = vec![
            metar("2026-12-05T05:30:00+00:00", 18.0, 12.0, 5, None),
            metar("2026-12-05T06:00:00+00:00", 19.0, 12.0, 5, None),
        ];
        assert_eq!(observe(valid, &dry).unwrap().rain, Some(false));
    }

    #[test]
    fn rain_before_the_hour_or_after_the_valid_time_does_not_count() {
        let valid = utc(2026, 12, 5, 6, 0);
        let metars = vec![
            // At 05:00 exactly: the end of the previous hour.
            metar("2026-12-05T05:00:00+00:00", 18.0, 17.0, 5, Some("Rain")),
            metar("2026-12-05T06:00:00+00:00", 19.0, 12.0, 5, None),
            metar("2026-12-05T06:20:00+00:00", 19.0, 17.0, 5, Some("Rain")),
        ];
        assert_eq!(observe(valid, &metars).unwrap().rain, Some(false));
    }

    #[test]
    fn rain_is_empty_when_no_report_falls_in_the_hour() {
        let valid = utc(2026, 12, 5, 6, 0);
        // The only report in tolerance is 20 minutes after: instantaneous
        // values exist, but nothing speaks for the hour before.
        let o = observe(
            valid,
            &[metar("2026-12-05T06:20:00+00:00", 19.0, 12.0, 5, None)],
        )
        .unwrap();
        assert_eq!(o.rain, None);
        assert_eq!(o.temp_c, Some(19.0));
    }

    #[test]
    fn a_report_with_an_unreadable_time_is_ignored() {
        let valid = utc(2026, 12, 5, 6, 0);
        let metars = vec![
            metar("not a time", 30.0, 20.0, 5, None),
            metar("2026-12-05T06:00:00+00:00", 19.0, 12.0, 5, None),
        ];
        assert_eq!(observe(valid, &metars).unwrap().temp_c, Some(19.0));
    }

    #[test]
    fn a_real_awc_report_becomes_an_observation() {
        // Harare, 2026-12-05 02:00Z, as aviationweather.gov served it.
        let clear = json!({
            "icaoId": "FVRG", "obsTime": 1796436000, "temp": 18, "dewp": 14,
            "wdir": 10, "wspd": 3, "visib": "6+", "altim": 1017,
            "rawOb": "METAR FVRG 050200Z 01003KT CAVOK 18/14 Q1017 NOSIG",
            "cover": "CAVOK", "clouds": [], "fltCat": "VFR"
        });
        // A wet report, in the same shape, an hour earlier.
        let wet = json!({
            "icaoId": "FVRG", "obsTime": 1796432400, "temp": 17, "dewp": 16,
            "wdir": 90, "wspd": 12, "visib": "4", "altim": 1015,
            "rawOb": "METAR FVRG 050100Z 09012KT 4000 -RA BKN012 17/16 Q1015",
            "wxString": "-RA", "cover": "BKN",
            "clouds": [{"cover": "BKN", "base": 1200}], "fltCat": "MVFR"
        });
        let metars = crate::aviation::decode_awc_metars(&json!([clear, wet]));
        let o = observe(utc(2026, 12, 5, 2, 0), &metars).unwrap();
        assert_eq!(o.at_ms, utc(2026, 12, 5, 2, 0).timestamp_millis());
        assert_eq!(o.temp_c, Some(18.0));
        assert_eq!(o.wind_kmh, Some(5.6));
        assert_eq!(o.cloud_pct, Some(0.0));
        assert!((o.humidity_pct.unwrap() - 77.0).abs() < 1.5);
        // The 01:00 report is the end of the hour before the previous one,
        // not inside (01:00, 02:00], so the hour is dry.
        assert_eq!(o.rain, Some(false));
        // Asked about 01:30 the wet report is the one in the hour, by 30 min.
        let o = observe(utc(2026, 12, 5, 1, 30), &metars).unwrap();
        assert_eq!(o.rain, Some(true));
        assert_eq!(o.cloud_pct, Some(75.0));
    }

    #[test]
    fn history_asked_for_covers_the_oldest_forecast_and_stays_within_the_service() {
        let now = utc(2026, 12, 6, 2, 15);
        assert_eq!(history_hours(utc(2026, 12, 6, 0, 0), now), 4);
        assert_eq!(history_hours(utc(2026, 12, 5, 6, 0), now), 22);
        assert_eq!(history_hours(utc(2026, 12, 6, 2, 0), now), 3);
        assert_eq!(
            history_hours(utc(2026, 11, 1, 0, 0), now),
            AWC_HISTORY_MAX_HOURS
        );
    }
}
