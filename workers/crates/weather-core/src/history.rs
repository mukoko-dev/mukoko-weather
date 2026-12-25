//! Weather history: what the store holds, what is missing, and the external
//! archives that fill the gap (#268, #245).
//!
//! Owner decision (#268): history reads our own data first and pulls ONLY the
//! missing dates from an external archive API. We never host a reanalysis.
//! The pure parts live here and are tested natively against fixtures made by
//! the real Python functions of PR #285 (`tests/fixtures/history-days.json`,
//! real NASA POWER and Open-Meteo responses): the canonical day mapping, the
//! gap-fills NASA POWER needs (a derived WMO code, Steadman apparent
//! temperature, NOAA sunrise and sunset), the range arithmetic, and the shape
//! of a stored day. `mukoko-weather-places` only does the I/O.
//!
//! The standards rule applies: a provider's names and units never become ours.
//! Both providers are converted at the edge to one canonical day (Open-Meteo
//! daily variable names, km/h, hPa, degrees Celsius, ISO 8601 dates), and only
//! that form is stored or served.
//!
//! Sources of a day (`source`): `recorded` (our own forecast jobs, never
//! overwritten), `nasa-power`, `open-meteo-archive`. Recorded beats archive on
//! a date; archive days are written insert-only.

use std::collections::BTreeSet;

use chrono::{Datelike, Duration, NaiveDate};
use serde_json::{json, Map, Value};

pub const SOURCE_RECORDED: &str = "recorded";
pub const SOURCE_NASA_POWER: &str = "nasa-power";
pub const SOURCE_OPEN_METEO_ARCHIVE: &str = "open-meteo-archive";

/// Earliest date a request may ask for (ERA5 starts in 1940).
pub const EARLIEST_DATE: &str = "1940-01-01";
/// Widest range one request may ask for (about ten years).
pub const MAX_RANGE_DAYS: i64 = 3660;
/// Widest window a bare coordinate may ask for (clamped to the newest year).
pub const COORD_MAX_RANGE_DAYS: i64 = 366;
/// Upstream calls one request may make, across providers and chunks.
pub const MAX_FETCHES_PER_CALL: usize = 6;
/// Missing runs closer than this are fetched as one span.
pub const RUN_MERGE_GAP_DAYS: i64 = 31;
/// Days one bridge write carries (the bridge accepts 800; at about 0.8 KB a day
/// 500 stays far inside its 1 MiB body cap).
pub const MAX_DAYS_PER_WRITE: usize = 500;

/// The canonical daily fields a provider may supply (Open-Meteo names).
pub const CANONICAL_DAILY_FIELDS: [&str; 19] = [
    "weather_code",
    "temperature_2m_max",
    "temperature_2m_min",
    "temperature_2m_mean",
    "apparent_temperature_max",
    "apparent_temperature_min",
    "apparent_temperature_mean",
    "precipitation_sum",
    "sunrise",
    "sunset",
    "wind_speed_10m_max",
    "wind_gusts_10m_max",
    "wind_direction_10m_dominant",
    "wind_speed_10m_mean",
    "relative_humidity_2m_mean",
    "cloud_cover_mean",
    "surface_pressure_mean",
    "dew_point_2m_mean",
    "et0_fao_evapotranspiration",
];

/// One canonical day: `date` plus the fields a provider supplied.
pub type Day = Map<String, Value>;

// --- numbers and dates -------------------------------------------------------

/// Python's `round(x, n)`: correctly rounded from the exact binary value, ties
/// to even, which is what Rust's `{:.n}` formatting does too.
pub fn round_py(x: f64, n: usize) -> f64 {
    format!("{x:.n$}").parse().unwrap_or(x)
}

fn parse_date(d: &str) -> Option<NaiveDate> {
    if d.len() != 10 {
        return None;
    }
    NaiveDate::parse_from_str(d, "%Y-%m-%d").ok()
}

/// A valid `YYYY-MM-DD` calendar date, else `None`.
pub fn valid_date(d: &str) -> Option<String> {
    parse_date(d).map(|d| d.format("%Y-%m-%d").to_string())
}

fn iso(d: NaiveDate) -> String {
    d.format("%Y-%m-%d").to_string()
}

/// Every date from `start` to `end` inclusive (empty when start > end).
pub fn date_span(start: &str, end: &str) -> Vec<String> {
    let (Some(s), Some(e)) = (parse_date(start), parse_date(end)) else {
        return Vec::new();
    };
    let n = (e - s).num_days();
    (0..=n).map(|i| iso(s + Duration::days(i))).collect()
}

/// The span of a range in days (inclusive), 0 when malformed or reversed.
pub fn span_days(start: &str, end: &str) -> i64 {
    match (parse_date(start), parse_date(end)) {
        (Some(s), Some(e)) if e >= s => (e - s).num_days() + 1,
        _ => 0,
    }
}

/// Solar-meridian UTC offset in seconds (15 degrees per hour, quarter-hour
/// steps). The same estimator as Python `/weather` and `location-time.ts`.
pub fn estimate_utc_offset_seconds(lon: f64) -> i64 {
    if !lon.is_finite() {
        return 0;
    }
    (lon / 15.0 * 4.0).round_ties_even() as i64 * 900
}

/// The place's local calendar date at `now_ms` (epoch milliseconds).
pub fn local_today(lon: f64, now_ms: u64) -> String {
    let secs = (now_ms / 1000) as i64 + estimate_utc_offset_seconds(lon);
    chrono::DateTime::from_timestamp(secs, 0)
        .unwrap_or_default()
        .format("%Y-%m-%d")
        .to_string()
}

/// `(start, end)` for "the last `days` local days, today included".
pub fn window_for_days(days: i64, today: &str) -> (String, String) {
    let t = parse_date(today).unwrap_or_default();
    (iso(t - Duration::days(days.max(1) - 1)), iso(t))
}

/// Validate the requested window and return `(start, end)` inclusive.
/// `start`/`end` win over `days`; `end` defaults to today and is clamped to
/// it. The error strings are the 400 details (those of the Python route).
pub fn resolve_range(
    days: Option<i64>,
    start: Option<&str>,
    end: Option<&str>,
    today: &str,
) -> Result<(String, String), String> {
    if start.is_some() || end.is_some() {
        let Some(start) = start else {
            return Err("start is required when end is given".into());
        };
        let s = valid_date(start).ok_or("start must be YYYY-MM-DD")?;
        let e = match end {
            Some(e) => valid_date(e).ok_or("end must be YYYY-MM-DD")?,
            None => today.to_owned(),
        };
        let e = if e.as_str() > today {
            today.to_owned()
        } else {
            e
        };
        if s.as_str() < EARLIEST_DATE {
            return Err(format!("start must be on or after {EARLIEST_DATE}"));
        }
        if s > e {
            return Err("start must be on or before end (and not in the future)".into());
        }
        if span_days(&s, &e) > MAX_RANGE_DAYS {
            return Err(format!("range must be at most {MAX_RANGE_DAYS} days"));
        }
        return Ok((s, e));
    }
    let n = days.unwrap_or(30);
    if !(1..=MAX_RANGE_DAYS).contains(&n) {
        return Err(format!("days must be between 1 and {MAX_RANGE_DAYS}"));
    }
    Ok(window_for_days(n, today))
}

/// Past dates in `start..end` with no stored day, oldest first. Today and the
/// future are excluded: no archive has them, and today is recorded live.
pub fn missing_dates(
    existing: &[String],
    start: &str,
    end: &str,
    lon: f64,
    now_ms: u64,
) -> Vec<String> {
    let today = parse_date(&local_today(lon, now_ms)).unwrap_or_default();
    let yesterday = iso(today - Duration::days(1));
    let last = if end < yesterday.as_str() {
        end.to_owned()
    } else {
        yesterday
    };
    let first = if start > EARLIEST_DATE {
        start.to_owned()
    } else {
        EARLIEST_DATE.to_owned()
    };
    if first > last {
        return Vec::new();
    }
    let have: BTreeSet<&str> = existing.iter().map(String::as_str).collect();
    date_span(&first, &last)
        .into_iter()
        .filter(|d| !have.contains(d.as_str()))
        .collect()
}

/// Sorted dates to `(start, end)` spans. Spans closer than `max_gap_days` are
/// merged, so a few stored days in the middle do not split one fetch.
pub fn group_runs(dates: &[String], max_gap_days: i64) -> Vec<(String, String)> {
    let sorted: BTreeSet<&String> = dates.iter().collect();
    let mut runs: Vec<(String, String)> = Vec::new();
    for d in sorted {
        let Some(date) = parse_date(d) else { continue };
        if let Some(last) = runs.last_mut() {
            let prev = parse_date(&last.1).unwrap_or_default();
            if (date - prev).num_days() <= max_gap_days {
                last.1 = d.clone();
                continue;
            }
        }
        runs.push((d.clone(), d.clone()));
    }
    runs
}

/// Split `start..end` into chunks of at most `max_days`, NEWEST first, so a
/// request that runs out of budget has filled the most recent days.
pub fn split_span(start: &str, end: &str, max_days: i64) -> Vec<(String, String)> {
    let (Some(s), Some(e)) = (parse_date(start), parse_date(end)) else {
        return Vec::new();
    };
    let max_days = max_days.max(1);
    let mut chunks = Vec::new();
    let mut hi = e;
    while hi >= s {
        let lo = std::cmp::max(s, hi - Duration::days(max_days - 1));
        chunks.push((iso(lo), iso(hi)));
        hi = lo - Duration::days(1);
    }
    chunks
}

