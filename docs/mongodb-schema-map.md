# Nyuchi Platform — MongoDB Schema Map

**Cluster:** `nyuchi-platform-doc-db.ge8d8qi.mongodb.net`
**Total size:** about 5.1 GB across 31 databases (excluding `admin`, `config` and `local`), read 2026-10-29. `news` alone is 5.06 GB; the other 30 total about 55 MB. The original survey this map is based on counted 27 databases and 74 MB; treat the per-database sections below as that survey, and the databases listed next as not yet described here.
**Doctrine:** Bundu / Ubuntu federated platform. Mukoko Weather is **one app** plugged into this shared platform.

This document maps the platform so we know what mukoko-weather should **consume** vs. what it should **own**.

---

## Strategic context — Nyuchi StationKit

**Nyuchi StationKit** is the engine for building out a network of physical weather stations across Africa to deliver more accurate, ground-truth weather data than any commercial API. This is mukoko-weather's long-term moat.

The platform already has the data model ready:

- **`weather.stations`** — physical station registry with sensor lists, QC ratings, calibration tracking, ownership (entityId), location, and firmware versions
- **`weather.stationObservations`** — raw payloads as they come off the wire
- **`weather.observations`** — QC-validated observations (after pipeline processing)
- **`device.devices` (category=weather_station)** — the same hardware viewed as a device for fleet management (firmware updates, calibration commands, telemetry)
- **`device.commands` (calibration_request)** — calibration orchestration
- **`device.telemetry` (sensor_reading_summary, calibration_status)** — station health monitoring

The integration loop:

```
StationKit hardware  →  device.devices (registration)
       ↓                ↓
   raw readings      heartbeats / telemetry
       ↓                ↓
weather.stationObservations  → QC pipeline → weather.observations
                                                      ↓
                              Mukoko app:  shown as ground-truth overlay
                                           feeds AI Shamwari for better summaries
                                           cross-validates community reports
                                           future: trains hyperlocal nowcast ML
```

This is **why** we're rebuilding on the new schema — to plug straight into StationKit when the first stations come online. We're not dumping; we're rebuilding the mukoko-weather app to be a proper StationKit consumer + commercial-API fallback.

---

## TL;DR — what changes for mukoko-weather

| Concern                                         | Old approach                                                                                                                                                                                                           | New approach                                                                                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Users / auth**                                | Anonymous device UUIDs                                                                                                                                                                                                 | `identity.persons` collection (OIDC-compliant; already supports `workosUserId`)                                                                |
| **Locations**                                   | ~~`weather.locations`~~ (dropped Phase 0F) — clean URL slugs resolve through `places.placesGeo` via `src/lib/places.ts`; static `LOCATIONS` array kept only as a slug→display-metadata fallback (not a DB seed source) | `places.places` (POIs) + `places.placesGeo` (admin geography)                                                                                  |
| **Device sync**                                 | Local `device_profiles` keyed by random UUID                                                                                                                                                                           | `device.devices` with `userDevice` sub-document, `associatedUsers`, content filter profiles, `mukokoAppVersion` already in `softwareInventory` |
| **AI / Shamwari**                               | `ai_summaries`, `ai_prompts`, `ai_suggested_rules` in app-local DB                                                                                                                                                     | `shamwari.conversations` + `shamwari.messages` + `shamwari.guardrails` + `shamwari.knowledgeBase` (vector-embedded) + `shamwari.preferences`   |
| **Severe weather alerts**                       | Not implemented                                                                                                                                                                                                        | `weather.alerts` (already exists, **CAP-format**)                                                                                              |
| **Weather stations**                            | Not implemented                                                                                                                                                                                                        | `weather.stations` + `weather.observations` (Bundu hardware integration ready)                                                                 |
| **Provider keys** (Tomorrow.io, MapTiler, etc.) | `api_keys` collection in app DB                                                                                                                                                                                        | `integrations.providerConfigurations` with secrets refs                                                                                        |
| **Community reports**                           | `weather_reports` (snake_case, simple)                                                                                                                                                                                 | `weather.communityReports` (camelCase, schema-validated, with image URLs, `reporterPersonId` → identity)                                       |
| **Audit / activity**                            | Not tracked                                                                                                                                                                                                            | `identity.activityLog` + `device.deviceHistory` (full event stream)                                                                            |

The local `mukoko-weather` MongoDB is essentially **deprecated**. Mukoko is now a **client** of the shared platform.

---

## The databases

The cluster held 34 databases on 2026-10-29: 31 platform and working databases plus `admin`, `config` and `local`. The sections below describe the ones Mukoko Weather touches. **Not described here:** `agriculture` (created 2026-10-29, six collections, no registered model), `logistics`, `pulse`, `transport`, `mzizi_samples` (research samples) and `weather_backup_20261028` (a dated backup of part of `weather`). The Nyuchi Data tool lists 26 domains, so it cannot see the newer ones; `data-infra` `schemas/domains.yaml` is the source of truth for domains. Counts change quickly, so re-read the cluster before quoting one.

