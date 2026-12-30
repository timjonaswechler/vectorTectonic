//! Measure a starting profile without using the renderer, seed internals or face IDs.
use std::collections::BTreeSet;
use tectonic_core::initial_world::{Crust, InitialWorld, RADIUS_M};

fn main() {
    println!(
        "seed,crust_percent,outline_edges,rim_materials,cores,cores_on_rim,known_plates,unresolved_portions,fronts,normalized_arc_lengths"
    );
    // Evenly spaced seeds across the full range plus the viewer check at 64.
    for seed in (0..=255).map(|i| i * 257).chain([64]) {
        let world = InitialWorld::create(seed).unwrap_or_else(|e| panic!("seed {seed}: {e:?}"));
        let saved = world.snapshot().unwrap();
        let copy = InitialWorld::resume(&saved).unwrap();
        assert_eq!(copy.materials(), world.materials());
        assert_eq!(copy.zones(), world.zones());
        assert_eq!(copy.slabs(), world.slabs());
        let g = world.geometry();
        let mut rim = BTreeSet::new();
        let mut cores = BTreeSet::new();
        let mut exposed = BTreeSet::new();
        let mut carriers = BTreeSet::new();
        let mut unresolved = 0;
        let mut area = 0.0;
        let mut lengths = Vec::new();
        for m in world.materials() {
            match m.carrier.known() {
                Some(plate) => {
                    carriers.insert(plate);
                }
                None => unresolved += 1,
            }
            if m.crust != Crust::Continental {
                continue;
            }
            area += m.area_m2;
            cores.extend(m.core);
            for side in g.face(m.face).unwrap().loops.iter().flatten() {
                if g.incidence(side.edge)
                    .unwrap()
                    .iter()
                    .any(|bank| world.material(bank.face).unwrap().crust == Crust::Oceanic)
                {
                    rim.insert(m.id.0);
                    exposed.extend(m.core);
                    let edge = g.edge(side.edge).unwrap();
                    let mut a = g.vertex(edge.start).unwrap().direction;
                    let mut length = 0.0;
                    for b in edge
                        .via
                        .iter()
                        .copied()
                        .chain([g.vertex(edge.end).unwrap().direction])
                    {
                        let chord = a
                            .xyz()
                            .into_iter()
                            .zip(b.xyz())
                            .map(|(x, y)| (x - y).powi(2))
                            .sum::<f64>()
                            .sqrt();
                        length += 2.0 * (0.5 * chord).clamp(0.0, 1.0).asin();
                        a = b;
                    }
                    lengths.push(length);
                }
            }
        }
        let fraction = area / (4.0 * std::f64::consts::PI * RADIUS_M.powi(2));
        lengths.sort_by(f64::total_cmp);
        let perimeter: f64 = lengths.iter().sum();
        assert!(perimeter > 0.0);
        let signature = lengths
            .iter()
            .map(|l| format!("{:.6}", l / perimeter))
            .collect::<Vec<_>>()
            .join(" ");
        println!(
            "{seed},{:.4},{},{},{},{},{},{},{},{signature}",
            100.0 * fraction,
            lengths.len(),
            rim.len(),
            cores.len(),
            exposed.len(),
            carriers.len(),
            unresolved,
            world.zones().len()
        );
    }
}
