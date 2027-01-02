//! Worker-side helpers shared by the Mukoko Weather Workers.
//!
//! Kept thin on purpose: anything that can be tested without a Worker runtime
//! belongs in `weather-core`.

use std::time::Duration;

pub mod budget;
pub mod cors;
pub mod feed_transport;
pub mod open_meteo;
pub mod place_opened;
pub mod responses;
pub mod servers_api;
pub mod service;

use futures::future::{select, Either};
use serde::Serialize;
use serde_json::json;
use weather_core::secrets::{self, SecretCache, StoreRead};
use weather_core::station_service::LogThrottle;
use worker::wasm_bindgen::JsValue;
use worker::{
    console_error, console_warn, AbortController, Delay, Env, Fetch, Headers, Request, Response,
    Result, SecretStore, Url,
};

/// Milliseconds since the epoch, from the Worker clock.
pub fn now_ms() -> u64 {
    js_sys::Date::now() as u64
}

/// The Worker clock as a `chrono` time.
pub fn now() -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::from_timestamp_millis(now_ms() as i64).unwrap_or_default()
}

/// RFC 3339 with second precision and a `Z`.
pub fn now_rfc3339() -> String {
    now().to_rfc3339_opts(chrono::SecondsFormat::Secs, true)
}

/// A JSON response with a status and `Cache-Control: no-store` unless the
/// caller sets its own.
pub fn json<T: Serialize>(status: u16, body: &T) -> Result<Response> {
    let resp = Response::from_json(body)?.with_status(status);
    resp.headers().set("Cache-Control", "no-store")?;
    Ok(resp)
}

/// The error envelope every Worker uses: `{"error": code, "error_description": text}`.
pub fn error(status: u16, code: &str, description: &str) -> Result<Response> {
    json(
        status,
        &json!({"error": code, "error_description": description}),
    )
}

/// The caller's address as the edge saw it. Cloudflare's `CF-Connecting-IP`
/// first, else the `X-Mukoko-Client-IP` an API Worker stamped on a
/// service-binding call (order and rule: `weather_core::client_ip`). `None`
/// when neither is set; each Worker supplies its own fallback.
pub fn client_ip(req: &Request) -> Option<String> {
    let cf = req.headers().get("CF-Connecting-IP").ok().flatten();
    let forwarded = req
        .headers()
        .get(weather_core::client_ip::CLIENT_IP_HEADER)
        .ok()
        .flatten();
    weather_core::client_ip::pick(cf.as_deref(), forwarded.as_deref())
}

/// Read a plain var (or a plain wrangler secret); `None` when unset or empty.
/// Secrets go through [`secret`], which reads the Secrets Store first.
pub fn config(env: &Env, name: &str) -> Option<String> {
    env.secret(name)
        .map(|s| s.to_string())
        .or_else(|_| env.var(name).map(|v| v.to_string()))
        .ok()
        .filter(|s| !s.trim().is_empty())
}

thread_local! {
    /// Secrets read in this isolate (`weather_core::secrets`).
    static SECRETS: std::rc::Rc<SecretCache> = std::rc::Rc::new(SecretCache::new());
    /// Which tags have logged lately in this isolate ([`log_throttled`]).
    static LOG_THROTTLE: std::cell::RefCell<LogThrottle> = std::cell::RefCell::new(LogThrottle::new());
}

/// Log a line at most once per `tag` per half minute per isolate, so a fault
/// on a hot path is loud (an alert rule can watch the tag) without a line for
/// every request. `alert` lines go to `console.error`, the rest to
/// `console.warn`. The line must carry no key, header or body.
pub fn log_throttled(tag: &'static str, alert: bool, line: &str) {
    if !LOG_THROTTLE.with(|t| t.borrow_mut().allow(tag, now_ms())) {
        return;
    }
    if alert {
        console_error!("{}", line);
    } else {
        console_warn!("{}", line);
    }
}

/// A secret by its plain name (`weather_core::secrets::TOMORROW_API_KEY`
/// and friends); `None` when unset or empty.
///
/// Read from the Cloudflare Secrets Store binding named after the key's one
/// store secret (`weather_core::secrets::ALL`) and kept for the isolate. TRANSITION: falls back to the plain wrangler
/// secret `<name>` when the binding is missing, the secret is not in the
/// store, or the read fails, logging a warning once per isolate (name and
/// reason only, never the value). Remove the fallback once every secret is
/// confirmed in the store (see `weather_core::secrets`).
pub async fn secret(env: &Env, name: &str) -> Option<String> {
    let cache = SECRETS.with(|c| c.clone());
    let lookup = cache
        .get(name, || read_store(env, name), || config(env, name))
        .await;
    if let Some(why) = lookup.warn {
        console_warn!(
            "secrets: {name} read from the plain Worker secret ({}); add {} to the Secrets Store",
            why.reason(),
            secrets::store_name(name).unwrap_or("its store secret")
        );
    }
    lookup.value
}

async fn read_store(env: &Env, name: &str) -> StoreRead {
    let Some(binding) = secrets::store_name(name) else {
        return StoreRead::Unbound;
    };
    let Ok(value) = js_sys::Reflect::get(env, &JsValue::from_str(binding)) else {
        return StoreRead::Unbound;
    };
    if value.is_undefined() || value.is_null() {
        return StoreRead::Unbound;
    }
    // `wrangler dev --var` / `.dev.vars` under the store name: a plain string.
    if let Some(v) = value.as_string() {
        return StoreRead::Value(v);
    }
    // A Secrets Store binding is an object with an async `get()`. workers-rs's
    // `Env::secret_store` also checks the constructor name; this does not
    // depend on it.
    let is_store = js_sys::Reflect::get(&value, &JsValue::from_str("get"))
        .map(|get| get.is_function())
        .unwrap_or(false);
    if !is_store {
        return StoreRead::Unbound;
    }
    match SecretStore::from(value).get().await {
        Ok(Some(v)) => StoreRead::Value(v),
        Ok(None) => StoreRead::Missing,
        // The runtime rejects `get()` for a secret the store does not hold.
        Err(_) => StoreRead::Failed,
    }
}