### Core platform databases (Mukoko depends on)

#### `identity` — Auth + person profiles (P0 dependency)

OIDC-compliant. Already supports WorkOS + Stytch. **This is where mukoko's users live.**

| Collection | Purpose | Notes for mukoko |
| -------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `persons` | Canonical user records. `_id` is UUID used as OIDC `sub` claim. | Has `workosUserId`, `stytchUserId`, `preferredLanguages`, `bundu.familyMembership`, `bundu.verificationTier` (0-3). On WorkOS sign-in, upsert by `workosUserId`. **Phase 1a — wired up via `src/lib/auth.ts → upsertPlatformPerson()`.** |
| `credentials` | Per-person credentials (password, passkey, WebAuthn, OAuth, TOTP, etc.) | `provider: "workos"` is a first-class supported value. Phase 1a writes a `(workos, oauth_token)` credential per person on sign-in, deduped on `(personId, provider, credentialType)`. |
| `activityLog` | Audit trail of signup/signin/MFA/credential events | Mukoko writes `{eventType: "signin"                                                                                                                                                                                                      | "signup", source: "api", surfaceContext: "mukoko-weather", provider: "workos", success: true}` on every WorkOS callback (Phase 1a). |
| `personSkills` | Skills + ISCO-08 codes per person | Not relevant to mukoko unless integrating activities → skills. |

##### Mukoko auth flow (Phase 1a)

```
Browser → /auth/signin → getSignInUrl() → WorkOS hosted sign-in
                                                ↓
                       /callback ← OAuth code ←
                          │
                          ├─ handleAuth() (AuthKit) sets the session cookie
                          └─ onSuccess(user) → upsertPlatformPerson(user)
                                                      │
                                ┌─────────────────────┼─────────────────────┐
                                ▼                     ▼                     ▼
                       identity.persons     identity.credentials   identity.activityLog
                      (dedup by workosUserId    (dedup by             (append-only,
                       → email → insert)        personId+provider+    eventType=signup
                                                credentialType)        on first; signin
                                                                       on subsequent)
```

The implementation lives in `src/lib/auth.ts`. Dedup is enforced in code (Phase 0E lesson) — `upsertPlatformPerson` never creates a second persons doc for the same WorkOS user, and never creates a second `(workos, oauth_token)` credential for the same person. See `CLAUDE.md` → "Authentication" for the full breakdown.

##### Activities and saved places on the person record (activities on, saved places off)

The owner's rule (2026-11-04) is that what a signed-in person chose follows the person, not the device. Until the person's own CouchDB database (data-infra ADR-0002) is live, the interim home is the person's OWN `identity.persons` record, written like `updateMyName` (matched on the verified WorkOS user id from the session, an allowlist of two fields, no upsert, through the shared `identityDb()` accessor). **Activities are on since 2026-12-24** (`PERSON_PREFERENCES_READY`; the live validator already accepted the field, nyuchi/data-infra#212 adds it to the model). **Saved places are off** (`PERSON_SAVED_PLACES_READY`).

| Field (proposed `Person` slot) | Shape of one entry (one per `userdb.yaml` document)                                                    | Cap (live)                      | Who writes it                                                           |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------- | ----------------------------------------------------------------------- |
| `activities`                   | `{activityId, createdAt, updatedAt, tombstone}`: the `activity:<activityId>` document, plaintext       | 60 (100 stored, tombstones too) | the person, through `/api/profile/picks` and `/api/profile/preferences` |
| `savedPlaces`                  | `{savedPlaceId, createdAt, updatedAt, tombstone, envelope}`: the `savedPlace:<UUIDv7>` document, a JWE | 10 (30 stored)                  | nothing yet (own switch, no client; key custody)                        |

The Interests and Activities tabs save one press at a time through `/api/profile/picks` (`src/lib/person-picks.ts`, the same file in Mukoko News and Events): an interest is a slug in `interests` on the same record, and an activity is an entry above. `/api/profile/preferences` is what keeps this device's activities in step.

The `envelope` is the JWE of ADR-0002 section 5 (`protected`, `aad`, `iv`, `ciphertext`, `tag`); the server never sees the place, its position in the list or the person's label for it. A tombstone keeps the common fields and drops the envelope, and is dropped itself after 30 days (on the next write). Two devices merge per entry: the later `updatedAt` wins, a tie leaves the stored entry, a later live write revives a tombstone. A sync is one read and at most one `updateOne` of the changed list(s) and the record's `updatedAt`, guarded on the `updatedAt` it read (a lost race reads and merges once more, then answers a retryable error), so the caps are judged on exactly what is written, `updatedAt` moves once, a request that changes nothing writes nothing, and a list that is `null` or absent (the proposed validator allows null) is replaced whole. Entries the code cannot read are written back as found. The code is `src/lib/person-preferences-store.ts`; nothing else names these fields.

