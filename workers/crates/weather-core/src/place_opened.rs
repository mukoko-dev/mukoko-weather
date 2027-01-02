//! A place somebody opened, as Kweli is told of it, so the shared place map
//! grows where people use the app (mukoko-dev/mukoko-weather#663).
//!
//! It is the Servers API's own live search (`GET /v1/places/search`), with the
//! area it needs: when Kweli holds nothing of that name there, Fundi imports
//! the surroundings from OpenStreetMap. Fundi decides what is saved and when:
//! one record per OpenStreetMap feature, of the kind the map says it is.
//!
//! Only the name and a point rounded to about 1 km are sent: nothing says who
//! looked, or where exactly they were.

use crate::geo::valid_coordinates;
use crate::resolve::snap;

pub const SEARCH_PATH: &str = "/v1/places/search";
/// Once told, a cell is left alone this long.
pub const TOLD_TTL_SECONDS: u64 = 7 * 86_400;
/// After a failure it waits this long, so that an outage is not asked again on
/// every view.
pub const FAILED_TTL_SECONDS: u64 = 600;
/// The search takes names of this length.
const NAME_CHARS: std::ops::RangeInclusive<usize> = 2..=120;

/// An opened place, with its point already rounded.
#[derive(Debug, Clone, PartialEq)]
pub struct Opened {
    name: String,
    lat: f64,
    lon: f64,
}

impl Opened {
    /// `None` for a place without a usable name or point.
    pub fn new(name: &str, lat: f64, lon: f64) -> Option<Opened> {
        let name = name.split_whitespace().collect::<Vec<_>>().join(" ");
        (NAME_CHARS.contains(&name.chars().count()) && valid_coordinates(lat, lon)).then(|| {
            Opened {
                name,
                lat: snap(lat),
                lon: snap(lon),
            }
        })
    }

    /// The KV marker of its cell.
    pub fn key(&self) -> String {
        format!("opened:v1:{:.2}_{:.2}", self.lat, self.lon)
    }

    /// The search's parameters. One Kweli place of the name is all it asks for.
    pub fn query(&self) -> [(&'static str, String); 6] {
        [
            ("q", self.name.clone()),
            ("lat", format!("{:.2}", self.lat)),
            ("lng", format!("{:.2}", self.lon)),
            ("radius_km", "2".into()),
            ("limit", "1".into()),
            ("surface", "weather-place".into()),
        ]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_name_and_a_rounded_point_leave() {
        let o = Opened::new("  Gardens by\tthe Bay ", 1.281_568, 103.863_613).unwrap();
        assert_eq!(o.key(), "opened:v1:1.28_103.86");
        assert_eq!(
            o.query().map(|(k, v)| format!("{k}={v}")).join("&"),
            "q=Gardens by the Bay&lat=1.28&lng=103.86&radius_km=2&limit=1&surface=weather-place"
        );
        // A neighbour in the same cell is the same key.
        let near = Opened::new("Flower Dome", 1.2843, 103.8646).unwrap();
        assert_eq!(near.key(), o.key());
    }

    #[test]
    fn a_place_without_a_name_or_a_point_is_not_told() {
        assert_eq!(Opened::new(" ", 1.3, 103.8), None);
        assert_eq!(Opened::new("X", 1.3, 103.8), None);
        assert_eq!(Opened::new(&"x".repeat(121), 1.3, 103.8), None);
        assert_eq!(Opened::new("Nowhere", 91.0, 103.8), None);
        assert_eq!(Opened::new("Nowhere", f64::NAN, 103.8), None);
        assert!(Opened::new("東京", 35.68, 139.69).is_some());
    }

    #[test]
    fn zero_has_one_spelling() {
        let o = Opened::new("Null Island", -0.001, -0.002).unwrap();
        assert_eq!(o.key(), "opened:v1:0.00_0.00");
    }
}