/// The D1 `place_daily` slug a catalogue place's recorded days are read by.
/// The jobs Worker records a shipped seed under its LEGACY slug, so the
/// canonical slug the app now uses (`harare--ksy4dd1`, #317) is mapped back;
/// a spot or a bare coordinate has no D1 rows at all.
pub fn d1_slug(slug: &str, is_catalogue: bool) -> Option<String> {
    is_catalogue.then(|| crate::slug_migration::storage_key_slug(slug).to_owned())
}

/// The coordinate-grid key a bare coordinate's history is stored under
/// (`weather_cache_key`: 0.05 degree cells, integer arithmetic).
pub fn cell_key(lat: f64, lon: f64) -> String {
    const CELLS_PER_DEG: f64 = 20.0;
    const LAT_MAX: i64 = 90 * 20;
    const LON_MAX: i64 = 180 * 20;
    let idx = |v: f64| (v * CELLS_PER_DEG + 0.5).floor() as i64;
    let fmt = |i: i64| {
        let h = i * 5;
        let sign = if h < 0 { "-" } else { "" };
        let a = h.abs();
        format!("{sign}{}.{:02}", a / 100, a % 100)
    };
    let lat_i = idx(lat).clamp(-LAT_MAX, LAT_MAX);
    let mut lon_i = idx(lon);
    if lon_i >= LON_MAX {
        lon_i -= 2 * LON_MAX;
    } else if lon_i < -LON_MAX {
        lon_i += 2 * LON_MAX;
    }
    format!("cell:{}_{}", fmt(lat_i), fmt(lon_i))
}

// --- gap-fills ----------------------------------------------------------------

/// A coarse WMO code for a day from its rain total and mean cloud cover.
/// NASA POWER publishes no present-weather code: rain first, then cloud. A
/// dry day with unknown cloud has no code (never a guessed "clear").
pub fn derive_weather_code(precip_mm: Option<f64>, cloud_pct: Option<f64>) -> Option<i64> {
    if let Some(p) = precip_mm {
        if p >= 10.0 {
            return Some(63);
        }
        if p >= 2.5 {
            return Some(61);
        }
        if p >= 1.0 {
            return Some(51);
        }
    }
    let c = cloud_pct?;
    Some(if c >= 85.0 {
        3
    } else if c >= 50.0 {
        2
    } else if c >= 20.0 {
        1
    } else {
        0
    })
}

/// Steadman apparent temperature (the formula Open-Meteo uses):
/// `AT = T + 0.33e - 0.70v - 4.00`, `e` the vapour pressure (hPa), `v` the
/// wind speed (m/s). `None` when an input is missing.
pub fn apparent_temperature(
    temp_c: Option<f64>,
    rh_pct: Option<f64>,
    wind_kmh: Option<f64>,
) -> Option<f64> {
    let (t, rh, w) = (temp_c?, rh_pct?, wind_kmh?);
    let e = (rh / 100.0) * 6.105 * (17.27 * t / (237.7 + t)).exp();
    Some(round_py(t + 0.33 * e - 0.70 * (w / 3.6) - 4.00, 1))
}

/// Sunrise and sunset for `day` as local wall-clock `YYYY-MM-DDTHH:MM`
/// strings (the format Open-Meteo returns), from the NOAA solar equations.
/// `(None, None)` in polar day or night.
pub fn sun_times(
    lat: f64,
    lon: f64,
    day: &str,
    utc_offset_seconds: i64,
) -> (Option<String>, Option<String>) {
    use std::f64::consts::PI;
    let Some(d) = parse_date(day) else {
        return (None, None);
    };
    let n = d.ordinal() as f64;
    let g = 2.0 * PI / 365.0 * (n - 1.0);
    let eqtime = 229.18
        * (0.000075 + 0.001868 * g.cos()
            - 0.032077 * g.sin()
            - 0.014615 * (2.0 * g).cos()
            - 0.040849 * (2.0 * g).sin());
    let decl = 0.006918 - 0.399912 * g.cos() + 0.070257 * g.sin() - 0.006758 * (2.0 * g).cos()
        + 0.000907 * (2.0 * g).sin()
        - 0.002697 * (3.0 * g).cos()
        + 0.00148 * (3.0 * g).sin();
    let phi = lat.to_radians();
    let arg = 90.833_f64.to_radians().cos() / (phi.cos() * decl.cos()) - phi.tan() * decl.tan();
    if !(-1.0..=1.0).contains(&arg) {
        return (None, None);
    }
    let ha = arg.acos().to_degrees();
    let at = |minutes_utc: f64| -> String {
        // timedelta(minutes=x) is exact to the microsecond, then the offset;
        // strftime drops the seconds.
        let micros =
            (minutes_utc * 60_000_000.0).round_ties_even() as i64 + utc_offset_seconds * 1_000_000;
        let minutes = micros.div_euclid(60_000_000);
        let t = d.and_hms_opt(0, 0, 0).unwrap_or_default() + Duration::minutes(minutes);
        t.format("%Y-%m-%dT%H:%M").to_string()
    };
    (
        Some(at(720.0 - 4.0 * (lon + ha) - eqtime)),
        Some(at(720.0 - 4.0 * (lon - ha) - eqtime)),
    )
}

// --- providers ---------------------------------------------------------------

pub const NASA_POWER_URL: &str = "https://power.larc.nasa.gov/api/temporal/daily/point";
pub const NASA_POWER_FILL: f64 = -999.0;
/// The free archive host. With a subscription whose plan includes the archive
/// API (`OPEN_METEO_ARCHIVE_LICENSED`), the Worker's outbound call moves to the
/// customer host with the key (`weather_core::open_meteo`); this URL is what is
/// built either way.
pub const ARCHIVE_URL: &str = "https://archive-api.open-meteo.com/v1/archive";

/// POWER parameter, canonical field, multiplier. Wind is m/s and pressure kPa
/// upstream; we store km/h and hPa.
const NASA_PARAMS: [(&str, &str, f64); 11] = [
    ("T2M_MAX", "temperature_2m_max", 1.0),
    ("T2M_MIN", "temperature_2m_min", 1.0),
    ("T2M", "temperature_2m_mean", 1.0),
    ("PRECTOTCORR", "precipitation_sum", 1.0),
    ("RH2M", "relative_humidity_2m_mean", 1.0),
    ("WS10M", "wind_speed_10m_mean", 3.6),
    ("WS10M_MAX", "wind_speed_10m_max", 3.6),
    ("WD10M", "wind_direction_10m_dominant", 1.0),
    ("PS", "surface_pressure_mean", 10.0),
    ("T2MDEW", "dew_point_2m_mean", 1.0),
    ("CLOUD_AMT", "cloud_cover_mean", 1.0),
];

/// Who supplied an archive day and how they must be credited.
#[derive(Debug, Clone, Copy)]
pub struct ProviderSpec {
    pub id: &'static str,
    pub name: &'static str,
    pub attribution: &'static str,
    pub url: &'static str,
    pub licence: &'static str,
    pub licence_url: &'static str,
    /// Widest span one upstream request may cover.
    pub max_span_days: i64,
    /// Earliest date the provider has data for.
    pub earliest: &'static str,
    /// Seconds an upstream call may take.
    pub timeout_s: u64,
}

pub const NASA_POWER: ProviderSpec = ProviderSpec {
    id: SOURCE_NASA_POWER,
    name: "NASA POWER",
    attribution: "Data obtained from the NASA Langley Research Center (LaRC) POWER Project, funded through the NASA Earth Science/Applied Science Program",
    url: "https://power.larc.nasa.gov",
    licence: "NASA open data (no restrictions on use)",
    licence_url: "https://www.earthdata.nasa.gov/engage/open-data-services-software-policies/data-information-policy",
    max_span_days: 3660,
    earliest: "1981-01-01",
    timeout_s: 12,
};

pub const OPEN_METEO_ARCHIVE: ProviderSpec = ProviderSpec {
    id: SOURCE_OPEN_METEO_ARCHIVE,
    name: "Open-Meteo (ERA5)",
    attribution:
        "Weather data by Open-Meteo.com, from ERA5 (Copernicus Climate Change Service / ECMWF)",
    url: "https://open-meteo.com",
    licence: "CC BY 4.0",
    licence_url: "https://creativecommons.org/licenses/by/4.0/",
    max_span_days: 366,
    earliest: EARLIEST_DATE,
    timeout_s: 8,
};

/// Open-Meteo bills a request as `max(variables / 10, 1) x max(days / 14, 1)`
/// calls, against a free allowance of 5,000 an hour and 10,000 a day that the
/// forecast, air quality and haze share. One 366-day request for the 19
/// canonical variables is therefore about 50 calls, not 1. The budget and the
/// per-request cap are spent in these weighted units.
pub fn open_meteo_units(days: i64) -> u32 {
    let vars = CANONICAL_DAILY_FIELDS.len() as i64;
    let days = days.max(1);
    // ceil(vars / 10 * max(days / 14, 1)) in integers.
    let units = (vars * days.max(14) + 139) / 140;
    units.clamp(1, i64::from(u32::MAX)) as u32
}

/// The most Open-Meteo units one request may spend (three year-long chunks): a
/// request for 1940 to 1949 fetches three chunks, not ten.
pub const OPEN_METEO_UNITS_PER_CALL: u32 = 150;

impl ProviderSpec {
    /// What fetching `days` days from this provider costs in budget units:
    /// one call for NASA POWER, weighted for Open-Meteo.
    pub fn cost(&self, days: i64) -> u32 {
        if self.id == SOURCE_OPEN_METEO_ARCHIVE {
            open_meteo_units(days)
        } else {
            1
        }
    }

