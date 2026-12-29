use std::collections::BTreeSet;

use tectonic_core::geometry::{Date, Direction, Location};
use tectonic_core::initial_world::{
    CoreId, Crust, FaceKey, InitialWorld, Knowledge, Origin, P, UnknownReason,
};

const T0: Date = Date {
    elapsed_years: 0,
    revision: 0,
};
const RADIUS: f64 = 6_000_000.0;
const POSITION_M: f64 = 0.0005;
const HEIGHT_M: f64 = 0.000001;

fn f(i: i8, j: i8) -> FaceKey {
    FaceKey::plus_x(i, j)
}

fn ray(point: [f64; 3]) -> Direction {
    Direction::from_xyz(point).unwrap()
}

fn height(actual: f64, expected: f64) {
    assert!(
        (actual - expected).abs() <= HEIGHT_M,
        "{actual} != {expected}"
    );
}

fn at(actual: Direction, expected: Direction) {
    let chord2: f64 = actual
        .xyz()
        .into_iter()
        .zip(expected.xyz())
        .map(|(a, b)| (a - b).powi(2))
        .sum();
    let arc_m = 2.0 * (chord2.sqrt() / 2.0).asin() * RADIUS;
    assert!(arc_m <= POSITION_M, "displacement {arc_m} m");
}

#[test]
fn a_replays_the_inventory_and_both_probes() {
    let world = InitialWorld::create(0).unwrap();
    let repeat = InitialWorld::create(0).unwrap();
    let q = ray([24.0, 2.0, 1.0]);
    let fixed = world.locate(T0, q, 0.0).unwrap();
    let tracked = world.follow(T0, world.tracked_marker()).unwrap();
    let tracked_first = repeat.follow(T0, repeat.tracked_marker()).unwrap();
    let fixed_second = repeat.locate(T0, q, 0.0).unwrap();

    assert_eq!(fixed, fixed_second);
    assert_eq!(tracked, tracked_first);
    assert_eq!(world.materials(), repeat.materials());
    assert_eq!(world.marker_groups(), repeat.marker_groups());
    assert_eq!(world.geometry().date(), T0);
    assert_eq!(world.geometry().radius_m(), RADIUS);
    assert_eq!(world.geometry().counts(), (866, 1728, 864));
    assert_eq!(world.materials().len(), 864);
    assert_eq!(world.report().little_endian(), [0, 0]);
    assert!(world.events().is_empty());
    assert_eq!(fixed.date, T0);
    assert_eq!(fixed.location, Location::Face(f(0, 0).face_id().unwrap()));
    assert_eq!(fixed.location, tracked.reading.location);
    at(world.fixed_direction(), q);
    at(tracked.marker.direction, q);
    height(tracked.marker.ground_m, 240.0);

    let [sample] = fixed.sectors.as_slice() else {
        panic!("q₀ must have one occupant")
    };
    assert_eq!(tracked.reading.sectors, fixed.sectors);
    height(sample.ground_m, 240.0);
    assert_eq!(sample.material.id, f(0, 0).material_id().unwrap());
    assert_eq!(sample.material.carrier, P);
    assert_eq!(sample.material.crust, Crust::Continental);
    assert_eq!(sample.material.core, None);
    assert!(!sample.material.potential_weakness);
    assert_eq!(sample.material.origin, Origin::InitialInventory);
    assert_eq!(
        sample.material.formation_year,
        Knowledge::Unknown(UnknownReason::OmittedPrehistory)
    );
    assert_eq!(
        sample.material.prior_strain,
        Knowledge::Unknown(UnknownReason::OmittedPrehistory)
    );
    assert_eq!(
        sample.material.strength_pa,
        Knowledge::Unknown(UnknownReason::UnspecifiedByProfile)
    );
    assert_eq!(sample.material.stored_stress_pa, Knowledge::Assumed(0.0));
    assert_eq!(sample.material.predecessor, None);
    assert_eq!(sample.material.surface_share, 1.0);
    assert_eq!(sample.material.surface_exit, None);
    assert!(sample.material.cover.is_empty());
    assert_eq!(sample.last_event, None);
    assert_eq!(
        sample.edge_neighbors,
        [f(-1, 0), f(1, 0), f(0, -1), f(0, 1)]
            .map(|key| key.face_id().unwrap())
            .into_iter()
            .collect()
    );
    for (core, i) in [(CoreId::West, -3), (CoreId::East, 2)] {
        let members: BTreeSet<_> = world
            .materials()
            .iter()
            .filter(|material| material.core == Some(core))
            .map(|material| material.chart)
            .collect();
        assert_eq!(members, BTreeSet::from([f(i, -1), f(i, 0)]));
    }
    let groups = world.marker_groups();
    assert_eq!(groups.len(), 12);
    let mut ids = BTreeSet::new();
    for i in -3..=2 {
        for j in -1..=0 {
            let group = &groups[&f(i, j)];
            assert_eq!(group.across, (i < 2).then(|| f(i + 1, j)));
            assert_eq!(group.along, (j < 0).then(|| f(i, j + 1)));
            assert!(group.distances_m.iter().all(|&d| d > 0.0));
            for (marker, [u, v]) in
                group
                    .markers
                    .iter()
                    .zip([[0.5, 0.25], [0.75, 0.25], [0.5, 0.75]])
            {
                assert!(ids.insert((marker.id.portion.0, marker.id.ordinal)));
                assert_eq!(marker.id.portion, f(i, j).material_id().unwrap());
                assert_eq!(marker.offsets, [u, v]);
                at(
                    marker.direction,
                    ray([6.0, f64::from(i) + u, f64::from(j) + v]),
                );
                height(marker.ground_m, 240.0);
            }
        }
    }
    assert_eq!(ids.len(), 36);
}

