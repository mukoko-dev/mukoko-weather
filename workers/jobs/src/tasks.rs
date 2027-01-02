//! What each queued job does.

use std::time::Duration;

use chrono::{DateTime, Utc};
use serde_json::Value;
use weather_core::aviation::decode_awc_metars;
use weather_core::jobs::{
    archive_key, day_bounds_ms, parse_date, place_daily_row, Job, ARCHIVE_ROWS_PER_MESSAGE,
};
use weather_core::places::resolve_seed;
use weather_core::verification::{
    awc_history_url, history_hours, observe, slot_is_fresh, snapshots, verification_airport,
    GIVE_UP_AFTER_HOURS, PAIR_AFTER_MIN,
};
use weather_core::Place;
use weather_edge::{get_with_timeout, now, now_ms, service, FetchError};
use worker::wasm_bindgen::JsValue;
use worker::{console_log, D1PreparedStatement, Env, Error, Response, Result};

use crate::{enqueue, DB, FORECAST, RAW_BUCKET};

/// D1 allows 100 bound parameters per statement.
const IDS_PER_DELETE: usize = 100;

/// A short name for a job, for logs (no slugs, no coordinates).
pub fn kind(job: &Job) -> &'static str {
    match job {
        Job::Warm { .. } => "warm",
        Job::PlaceHistory { .. } => "place_history",
        Job::StationRollup { .. } => "station_rollup",
        Job::Archive { .. } => "archive",
        Job::RawCleanup { .. } => "raw_cleanup",
        Job::RateEvents { .. } => "rate_events",
        Job::Alerts { .. } => "alerts",
        Job::VerifyForecast { .. } => "verify_forecast",
        Job::VerifyObserve { .. } => "verify_observe",
    }
}

pub async fn run(env: &Env, job: &Job) -> Result<()> {
    match job {
        Job::Warm { slugs } => warm(env, slugs).await,
        Job::PlaceHistory { slugs } => place_history(env, slugs).await,
        Job::StationRollup { date } => station_rollup(env, date).await,
        Job::Archive { cutoff_ms } => archive(env, *cutoff_ms).await,
        Job::RawCleanup { prefix } => raw_cleanup(env, prefix).await,
        Job::RateEvents { before_ms } => rate_events(env, *before_ms).await,
        Job::Alerts { slug } => crate::alerts::run(env, slug).await,
        Job::VerifyForecast { icaos, issued_ms } => verify_forecast(env, icaos, *issued_ms).await,
        Job::VerifyObserve { icaos } => verify_observe(env, icaos).await,
    }
}

fn places(slugs: &[String]) -> Vec<&'static Place> {
    slugs.iter().filter_map(|s| resolve_seed(s)).collect()
}

/// `GET` a path on the forecast Worker; `None` unless it answers `200`.
pub(crate) async fn ask_forecast(env: &Env, path_and_query: &str) -> Result<Option<Response>> {
    Ok(service::ask(env, FORECAST, path_and_query)
        .await?
        .filter(|r| r.status_code() == 200))
}

/// Refresh the cache for each place. Best effort: a failed place waits for
/// the next tick rather than retrying (the next tick is 15 minutes away).
async fn warm(env: &Env, slugs: &[String]) -> Result<()> {
    let places = places(slugs);
    let mut ok = 0;
    for p in &places {
        let q = format!("/weather?lat={}&lon={}&refresh=1", p.lat, p.lon);
        if ask_forecast(env, &q).await?.is_some() {
            ok += 1;
        }
    }
    console_log!("jobs: warmed {ok}/{}", places.len());
    Ok(())
}