    /// The most units one request may spend on this provider.
    pub fn units_per_call(&self) -> u32 {
        if self.id == SOURCE_OPEN_METEO_ARCHIVE {
            OPEN_METEO_UNITS_PER_CALL
        } else {
            u32::MAX
        }
    }
}

/// How a request's range sits inside the newest `max_days` days.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Clamp {
    /// Entirely inside the window.
    Within,
    /// The start was before the window: it moves to this date.
    Start(String),
    /// The whole range ended before the window: there is nothing to serve.
    Outside,
}

/// Limit a range to the newest `max_days` days counted from TODAY (not from
/// the range's end, which a caller chooses), so a spot or a bare coordinate can
/// never accumulate years one request at a time.
pub fn clamp_recent(start: &str, end: &str, today: &str, max_days: i64) -> Clamp {
    let floor = window_for_days(max_days, today).0;
    if end < floor.as_str() {
        Clamp::Outside
    } else if start < floor.as_str() {
        Clamp::Start(floor)
    } else {
        Clamp::Within
    }
}

/// The default chain: NASA POWER (commercial use is open) then Open-Meteo.
pub const DEFAULT_CHAIN: [&str; 2] = [SOURCE_NASA_POWER, SOURCE_OPEN_METEO_ARCHIVE];

pub fn provider(id: &str) -> Option<&'static ProviderSpec> {
    match id {
        SOURCE_NASA_POWER => Some(&NASA_POWER),
        SOURCE_OPEN_METEO_ARCHIVE => Some(&OPEN_METEO_ARCHIVE),
        _ => None,
    }
}

/// Providers in configured order. `config` is the `HISTORY_PROVIDERS` comma
/// list; unknown ids are ignored and an empty or unusable value falls back to
/// the default chain. With `commercial_only` (`HISTORY_COMMERCIAL_ONLY`) the
/// free Open-Meteo host is dropped unless `open_meteo_commercial` (a paid key
/// whose plan includes the archive API, `Plan::archive_is_paid`): its free tier
/// is non-commercial.
pub fn provider_chain(
    config: Option<&str>,
    commercial_only: bool,
    open_meteo_commercial: bool,
) -> Vec<&'static ProviderSpec> {
    let mut chain: Vec<&'static ProviderSpec> = Vec::new();
    for id in config.unwrap_or("").split(',') {
        if let Some(p) = provider(id.trim()) {
            if !chain.iter().any(|c| c.id == p.id) {
                chain.push(p);
            }
        }
    }
    if chain.is_empty() {
        chain = DEFAULT_CHAIN.iter().filter_map(|id| provider(id)).collect();
    }
    if commercial_only {
        chain.retain(|p| p.id != SOURCE_OPEN_METEO_ARCHIVE || open_meteo_commercial);
    }
    chain
}

/// The attribution entry for a stored `source`, `None` for recorded/unknown.
pub fn provider_info(source: &str) -> Option<Value> {
    let p = provider(source)?;
    Some(json!({
        "id": p.id,
        "name": p.name,
        "attribution": p.attribution,
        "url": p.url,
        "licence": p.licence,
        "licenceUrl": p.licence_url,
    }))
}

/// One attribution entry per archive source present in `docs`, in first-seen
/// order.
pub fn attributions_for(docs: &[Value]) -> Vec<Value> {
    let mut seen: Vec<&str> = Vec::new();
    for d in docs {
        if let Some(s) = d["source"].as_str() {
            if s != SOURCE_RECORDED && !seen.contains(&s) {
                seen.push(s);
            }
        }
    }
    seen.into_iter().filter_map(provider_info).collect()
}

/// The NASA POWER request. Parameters are fixed; coordinates are sent to four
/// decimals (about 11 m, finer than the 0.5 degree source cell).
pub fn nasa_power_url(lat: f64, lon: f64, start: &str, end: &str) -> String {
    let params: Vec<&str> = NASA_PARAMS.iter().map(|p| p.0).collect();
    format!(
        "{NASA_POWER_URL}?parameters={}&community=AG&latitude={lat:.4}&longitude={lon:.4}&start={}&end={}&format=JSON",
        params.join(","),
        start.replace('-', ""),
        end.replace('-', ""),
    )
}

/// The Open-Meteo archive request, on the free host. A subscription moves it to
/// the customer host (and adds the key) where the call is made, never here:
/// the URL built here can be logged or cached without a key in it.
pub fn open_meteo_archive_url(lat: f64, lon: f64, start: &str, end: &str) -> String {
    format!(
        "{ARCHIVE_URL}?latitude={lat}&longitude={lon}&start_date={start}&end_date={end}&timezone=auto&daily={}",
        CANONICAL_DAILY_FIELDS.join(",")
    )
}

/// The log line for a failed provider call: the provider, the range and what
/// went wrong. `what` is a fixed word or an HTTP status; if a URL ever slips in
/// (a runtime error that quotes the request), any `apikey=` value in it is
/// masked, so a key never reaches the logs.
pub fn failure_line(provider: &str, start: &str, end: &str, what: &str) -> String {
    crate::open_meteo::scrub(
        &format!("history: {provider} failed for {start}..{end}: {what}"),
        None,
    )
}

/// Whether an upstream HTTP status counts against the provider's breaker:
/// only 5xx and 429 (a 4xx is OUR request).
pub fn status_is_transient(status: u16) -> bool {
    status >= 500 || status == 429
}

fn number(v: &Value) -> Option<f64> {
    match v {
        Value::Number(n) => n.as_f64(),
        Value::String(s) => s.trim().parse().ok(),
        _ => None,
    }
}

fn put(day: &mut Day, key: &str, v: f64) {
    day.insert(key.to_owned(), json!(v));
}

/// Turn a NASA POWER daily point payload into canonical days, oldest first.
///
/// `sun` is `(lat, lon, utc_offset_seconds)`: only with it do the days get a
/// computed sunrise and sunset. Give it a REAL offset (Open-Meteo's
/// `utc_offset_seconds`), never the longitude estimate: the estimate has no
/// time zone or DST (London in July came out an hour early), and an archive day
/// is stored insert-only, so a wrong time would be permanent. Without it the
/// days carry none and the page shows a dash.
pub fn parse_nasa_power(payload: &Value, sun: Option<(f64, f64, i64)>) -> Vec<Day> {
    let Some(params) = payload["properties"]["parameter"].as_object() else {
        return Vec::new();
    };
    let fill = payload["header"]["fill_value"]
        .as_f64()
        .unwrap_or(NASA_POWER_FILL);
    let dates: BTreeSet<&String> = params
        .values()
        .filter_map(Value::as_object)
        .flat_map(|series| series.keys())
        .collect();

    let mut out = Vec::new();
    for raw in dates {
        if raw.len() != 8 || !raw.bytes().all(|b| b.is_ascii_digit()) {
            continue;
        }
        let date = format!("{}-{}-{}", &raw[..4], &raw[4..6], &raw[6..]);
        let mut day = Day::new();
        day.insert("date".into(), json!(date));
        for (param, field, factor) in NASA_PARAMS {
            let Some(n) = params
                .get(param)
                .and_then(|s| s.get(raw.as_str()))
                .and_then(number)
            else {
                continue;
            };
            if n == fill || n == NASA_POWER_FILL {
                continue;
            }
            // POWER's daily wind direction was out of range at times; drop it.
            if param == "WD10M" && !(0.0..=360.0).contains(&n) {
                continue;
            }
            put(&mut day, field, round_py(n * factor, 2));
        }
        let get = |d: &Day, k: &str| d.get(k).and_then(Value::as_f64);
        if get(&day, "temperature_2m_max").is_none() || get(&day, "temperature_2m_min").is_none() {
            continue; // not published yet (a few days' lag) or a fill value
        }
        if let Some(code) = derive_weather_code(
            get(&day, "precipitation_sum"),
            get(&day, "cloud_cover_mean"),
        ) {
            day.insert("weather_code".into(), json!(code));
        }
        let (rh, wind) = (
            get(&day, "relative_humidity_2m_mean"),
            get(&day, "wind_speed_10m_mean"),
        );
        for (src, dst) in [
            ("temperature_2m_max", "apparent_temperature_max"),
            ("temperature_2m_min", "apparent_temperature_min"),
            ("temperature_2m_mean", "apparent_temperature_mean"),
        ] {
            if let Some(at) = apparent_temperature(get(&day, src), rh, wind) {
                put(&mut day, dst, at);
            }
        }
        if let Some((lat, lon, offset)) = sun {
            if let (Some(rise), Some(set)) = sun_times(lat, lon, &date, offset) {
                day.insert("sunrise".into(), json!(rise));
                day.insert("sunset".into(), json!(set));
            }
        }
        out.push(day);
    }
    out
}

/// Turn an Open-Meteo archive payload into canonical days, oldest first.
pub fn parse_open_meteo_daily(payload: &Value) -> Vec<Day> {
    let daily = &payload["daily"];
    let Some(times) = daily["time"].as_array() else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for (i, t) in times.iter().enumerate() {
        let Some(date) = t.as_str() else { continue };
        let mut day = Day::new();
        day.insert("date".into(), json!(date));
        for field in CANONICAL_DAILY_FIELDS {
            let v = &daily[field][i];
            if !v.is_null() {
                day.insert(field.into(), v.clone());
            }
        }
        // Archive lag: the newest days come back as nulls. Skip and retry later.
        if day.get("temperature_2m_max").is_none() || day.get("temperature_2m_min").is_none() {
            continue;
        }
        out.push(day);
    }
    out
}

/// The cell metadata an Open-Meteo archive answer carries.
pub fn open_meteo_meta(payload: &Value) -> Value {
    json!({
        "timezone": payload["timezone"],
        "utc_offset_seconds": payload["utc_offset_seconds"],
        "elevation": payload["elevation"],
    })
}