fn rotated(seed: i64, [x, y, z]: [f64; 3]) -> Direction {
    ray(match seed {
        0 => [x, y, z],
        1 => [z, y, -x],
        2 => [-x, y, -z],
        _ => panic!("test rotation has no reference answer"),
    })
}

#[test]
fn b_joins_oriented_edges_cyclic_sectors_and_existing_fronts_after_rotation() {
    use tectonic_core::geometry::EdgeUse;
    use tectonic_core::initial_world::{AnomalyId, E, Side, SlabId, UpperSide, W, ZoneId};

    let base = InitialWorld::create(0).unwrap();
    for seed in [0, 1, 2] {
        let world = InitialWorld::create(seed).unwrap();
        assert_eq!(world.materials(), base.materials());
        assert_eq!(
            world
                .anomalies()
                .map(|anomaly| (anomaly.id, anomaly.footprint, anomaly.excess_k)),
            [
                (AnomalyId::West, f(-3, -1), 20.0),
                (AnomalyId::East, f(1, -1), 20.0)
            ]
        );
        let locate = |point| world.locate(T0, rotated(seed, point), 0.0).unwrap();
        let q = locate([24.0, 2.0, 1.0]);
        assert_eq!(q.location, Location::Face(f(0, 0).face_id().unwrap()));
        assert_eq!(q.sectors[0].excess_k, 0.0);
        at(world.fixed_direction(), rotated(seed, [24.0, 2.0, 1.0]));
        at(
            world
                .follow(T0, world.tracked_marker())
                .unwrap()
                .marker
                .direction,
            q.direction,
        );
        height(q.sectors[0].ground_m, 240.0);

        let warm = f(1, -1).face_id().unwrap();
        assert!(!q.sectors[0].edge_neighbors.contains(&warm));
        assert!(q.sectors[0].vertex_only_neighbors.contains(&warm));

        let e = world.edge_id([6, 1, -1], [6, 1, 0]).unwrap();
        assert_eq!(Some(e), base.edge_id([6, 1, -1], [6, 1, 0]));
        let edge = locate([6.0, 1.0, -0.5]);
        assert_eq!(edge.location, Location::Edge(e));
        let forward = EdgeUse {
            edge: e,
            forward: true,
        };
        let [left, right] = edge.oriented_edge(forward).unwrap();
        assert_eq!((left.material.chart, left.excess_k), (f(0, -1), 0.0));
        assert_eq!((right.material.chart, right.excess_k), (f(1, -1), 20.0));
        assert_eq!(edge.oriented_edge(forward.twin()), Some([right, left]));
        assert!(edge.fronts.is_empty());

        let j = world.vertex_id([6, 1, 0]).unwrap();
        assert_eq!(Some(j), base.vertex_id([6, 1, 0]));
        let vertex = locate([6.0, 1.0, 0.0]);
        assert_eq!(vertex.location, Location::Vertex(j));
        let sectors: Vec<_> = vertex
            .sectors
            .iter()
            .map(|s| (s.material.chart, s.excess_k))
            .collect();
        let expected = [
            (f(0, -1), 0.0),
            (f(1, -1), 20.0),
            (f(1, 0), 0.0),
            (f(0, 0), 0.0),
        ];
        assert_eq!(sectors.len(), 4);
        assert!((0..4).any(|start| (0..4).all(|i| sectors[(start + i) % 4] == expected[i])));
        for sector in vertex.sectors {
            assert_eq!(sector.material.carrier, P);
            assert_eq!(sector.last_event, None);
            height(sector.ground_m, 240.0);
        }
        for (index, id, slab, lower, side, y, polarity) in [
            (
                0,
                ZoneId::West,
                SlabId::West,
                W,
                Side::MinusY,
                -6,
                UpperSide::Right,
            ),
            (
                1,
                ZoneId::East,
                SlabId::East,
                E,
                Side::PlusY,
                6,
                UpperSide::Left,
            ),
        ] {
            let zone = &world.zones()[index];
            assert_eq!(
                (zone.id, zone.upper_plate, zone.lower_plate),
                (id, P, lower)
            );
            assert_eq!(zone.slab, Some(slab));
            assert_eq!(
                (world.slabs()[index].id, world.slabs()[index].lower_plate),
                (slab, lower)
            );
            for (segment, z) in zone.segments.into_iter().zip(-2..1) {
                let probe = locate([6.0, f64::from(y), f64::from(z) + 0.5]);
                let edge_id = world.edge_id([6, y, z], [6, y, z + 1]).unwrap();
                assert_eq!(Some(edge_id), base.edge_id([6, y, z], [6, y, z + 1]));
                assert_eq!(probe.location, Location::Edge(edge_id));
                assert_eq!(probe.fronts, vec![(id, segment)]);
                assert_eq!(
                    segment.traversal,
                    EdgeUse {
                        edge: edge_id,
                        forward: true
                    }
                );
                assert_eq!(segment.upper_side, polarity);
                let lower_key = FaceKey { side, i: 5, j: z };
                let upper_key = f(if y < 0 { -6 } else { 5 }, z);
                assert_eq!(segment.lower(), lower_key.material_id().unwrap());
                assert_eq!(segment.upper(), upper_key.material_id().unwrap());
                let reverse = segment.reversed();
                assert_eq!((reverse.left, reverse.right), (segment.right, segment.left));
                assert_eq!(
                    (reverse.lower(), reverse.upper()),
                    (segment.lower(), segment.upper())
                );
                assert_eq!(reverse.lower_to_upper, segment.lower_to_upper);
                at(
                    segment.lower_to_upper,
                    rotated(seed, [1.0, -f64::from(y.signum()), 0.0]),
                );
                for sector in probe.sectors {
                    assert_eq!(sector.material.crust, Crust::Oceanic);
                    height(sector.ground_m, -3800.0);
                }
            }
        }
    }
}

