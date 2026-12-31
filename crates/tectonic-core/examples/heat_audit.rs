//! Compare complete v7 snapshots named by decimal seed with new starts.
use std::f64::consts::PI;
use std::{collections::BTreeSet, env, fs, path::PathBuf};
use tectonic_core::{
    geometry::{Direction, FaceId},
    initial_world::{DATE, InitialWorld, PROFILE},
};

fn records(bytes: &[u8]) -> serde_json::Value {
    let mut r: serde_json::Value =
        serde_json::from_slice(bytes.splitn(2, |&b| b == b'\n').nth(1).unwrap()).unwrap();
    let map = r.as_object_mut().unwrap();
    map.remove("anomalies").unwrap();
    map.remove("thermal");
    map.remove("properties");
    map["identity"]
        .as_object_mut()
        .unwrap()
        .remove("history")
        .unwrap();
    r
}
fn point(lon: i32, lat: i32) -> Direction {
    let (s, c) = f64::from(lon).to_radians().sin_cos();
    let (z, r) = f64::from(lat).to_radians().sin_cos();
    Direction::from_xyz([r * c, r * s, z]).unwrap()
}
fn main() {
    let dir = PathBuf::from(env::args_os().nth(1).expect("v7 snapshot directory"));
    let mut signatures = BTreeSet::new();
    println!("seed,min,max,equator_min,equator_max,marker0,marker1,bank_delta");
    for seed in (0..=255).map(|i| i * 257).chain([64]) {
        let old = fs::read(dir.join(seed.to_string())).unwrap();
        let v7 = InitialWorld::resume(&old).unwrap();
        assert_eq!(v7.profile(), "model-c-vector-v7");
        assert_eq!(v7.snapshot().unwrap(), old);
        assert!(v7.thermal_field().is_none());
        let w = InitialWorld::create(seed).unwrap();
        assert_eq!(w.profile(), PROFILE);
        assert_eq!(w.identity().history.0, v7.identity().history.0 + 2 * 65536);
        assert_eq!(w.zones(), v7.zones());
        assert_eq!(w.slabs(), v7.slabs());
        assert_eq!(w.materials(), v7.materials());
        let bytes = w.snapshot().unwrap();
        assert_eq!(records(&bytes), records(&old));
        let copy = InitialWorld::resume(&bytes).unwrap();
        assert_eq!(copy.snapshot().unwrap(), bytes);
        let field = w.thermal_field().unwrap();
        assert_eq!(field.date(), DATE);
        assert_eq!(
            field,
            InitialWorld::create(seed).unwrap().thermal_field().unwrap()
        );
        assert!(w.anomalies().is_empty());
        assert_eq!(v7.anomalies().len(), 2);
        for (i, a) in v7.anomalies().iter().enumerate() {
            assert_eq!(a.footprint, FaceId(1001 + i as u64));
            assert_eq!(a.excess_k, 20.);
            for m in v7.marker_groups()[&a.footprint].markers {
                let r = v7.locate(DATE, m.direction, 0.).unwrap();
                assert_eq!(r.relative_heat, None);
                assert_eq!(r.sectors[0].excess_k, Some(20.));
                assert_eq!(r.sectors[0].anomaly, Some(*a));
            }
        }
        let query = |at| {
            let r = w.locate(DATE, at, 0.).unwrap();
            assert!(
                r.sectors
                    .iter()
                    .all(|s| s.excess_k.is_none() && s.anomaly.is_none())
            );
            assert_eq!(r.relative_heat, Some(field.sample(at)));
            assert_eq!(r, copy.locate(DATE, at, 0.).unwrap());
            r.relative_heat.unwrap()
        };
        let markers = w.marker_groups()[&FaceId(1001)].markers;
        let [a, b] = [0, 1].map(|i| query(markers[i].direction));
        assert!((a - b).abs() > 1e-12);
        let segment = w.zones()[0].segments[0];
        let mid = segment.direction(w.geometry(), 0.5).unwrap();
        let center = query(mid);
        let [l, r] = [-1., 1.].map(|sign| {
            let p = Direction::from_xyz(std::array::from_fn(|i| {
                mid.xyz()[i] + sign * 1e-6 * segment.lower_to_upper.xyz()[i]
            }))
            .unwrap();
            let bank = w.locate(DATE, p, 0.).unwrap();
            assert_eq!(
                bank.sectors[0].material.id,
                if sign > 0. {
                    segment.upper()
                } else {
                    segment.lower()
                }
            );
            let x = query(p);
            assert!((x - center).abs() <= PI * 1e-6 + 1e-12);
            x
        });
        assert_ne!(l, r);
        let mut min = 1_f64;
        let mut max = -1_f64;
        let mut equator = (min, max);
        for lat in [-90, -45, 0, 45, 90] {
            let samples: Vec<_> = (-180..=180)
                .map(|lon| field.sample(point(lon, lat)))
                .collect();
            for (i, &x) in samples.iter().enumerate().rev() {
                let lon = i as i32 - 180;
                assert_eq!(x, copy.thermal_field().unwrap().sample(point(lon, lat)));
                assert!(x.abs() <= 1.);
                if lat == 0 {
                    equator = (equator.0.min(x), equator.1.max(x));
                }
                if lat.abs() == 90 || lon == 180 {
                    assert!((x - samples[0]).abs() <= 1e-12);
                }
                min = min.min(x);
                max = max.max(x);
            }
            assert!(
                samples
                    .windows(2)
                    .all(|p| (p[1] - p[0]).abs() <= PI * 1_f64.to_radians() + 1e-12)
            );
        }
        assert!(min < 0. && max > 0.);
        if seed == 0 {
            assert!(equator.0 < 0. && equator.1 > 0.);
        }
        assert!(signatures.insert((min.to_bits(), max.to_bits())));
        println!(
            "{seed},{min},{max},{},{},{a},{b},{}",
            equator.0,
            equator.1,
            r - l
        );
    }
}
