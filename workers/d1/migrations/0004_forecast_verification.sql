-- Forecast verification (mukoko-dev/mukoko-weather#634), written by
-- mukoko-weather-jobs. Times are epoch ms.
--
-- One row per verification airport, per 00Z/12Z slot, per lead (6, 24 or 48
-- hours): the forecast we served, and the METAR that later happened. The row
-- is inserted with the forecast half filled in and the `o_*` half empty, and
-- the observation half is filled in once the valid time is an hour old. A
-- forecast no METAR ever answered keeps `o_at` empty, so the share of
-- forecasts that could be checked is itself countable.
--
-- The method and its limits are written once, in
-- workers/crates/weather-core/src/verification.rs.
--
-- Nothing here identifies a person: the airports are a fixed public list, and
-- the rows are forecasts and observations. Kept indefinitely (about 108 rows
-- a day); it is the dataset the scoreboard is published from.
CREATE TABLE IF NOT EXISTS forecast_verification (
  icao TEXT NOT NULL,                -- the airport, e.g. FVRG
  issued_at INTEGER NOT NULL,        -- the 00Z or 12Z slot the forecast belongs to
  lead_h INTEGER NOT NULL,           -- 6, 24 or 48
  valid_at INTEGER NOT NULL,         -- issued_at + lead_h hours
  provider TEXT NOT NULL,            -- X-Weather-Provider of the forecast served
  f_temp REAL,                       -- forecast: °C
  f_humidity REAL,                   -- %
  f_wind_kmh REAL,                   -- km/h, 10 m
  f_cloud_pct REAL,                  -- %
  f_rain_prob REAL,                  -- %, chance of 0.1 mm or more in the hour before valid_at
  f_precip_mm REAL,                  -- mm in the hour before valid_at
  o_at INTEGER,                      -- the METAR paired with it; empty until paired
  o_temp REAL,                       -- observed: °C (whole degrees, as a METAR reports)
  o_humidity REAL,                   -- % from temperature and dew point
  o_wind_kmh REAL,                   -- km/h from whole knots
  o_cloud_pct REAL,                  -- %, greatest layer reported
  o_rain INTEGER,                    -- 1 or 0 from the METARs in the hour before; empty when none
  o_raw TEXT,                        -- the METAR text, so a row can be checked by hand
  PRIMARY KEY (icao, issued_at, lead_h)
) WITHOUT ROWID;

-- The pairing job reads an airport's unpaired rows.
CREATE INDEX IF NOT EXISTS forecast_verification_unpaired
  ON forecast_verification (icao, valid_at) WHERE o_at IS NULL;

-- The scoreboard reads a window of valid times.
CREATE INDEX IF NOT EXISTS forecast_verification_by_valid
  ON forecast_verification (valid_at);