#[test]
fn c_changes_only_one_weakness_and_can_repeat_a_world() {
    use tectonic_core::geometry::{EdgeId, VertexId};
    use tectonic_core::initial_world::SeedReport;

    let plain = InitialWorld::create(0).unwrap();
    let weak = InitialWorld::create(64).unwrap();
    let duplicate = InitialWorld::create(128).unwrap();
    assert_eq!(
        weak.report(),
        SeedReport {
            seed: 64,
            weak_face: Some(f(-1, 0)),
            ..plain.report()
        }
    );
    assert_eq!(
        duplicate.report(),
        SeedReport {
            seed: 128,
            ..plain.report()
        }
    );
    assert_eq!(duplicate.materials(), plain.materials());
    let differences: Vec<_> = plain
        .materials()
        .iter()
        .zip(weak.materials())
        .filter(|(a, b)| a != b)
        .collect();
    let [(before, after)] = differences.as_slice() else {
        panic!("changes: {differences:?}")
    };
    assert_eq!(before.chart, f(-1, 0));
    assert_eq!(
        **after,
        tectonic_core::initial_world::Material {
            potential_weakness: true,
            ..**before
        }
    );

    for world in [&weak, &duplicate] {
        assert_eq!(world.anomalies(), plain.anomalies());
        assert_eq!(world.zones(), plain.zones());
        assert_eq!(world.slabs(), plain.slabs());
        assert_eq!(world.marker_groups(), plain.marker_groups());
        assert_eq!(world.fixed_direction(), plain.fixed_direction());
        assert!(world.events().is_empty());
        assert_eq!(world.geometry().date(), T0);
        let (vertices, edges, faces) = plain.geometry().counts();
        assert_eq!(world.geometry().counts(), (vertices, edges, faces));
        for n in 0..vertices as u64 {
            let id = VertexId(n);
            assert_eq!(
                world.geometry().vertex(id).unwrap().direction,
                plain.geometry().vertex(id).unwrap().direction
            );
            assert_eq!(world.geometry().fan(id), plain.geometry().fan(id));
        }
        for n in 0..edges as u64 {
            let id = EdgeId(n);
            let edge = |w: &InitialWorld| {
                let edge = w.geometry().edge(id).unwrap();
                (edge.start, edge.end, edge.via.clone())
            };
            assert_eq!(edge(world), edge(&plain));
            assert_eq!(
                world.geometry().incidence(id),
                plain.geometry().incidence(id)
            );
        }
        for x in -6_i8..=6 {
            for y in -6_i8..=6 {
                for z in -6_i8..=6 {
                    assert_eq!(
                        world.vertex_height_m([x, y, z]),
                        plain.vertex_height_m([x, y, z])
                    );
                }
            }
        }
        let q = ray([6.0, -0.5, 0.25]);
        let observed = world.locate(T0, q, 0.0).unwrap();
        assert_eq!(
            observed.location,
            Location::Face(f(-1, 0).face_id().unwrap())
        );
        assert_eq!(
            observed.sectors[0].material.potential_weakness,
            world.report().seed == 64
        );
        height(observed.sectors[0].ground_m, 240.0);
    }
}