/// Check `Authorization: Bearer <key>` against the expected key in constant
/// time. `false` when either side is missing.
pub fn bearer_matches(headers: &Headers, expected: &str) -> bool {
    let value = headers.get("Authorization").ok().flatten();
    weather_core::auth::bearer_matches(value.as_deref(), expected)
}

/// Decoded query pairs of a request URL.
pub fn query_pairs(req: &Request) -> Result<Vec<(String, String)>> {
    Ok(req
        .url()?
        .query_pairs()
        .map(|(k, v)| (k.into_owned(), v.into_owned()))
        .collect())
}

/// Why an outbound call did not produce a response.
#[derive(Debug)]
pub enum FetchError {
    Timeout,
    Network(worker::Error),
}

/// A failed call, with the Open-Meteo key (if the error text quotes the URL)
/// masked. An error that carries no key is returned as it was.
fn network_error(e: worker::Error) -> FetchError {
    let text = e.to_string();
    let clean = open_meteo::scrub(&text);
    if clean == text {
        FetchError::Network(e)
    } else {
        FetchError::Network(worker::Error::RustError(clean))
    }
}

/// `GET` a URL, giving up after `timeout`. The request is aborted on timeout
/// so it does not keep a subrequest slot.
///
/// A URL on a free Open-Meteo host the plan covers is requested from the
/// customer host with the subscription key (`open_meteo`); every other URL is
/// requested as given. The key never appears in a returned error.
pub async fn get_with_timeout(
    url: &str,
    headers: Option<Headers>,
    timeout: Duration,
) -> std::result::Result<Response, FetchError> {
    let upgraded = open_meteo::url(url);
    if upgraded == url {
        return send(url, headers, timeout).await;
    }
    // A covered host, requested with the subscription key. If the key is
    // refused, repeat the call once on the free host rather than fail every
    // place: the subscription is an upgrade, never a new way to break.
    let retry_headers = headers.clone();
    let resp = send(&upgraded, headers, timeout).await?;
    if open_meteo::key_rejected(resp.status_code()) {
        console_warn!(
            "open-meteo: the subscription key was refused (HTTP {}); using the free host",
            resp.status_code()
        );
        return send(url, retry_headers, timeout).await;
    }
    Ok(resp)
}

/// One `GET`, aborted on timeout, with the key masked in any error.
async fn send(
    url: &str,
    headers: Option<Headers>,
    timeout: Duration,
) -> std::result::Result<Response, FetchError> {
    let parsed = Url::parse(url).map_err(|e| network_error(e.into()))?;
    let fetch = match headers {
        Some(h) => {
            let mut init = worker::RequestInit::new();
            init.with_headers(h);
            let req = Request::new_with_init(parsed.as_str(), &init).map_err(network_error)?;
            Fetch::Request(req)
        }
        None => Fetch::Url(parsed),
    };
    run(fetch, timeout).await
}

/// `POST` a JSON body, giving up after `timeout` (aborted, so it does not keep
/// a subrequest slot). `headers` carries the caller's credentials; the content
/// type is set here. For the Nyuchi API and the Workers behind a service
/// binding: no Open-Meteo host handling.
pub async fn post_json_with_timeout(
    url: &str,
    headers: Headers,
    body: &serde_json::Value,
    timeout: Duration,
) -> std::result::Result<Response, FetchError> {
    headers
        .set("Content-Type", "application/json")
        .map_err(network_error)?;
    let mut init = worker::RequestInit::new();
    init.with_method(worker::Method::Post)
        .with_headers(headers)
        .with_body(Some(JsValue::from_str(&body.to_string())));
    let req = Request::new_with_init(url, &init).map_err(network_error)?;
    run(Fetch::Request(req), timeout).await
}

/// Send a prepared fetch, aborting it when `timeout` passes first.
async fn run(fetch: Fetch, timeout: Duration) -> std::result::Result<Response, FetchError> {
    let controller = AbortController::default();
    let signal = controller.signal();
    let call = Box::pin(fetch.send_with_signal(&signal));
    let timer = Box::pin(Delay::from(timeout));
    let outcome = match select(call, timer).await {
        Either::Left((result, _)) => Some(result),
        Either::Right(_) => None,
    };
    match outcome {
        Some(result) => result.map_err(network_error),
        None => {
            controller.abort();
            Err(FetchError::Timeout)
        }
    }
}

/// The read-only MongoDB client, from the `MONGODB_URI` secret (the Secrets
/// Store entry `MUKOKO_WEATHER_MONGODB_URI`, else the plain Worker secret).
/// `None` when the secret is unset or is not a usable connection string, so a
/// route can answer "not configured" instead of failing.
#[cfg(target_arch = "wasm32")]
pub async fn mongo(env: &Env) -> Option<weather_mongo::edge::Mongo> {
    let uri = secret(env, secrets::MONGODB_URI).await?;
    match weather_mongo::edge::Mongo::new(&uri) {
        Ok(m) => Some(m),
        Err(e) => {
            // The error names the problem, never the string.
            console_warn!("mongo: {e}");
            None
        }
    }
}
