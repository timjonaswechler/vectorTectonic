//! Replay frozen v8 snapshots named by decimal seed and compare complete S0 records.
use std::{env, fs, path::PathBuf};
use tectonic_core::{
    geometry::FaceId,
    initial_world::{DATE, InitialWorld, Knowledge, PROFILE},
};

fn payload(bytes: &[u8]) -> serde_json::Value {
    serde_json::from_slice(bytes.splitn(2, |&b| b == b'\n').nth(1).unwrap()).unwrap()
}

fn main() {
    let dir = PathBuf::from(env::args_os().nth(1).expect("v8 snapshot directory"));
    println!("seed,portions,fronts,marker0,marker1,craton,matrix");
    for seed in (0..=255).map(|i| i * 257).chain([64]) {
        let old = fs::read(dir.join(seed.to_string())).unwrap();
        let v8 = InitialWorld::resume(&old).unwrap();
        assert_eq!(v8.profile(), "model-c-vector-v8");
        assert_eq!(v8.snapshot().unwrap(), old);
        let w = InitialWorld::create(seed).unwrap();
        assert_eq!(w.profile(), PROFILE);
        assert_eq!(w.identity().history.0, v8.identity().history.0 + 65536);
        let bytes = w.snapshot().unwrap();
        let mut records = payload(&bytes);
        records
            .as_object_mut()
            .unwrap()
            .remove("properties")
            .unwrap();
        records["identity"]["history"] = v8.identity().history.0.into();
        assert_eq!(records, payload(&old));
        let copy = InitialWorld::resume(&bytes).unwrap();
        assert_eq!(copy.snapshot().unwrap(), bytes);
        assert_eq!(w.thermal_field(), v8.thermal_field());
        assert_eq!(w.zones(), v8.zones());
        assert_eq!(w.slabs(), v8.slabs());
        assert_eq!(w.materials(), v8.materials());
        for m in w.materials() {
            let at = w.geometry().face(m.face).unwrap().witness;
            let prior = v8.weakness(m.id, at);
            assert!(matches!(prior.inputs.composition, Knowledge::Unknown(_)));
            assert_eq!(prior.relative, None);
            let current = w.weakness(m.id, at);
            assert_eq!(current.inputs.portion, m.id);
            assert!(matches!(current.inputs.composition, Knowledge::Assumed(_)));
            assert!(matches!(current.inputs.inheritance, Knowledge::Assumed(_)));
            assert_eq!(copy.weakness(m.id, at), current);
            assert!((0. ..=1.).contains(&current.relative.unwrap()));
        }
        let markers = w.marker_groups()[&FaceId(1000)].markers;
        let edge = w.geometry().face(FaceId(1003)).unwrap().loops[0][0].edge;
        let contact = w.geometry().minor_arc_point(edge, 0.5).unwrap();
        let points = [markers[0].direction, markers[1].direction, contact];
        let readings = points.map(|p| w.locate(DATE, p, 0.).unwrap());
        for (at, r) in points.into_iter().zip(&readings).rev() {
            assert_eq!(&copy.locate(DATE, at, 0.).unwrap(), r);
            let mut legacy = v8.locate(DATE, at, 0.).unwrap();
            legacy.identity = w.identity();
            for (s, new) in legacy.sectors.iter_mut().zip(&r.sectors) {
                assert_eq!(s.weakness.relative, None);
                s.weakness = new.weakness;
            }
            assert_eq!(legacy, *r);
        }
        let [a, b] = [0, 1].map(|i| {
            let side = &readings[i].sectors[0];
            assert_eq!(side.material.face, FaceId(1000));
            let x = side.weakness.relative.unwrap();
            assert!((x - (0.55 + points[i].xyz()[1] / 4.)).abs() < 1e-12);
            x
        });
        assert!((a - b).abs() > 1e-12);
        if seed == 0 {
            assert!(a > b);
        }
        let sectors = &readings[2].sectors;
        assert_eq!(sectors.len(), 2);
        let [core, matrix] = [true, false].map(|core| {
            sectors
                .iter()
                .find(|s| s.material.core.is_some() == core)
                .unwrap()
                .weakness
                .relative
                .unwrap()
        });
        assert!((core - 0.3).abs() < 1e-12);
        assert!((matrix - (0.55 + contact.xyz()[1] / 4.)).abs() < 1e-12 && matrix > core);
        println!(
            "{seed},{},{},{a},{b},{core},{matrix}",
            w.materials().len(),
            w.zones().len()
        );
    }
}