#[test]
fn d_floods_the_exterior_and_leaves_the_solid_surface_and_s0_unchanged() {
    use tectonic_core::initial_world::{SurfaceWater, WaterConnectivity, WaterError};

    let world = InitialWorld::create(0).unwrap();
    let expected = WaterConnectivity {
        dry_components: 1,
        exterior_sea: true,
        isolated_low_components: 0,
    };
    assert_eq!(world.water_connectivity(), expected);
    let at = |point| world.locate(T0, ray(point), 0.0).unwrap();
    let source = at([-6.0, 0.0, 0.0]);
    assert!(matches!(source.location, Location::Vertex(_)));
    assert_eq!(source.sectors.len(), 4);
    for sector in source.sectors {
        assert_eq!(sector.water, SurfaceWater::Sea { depth_m: 3800.0 });
    }
    for (point, key, crust, ground, depth) in [
        ([6.0, 4.5, 0.5], f(4, 0), Crust::Continental, -120.0, 120.0),
        ([6.0, 5.5, 0.5], f(5, 0), Crust::Oceanic, -1960.0, 1960.0),
    ] {
        let reading = at(point);
        assert_eq!(reading.location, Location::Face(key.face_id().unwrap()));
        assert_eq!(reading.water_level_m, 0.0);
        let [sample] = reading.sectors.as_slice() else {
            panic!("interpolation diagonal is one face")
        };
        assert_eq!(sample.material.crust, crust);
        assert_eq!(sample.material.carrier, P);
        height(sample.ground_m, ground);
        let SurfaceWater::Sea { depth_m } = sample.water else {
            panic!("expected sea")
        };
        height(depth_m, depth);
    }
    let probe = [6.0, 3.5, 0.5];
    let before = at(probe);
    let initial_q = world.follow(T0, world.tracked_marker()).unwrap();
    height(before.sectors[0].ground_m, 60.0);
    assert_eq!(before.sectors[0].water, SurfaceWater::Dry);
    let raised = world.compare_water_level(120.0).unwrap();
    assert_eq!(raised.connectivity(), expected);
    let after = raised.locate(T0, ray(probe), 0.0).unwrap();
    assert_eq!(after.water_level_m, 120.0);
    assert_eq!(before.location, after.location);
    let SurfaceWater::Sea { depth_m } = after.sectors[0].water else {
        panic!("expected sea")
    };
    height(depth_m, 60.0);
    let mut wet_sample = after.sectors[0].clone();
    wet_sample.water = SurfaceWater::Dry;
    assert_eq!(before.sectors[0], wet_sample);
    let ground_water_contact = at([6.0, 3.0 + 2.0 / 3.0, 0.5]);
    assert!(matches!(
        ground_water_contact.sectors[0].water,
        SurfaceWater::Contact(_) | SurfaceWater::Unresolved { .. }
    ));
    assert_eq!(
        world.compare_water_level(f64::NAN).err(),
        Some(WaterError::NonFiniteLevel)
    );
    assert_eq!(at(probe), before);
    assert_eq!(world.follow(T0, world.tracked_marker()).unwrap(), initial_q);
    assert!(world.events().is_empty());
}