/// Upsert today's `place_daily` row for each place. Retried only when no
/// place could be recorded, so one bad place does not repeat the rest.
async fn place_history(env: &Env, slugs: &[String]) -> Result<()> {
    let places = places(slugs);
    let db = env.d1(DB)?;
    let mut statements: Vec<D1PreparedStatement> = Vec::new();
    for p in &places {
        // `failover=0`: MET Norway is not asked for a day that will not be
        // recorded (the provider check below), so a history run over every
        // seed place adds no traffic to it. A fresh stored `met-no` row can
        // still come back from the cache; the check skips that too.
        let q = format!("/weather?lat={}&lon={}&failover=0", p.lat, p.lon);
        let Some(mut resp) = ask_forecast(env, &q).await? else {
            continue;
        };
        let source = resp
            .headers()
            .get("X-Weather-Provider")?
            .unwrap_or_else(|| "unknown".to_owned());
        // Only an Open-Meteo day is recorded. The seasonal estimate is not a
        // forecast, and the MET Norway failover starts at the current hour
        // (no past hours), so at 23:30 its "day" is a handful of late hours
        // and a recorded day is permanent.
        if source == "fallback" || source == weather_core::met_no::PROVIDER {
            continue;
        }
        let Ok(data) = resp.json::<Value>().await else {
            continue;
        };
        let row = place_daily_row(&data, now());
        let current = row.current.to_string();
        let daily = row.daily.map(|d| d.to_string());
        let insights = row.insights.map(|i| i.to_string());
        statements.push(
            db.prepare(
                "INSERT OR REPLACE INTO place_daily \
                 (slug, date, recorded_at, source, current, daily, insights) \
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            )
            .bind(&[
                p.slug.as_str().into(),
                row.date.as_str().into(),
                (now_ms() as f64).into(),
                source.as_str().into(),
                current.as_str().into(),
                daily.as_deref().into(),
                insights.as_deref().into(),
            ])?,
        );
    }
    let recorded = statements.len();
    if recorded > 0 {
        db.batch(statements).await?;
    }
    console_log!("jobs: history recorded {recorded}/{}", places.len());
    if recorded == 0 && !places.is_empty() {
        return Err(Error::RustError("no place could be recorded".into()));
    }
    Ok(())
}

/// Roll one UTC day of validated observations up into `station_daily`.
///
/// `precip_sum` is the largest rainfall value reported that day: stations
/// send the past hour's rain (Wunderground `rainin`), a rain rate (Ecowitt)
/// or a gauge reading (manual), so adding readings up would overcount.
async fn station_rollup(env: &Env, date: &str) -> Result<()> {
    let Some(day) = parse_date(date) else {
        return Ok(());
    };
    let (start, end) = day_bounds_ms(day);
    let db = env.d1(DB)?;
    let result = db
        .prepare(
            "INSERT OR REPLACE INTO station_daily \
             (station_id, date, observations, temp_min, temp_max, temp_mean, humidity_mean, \
              precip_sum, wind_max, gust_max, pressure_mean) \
             SELECT station_id, ?1, COUNT(*), \
               MIN(json_extract(metrics, '$.airTemperatureCelsius')), \
               MAX(json_extract(metrics, '$.airTemperatureCelsius')), \
               AVG(json_extract(metrics, '$.airTemperatureCelsius')), \
               AVG(json_extract(metrics, '$.relativeHumidityPercent')), \
               MAX(json_extract(metrics, '$.precipitationMillimeters')), \
               MAX(json_extract(metrics, '$.windSpeedKph')), \
               MAX(json_extract(metrics, '$.windGustKph')), \
               AVG(json_extract(metrics, '$.atmosphericPressureMillibar')) \
             FROM observations \
             WHERE qc_status = 'validated' AND observed_at >= ?2 AND observed_at < ?3 \
             GROUP BY station_id",
        )
        .bind(&[date.into(), (start as f64).into(), (end as f64).into()])?
        .run()
        .await?;
    let rows = result.meta()?.and_then(|m| m.changes).unwrap_or(0);
    console_log!("jobs: station rollup wrote {rows}");
    Ok(())
}

/// Archive the oldest observations past the cutoff to R2, then delete them.
/// R2 first: a retry after a failed delete rewrites the same object (the key
/// depends only on the rows) and deletes again.
async fn archive(env: &Env, cutoff_ms: i64) -> Result<()> {
    let db = env.d1(DB)?;
    let rows: Vec<Value> = db
        .prepare(
            "SELECT id, station_id, lat, lon, observed_at, qc_status, source_type, metrics, \
             country_code FROM observations WHERE observed_at < ?1 \
             ORDER BY observed_at, id LIMIT ?2",
        )
        .bind(&[
            (cutoff_ms as f64).into(),
            f64::from(ARCHIVE_ROWS_PER_MESSAGE).into(),
        ])?
        .all()
        .await?
        .results()?;
    if rows.is_empty() {
        return Ok(());
    }

    let ids: Vec<String> = rows
        .iter()
        .filter_map(|r| r["id"].as_str().map(str::to_owned))
        .collect();
    let at = |r: &Value| r["observed_at"].as_f64().unwrap_or(0.0) as i64;
    let first = rows.first().map(at).unwrap_or(0);
    let last = rows.last().map(at).unwrap_or(0);
    let mut body = String::new();
    for r in &rows {
        body.push_str(&r.to_string());
        body.push('\n');
    }
    env.bucket(RAW_BUCKET)?
        .put(archive_key(first, last, &ids), body.into_bytes())
        .execute()
        .await?;

    let mut deletes = Vec::new();
    for chunk in ids.chunks(IDS_PER_DELETE) {
        let marks: Vec<String> = (1..=chunk.len()).map(|i| format!("?{i}")).collect();
        let binds: Vec<_> = chunk.iter().map(|id| id.as_str().into()).collect();
        deletes.push(
            db.prepare(format!(
                "DELETE FROM observations WHERE id IN ({})",
                marks.join(", ")
            ))
            .bind(&binds)?,
        );
    }
    db.batch(deletes).await?;
    console_log!("jobs: archived {}", ids.len());
    Ok(())
}

/// Delete up to 1,000 raw uploads under a day prefix; if more remain, queue
/// the same prefix again.
async fn raw_cleanup(env: &Env, prefix: &str) -> Result<()> {
    if !prefix.starts_with("raw/") {
        return Ok(());
    }
    let bucket = env.bucket(RAW_BUCKET)?;
    let listed = bucket.list().prefix(prefix).limit(1000).execute().await?;
    let keys: Vec<String> = listed.objects().iter().map(|o| o.key()).collect();
    if keys.is_empty() {
        return Ok(());
    }
    let n = keys.len();
    bucket.delete_multiple(keys).await?;
    console_log!("jobs: raw cleanup deleted {n}");
    if listed.truncated() {
        enqueue(
            env,
            vec![Job::RawCleanup {
                prefix: prefix.to_owned(),
            }],
        )
        .await?;
    }
    Ok(())
}

async fn rate_events(env: &Env, before_ms: i64) -> Result<()> {
    env.d1(DB)?
        .prepare("DELETE FROM rate_events WHERE at < ?1")
        .bind(&[(before_ms as f64).into()])?
        .run()
        .await?;
    Ok(())
}

/// A number for a D1 bind: `NULL` when there is none. (`undefined`, which is
/// what an `Option` converts to, is not a type D1 accepts.)
fn num(v: Option<f64>) -> JsValue {
    v.map_or(JsValue::NULL, JsValue::from)
}

fn from_ms(ms: f64) -> Option<DateTime<Utc>> {
    DateTime::from_timestamp_millis(ms as i64)
}

/// Record the forecast for each airport at the 00Z or 12Z slot (#634). The
/// first forecast recorded for a slot stays: a retry never replaces it with a
/// later one. Retried only when nothing could be recorded.
async fn verify_forecast(env: &Env, icaos: &[String], issued_ms: i64) -> Result<()> {
    let Some(issued) = DateTime::from_timestamp_millis(issued_ms) else {
        return Ok(());
    };
    if !slot_is_fresh(issued, now()) {
        // A queue that backed up for hours would read a forecast that is not
        // the one a person had at the slot, and label it with the slot's lead.
        console_log!("jobs: verify forecast skipped, the slot is stale");
        return Ok(());
    }
    let db = env.d1(DB)?;
    let mut statements: Vec<D1PreparedStatement> = Vec::new();
    let mut asked = 0;
    for icao in icaos {
        let Some(airport) = verification_airport(icao) else {
            continue;
        };
        asked += 1;
        let q = format!("/weather?lat={}&lon={}&refresh=1", airport.lat, airport.lon);
        let Some(mut resp) = ask_forecast(env, &q).await? else {
            continue;
        };
        let provider = resp
            .headers()
            .get("X-Weather-Provider")?
            .unwrap_or_else(|| "unknown".to_owned());
        // The seasonal estimate is not a forecast.
        if provider == "fallback" {
            continue;
        }
        let Ok(data) = resp.json::<Value>().await else {
            continue;
        };
        for s in snapshots(&airport.icao, issued, &provider, &data) {
            statements.push(
                db.prepare(
                    "INSERT OR IGNORE INTO forecast_verification \
                     (icao, issued_at, lead_h, valid_at, provider, f_temp, f_humidity, \
                      f_wind_kmh, f_cloud_pct, f_rain_prob, f_precip_mm) \
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
                )
                .bind(&[
                    s.icao.as_str().into(),
                    (s.issued_ms as f64).into(),
                    (s.lead_hours as f64).into(),
                    (s.valid_ms as f64).into(),
                    s.provider.as_str().into(),
                    num(s.temp_c),
                    num(s.humidity_pct),
                    num(s.wind_kmh),
                    num(s.cloud_pct),
                    num(s.rain_prob_pct),
                    num(s.precip_mm),
                ])?,
            );
        }
    }
    let rows = statements.len();
    if rows > 0 {
        db.batch(statements).await?;
    }
    console_log!("jobs: verify forecast recorded {rows} rows for {asked} airports");
    if rows == 0 && asked > 0 {
        return Err(Error::RustError("no forecast could be recorded".into()));
    }
    Ok(())
}

/// The METARs of one airport for the last `hours` hours. `Ok(vec![])` is "none
/// reported" (a 204); `Err` is a failed request.
async fn metar_history(
    icao: &str,
    hours: i64,
) -> std::result::Result<Vec<weather_core::aviation::MetarObs>, ()> {
    match get_with_timeout(&awc_history_url(icao, hours), None, Duration::from_secs(10)).await {
        Ok(resp) if resp.status_code() == 204 => Ok(Vec::new()),
        Ok(mut resp) if resp.status_code() == 200 => resp
            .json::<Value>()
            .await
            .map(|body| decode_awc_metars(&body))
            .map_err(|_| ()),
        Ok(_) | Err(FetchError::Timeout) | Err(FetchError::Network(_)) => Err(()),
    }
}

/// Pair each airport's recorded forecasts with the METARs that followed
/// (#634): those whose valid time is an hour old, and not yet four days old.
/// An airport whose history cannot be fetched waits for the next day's run.
/// Retried only when every airport that needed a fetch failed.
async fn verify_observe(env: &Env, icaos: &[String]) -> Result<()> {
    let db = env.d1(DB)?;
    let now = now();
    let newest_valid = (now - chrono::Duration::minutes(PAIR_AFTER_MIN)).timestamp_millis();
    let oldest_valid = (now - chrono::Duration::hours(GIVE_UP_AFTER_HOURS)).timestamp_millis();
    let (mut paired, mut fetched, mut failed) = (0, 0, 0);
    for icao in icaos {
        if verification_airport(icao).is_none() {
            continue;
        }
        let rows: Vec<Value> = db
            .prepare(
                "SELECT issued_at, lead_h, valid_at FROM forecast_verification \
                 WHERE icao = ?1 AND o_at IS NULL AND valid_at <= ?2 AND valid_at > ?3 \
                 ORDER BY valid_at",
            )
            .bind(&[
                icao.as_str().into(),
                (newest_valid as f64).into(),
                (oldest_valid as f64).into(),
            ])?
            .all()
            .await?
            .results()?;
        let Some(first) = rows
            .first()
            .and_then(|r| r["valid_at"].as_f64())
            .and_then(from_ms)
        else {
            continue;
        };
        fetched += 1;
        let Ok(metars) = metar_history(icao, history_hours(first, now)).await else {
            failed += 1;
            continue;
        };
        let mut updates: Vec<D1PreparedStatement> = Vec::new();
        for row in &rows {
            let (Some(issued), Some(lead), Some(valid)) = (
                row["issued_at"].as_f64(),
                row["lead_h"].as_f64(),
                row["valid_at"].as_f64().and_then(from_ms),
            ) else {
                continue;
            };
            let Some(o) = observe(valid, &metars) else {
                continue;
            };
            updates.push(
                db.prepare(
                    "UPDATE forecast_verification SET o_at = ?4, o_temp = ?5, o_humidity = ?6, \
                     o_wind_kmh = ?7, o_cloud_pct = ?8, o_rain = ?9, o_raw = ?10 \
                     WHERE icao = ?1 AND issued_at = ?2 AND lead_h = ?3 AND o_at IS NULL",
                )
                .bind(&[
                    icao.as_str().into(),
                    issued.into(),
                    lead.into(),
                    (o.at_ms as f64).into(),
                    num(o.temp_c),
                    num(o.humidity_pct),
                    num(o.wind_kmh),
                    num(o.cloud_pct),
                    num(o.rain.map(|r| if r { 1.0 } else { 0.0 })),
                    o.raw.as_str().into(),
                ])?,
            );
        }
        paired += updates.len();
        if !updates.is_empty() {
            db.batch(updates).await?;
        }
    }
    console_log!("jobs: verify observe paired {paired} rows, {failed}/{fetched} fetches failed");
    if fetched > 0 && failed == fetched {
        return Err(Error::RustError("no METAR history could be fetched".into()));
    }
    Ok(())
}
