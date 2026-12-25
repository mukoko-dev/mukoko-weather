//! `GET` from the Nyuchi Servers API over the `SERVERS_API` service binding,
//! with this app's caller key (`weather_core::secrets::SERVERS_API_KEY`).
//!
//! The places Worker has its own copy of this call, with KV markers and its
//! own log line (`places/src/sources.rs`); it should move onto this one.

use std::time::Duration;

use futures::future::{select, Either};
use serde_json::Value;
use weather_core::secrets;
use worker::{Delay, Env, Headers, Method, Request, RequestInit};

/// The service binding's name on every Worker that calls the API.
pub const BINDING: &str = "SERVERS_API";
const HOST: &str = "https://api.nyuchiservers.com";

/// Why there is no answer: words for a log line, never a URL, key or body.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ServersError {
    /// The key or the binding is missing, or the request could not be built.
    NotConfigured,
    /// No answer in time, or none at all.
    NoAnswer,
    /// Any status but 200, or a body that is not JSON.
    Status(u16),
}

/// The JSON body of a `200`. Anything else is an error, and the caller uses its
/// other source: a failure is never "nothing there".
pub async fn get(
    env: &Env,
    path_and_query: &str,
    timeout: Duration,
) -> Result<Value, ServersError> {
    let key = crate::secret(env, secrets::SERVERS_API_KEY)
        .await
        .ok_or(ServersError::NotConfigured)?;
    let fetcher = env
        .service(BINDING)
        .map_err(|_| ServersError::NotConfigured)?;
    let req = request(&key, path_and_query).map_err(|_| ServersError::NotConfigured)?;
    let call = Box::pin(fetcher.fetch_request(req));
    let timer = Box::pin(Delay::from(timeout));
    let first = select(call, timer).await;
    match first {
        Either::Left((Ok(mut resp), _)) => match resp.status_code() {
            200 => resp
                .json::<Value>()
                .await
                .map_err(|_| ServersError::Status(200)),
            status => Err(ServersError::Status(status)),
        },
        // A service binding fetch has no abort signal; a late call is dropped.
        _ => Err(ServersError::NoAnswer),
    }
}

fn request(key: &str, path_and_query: &str) -> worker::Result<Request> {
    let headers = Headers::new();
    headers.set("Accept", "application/json")?;
    for (name, value) in secrets::servers_api_headers(key) {
        headers.set(name, value)?;
    }
    let mut init = RequestInit::new();
    init.with_method(Method::Get).with_headers(headers);
    Request::new_with_init(&format!("{HOST}{path_and_query}"), &init)
}