**Dead when the CouchDB sync goes live** (the move is a copy of each entry into a `user_<personId>` document; then remove these): the `activities` and `savedPlaces` fields on `identity.persons` and their two slots in the `Person` model; `src/lib/person-preferences-store.ts`; `src/app/api/profile/preferences/`; in `src/lib/`, `person-preferences.ts` (the wire types and item rules move into the sync), `person-preferences-switches.ts`, `person-preferences-sync.ts`, `person-preferences-sync-start.ts`, `person-preferences-state.ts`, `use-person-preferences-sync.ts` and `person-preferences-fixtures.ts`; the `isPersonSyncActive()` fence in `src/lib/rxdb/replication.ts` (the legacy device-profile pull leaves the activities alone while the person sync runs), the helpers `problemResponse` and `readBoundedText` in `src/lib/api-route-guards.ts` only if no other route has come to use them, and `isWireTimestamp` in `src/lib/rxdb/couch-docs.ts` only if the CouchDB sync does not; `src/components/profile/PersonPreferencesSync.tsx` and its `<PersonPreferencesSync />` line in `src/app/layout.tsx`; their tests (`person-preferences*.test.ts`, `use-person-preferences-sync.test.ts`, `rxdb/replication-person-fence.test.ts` and the two `preferences-route*.test.ts`); the localStorage key `mukoko-person-prefs` (a device-side view, harmless to leave). `device.device_profiles` and its `activities` copy are a separate record and are not touched by this.

#### `places` — Locations / geography (P0 dependency, replaces our `locations`)

Far richer than our local `LOCATIONS`. Includes conservation, hospitality, commerce, accessibility, content completeness, ubuntu trust signals.

| Collection                           | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Notes for mukoko                                                                                                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `places`                             | Every place — landmarks, businesses, parks, mountains, lakes, towns. Schema.org-aligned (`LocalBusiness`, `TouristAttraction`, `Park`, etc.) Includes `conservation.bigFive`, `hospitality`, `commerce`, `bundu.trustSignals`, `bundu.communityCaretakers`.                                                                                                                                                                                                                                                                                                                                                    | Mukoko reads from this. **Stop maintaining `src/lib/locations.ts` seed array.** Add a Python helper `place_by_slug()` that reads from `places.places`.                                                              |
| `placesGeo`                          | Administrative geography (continent → country → province → city → town → village). ISO 3166 codes. 2dsphere-indexed boundaries. `sourceProvenance.dataOrigin` enum includes `mukoko_seed` (Phase 0C-1 city seed) and `mukoko_user` (Phase 0E — written when a user added a new place; the weather backend no longer writes it).                                                                                                                                                                                                                                                                                | Use for breadcrumbs (Country / Province / Location). Replaces our hardcoded `COUNTRIES`/`PROVINCES`.                                                                                                                |
| `seedRequests`                       | **NEW (Phase 0E)** — validatorless queue of Fundi Places seed requests. Mukoko wrote one entry per search-miss; the Fundi worker polls and processes them. Mukoko no longer writes it.                                                                                                                                                                                                                                                                                                                                                                                                                         | Mukoko writes only. Fundi consumes.                                                                                                                                                                                 |
| `categories`                         | OSM-tagged categories with translations + schema.org type mappings                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Could replace our `TAGS` system.                                                                                                                                                                                    |
| `seasonalInfo`                       | RRule-based seasonal patterns per place (closed seasons, harvest, migration)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Mukoko's `seasons` collection should reference these.                                                                                                                                                               |
| **`placeKnowledge`** (NEW, proposed) | One document per place, `_id` = the place's own id (`placeCollection` says `placesGeo` or `places`): season calendar with local names, crop planting/vegetative/harvest windows, grazing notes, climate normals and Köppen class, soil, elevation, time zone, hemisphere, `provenance[]` per fact group (source, licence, method), `refreshAfter` per group. Moment-by-moment values (current season, crop phase, moon, ENSO) are computed by readers, never stored. Canonical model: nyuchi/data-infra `PlaceKnowledge` (#107); created by nyuchi/api-gateway `scripts/places_knowledge_validators.py` (#308) | Read by `GET /v1/locations/profile` (Rust Worker: read-only, builds on the fly). Only the Python builder writes it, while Python AI/agriculture code imports it. Fundi must build one too. Refs mukoko-weather#277. |
| `routes`                             | Hiking/cycling/driving routes (GeoJSON LineString)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Future: integrate with activity insights ("good day for the {route name} cycle").                                                                                                                                   |
| `conditionReports`                   | Community condition reports per place (accessible/closed/hazard/etc.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Sibling concept to weather reports. Can cross-link.                                                                                                                                                                 |
| `placeSnapshots`, `routeSnapshots`   | Versioned history                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Read-only audit.                                                                                                                                                                                                    |

#### `weather` — Weather domain (Mukoko's primary home)

Mukoko owns most of this but **must adopt the new schemas** (`_schemaVersion`, `bundu` sub-doc, camelCase, validators).

| Collection                                                                                                           | Mukoko's old equivalent        | Migration needed?                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stations`                                                                                                           | (didn't have it)               | **NEW** — Bundu hardware weather stations. Owned by entities. Sensors, QC ratings, firmware.                                                                                                                                                                                                                                                                                                                                                     |
| `observations`                                                                                                       | (didn't have it)               | **NEW** — Validated/QC'd observations from stations or model outputs. Replaces parts of `weather_cache`.                                                                                                                                                                                                                                                                                                                                         |
| `stationObservations`                                                                                                | (didn't have it)               | **NEW** — Raw station payloads.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `alerts`                                                                                                             | (didn't have it)               | **NEW — P0 GAP NOW FILLED**. CAP-format severe weather alerts with `severity`, `urgency`, `certainty`, `area.polygon`. **Mukoko should consume + push-notify.**                                                                                                                                                                                                                                                                                  |
| `weather_cache`                                                                                                      | `weather_cache`                | Same name, but new schema. Migrate forward.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `ai_summaries`                                                                                                       | `ai_summaries`                 | **No longer written or read.** The weather summary runs on the AI Worker (`mukoko-weather-ai`) and caches in its KV namespace (`AI_CACHE`, 30/60/120 min by tag) with no database; the old documents expire on their TTL index. The route is reachable only through the auth-gated Next.js proxy `/api/ai`, which forwards the signed-in person's WorkOS id to the Worker (it keys the person's hourly budget in D1, never stored in the clear). |
| `history_analysis`                                                                                                   | `history_analysis`             | Unused since the AI Worker took the history analysis (it caches in KV, `history:v1:`).                                                                                                                                                                                                                                                                                                                                                           |
| `weather_history`                                                                                                    | `weather_history`              | Stays.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `communityReports`                                                                                                   | `weather_reports` (snake_case) | **RENAME + RESCHEMA.** Now camelCase, includes `imageUrls`, `reporterPersonId` (→ identity), `qcStatus`.                                                                                                                                                                                                                                                                                                                                         |
| `activities`, `activity_categories`, `suitability_rules`, `ai_prompts`, `ai_suggested_rules`, `seasons`, `locations` | Same                           | Existing; need to adopt `_schemaVersion` + `bundu` patterns.                                                                                                                                                                                                                                                                                                                                                                                     |