/// NASA POWER rain, in mm a day, from which the day is not taken on its word.
///
/// POWER answered 21 to 417 mm a day for two weeks in Singapore where ERA5 had
/// 1 to 33 mm. A stored day is insert-only, so a wrong one would stay.
pub const NASA_SUSPECT_RAIN_MM: f64 = 100.0;

/// Drop the NASA POWER days whose rain is suspect, and the day on either side
/// of each: in a bad stretch the smaller values between the peaks are wrong too.
///
/// A dropped day is not lost. It stays missing, so the next provider in the
/// chain is asked for it, and nothing is stored when none has it. A real storm
/// is therefore still recorded, from ERA5.
pub fn drop_suspect_rain(days: Vec<Day>) -> Vec<Day> {
    let date = |d: &Day| d.get("date").and_then(Value::as_str).and_then(parse_date);
    let suspect: BTreeSet<NaiveDate> = days
        .iter()
        .filter(|d| {
            d.get("precipitation_sum")
                .and_then(Value::as_f64)
                .is_some_and(|mm| mm >= NASA_SUSPECT_RAIN_MM)
        })
        .filter_map(date)
        .flat_map(|d| [d.pred_opt(), Some(d), d.succ_opt()])
        .flatten()
        .collect();
    days.into_iter()
        .filter(|d| date(d).is_none_or(|x| !suspect.contains(&x)))
        .collect()
}

/// Parse a provider's raw payload into canonical days.
pub fn parse_provider(id: &str, payload: &Value) -> Vec<Day> {
    match id {
        SOURCE_NASA_POWER => drop_suspect_rain(parse_nasa_power(payload, None)),
        SOURCE_OPEN_METEO_ARCHIVE => parse_open_meteo_daily(payload),
        _ => Vec::new(),
    }
}

// --- stored days -------------------------------------------------------------

/// A `weather.weather_history` document for one canonical archive day, the
/// shape `HistoryDashboard` and the AI analysis read: `current` holds DAILY
/// MEANS for an archive day (there is no "current" for a past day),
/// `aggregation` says so, and there is no UV.
pub fn build_history_doc(slug: &str, day: &Day, source: &str, now_rfc3339: &str) -> Value {
    let date = day.get("date").and_then(Value::as_str).unwrap_or_default();
    let v = |k: &str| day.get(k).cloned().unwrap_or(Value::Null);
    let one = |k: &str| json!([v(k)]);
    let daily = json!({
        "time": [date],
        "weather_code": one("weather_code"),
        "temperature_2m_max": one("temperature_2m_max"),
        "temperature_2m_min": one("temperature_2m_min"),
        "apparent_temperature_max": one("apparent_temperature_max"),
        "apparent_temperature_min": one("apparent_temperature_min"),
        "precipitation_sum": one("precipitation_sum"),
        "sunrise": one("sunrise"),
        "sunset": one("sunset"),
        "wind_speed_10m_max": one("wind_speed_10m_max"),
        "wind_gusts_10m_max": one("wind_gusts_10m_max"),
        "wind_direction_10m_dominant": one("wind_direction_10m_dominant"),
    });
    let current = json!({
        "temperature_2m": v("temperature_2m_mean"),
        "apparent_temperature": v("apparent_temperature_mean"),
        "relative_humidity_2m": v("relative_humidity_2m_mean"),
        "cloud_cover": v("cloud_cover_mean"),
        "surface_pressure": v("surface_pressure_mean"),
        "wind_speed_10m": v("wind_speed_10m_mean"),
        "wind_direction_10m": v("wind_direction_10m_dominant"),
        "wind_gusts_10m": v("wind_gusts_10m_max"),
        "precipitation": v("precipitation_sum"),
        "weather_code": v("weather_code"),
        "uv_index": null,
        "is_day": 1,
    });
    let mut insights = Map::new();
    for (k, f) in [
        ("dewPoint", "dew_point_2m_mean"),
        ("evapotranspiration", "et0_fao_evapotranspiration"),
    ] {
        if let Some(x) = day.get(f).filter(|x| !x.is_null()) {
            insights.insert(k.into(), x.clone());
        }
    }
    let mut doc = json!({
        "locationSlug": slug,
        "date": date,
        "source": source,
        "provider": source,
        "aggregation": "daily-mean",
        "current": current,
        "daily": daily,
        "recordedAt": now_rfc3339,
        "createdAt": now_rfc3339,
    });
    if !insights.is_empty() {
        doc["insights"] = Value::Object(insights);
    }
    doc
}

/// The body the bridge accepts for one archive day: only what a stored day
/// carries (`POST /history/days`), never the whole document.
pub fn to_archive_day(doc: &Value) -> Value {
    let mut out = json!({
        "date": doc["date"],
        "source": doc["source"],
        "current": doc["current"],
        "daily": doc["daily"],
    });
    if let Some(i) = doc.get("insights").filter(|i| !i.is_null()) {
        out["insights"] = i.clone();
    }
    out
}

/// The camelCase `daily` record of a D1 `place_daily` row, mapped to the
/// canonical Open-Meteo field names.
const D1_DAILY: [(&str, &str); 13] = [
    ("weatherCode", "weather_code"),
    ("tempMax", "temperature_2m_max"),
    ("tempMin", "temperature_2m_min"),
    ("apparentTempMax", "apparent_temperature_max"),
    ("apparentTempMin", "apparent_temperature_min"),
    ("precipSum", "precipitation_sum"),
    ("precipProbMax", "precipitation_probability_max"),
    ("windSpeedMax", "wind_speed_10m_max"),
    ("windGustMax", "wind_gusts_10m_max"),
    ("windDirDominant", "wind_direction_10m_dominant"),
    ("uvIndexMax", "uv_index_max"),
    ("sunrise", "sunrise"),
    ("sunset", "sunset"),
];

/// A recorded day from a D1 `place_daily` row, in the same shape as every
/// other day: `daily` as one-element Open-Meteo arrays (the row stores one flat
/// camelCase record), the day's `date`, `source: "recorded"`, and the data
/// provider kept as `provider`.
pub fn recorded_from_d1(
    slug: &str,
    date: &str,
    recorded_at_ms: i64,
    provider: &str,
    current: Option<&str>,
    daily: Option<&str>,
    insights: Option<&str>,
) -> Value {
    let parse = |s: Option<&str>| s.and_then(|s| serde_json::from_str::<Value>(s).ok());
    let at = chrono::DateTime::from_timestamp_millis(recorded_at_ms)
        .unwrap_or_default()
        .to_rfc3339_opts(chrono::SecondsFormat::Secs, true);
    let daily = match parse(daily) {
        // An Open-Meteo-shaped record already.
        Some(d) if d.get("time").is_some() => d,
        Some(d) => {
            let mut out = Map::new();
            out.insert("time".into(), json!([date]));
            for (camel, canon) in D1_DAILY {
                if let Some(x) = d.get(camel).filter(|x| !x.is_null()) {
                    out.insert(canon.into(), json!([x]));
                }
            }
            Value::Object(out)
        }
        None => json!({"time": [date]}),
    };
    let mut rec = json!({
        "locationSlug": slug,
        "date": date,
        "source": SOURCE_RECORDED,
        "provider": provider,
        "recordedAt": at,
        "current": parse(current).unwrap_or_else(|| json!({})),
        "daily": daily,
    });
    if let Some(i) = parse(insights).filter(|v| !v.is_null()) {
        rec["insights"] = i;
    }
    rec
}

fn source_rank(doc: &Value) -> u8 {
    match doc["source"].as_str() {
        None | Some(SOURCE_RECORDED) => 0,
        Some(_) => 1,
    }
}

/// One doc per date (recorded beats archive, an earlier slug beats a later
/// one), newest first, every doc presented under the canonical slug
/// (`slug_order[0]`). Docs without a `date` are dropped.
pub fn merge_by_date(docs: Vec<Value>, slug_order: &[String]) -> Vec<Value> {
    use std::collections::BTreeMap;
    let rank_of = |d: &Value| {
        let slug_rank = slug_order
            .iter()
            .position(|s| Some(s.as_str()) == d["locationSlug"].as_str())
            .unwrap_or(slug_order.len());
        (source_rank(d), slug_rank)
    };
    let mut best: BTreeMap<String, ((u8, usize), Value)> = BTreeMap::new();
    for doc in docs {
        let Some(date) = doc["date"].as_str().map(str::to_owned) else {
            continue;
        };
        let rank = rank_of(&doc);
        match best.get(&date) {
            Some((cur, _)) if *cur <= rank => {}
            _ => {
                best.insert(date, (rank, doc));
            }
        }
    }
    let mut out: Vec<Value> = best.into_values().map(|(_, d)| d).collect();
    if let Some(canonical) = slug_order.first() {
        for d in &mut out {
            d["locationSlug"] = json!(canonical);
        }
    }
    out.reverse(); // BTreeMap order is ascending by date
    out
}

/// The dates of docs, as owned strings.
pub fn dates_of(docs: &[Value]) -> Vec<String> {
    docs.iter()
        .filter_map(|d| d["date"].as_str().map(str::to_owned))
        .collect()
}

/// Chunks to fetch from `provider` for the `remaining` missing dates, newest
/// first: the provider's coverage clipped to its earliest date and split to
/// its widest span, keeping only chunks that hold a missing date.
pub fn chunks_for(provider: &ProviderSpec, remaining: &BTreeSet<String>) -> Vec<(String, String)> {
    let (Some(min), Some(max)) = (remaining.first(), remaining.last()) else {
        return Vec::new();
    };
    let lo = if min.as_str() > provider.earliest {
        min.as_str()
    } else {
        provider.earliest
    };
    if lo > max.as_str() {
        return Vec::new();
    }
    split_span(lo, max, provider.max_span_days)
        .into_iter()
        .filter(|(s, e)| remaining.iter().any(|d| d >= s && d <= e))
        .collect()
}

