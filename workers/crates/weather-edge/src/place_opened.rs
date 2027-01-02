//! Tells Kweli that somebody opened a place ([`weather_core::place_opened`]),
//! after the answer has gone out (`wait_until`). Best effort: nothing here can
//! slow or fail a page.
//!
//! Each cell of about 1 km is told once a week (a KV marker), within an hourly
//! budget per client and for the service, so nobody can make the shared map
//! import the world from here. Fundi has limits of its own and the switch that
//! stops imports (`FUNDI_IMPORTS`).

use std::time::Duration;

use weather_core::budget::Action;
use weather_core::place_opened::{Opened, FAILED_TTL_SECONDS, SEARCH_PATH, TOLD_TTL_SECONDS};
use worker::{Env, Url};

use crate::{budget, log_throttled, servers_api};

/// Nobody waits for it, and a search can go on to OpenStreetMap.
const TIMEOUT: Duration = Duration::from_secs(15);

/// `cache` is the KV binding's name in the calling Worker.
pub async fn tell_kweli(env: &Env, cache: &str, caller: &budget::Caller, opened: &Opened) {
    let Ok(kv) = env.kv(cache) else { return };
    let key = opened.key();
    if !matches!(kv.get(&key).text().await, Ok(None)) {
        return;
    }
    if !budget::take(env, Action::PlaceOpened, caller)
        .await
        .allowed()
    {
        return;
    }
    let Some(path) = path_and_query(opened) else {
        return;
    };
    let ttl = match servers_api::get(env, &path, TIMEOUT).await {
        Ok(_) => TOLD_TTL_SECONDS,
        Err(why) => {
            log_throttled(
                "place_opened",
                false,
                &format!("opened place: the Servers API gave no usable answer ({why:?})"),
            );
            FAILED_TTL_SECONDS
        }
    };
    if let Ok(put) = kv.put(&key, "1") {
        let _ = put.expiration_ttl(ttl).execute().await;
    }
}

fn path_and_query(opened: &Opened) -> Option<String> {
    let mut url = Url::parse("https://servers.invalid").ok()?;
    url.set_path(SEARCH_PATH);
    url.query_pairs_mut().extend_pairs(opened.query());
    Some(format!("{}?{}", url.path(), url.query()?))
}