#[test]
fn e_rejects_out_of_range_seeds_and_unavailable_reads_without_fallback() {
    use tectonic_core::initial_world::{CreationError, InvalidStart, MarkerId, PROFILE, ReadError};

    for seed in [i64::MIN, -1, 65_536, i64::MAX] {
        assert_eq!(
            InitialWorld::create(seed).err(),
            Some(CreationError {
                profile: PROFILE,
                date: T0,
                seed,
                reason: InvalidStart::SeedOutOfRange
            }),
        );
    }
    let world = InitialWorld::create(65_535).unwrap();
    let report = world.report();
    assert_eq!(report.little_endian(), [255, 255]);
    assert_eq!(report.quarter_turns, 3);
    assert_eq!(report.shoulder_y, [2, 2]);
    assert_eq!(report.core_extension, [true, true]);
    assert_eq!(report.weak_face, Some(f(0, 0)));
    assert_eq!(report.front_start_z, [-1, -1]);
    assert_eq!(report.warm_faces, [f(-1, 0), f(2, 0)]);
    assert_eq!((report.highland_m, report.deep_floor_m), (360, -4200));
    let fixed = world.locate(T0, ray([-1.0, 2.0, 24.0]), 0.0).unwrap();
    assert_eq!(fixed.location, Location::Face(f(0, 0).face_id().unwrap()));
    height(fixed.sectors[0].ground_m, 360.0);
    assert!(fixed.sectors[0].material.potential_weakness);
    assert!(world.events().is_empty());
    let future = Date {
        elapsed_years: 1,
        revision: 0,
    };
    let wrong_revision = Date {
        elapsed_years: 0,
        revision: 1,
    };
    for requested in [future, wrong_revision] {
        let expected = ReadError::UnavailableDate {
            requested,
            available: T0,
        };
        assert_eq!(
            world.locate(requested, world.fixed_direction(), 0.0),
            Err(expected)
        );
        assert_eq!(
            world.follow(requested, world.tracked_marker()),
            Err(expected)
        );
    }
    let missing = MarkerId {
        ordinal: 3,
        ..world.tracked_marker()
    };
    assert_eq!(
        world.follow(T0, missing),
        Err(ReadError::UnknownMarker(missing))
    );
}