// --- stored days from the Servers API -----------------------------------------

/// Which source the days MongoDB holds are read from (`HISTORY_BACKEND`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HistoryBackend {
    /// The MongoDB bridge.
    Bridge,
    /// The Nyuchi Servers API, with the bridge asked only when it does not
    /// answer.
    Servers,
}

impl HistoryBackend {
    /// Only `servers` turns the Servers API on. Unset or anything else is the
    /// bridge, so a typo changes nothing.
    pub fn from_var(value: Option<&str>) -> HistoryBackend {
        match value.map(str::trim) {
            Some(v) if v.eq_ignore_ascii_case("servers") => HistoryBackend::Servers,
            _ => HistoryBackend::Bridge,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            HistoryBackend::Bridge => "bridge",
            HistoryBackend::Servers => "servers",
        }
    }
}

/// A place's days can sit under its platform slug too: the settlement of that
/// name this near its point (the bridge's `ALIAS_RADIUS_KM`).
const ALIAS_RADIUS_KM: u32 = 25;
/// The bridge's `ALIAS_MAX`: with the place's own key, the three keys one read
/// may carry.
const ALIAS_MAX: usize = 2;

/// Whether the Servers API may be asked for this key. It refuses a spot's
/// `geo:<geohash7>` key (about 150 m, a position), so those days stay with the
/// bridge.
pub fn servers_reads_key(key: &str) -> bool {
    !key.starts_with("geo:")
}

/// `GET /v1/weather/places?near=`: the cities, towns and villages around a
/// place, whose platform slugs [`platform_aliases`] picks from.
pub fn servers_alias_path(lat: f64, lon: f64) -> String {
    format!("/v1/weather/places?near={lat:.4},{lon:.4}&radiusKm={ALIAS_RADIUS_KM}&limit=100")
}

/// The platform slugs of the place `slug` in the answer to
/// [`servers_alias_path`]: its own name, or its name without the country suffix
/// (`nairobi-ke`), then a dash and six hex digits. The bridge's `isAliasOf`.
/// `None` when the answer is not a list of places.
pub fn platform_aliases(slug: &str, body: &Value) -> Option<Vec<String>> {
    let stripped = slug.rsplit_once('-').and_then(|(name, cc)| {
        let country = cc.len() == 2 && cc.bytes().all(|b| b.is_ascii_lowercase());
        (country && !name.is_empty()).then_some(name)
    });
    let is_alias = |candidate: &str| {
        candidate.rsplit_once('-').is_some_and(|(name, hex)| {
            hex.len() == 6
                && hex
                    .bytes()
                    .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
                && (name == slug || Some(name) == stripped)
        })
    };
    let mut aliases: Vec<String> = body["items"]
        .as_array()?
        .iter()
        .filter_map(|p| p["slug"].as_str())
        .filter(|s| is_alias(s))
        .map(str::to_owned)
        .collect();
    aliases.sort();
    aliases.dedup();
    aliases.truncate(ALIAS_MAX);
    Some(aliases)
}

/// The stored days in the answer to `GET /v1/weather/history`, in the bridge's
/// own shape. `None` when it is not that answer: what we hold is then UNKNOWN,
/// never empty.
pub fn servers_days(status: u16, body: &Value) -> Option<Vec<Value>> {
    if status != 200 {
        return None;
    }
    body["days"].as_array().cloned()
}

/// How reading one store went. A store that does not apply to a request (D1
/// holds nothing for a spot or a bare coordinate) was not read, and that is not
/// the same as a read that came back empty.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum StoreRead {
    /// The store answered.
    Read,
    /// The store has nothing to say about this request, so it was not asked.
    NotApplicable,
    /// The store was asked and could not answer.
    Failed,
}

/// What we hold is KNOWN only when no store that applies failed. When it is
/// not known nothing is fetched: every date would look missing and an archive's
/// reanalysis would replace days we recorded.
pub fn holdings_known(d1: StoreRead, mongo: StoreRead) -> bool {
    d1 != StoreRead::Failed && mongo != StoreRead::Failed
}

/// True when no store was actually read. An empty answer from here is not
/// "no history yet" but "we could not look", which is a 502 rather than a 200.
/// A store that was not applicable does not count as read: a spot whose only
/// store (the bridge) is down has read nothing.
pub fn no_store_read(d1: StoreRead, mongo: StoreRead) -> bool {
    d1 != StoreRead::Read && mongo != StoreRead::Read
}

/// Whether the answer is incomplete for a reason that is not the archive's
/// plain lag, so the client should offer a retry and the answer must not be
/// cached. A store that could not be read always counts (we do not know what
/// is missing); trouble upstream (a budget, an open breaker, a provider
/// failure, a per-request cap) counts only while dates are still missing: a
/// second provider that filled every date makes the answer complete.
pub fn is_degraded(holdings_known: bool, upstream_trouble: bool, still_missing: usize) -> bool {
    !holdings_known || (upstream_trouble && still_missing > 0)
}

/// A few words saying why a call to the bridge failed, for a log line: the HTTP
/// status when there was one and the bridge's own error code when it sent one
/// (`[a-z0-9_]`, at most 40 characters; anything else is dropped). Never a URL,
/// a body or a credential.
pub fn bridge_failure_reason(status: Option<u16>, code: Option<&str>) -> String {
    let code = code
        .map(str::trim)
        .filter(|c| {
            !c.is_empty()
                && c.len() <= 40
                && c.bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_')
        })
        .map(str::to_owned);
    match (status, code) {
        (Some(s), Some(c)) => format!("HTTP {s} {c}"),
        (Some(s), None) => format!("HTTP {s}"),
        (None, Some(c)) => c,
        (None, None) => "no answer".to_owned(),
    }
}

