//! Optional argument: directory of original v3 snapshots named by decimal seed.
use std::{env, fs, path::PathBuf};
use tectonic_core::{
    geometry::Direction,
    initial_world::{DATE, InitialWorld, LowerBank, P},
};

fn angle(a: Direction, b: Direction) -> f64 {
    2. * (a
        .xyz()
        .into_iter()
        .zip(b.xyz())
        .map(|(x, y)| (x - y).powi(2))
        .sum::<f64>()
        .sqrt()
        / 2.)
        .asin()
}
fn unchanged(bytes: &[u8]) -> serde_json::Value {
    let mut record: serde_json::Value =
        serde_json::from_slice(bytes.splitn(2, |&c| c == b'\n').nth(1).unwrap()).unwrap();
    for field in ["identity", "zones", "slabs"] {
        record.as_object_mut().unwrap().remove(field).unwrap();
    }
    record.as_object_mut().unwrap().remove("properties");
    if record.get("thermal").is_some() {
        assert_eq!(record["anomalies"], serde_json::json!([]));
        record.as_object_mut().unwrap().remove("thermal");
    } else {
        for (i, face) in [1001, 1002].into_iter().enumerate() {
            assert_eq!(record["anomalies"][i]["footprint"], face);
            assert_eq!(record["anomalies"][i]["excess_k"], 20.);
        }
    }
    record.as_object_mut().unwrap().remove("anomalies").unwrap();
    record
}
fn inspect(world: &InitialWorld) {
    let g = world.geometry();
    let raised = world.compare_water_level(120.).unwrap();
    for z in world.zones() {
        let mut length = 0.;
        let mut edges = Vec::new();
        let probes = z.probe_directions(g).unwrap();
        let first = z.segments[0];
        for &s in &z.segments {
            let [a, m, b] = [0., 0.5, 1.].map(|f| s.direction(g, f).unwrap());
            length += angle(a, b);
            edges.push(s.traversal.edge.0.to_string());
            for p in [a, m, b] {
                let q = world.locate(DATE, p, 0.).unwrap();
                assert_eq!(q.fronts.len(), 1);
                let c = q.fronts[0];
                assert_eq!(
                    (c.zone, c.upper_plate, c.lower_bank, Some(c.slab)),
                    (z.id, P, LowerBank::Local { zone: z.id }, z.slab)
                );
                assert_eq!(
                    (c.segment.upper(), c.segment.lower()),
                    (first.upper(), first.lower())
                );
                assert_eq!(raised.locate(DATE, p, 0.).unwrap().fronts, q.fronts);
            }
            for (sign, id) in [(1., s.upper()), (-1., s.lower())] {
                let p = Direction::from_xyz(std::array::from_fn(|i| {
                    m.xyz()[i] + sign * 1e-6 * s.lower_to_upper.xyz()[i]
                }))
                .unwrap();
                let q = world.locate(DATE, p, 0.).unwrap();
                assert!(q.fronts.is_empty());
                assert_eq!(q.sectors.len(), 1);
                assert_eq!(q.sectors[0].material.id, id);
                assert_eq!(q.sectors[0].material.carrier.known(), None);
            }
        }
        for (p, marked) in probes.into_iter().zip([false, true, true, true, false]) {
            assert_eq!(
                world.locate(DATE, p, 0.).unwrap().fronts.len(),
                usize::from(marked)
            );
        }
        println!(
            "{},{},{:?},{},{},{},{},{},{}",
            world.report().seed,
            world.profile(),
            z.id,
            first.interval[0],
            z.segments.last().unwrap().interval[1],
            length,
            edges.join(" "),
            first.upper().0,
            first.lower().0
        );
    }
}
fn main() {
    let baseline = env::args_os().nth(1).map(PathBuf::from);
    println!("seed,profile,zone,start_fraction,end_fraction,radians,edges,upper,lower");
    for seed in (0..=255).map(|i| i * 257).chain([64]) {
        let world = InitialWorld::create(seed).unwrap();
        let bytes = world.snapshot().unwrap();
        if let Some(dir) = &baseline {
            let old = fs::read(dir.join(seed.to_string())).unwrap();
            let legacy = InitialWorld::resume(&old).unwrap();
            assert_eq!(legacy.profile(), "model-c-vector-v3");
            assert_eq!(old, legacy.snapshot().unwrap());
            assert_eq!(unchanged(&old), unchanged(&bytes));
            inspect(&legacy);
        }
        let copy = InitialWorld::resume(&bytes).unwrap();
        assert_eq!(copy.zones(), world.zones());
        inspect(&copy);
    }
}