`weather_history` is read and written by the Rust Workers only through `mukoko-weather-mongo-bridge` (`GET /history`, `POST /history/days`, #268): the Worker never writes MongoDB directly, the bridge inserts archive days (`source` `nasa-power` or `open-meteo-archive`) insert-only into the existing unique `{locationSlug, date}` index and can never write a `recorded` day. The days the forecast jobs record live in D1 `place_daily`; the history route reads both stores. Days the Python recorder keyed by a place's platform slug (`nairobi-518dd4`, not `nairobi-ke`) are merged into the catalogue place's history: the bridge finds that slug in `places.placesGeo` (city, town and village records within 25 km whose slug is the place's name and six hex digits; read-only, so its Atlas user needs `read` on that collection). A name pattern is never enough: placesGeo holds two Nyangas (a town in Zimbabwe, a province in Gabon).

#### `shamwari` — AI / chatbot (replaces our local AI tables)

Our `ai_summaries` + `ai_prompts` + `ai_suggested_rules` in `weather` DB stay (mukoko-specific). But **conversations** move here.

| Collection      | Purpose                                                                                                                                | Notes                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `conversations` | Per-user chat sessions. `surfaceContext: "mukoko-weather"` namespaces mukoko chats. Stores model provider/version, system prompt hash. | Replaces our ephemeral `ShamwariContext`.                                              |
| `messages`      | Anthropic content-block format. `conversationId`, `role`, `sequence`, token counts.                                                    | Persists chat history. Allows resuming.                                                |
| `toolUsage`     | MCP tool call audit log.                                                                                                               | Tracks every tool call (search, get_weather, etc.) — useful for debugging + analytics. |
| `guardrails`    | Cross-app guardrails. `isCore: true` cannot be disabled. Has `mukoko` sub-doc for app-specific overrides.                              | We pull these into the AI system prompt.                                               |
| `knowledgeBase` | Vector-embedded knowledge resources (RAG). `embedding` array for Atlas Vector Search.                                                  | Future: index our weather expertise here for retrieval.                                |
| `preferences`   | Per-person Shamwari preferences.                                                                                                       | Replaces our local activity prefs.                                                     |

#### `device` — Device registry (Bundu fleet)

This is huge — covers user devices, weather stations, kiosks, datacentre nodes.

| Collection | Purpose | Notes for mukoko |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `devices` | Every device on the platform. Has `category: "user_device"                                             | "weather_station"                                                        | "kiosk" | "datacentre_node"`. `userDevice.associatedUsers[]`links to people. Tracks`mukokoAppVersion`in`softwareInventory`. **Built-in content filter profile** with strict/moderate/permissive categories. | Mukoko mobile app (Expo) registers here. Weather stations register too. |
| `commands` | Async commands sent to devices (revoke_trust, wipe_local_state, force_sync, calibration_request, etc.) | Mukoko native app should poll for these. |
| `telemetry` | Health/heartbeat/sync outcomes/crash reports per device | Mukoko crash reports go here. |
| `deviceHistory` | State transition audit log | Read-only. |
| `device_profiles` | Legacy collection (no validator) | Our current cross-device sync writes here. Migrate forward to `devices`. |
| `firmware`, `pairings`, `sessions`, `managementPolicies` | Bundu hardware management | Not directly used by mukoko web/mobile yet. |

#### `integrations` — Third-party provider registry (P1 dependency)

Replaces our `api_keys` MongoDB collection.

| Collection               | Purpose                                                                                                                                                           | Notes                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `providers`              | Catalog of every external provider (WorkOS, Tomorrow.io, MapTiler, Anthropic, etc.). Tracks `category`, `providerType`, `license`, `bundu.sovereigntyAssessment`. | Read-only for mukoko.                                    |
| `providerConfigurations` | Per-environment/per-country configs with `credentialsReference` (secret-store pointer). Has `appliesToCountryCodes` for region-specific instances.                | Mukoko calls these to know how to talk to each provider. |
| `standards`              | Adopted standards (BCP 47, schema.org, ActivityPub, OGC, etc.) with `bundu.isFoundational`.                                                                       | Read-only documentation.                                 |

### Other databases (not Mukoko's concern unless cross-app feature)

| DB            | What it likely is                                                          | Mukoko interest?                                                           |
| ------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `bytes`       | Bytes (the social / posts app)                                             | No                                                                         |
| `campfire`    | Campfire — group conversations                                             | No                                                                         |
| `circles`     | Circles — social graph                                                     | No                                                                         |
| `commerce`    | Commerce app — payments, products, orders                                  | Possible: monetisation tier                                                |
| `engagement`  | Cross-app engagement tracking                                              | Yes (later): mukoko interactions feed `places.discovery.viewCount` rollups |
| `entity`      | Entities (organisations, families, communities) — owners of devices/places | Yes: every place + device has `ownerEntityId`                              |
| `events`      | Events / activities (concerts, gatherings)                                 | No                                                                         |
| `health`      | Health domain                                                              | Future: malaria/dengue risk integration                                    |
| `hospitality` | Hotels, restaurants, accommodation                                         | No (now folded into `places.places.hospitality`)                           |
| `jobs`        | Async job queue                                                            | Yes: long-running tasks (DB init, etc.)                                    |
| `knowledge`   | Cross-app knowledge graph                                                  | Yes: future RAG sources                                                    |
| `lingo`       | Localisation / translations                                                | **Yes — P1**: replace our `src/lib/i18n.ts`                                |
| `logistics`   | Logistics app                                                              | No                                                                         |
| `news`        | News app (65MB — biggest DB)                                               | No                                                                         |
| `novels`      | Novels app                                                                 | No                                                                         |
| `planner`     | Trip / event planner                                                       | Future: weather forecast integration                                       |
| `platform`    | Core platform metadata (feature flags, versions, etc.)                     | Yes: feature flags?                                                        |
| `pulse`       | System health / status                                                     | Yes: status page should consume from here                                  |
| `suggestions` | Suggested prompts / actions cross-app                                      | Maybe                                                                      |
| `transport`   | Transport / public-transit app                                             | No                                                                         |
| `ubuntu`      | Bundu doctrine / philosophy content                                        | Yes: pull doctrine content into mukoko's About page                        |

---

## Schema conventions (universal to the platform)

Every collection (except `device_profiles` legacy) uses these patterns:

1. **`_id` is a string** (UUID-like), not ObjectId
2. **`_schemaVersion: "v3.1"`** — required field, enum-validated. Some collections use `"v3.2"`.
3. **`bundu` sub-document** — platform-specific extensions (`countryCode`, `provinceSlug`, `verificationTier`, `trustSignals`, `informalEconomy`, etc.)
4. **`createdAt` + `updatedAt`** — required dates
5. **`qcStatus` enum** for any user/agent-generated content: `pending | validated | rejected | amended`
6. **`isActive: boolean`** for soft-delete pattern
7. **Strict validators**: `validationLevel: "moderate"`, `validationAction: "error"` — writes fail if schema violated
8. **OIDC standard claims** where applicable (`email`, `emailVerified`, `givenName`, `familyName`, `picture`, `locale`, `zoneinfo` — all in `persons`)
9. **Schema.org alignment** for content entities (`Place`, `LocalBusiness`, `Person`, `Observation`)

---

## Weather writes from the Cloudflare Workers (the MongoDB bridge)

**There is no Python writer any more** (the backend in `api/py` was deleted, #333). What writes the cluster now: the MongoDB bridge Worker (the two collections below, plus the history archive days, `weather.weather_history`, insert-only); the Next.js app on Vercel (sign-in into `identity.persons`, `credentials` and `activityLog`, and the developer keys; the `/api/db-init` seed sync was removed 2026-11-29); and the platform's own jobs for the collections that belong to it. The Workers read MongoDB read-only and keep their counters, caches and observations in D1 and KV. The collections the Python alone wrote and read (`weather.weather_cache`, `ai_summaries`, `air_quality_cache`, `forecastVerification`, `agriculture_ai`, `enrichmentCache`, `providerBudget`) have no reader or writer among the Workers now; `/api/db-init` still creates some of their TTL indexes, and dropping the collections and those index definitions is a later cleanup against the live database (an owner step, not done here).

The Rust Workers read MongoDB read-only (`workers/crates/weather-mongo`). The two weather collections the app writes from the Workers go through one TypeScript Worker, `mukoko-weather-mongo-bridge` (`workers/mongo-bridge`), over the `MONGO_BRIDGE` service binding from `mukoko-weather-places`. Nothing here is stored in D1, and nothing depends on Vercel.

| Collection                | Written by                                    | Shape                                                               | Indexes (owner step, the bridge never creates indexes)                                        |
| ------------------------- | --------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `device.device_profiles`  | the bridge (`/v1/devices` create, get, patch) | One document per device UUID: preferences, `createdAt`, `updatedAt` | `_id`, unique `deviceId`                                                                      |
| `weather.weather_reports` | the bridge (community report submit, list)    | The existing `weather_reports` document shape (no migration)        | `_id`, `locationSlug` + `reportedAt` descending, TTL on `expiresAt` (`expireAfterSeconds: 0`) |
| `places.placesGeo`        | the bridge (READ ONLY lookups)                | The existing `placesGeo` document (no write, no migration)          | `sourceProvenance.mukokoSlug`, `geo` (the bridge's Atlas user needs `read`)                   |

The bridge keeps one official-driver `MongoClient` in a Durable Object, uses the read-write connection string from the shared Cloudflare Secrets Store secret `MUKOKO_MONGODB_RW_URI` (one secret for the whole Mukoko app), validates every input again, builds its own queries (no passthrough) and bounds every list. Two collections were created empty on 2026-10-19 without validators: `weather.modelBlendConfig` (per-region blend weight overrides, read by the blend) and `places.placeKnowledge` (the place-knowledge profile; its `$jsonSchema` validator is the owner step in nyuchi/data-infra#107, so it is not applied yet).

## Migration plan for mukoko-weather

### Decisions made (locked in)

- **No data migration.** Existing local `mukoko-weather` MongoDB data is abandoned. The app is rebuilt against the new platform schemas.
- **StationKit-first.** Mukoko-weather is a StationKit consumer. Architecture must accept `weather.observations` as ground truth, with Tomorrow.io / Open-Meteo as commercial fallback when no station is nearby.
- **Cross-DB reads.** Mukoko reads from `places` (locations), `identity` (users), `shamwari` (chat), `device` (devices), `integrations` (provider keys) — not from a single per-app DB.

### Phase 0 (rebuild kickoff — blocks all other phases)

- [x] Map the platform (this document)
- [x] Update `MONGODB_URI` in `.env.local` and Vercel
- [x] **Multi-DB accessors** (the Python `_db.py` that exposed them is deleted, #333; the TypeScript side has `src/lib/mongo.ts` and `src/lib/db.ts`):
  - `weather_db()`, `places_db()`, `identity_db()`, `shamwari_db()`, `device_db()`, `integrations_db()`
  - All writes auto-stamp `_schemaVersion`, `createdAt`, `updatedAt`, `bundu` sub-doc
  - Strict adherence to validators (validators will reject writes with bad shape)
- [x] **Refactor `src/lib/db.ts`** similarly for the TS side
- [ ] **Replace `src/lib/locations.ts`** static array — read from `places.places` (+ `places.placesGeo` for breadcrumb hierarchy). Add 5-min in-memory cache.
- [ ] **Read provider keys** from `integrations.providerConfigurations` (the Python `_db.py` reader is deleted; the Workers read their keys from the Cloudflare Secrets Store) (with `credentialsReference.secretsStore: "platform_managed"`)
- [ ] **Add StationKit observation reader** — done on the forecast Worker (`nearest_station_observation`, now reading D1); the Python helper queried `weather.observations` ordered by `observedAt desc`. Returns `null` if no station within range.
- [ ] **Weather endpoint priority order**: `weather.observations` (StationKit, if within 50km) → Tomorrow.io → Open-Meteo → seasonal estimate
- [ ] **Rename `weather_reports` → `communityReports`** in code; new docs use camelCase + `qcStatus` + `reporterPersonId`
- [ ] **Stamp existing collection writes**: every doc we write to `weather.ai_summaries`, `weather.weather_cache`, etc. must include `_schemaVersion: "v3.1"`, `bundu: {...}`, `createdAt`, `updatedAt`

### Phase 1 (after Phase 0)

- [ ] WorkOS AuthKit → upsert into `identity.persons` on first sign-in
- [ ] Expo mobile app → register in `device.devices` with `userDevice` sub-doc
- [ ] AQI integration → write to a new `weather.airQualityCache` collection (or reuse `weather_cache` with `kind: "airquality"` discriminator)
- [ ] Severe weather alerts → **consume from `weather.alerts`** (no need to build the schema — it's there!)
- [ ] Push notifications → use `device.commands` for delivery, or `device.telemetry` for opt-in tracking

### Phase 2 (longer)

- [ ] Mobile app crash reports → `device.telemetry`
- [ ] Shamwari conversation persistence → `shamwari.conversations` + `shamwari.messages`
- [ ] Replace `src/lib/i18n.ts` with reads from `lingo` DB
- [ ] Status page → consume from `pulse` DB
- [ ] Community caretakers feature → `places.places.bundu.communityCaretakers`

---

## Pre-flight findings (verified via MongoDB MCP)

| DB             | Collection               | Count     | What's there                                                                                                                                                                                                                  | Mukoko action                                                                                                                                                                                                  |
| -------------- | ------------------------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `places`       | `places`                 | **1567**  | Real-world places (e.g. "Miekles Hotel" `accommodation+localbusiness` in Harare). `hierarchy.containedInPlaceId` not yet linked. Type-mix is hotels/businesses/landmarks, **not** city centroids.                             | Mukoko needs to **seed African cities/towns** as places (placeType: `["Place"]`) so weather-page slugs like `/harare` work. Use `placesGeo` admin units to compute centroids, then write into `places.places`. |
| `places`       | `placesGeo`              | **1437**  | Administrative geography seeded — countries (Algeria, ISO `DZ`, population 45.4M), provinces, presumably cities.                                                                                                              | Use as canonical source for breadcrumbs (Country / Province / City). Replaces our hardcoded `COUNTRIES` and `PROVINCES`.                                                                                       |
| `identity`     | `persons`                | **1**     | Single founder user.                                                                                                                                                                                                          | Auth integration: WorkOS sign-in → upsert `identity.persons` by `workosUserId`. No migration needed.                                                                                                           |
| `integrations` | `providerConfigurations` | **8**     | All Zimbabwe-scoped (`appliesToCountryCodes: ["ZW"]`): tomorrow_io, open_meteo, workos, openstreetmap, geoboundaries, crowdsec, intercom, newsdata_io. **No MapTiler** yet.                                                   | Read configs by `providerSlug + appliesToCountryCodes`. Add MapTiler + Anthropic configs (for current country). Stop using local `api_keys` collection.                                                        |
| `integrations` | `providers`              | (catalog) | Each provider's metadata (license, sovereignty assessment, support flag).                                                                                                                                                     | Read-only reference.                                                                                                                                                                                           |
| `weather`      | `stations`               | **1**     | **The first StationKit station is live:** `nyuchi-africa-hq-harare`. Sensors: temperature, humidity, pressure, wind speed, wind direction, rainfall, UV index, solar radiation. QC rating: **excellent**. Status: **active**. | Mukoko must consume this. Build the `nearest_station_observation(lat, lon)` helper and prefer station data over Tomorrow.io when within 50 km of Harare.                                                       |
| `weather`      | `observations`           | (check)   | QC-validated observations from station(s).                                                                                                                                                                                    | Primary read path for mukoko.                                                                                                                                                                                  |
| `shamwari`     | `guardrails`             | **6**     | All `isCore: true`, all `appliesTo: []` (platform-wide). Sexual content, hate speech, harassment, violence, self-harm, abuse.                                                                                                 | Mukoko's AI system prompt must include `promptGuidance` from these guardrails. Read at startup, cache 5 min.                                                                                                   |

### Conclusions

- **No data migration.** The new platform was built fresh; nothing to migrate.
- **Cities are missing.** `places.places` has 1567 docs but they're commerce/hospitality places, not the city-level slugs mukoko uses for routing. We need a seed script.
- **StationKit is live (1 station).** The integration loop must be wired up before Phase 1, otherwise we can't validate the priority chain (Station → Tomorrow.io → Open-Meteo).
- **Provider configs are partial.** Tomorrow.io, Open-Meteo, WorkOS configured for ZW. MapTiler and Anthropic missing. Need to register them (or use platform-managed secrets).
- **Guardrails are platform-wide.** Mukoko's existing AI prompts must respect the 6 core categories.

---

## Location resolution (Phase 0F/0G — placesGeo canonical)

`weather.locations` is **dropped**. As of Phase 0G every reader went through `places.placesGeo`: the
TypeScript resolver in `src/lib/places.ts` and (until it was deleted in #333) the
Python `_places_resolver.py`. Now the Rust places Worker and `src/lib/places.ts`
are the only resolvers. The legacy `weather.countries` and `weather.provinces` collections
are also dropped — `placesGeo.geoType=country/province` is the canonical source.

Mukoko-weather reads every location through `places.placesGeo` (admin
geography) + `places.places` (POIs from OSM/Fundi) via the helpers in
`src/lib/places.ts` (TypeScript) and the places Worker, and
writes none (see "Creating a place" below). The Rust places Worker reads no
database for places at all (`GET /v1/locations|search|geo`: compiled-in seeds, spots,
the Nyuchi API and geocoders).

### Clean URL slug → placesGeo entry

Mukoko URLs use clean slugs (`/harare`, `/victoria-falls`) — NOT the hash-suffixed
platform slugs (`/harare-35c223`). The resolver in `src/lib/places.ts`
(`resolveLocationSlug`) maps clean → platform via three strategies (first hit wins):

1. **Stamped lookup**: `placesGeo.sourceProvenance.mukokoSlug = "harare"` (exact match)
2. **Name lookup via static seed**: clean slug `→ LOCATIONS[slug].name → placesGeo` by
   normalised name (case-insensitive, diacritic-stripped), preferring
   `geoType: city > town > village`
3. **Name lookup via slug inference**: `"nairobi-ke" → "Nairobi"` (strips trailing
   2-letter country code, title-cases) → same name lookup

The adapter (`adaptPlacesGeoToLocationDoc`) reshapes the platform doc to the legacy
`LocationDoc` consumers in `src/app/[location]/*` expect (`lat`, `lon`, `name`,
`country`, `province`, `elevation`, `slug`, `_id`). Fields placesGeo doesn't carry
(tags, elevation, provinceSlug) fall back to `sourceProvenance.mukoko*` first, then
to the static `LOCATIONS` seed entry, then to `["city"]` / `0` defaults.

### Creating a place (no longer done by the weather backend)

The weather backend does not write `places.placesGeo`, `places.places` or
`places.seedRequests` any more (#333). The Python `POST /api/py/locations/add` and
`GET /api/py/geo?autoCreate=true` (reverse-geocode, 1 km duplicate gate, OSM-ref
join, `upsert_placesgeo_city`, Overpass naming, Fundi seed queue, AI season
enrichment, the place-knowledge build hook) were deleted with `api/py`. A
`mukoko_user` placesGeo document is now only one that an earlier version wrote.

What a visitor gets instead, with no write from this repo:

- `GET https://weather-api.mukoko.com/v1/geo?lat=&lon=&autoCreate=true` (the
  places Worker) names the exact place with one cached, budgeted Nominatim
  lookup and answers its `{name}--{geohash}` spot slug. The spot renders from
  its slug alone (`src/lib/smart-slug.ts`), so no record has to exist first.
- The place they open makes Kweli grow there: the Workers ask the Servers API's
  live place search for it, and Fundi imports the surroundings when Kweli lacks
  it (`workers/README.md`, "Opened places grow Kweli").
- A place that should become a canonical, shareable record is contributed
  through the Nyuchi API: `POST https://api.nyuchi.com/v1/places`
  (`gateway/routers/places.py` `create_place` in `nyuchi/nyuchi-api`; a signed-in
  person's token; the place starts `pending` and is listed after a reviewer
  approves it). The weather app does not call it yet.

The seed-request queue (`places.seedRequests`, Fundi) was disabled in Phase 0F and
is gone with the module; nothing reads or writes it from this repo.

---

### Phase 0 work list (locked plan)

1. **Multi-database accessors** — `weatherDb()`, `placesDb()`, `identityDb()`, `shamwariDb()`, `deviceDb()`, `integrationsDb()` in `src/lib/mongo.ts` (the Python `_db.py` equivalents are deleted, #333).
2. **Seed `places.places`** with the 250+ African cities/towns we have locally (using `placesGeo` for ISO codes + admin hierarchy).
3. **Add the StationKit overlay** to the weather route — done on the forecast Worker (`workers/forecast/src/stations.rs`, D1 `observations`, latest validated within 50 km and 60 min).
4. **Update weather priority chain**: StationKit → Open-Meteo blend (Tomorrow.io enriches only) → seasonal estimate — done on the Worker (`GET /v1/weather`).
5. **Read provider configs** from `integrations.providerConfigurations` instead of `api_keys` collection.
6. **Add MapTiler + Anthropic provider configs** to `integrations.providerConfigurations` (and `integrations.providers` if not registered).
7. **Adopt new schema** for all writes: `_schemaVersion: "v3.1"`, `bundu: {countryCode, provinceSlug}`, `createdAt`, `updatedAt`.
8. **Replace `weather_reports` → `weather.communityReports`** with new camelCase schema, `reporterPersonId` linking to identity.
9. **Inject guardrails** into Shamwari system prompt from `shamwari.guardrails` query.
10. **Update CLAUDE.md** with new platform-shared architecture.