/// The response envelope.
#[allow(clippy::too_many_arguments)]
pub fn response(
    location: &str,
    start: &str,
    end: &str,
    data: Vec<Value>,
    backfilled: usize,
    clamped: bool,
    saving: bool,
) -> Value {
    let sources = attributions_for(&data);
    let mut body = json!({
        "location": location,
        "start": start,
        "end": end,
        "days": span_days(start, end),
        "records": data.len(),
        "backfilled": backfilled,
        "clamped": clamped,
        "sources": sources,
        "data": data,
    });
    if saving {
        // The fetched days are being stored after this answer (the Worker
        // finishes the write in the background).
        body["saving"] = json!(true);
    }
    body
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = include_str!("../../../../tests/fixtures/history-days.json");

    #[test]
    fn a_seeds_recorded_days_are_read_by_its_legacy_slug_whichever_spelling_asked() {
        let canonical = crate::slug_migration::canonical_slug("harare");
        assert_ne!(canonical, "harare");
        assert_eq!(d1_slug(canonical, true).as_deref(), Some("harare"));
        assert_eq!(d1_slug("harare", true).as_deref(), Some("harare"));
        // A place that is not a shipped seed keeps its own slug.
        assert_eq!(
            d1_slug("sembawang-sg", true).as_deref(),
            Some("sembawang-sg")
        );
        // A spot or a bare coordinate has no D1 rows.
        assert_eq!(d1_slug("west-paddock--kqwy4dd7", false), None);
    }

    #[test]
    fn holdings_are_known_only_when_no_applicable_store_failed() {
        use StoreRead::*;
        // A place: both stores answered.
        assert!(holdings_known(Read, Read));
        // A spot: D1 is not applicable, the bridge answered.
        assert!(holdings_known(NotApplicable, Read));
        // Either failing makes the holdings unknown.
        assert!(!holdings_known(Failed, Read));
        assert!(!holdings_known(Read, Failed));
        assert!(!holdings_known(NotApplicable, Failed));
    }

    #[test]
    fn a_spot_whose_only_store_is_down_has_read_nothing() {
        use StoreRead::*;
        // The bug: D1 "succeeded" for a spot because it was skipped, so
        // `!d1_ok && !mongo_ok` could never be true.
        assert!(no_store_read(NotApplicable, Failed));
        assert!(no_store_read(Failed, Failed));
        // One real read is enough to answer (maybe degraded, never a 502).
        assert!(!no_store_read(Read, Failed));
        assert!(!no_store_read(Failed, Read));
        assert!(!no_store_read(NotApplicable, Read));
        assert!(!no_store_read(Read, Read));
    }

    #[test]
    fn degraded_means_incomplete_for_a_reason_other_than_lag() {
        // An unreadable store: we do not know what is missing.
        assert!(is_degraded(false, false, 0));
        assert!(is_degraded(false, true, 12));
        // Trouble upstream with dates still missing: retry may help.
        assert!(is_degraded(true, true, 3));
        // Trouble upstream but a fallback filled every date: complete.
        assert!(!is_degraded(true, true, 0));
        // A plain archive lag is not degraded.
        assert!(!is_degraded(true, false, 2));
        assert!(!is_degraded(true, false, 0));
    }

    #[test]
    fn a_bridge_failure_reason_is_short_and_safe() {
        assert_eq!(
            bridge_failure_reason(Some(503), Some("unavailable")),
            "HTTP 503 unavailable"
        );
        assert_eq!(bridge_failure_reason(Some(404), None), "HTTP 404");
        assert_eq!(bridge_failure_reason(None, Some("timeout")), "timeout");
        assert_eq!(bridge_failure_reason(None, None), "no answer");
        // Anything that is not a plain error code is dropped, not logged.
        assert_eq!(
            bridge_failure_reason(Some(422), Some("mongodb://user:pw@host/db")),
            "HTTP 422"
        );
        assert_eq!(
            bridge_failure_reason(Some(500), Some(&"a".repeat(41))),
            "HTTP 500"
        );
        assert_eq!(bridge_failure_reason(Some(500), Some("  ")), "HTTP 500");
        assert_eq!(
            bridge_failure_reason(Some(500), Some("Has Space")),
            "HTTP 500"
        );
    }

    fn fx() -> Value {
        serde_json::from_str(FIXTURE).unwrap()
    }

    /// Numbers compare by value (Python wrote `0.0` and `3` where serde reads
    /// a float or an integer); everything else is exact.
    fn same(a: &Value, b: &Value) -> bool {
        match (a, b) {
            (Value::Number(x), Value::Number(y)) => x.as_f64() == y.as_f64(),
            (Value::Array(x), Value::Array(y)) => {
                x.len() == y.len() && x.iter().zip(y).all(|(a, b)| same(a, b))
            }
            (Value::Object(x), Value::Object(y)) => {
                x.len() == y.len() && x.iter().all(|(k, v)| y.get(k).is_some_and(|w| same(v, w)))
            }
            _ => a == b,
        }
    }

    fn days_value(days: Vec<Day>) -> Value {
        Value::Array(days.into_iter().map(Value::Object).collect())
    }

    fn strings(v: &Value) -> Vec<String> {
        v.as_array()
            .unwrap()
            .iter()
            .map(|s| s.as_str().unwrap().to_owned())
            .collect()
    }

    fn opt(v: &Value) -> Option<f64> {
        v.as_f64()
    }

    #[test]
    fn nasa_power_parses_like_the_python_oracle() {
        let f = fx();
        for case in f["nasa"].as_array().unwrap() {
            // The oracle computed sunrise and sunset from the longitude
            // estimate: with that offset given, the days match it exactly.
            let sun = match (opt(&case["lat"]), opt(&case["lon"])) {
                (Some(a), Some(b)) => Some((a, b, estimate_utc_offset_seconds(b))),
                _ => None,
            };
            let got = days_value(parse_nasa_power(&case["payload"], sun));
            assert!(
                same(&got, &case["expected"]),
                "case {}: {got:#?}\n!=\n{:#?}",
                case["name"],
                case["expected"]
            );
        }
    }

    #[test]
    fn nasa_power_drops_unpublished_days_and_a_broken_wind_direction() {
        let f = fx();
        let case = f["nasa"]
            .as_array()
            .unwrap()
            .iter()
            .find(|c| c["name"] == "synthetic-arctic")
            .unwrap();
        let days = parse_nasa_power(&case["payload"], None);
        // 2026-01-03 is all fill values: not a day.
        assert!(!days.iter().any(|d| d["date"] == "2026-01-03"));
        // -85.3 and 361 are out of range; 360 is kept.
        assert!(days[0].get("wind_direction_10m_dominant").is_none());
        assert_eq!(days[2]["wind_direction_10m_dominant"], json!(360.0));
        assert!(days[3].get("wind_direction_10m_dominant").is_none());
        assert!(days[0].get("sunrise").is_none());
    }

    #[test]
    fn nasa_power_days_with_suspect_rain_are_left_to_the_next_provider() {
        // What POWER answered for Sembawang, Singapore, with ordinary days around it.
        let rain = json!({
            "20260917": 4.2, "20260918": 12.0,
            "20260920": 133.24, "20260921": 21.63, "20260922": 70.15, "20260923": 138.95,
            "20260924": 143.96, "20260925": 212.42, "20260926": 305.48, "20260927": 377.67,
            "20260928": 229.7, "20260929": 273.68, "20260930": 417.42, "20261001": 191.29,
            "20261002": 272.33, "20261003": 242.5, "20261004": 310.53,
            "20261005": 1.84, "20261006": 0.17,
        });
        let same = |v: f64| -> Value {
            rain.as_object()
                .unwrap()
                .keys()
                .map(|k| (k.clone(), json!(v)))
                .collect::<serde_json::Map<_, _>>()
                .into()
        };
        let payload = json!({"properties": {"parameter": {
            "T2M_MAX": same(31.0), "T2M_MIN": same(26.0), "PRECTOTCORR": rain,
        }}});
        let kept = |days: Vec<Day>| -> Vec<String> {
            days.iter()
                .filter_map(|d| d["date"].as_str().map(str::to_owned))
                .collect()
        };
        // The 15 bad days go, and Oct 5 with them, as the neighbour of one.
        assert_eq!(
            kept(parse_provider(SOURCE_NASA_POWER, &payload)),
            ["2026-09-17", "2026-09-18", "2026-10-06"]
        );

        // Heavy but believable rain is kept, and so is a day without a figure.
        let days = json!([
            {"date": "2026-11-08", "precipitation_sum": 99.99},
            {"date": "2026-11-09"},
        ]);
        let days: Vec<Day> = serde_json::from_value(days).unwrap();
        assert_eq!(drop_suspect_rain(days.clone()), days);

        // ERA5 is the check on POWER, so its own figures are never dropped.
        let era5 = json!({"daily": {
            "time": ["2026-09-20"], "temperature_2m_max": [31.0],
            "temperature_2m_min": [26.0], "precipitation_sum": [180.0],
        }});
        assert_eq!(parse_provider(SOURCE_OPEN_METEO_ARCHIVE, &era5).len(), 1);
    }

    #[test]
    fn nasa_power_has_no_sunrise_without_a_real_offset() {
        let f = fx();
        for case in f["nasa"].as_array().unwrap() {
            let plain = parse_nasa_power(&case["payload"], None);
            assert!(
                plain
                    .iter()
                    .all(|d| !d.contains_key("sunrise") && !d.contains_key("sunset")),
                "{}",
                case["name"]
            );
            // Everything else is what the oracle made.
            let with = parse_nasa_power(
                &case["payload"],
                opt(&case["lat"])
                    .zip(opt(&case["lon"]))
                    .map(|(a, b)| (a, b, 0)),
            );
            assert_eq!(plain.len(), with.len());
            for (p, w) in plain.iter().zip(&with) {
                let mut w = w.clone();
                w.remove("sunrise");
                w.remove("sunset");
                assert_eq!(*p, w);
            }
        }
        // London in July: the real offset (BST, +1 h) puts sunrise after 04:00.
        let london = &fx()["nasa"][2];
        let with = parse_nasa_power(&london["payload"], Some((51.5072, -0.1276, 3600)));
        assert!(with[0]["sunrise"].as_str().unwrap().contains("T04:"));
    }

    #[test]
    fn open_meteo_is_billed_in_weighted_units() {
        // 19 variables: a factor of 1.9; a request counts per 14 days.
        assert_eq!(open_meteo_units(366), 50);
        assert_eq!(open_meteo_units(14), 2);
        assert_eq!(open_meteo_units(1), 2);
        assert_eq!(open_meteo_units(2), 2);
        assert_eq!(open_meteo_units(28), 4);
        assert_eq!(open_meteo_units(3660), 497);
        assert_eq!(OPEN_METEO_ARCHIVE.cost(366), 50);
        assert_eq!(NASA_POWER.cost(3660), 1);
        // A 1940 to 1949 request is ten year chunks, but only three fit the cap.
        let mut spent = 0;
        let mut fetched = 0;
        for _ in 0..10 {
            let c = OPEN_METEO_ARCHIVE.cost(366);
            if spent + c > OPEN_METEO_ARCHIVE.units_per_call() {
                break;
            }
            spent += c;
            fetched += 1;
        }
        assert_eq!(fetched, 3);
        assert!(spent <= OPEN_METEO_UNITS_PER_CALL);
        assert_eq!(NASA_POWER.units_per_call(), u32::MAX);
    }

    #[test]
    fn a_spot_is_limited_to_the_newest_year_from_today() {
        let today = "2026-10-31";
        assert_eq!(clamp_recent("2026-01-01", today, today, 366), Clamp::Within);
        assert_eq!(
            clamp_recent("2020-01-01", today, today, 366),
            Clamp::Start("2025-10-31".into())
        );
        // The range's own end does not move the window: 1990 is outside it.
        assert_eq!(
            clamp_recent("1990-01-01", "1990-12-31", today, 366),
            Clamp::Outside
        );
        assert_eq!(
            clamp_recent("2025-10-30", "2025-10-30", today, 366),
            Clamp::Outside
        );
        assert_eq!(
            clamp_recent("2025-10-31", "2025-10-31", today, 366),
            Clamp::Within
        );
    }

    #[test]
    fn open_meteo_parses_like_the_python_oracle() {
        let f = fx();
        for case in f["openMeteo"].as_array().unwrap() {
            let got = days_value(parse_open_meteo_daily(&case["payload"]));
            assert!(same(&got, &case["expected"]), "case {}", case["name"]);
        }
        let case = &f["openMeteo"][0];
        let meta = open_meteo_meta(&case["payload"]);
        assert_eq!(meta["utc_offset_seconds"], json!(7200));
        assert_eq!(meta["timezone"], json!("Africa/Harare"));
    }

    #[test]
    fn open_meteo_skips_null_days_from_archive_lag() {
        let payload = json!({"daily": {
            "time": ["2026-10-29", "2026-10-30"],
            "temperature_2m_max": [30.0, null],
            "temperature_2m_min": [15.0, null],
        }});
        let days = parse_open_meteo_daily(&payload);
        assert_eq!(days.len(), 1);
        assert_eq!(days[0]["date"], json!("2026-10-29"));
    }

    #[test]
    fn derived_code_and_apparent_temperature_match_the_oracle() {
        let f = fx();
        for c in f["deriveWeatherCode"].as_array().unwrap() {
            let got = derive_weather_code(opt(&c["precip"]), opt(&c["cloud"]));
            assert_eq!(got, c["code"].as_i64(), "{c}");
        }
        for c in f["apparentTemperature"].as_array().unwrap() {
            let got = apparent_temperature(opt(&c["t"]), opt(&c["rh"]), opt(&c["wind"]));
            assert_eq!(got, opt(&c["at"]), "{c}");
        }
    }

    #[test]
    fn sun_times_match_the_oracle() {
        let f = fx();
        for c in f["sunTimes"].as_array().unwrap() {
            let (rise, set) = sun_times(
                c["lat"].as_f64().unwrap(),
                c["lon"].as_f64().unwrap(),
                c["day"].as_str().unwrap(),
                c["offset"].as_i64().unwrap(),
            );
            assert_eq!(rise.as_deref(), c["sunrise"].as_str(), "{c}");
            assert_eq!(set.as_deref(), c["sunset"].as_str(), "{c}");
        }
    }

    #[test]
    fn stored_day_matches_the_oracle_shape() {
        let f = fx();
        for c in f["docs"].as_array().unwrap() {
            let day = c["day"].as_object().unwrap().clone();
            let mut got = build_history_doc(
                "geo:gcpvj0e",
                &day,
                c["source"].as_str().unwrap(),
                "2026-10-31T12:00:00Z",
            );
            let mut want = c["doc"].clone();
            for k in ["recordedAt", "createdAt"] {
                got.as_object_mut().unwrap().remove(k);
                want.as_object_mut().unwrap().remove(k);
            }
            assert!(same(&got, &want), "{got:#?}\n!=\n{want:#?}");
        }
    }

    #[test]
    fn ranges_match_the_oracle() {
        let f = fx();
        for c in f["groupRuns"].as_array().unwrap() {
            let runs = group_runs(&strings(&c["dates"]), RUN_MERGE_GAP_DAYS);
            let want: Vec<(String, String)> = c["runs"]
                .as_array()
                .unwrap()
                .iter()
                .map(|r| {
                    (
                        r[0].as_str().unwrap().to_owned(),
                        r[1].as_str().unwrap().to_owned(),
                    )
                })
                .collect();
            assert_eq!(runs, want, "{c}");
        }
        for c in f["splitSpan"].as_array().unwrap() {
            let got = split_span(
                c["start"].as_str().unwrap(),
                c["end"].as_str().unwrap(),
                c["max"].as_i64().unwrap(),
            );
            let want: Vec<(String, String)> = c["chunks"]
                .as_array()
                .unwrap()
                .iter()
                .map(|r| {
                    (
                        r[0].as_str().unwrap().to_owned(),
                        r[1].as_str().unwrap().to_owned(),
                    )
                })
                .collect();
            assert_eq!(got, want, "{c}");
        }
        for c in f["missingDates"].as_array().unwrap() {
            let now = chrono::DateTime::parse_from_rfc3339(c["now"].as_str().unwrap())
                .unwrap()
                .timestamp_millis() as u64;
            let got = missing_dates(
                &strings(&c["existing"]),
                c["start"].as_str().unwrap(),
                c["end"].as_str().unwrap(),
                c["lon"].as_f64().unwrap(),
                now,
            );
            assert_eq!(got, strings(&c["missing"]), "{c}");
        }
        for c in f["windowForDays"].as_array().unwrap() {
            let now = chrono::DateTime::parse_from_rfc3339("2026-10-31T12:00:00Z")
                .unwrap()
                .timestamp_millis() as u64;
            let lon = c["lon"].as_f64().unwrap();
            let (s, e) = window_for_days(c["days"].as_i64().unwrap(), &local_today(lon, now));
            assert_eq!(
                [s.as_str(), e.as_str()],
                [
                    c["range"][0].as_str().unwrap(),
                    c["range"][1].as_str().unwrap()
                ],
                "{c}"
            );
        }
    }

    #[test]
    fn resolve_range_validates_like_the_python_route() {
        let today = "2026-10-31";
        assert_eq!(
            resolve_range(None, None, None, today).unwrap(),
            ("2026-10-02".into(), today.into())
        );
        assert_eq!(
            resolve_range(Some(7), None, None, today).unwrap().0,
            "2026-10-25"
        );
        assert!(resolve_range(Some(0), None, None, today).is_err());
        assert!(resolve_range(Some(3661), None, None, today).is_err());
        assert!(resolve_range(Some(3660), None, None, today).is_ok());
        // start/end win over days; end is clamped to today.
        assert_eq!(
            resolve_range(Some(7), Some("2026-10-01"), Some("2027-01-01"), today).unwrap(),
            ("2026-10-01".into(), today.into())
        );
        assert_eq!(
            resolve_range(None, Some("2026-10-01"), None, today)
                .unwrap()
                .1,
            today
        );
        let err = |s: Option<&str>, e: Option<&str>| resolve_range(None, s, e, today).unwrap_err();
        assert_eq!(
            err(None, Some("2026-10-01")),
            "start is required when end is given"
        );
        assert_eq!(err(Some("nope"), None), "start must be YYYY-MM-DD");
        assert_eq!(err(Some("2026-02-30"), None), "start must be YYYY-MM-DD");
        assert_eq!(err(Some("2026-10-01"), Some("x")), "end must be YYYY-MM-DD");
        assert!(err(Some("1939-12-31"), None).starts_with("start must be on or after"));
        assert!(err(Some("2026-11-05"), None).starts_with("start must be on or before end"));
        assert!(err(Some("2010-01-01"), Some("2026-10-01")).starts_with("range must be at most"));
        // Exactly ten years of days is allowed.
        assert!(resolve_range(None, Some("2016-11-01"), Some(today), today).is_ok());
    }

    #[test]
    fn cell_key_matches_the_shared_vectors() {
        let v: Value = serde_json::from_str(include_str!(
            "../../../../tests/fixtures/weather-cache-keys.json"
        ))
        .unwrap();
        for c in v["vectors"].as_array().unwrap() {
            assert_eq!(
                cell_key(c["lat"].as_f64().unwrap(), c["lon"].as_f64().unwrap()),
                c["key"].as_str().unwrap(),
                "{c}"
            );
        }
    }

    #[test]
    fn chain_follows_config_and_the_commercial_switch() {
        let ids = |c: Vec<&ProviderSpec>| c.iter().map(|p| p.id).collect::<Vec<_>>();
        assert_eq!(
            ids(provider_chain(None, false, false)),
            ["nasa-power", "open-meteo-archive"]
        );
        assert_eq!(
            ids(provider_chain(
                Some("open-meteo-archive, nasa-power, junk, nasa-power"),
                false,
                false
            )),
            ["open-meteo-archive", "nasa-power"]
        );
        assert_eq!(
            ids(provider_chain(Some("junk"), false, false)),
            ["nasa-power", "open-meteo-archive"]
        );
        // The free Open-Meteo host is non-commercial.
        assert_eq!(ids(provider_chain(None, true, false)), ["nasa-power"]);
        assert_eq!(
            ids(provider_chain(None, true, true)),
            ["nasa-power", "open-meteo-archive"]
        );
    }

    #[test]
    fn urls_and_failure_classes() {
        let u = nasa_power_url(-17.83, 31.05, "2026-10-01", "2026-10-30");
        assert!(u.contains("latitude=-17.8300&longitude=31.0500"));
        assert!(u.contains("start=20261001&end=20261030"));
        assert!(u.contains("community=AG") && u.contains("T2M_MAX"));
        // Always the free URL, never a key: the call site (get_with_timeout)
        // moves it to the customer host when the plan includes the archive.
        let free = open_meteo_archive_url(1.5, 2.5, "2026-01-01", "2026-01-31");
        assert!(free.starts_with(ARCHIVE_URL) && !free.contains("apikey"));
        let key = "om_live_SECRET";
        assert_eq!(crate::open_meteo::paid_url(&free, key, false), free);
        let paid = crate::open_meteo::paid_url(&free, key, true);
        assert!(
            paid.starts_with("https://customer-archive-api.open-meteo.com/v1/archive?")
                && paid.ends_with("&apikey=om_live_SECRET")
        );
        // Only 5xx and 429 say the provider is unwell; a 4xx is our request.
        assert!(status_is_transient(500) && status_is_transient(503) && status_is_transient(429));
        assert!(
            !status_is_transient(400) && !status_is_transient(404) && !status_is_transient(422)
        );
    }

    #[test]
    fn a_failure_line_never_carries_a_key() {
        let key = "om_live_SECRET&1";
        let keyed = crate::open_meteo::paid_url(
            &open_meteo_archive_url(1.5, 2.5, "2026-01-01", "2026-01-31"),
            key,
            true,
        );
        // The ordinary reasons pass through untouched.
        for what in ["timeout", "transport error", "HTTP 429", "invalid JSON"] {
            assert_eq!(
                failure_line("open-meteo-archive", "2026-01-01", "2026-01-31", what),
                format!("history: open-meteo-archive failed for 2026-01-01..2026-01-31: {what}")
            );
        }
        // A runtime error that quotes the keyed request is masked.
        let leaked = format!("error sending request for url ({keyed})");
        let line = failure_line("open-meteo-archive", "2026-01-01", "2026-01-31", &leaked);
        assert!(!line.contains("SECRET") && !line.contains(key));
        assert!(line.contains("apikey=[redacted]"));
    }

    fn doc(date: &str, source: &str, slug: &str) -> Value {
        json!({"date": date, "source": source, "locationSlug": slug})
    }

    #[test]
    fn merge_prefers_recorded_then_the_canonical_slug() {
        let order = vec!["harare".to_owned(), "harare-35c223".to_owned()];
        let merged = merge_by_date(
            vec![
                doc("2026-10-28", SOURCE_NASA_POWER, "harare"),
                doc("2026-10-28", SOURCE_RECORDED, "harare-35c223"),
                doc("2026-10-29", SOURCE_NASA_POWER, "harare-35c223"),
                doc("2026-10-29", SOURCE_OPEN_METEO_ARCHIVE, "harare"),
                json!({"source": "recorded"}),
            ],
            &order,
        );
        assert_eq!(merged.len(), 2);
        assert_eq!(merged[0]["date"], "2026-10-29"); // newest first
        assert_eq!(merged[0]["source"], SOURCE_OPEN_METEO_ARCHIVE); // canonical slug wins a tie
        assert_eq!(merged[1]["source"], SOURCE_RECORDED); // recorded beats archive
        assert!(merged.iter().all(|d| d["locationSlug"] == "harare"));
    }

    #[test]
    fn attribution_lists_each_archive_source_once() {
        let docs = vec![
            doc("2026-10-28", SOURCE_RECORDED, "x"),
            doc("2026-10-27", SOURCE_NASA_POWER, "x"),
            doc("2026-10-26", SOURCE_NASA_POWER, "x"),
            doc("2026-10-25", SOURCE_OPEN_METEO_ARCHIVE, "x"),
        ];
        let a = attributions_for(&docs);
        assert_eq!(a.len(), 2);
        assert_eq!(a[0]["id"], "nasa-power");
        assert!(a[0]["attribution"].as_str().unwrap().contains("NASA"));
        assert_eq!(a[1]["id"], "open-meteo-archive");
        assert!(attributions_for(&docs[..1]).is_empty());
        assert!(provider_info("recorded").is_none());
    }

    #[test]
    fn d1_rows_become_canonical_days() {
        let r = recorded_from_d1(
            "harare",
            "2026-10-30",
            1_793_395_846_356,
            "open-meteo",
            Some(r#"{"temperature_2m":24.1}"#),
            Some(
                r#"{"date":"2026-10-30","weatherCode":3,"tempMax":31.2,"tempMin":17.0,"uvIndexMax":11.0,"sunrise":"2026-10-30T05:17","precipProbMax":null}"#,
            ),
            Some("null"),
        );
        assert_eq!(r["source"], "recorded");
        assert_eq!(r["provider"], "open-meteo");
        assert_eq!(r["date"], "2026-10-30");
        assert_eq!(r["recordedAt"], "2026-10-30T21:30:46Z");
        assert_eq!(r["daily"]["time"], json!(["2026-10-30"]));
        assert_eq!(r["daily"]["temperature_2m_max"], json!([31.2]));
        assert_eq!(r["daily"]["uv_index_max"], json!([11.0]));
        assert!(r["daily"].get("precipitation_probability_max").is_none());
        assert!(r.get("insights").is_none());
        // A legacy Open-Meteo-shaped daily passes through; garbage degrades.
        let legacy = recorded_from_d1(
            "h",
            "2026-10-01",
            0,
            "x",
            None,
            Some(r#"{"time":["2026-10-01"]}"#),
            None,
        );
        assert_eq!(legacy["daily"]["time"], json!(["2026-10-01"]));
        assert_eq!(
            recorded_from_d1("h", "2026-10-01", 0, "x", None, Some("{{"), None)["daily"]["time"],
            json!(["2026-10-01"])
        );
    }

    #[test]
    fn chunks_respect_coverage_span_and_newest_first() {
        let rem = |d: &[&str]| d.iter().map(|s| s.to_string()).collect::<BTreeSet<_>>();
        // POWER starts in 1981: 1970 dates have no chunk there, Open-Meteo has them.
        let old = rem(&["1970-05-01", "1970-05-02"]);
        assert!(chunks_for(&NASA_POWER, &old).is_empty());
        assert_eq!(
            chunks_for(&OPEN_METEO_ARCHIVE, &old),
            [("1970-05-01".to_owned(), "1970-05-02".to_owned())]
        );
        // Two years at 366 days a call: three chunks, newest first, none empty.
        let wide = rem(&["2024-01-01", "2026-10-01"]);
        let chunks = chunks_for(&OPEN_METEO_ARCHIVE, &wide);
        assert_eq!(chunks[0].1, "2026-10-01");
        assert!(chunks.iter().all(|(s, e)| span_days(s, e) <= 366));
        // The middle chunk holds no missing date and is skipped.
        assert_eq!(chunks.len(), 2);
        assert!(chunks_for(&NASA_POWER, &BTreeSet::new()).is_empty());
    }

    #[test]
    fn the_response_carries_sources_and_the_saving_flag() {
        let data = vec![doc("2026-10-28", SOURCE_NASA_POWER, "geo:abc1234")];
        let r = response(
            "geo:abc1234",
            "2026-10-25",
            "2026-10-31",
            data,
            1,
            false,
            true,
        );
        assert_eq!(r["days"], 7);
        assert_eq!(r["records"], 1);
        assert_eq!(r["backfilled"], 1);
        assert_eq!(r["saving"], true);
        assert_eq!(r["sources"][0]["id"], "nasa-power");
        assert!(
            response("x", "2026-10-25", "2026-10-31", vec![], 0, false, false)
                .get("saving")
                .is_none()
        );
    }

    #[test]
    fn only_the_word_servers_reads_history_from_the_servers_api() {
        for off in [None, Some(""), Some("bridge"), Some("server"), Some("1")] {
            assert_eq!(HistoryBackend::from_var(off), HistoryBackend::Bridge);
        }
        assert_eq!(
            HistoryBackend::from_var(Some(" Servers ")),
            HistoryBackend::Servers
        );
        // What is committed is what a merge deploys: off.
        assert!(include_str!("../../../places/wrangler.jsonc")
            .contains(r#""HISTORY_BACKEND": "bridge""#));
    }

    #[test]
    fn a_spots_exact_cell_is_never_sent_to_the_servers_api() {
        assert!(!servers_reads_key("geo:ksy4dd1"));
        assert!(servers_reads_key("harare"));
        assert!(servers_reads_key("cell:-17.85_31.05"));
    }

    #[test]
    fn a_places_platform_slugs_are_its_own_name_and_six_hex_digits() {
        let near = |slugs: &[&str]| json!({"items": slugs.iter().map(|s| json!({"slug": s})).collect::<Vec<_>>()});
        // Its own name with or without the country, never a longer or another
        // name, nor a suffix that is not six hex digits.
        let body = near(&[
            "nairobi-518dd4",
            "nairobi-west-518dd4",
            "karen-0a1b2c",
            "nairobi-51",
            "nairobi-zzzzzz",
            "nairobi-ke-0a1b2c",
            "nairobi-518dd4",
        ]);
        assert_eq!(
            platform_aliases("nairobi-ke", &body).unwrap(),
            ["nairobi-518dd4", "nairobi-ke-0a1b2c"]
        );
        assert_eq!(
            platform_aliases("harare", &near(&["harare-35c223"])).unwrap(),
            ["harare-35c223"]
        );
        // At most two, so a read carries at most three keys.
        let many = near(&["x-000001", "x-000002", "x-000003"]);
        assert_eq!(platform_aliases("x", &many).unwrap().len(), 2);
        // A place with no slug is skipped; an answer that is no list is unknown.
        let unnamed = json!({"items": [{"slug": null}, {}]});
        assert_eq!(platform_aliases("x", &unnamed), Some(vec![]));
        assert_eq!(platform_aliases("x", &json!({"detail": "no"})), None);
        assert_eq!(
            servers_alias_path(-17.8292, 31.0522),
            "/v1/weather/places?near=-17.8292,31.0522&radiusKm=25&limit=100"
        );
    }

    #[test]
    fn servers_api_days_merge_like_the_bridges_and_a_failure_is_unknown() {
        let days = json!({"days": [
            {"locationSlug": "harare-35c223", "date": "2026-10-01", "source": "recorded",
             "provider": "open-meteo", "recordedAt": "2026-10-01T21:30:46.000Z",
             "current": {"temperature_2m": 24.0}, "daily": {}},
            {"locationSlug": "harare", "date": "2026-10-01", "source": "nasa-power",
             "current": {"temperature_2m": 21.0}, "daily": {}},
        ]});
        let read = servers_days(200, &days).unwrap();
        assert_eq!(read.len(), 2);
        let merged = merge_by_date(read, &["harare".to_owned()]);
        assert_eq!(merged.len(), 1);
        assert_eq!(merged[0]["source"], "recorded");
        assert_eq!(merged[0]["locationSlug"], "harare");
        assert_eq!(merged[0]["recordedAt"], "2026-10-01T21:30:46.000Z");
        assert_eq!(servers_days(200, &json!({"days": []})), Some(vec![]));
        assert_eq!(servers_days(200, &json!({})), None);
        // A Servers API without the route answers 404: not "no days".
        assert_eq!(servers_days(404, &json!({"title": "Not Found"})), None);
    }

    #[test]
    fn python_rounding_is_reproduced() {
        assert_eq!(round_py(2.675, 2), 2.67); // exact binary value is below the tie
        assert_eq!(round_py(0.125, 2), 0.12); // exact tie goes to even
        assert_eq!(round_py(-1.25, 1), -1.2);
        assert_eq!(estimate_utc_offset_seconds(139.7), 33_300);
        assert_eq!(estimate_utc_offset_seconds(31.05), 7_200);
        assert_eq!(estimate_utc_offset_seconds(f64::NAN), 0);
    }
}
