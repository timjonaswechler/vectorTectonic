use std::collections::BTreeSet;

use tectonic_core::{
    geometry::calculation::{CellId, CutPoint, ErrorInterval},
    geometry::{Direction, EdgeId, EdgeUse, Location, PlateGap, PlateMembership},
    initial_world::{
        AREA_BOUND_M2, CalculatedWorld, CoreId, Crust, DATE, HEIGHT_BOUND_M, InitialWorld,
        InvalidStart, Knowledge, LowerBank, Origin, P, POSITION_BOUND_M, PROFILE, Reading,
        SurfaceWater, UnknownReason, WaterConnectivity,
    },
};

fn direction(ray: [f64; 3]) -> Direction {
    Direction::from_xyz(ray).unwrap()
}

fn angular_distance(a: Direction, b: Direction) -> f64 {
    let chord = a
        .xyz()
        .into_iter()
        .zip(b.xyz())
        .map(|(a, b)| (a - b).powi(2))
        .sum::<f64>()
        .sqrt();
    2.0 * (chord / 2.0).clamp(0.0, 1.0).asin()
}

fn read(world: &InitialWorld, direction: Direction) -> Reading {
    world.locate(DATE, direction, 0.0).unwrap()
}

fn crust_contour(world: &InitialWorld) -> BTreeSet<EdgeId> {
    let geometry = world.geometry();
    let mut outline = BTreeSet::new();
    for material in world
        .materials()
        .iter()
        .filter(|material| material.crust == Crust::Continental)
    {
        for usage in geometry.face(material.face).unwrap().loops.iter().flatten() {
            if geometry
                .incidence(usage.edge)
                .unwrap()
                .iter()
                .any(|side| world.material(side.face).unwrap().crust == Crust::Oceanic)
            {
                outline.insert(usage.edge);
            }
        }
    }
    outline
}

fn contour_lengths(world: &InitialWorld) -> Vec<f64> {
    let geometry = world.geometry();
    let mut lengths: Vec<_> = crust_contour(world)
        .into_iter()
        .map(|edge| {
            let edge = geometry.edge(edge).unwrap();
            let [a, b] = [edge.start, edge.end].map(|id| geometry.vertex(id).unwrap().direction);
            angular_distance(a, b)
        })
        .collect();
    lengths.sort_by(f64::total_cmp);
    lengths
}

#[test]
fn independent_vector_inventory_replays_for_both_seeds_and_changes_intrinsic_shape() {
    assert_eq!(
        [-1, 65_536].map(|seed| InitialWorld::create(seed).err().unwrap().reason),
        [InvalidStart::SeedOutOfRange, InvalidStart::SeedOutOfRange]
    );
    let [a, b] = [0, 64].map(|seed| {
        let world = InitialWorld::create(seed).unwrap();
        let repeat = InitialWorld::create(seed).unwrap();
        let g = world.geometry();
        let rg = repeat.geometry();
        assert_eq!(world.profile(), PROFILE);
        assert_eq!(g.date(), DATE);
        assert_eq!(g.counts(), rg.counts());
        assert_eq!(world.materials(), repeat.materials());
        assert_eq!(world.marker_groups(), repeat.marker_groups());
        assert_eq!(world.zones(), repeat.zones());
        assert_eq!(world.slabs(), repeat.slabs());
        assert_eq!(world.anomalies(), repeat.anomalies());
        assert!(world.events().is_empty());
        assert_eq!(
            world.water_connectivity(),
            WaterConnectivity {
                dry_components: 1,
                exterior_sea: true,
                isolated_low_components: 0,
            }
        );
        let tracked = world.follow(DATE, world.tracked_marker()).unwrap();
        assert_eq!(
            tracked,
            repeat.follow(DATE, repeat.tracked_marker()).unwrap()
        );
        assert_eq!(tracked.reading, read(&world, world.fixed_direction()));
        assert_eq!(
            tracked.reading.sectors[0].material.id,
            world.tracked_marker().portion
        );
        assert_eq!(tracked.reading.sectors[0].material.carrier.known(), Some(P));
        assert_eq!(tracked.reading.sectors[0].material.core, None);
        assert_eq!(tracked.reading.sectors[0].water, SurfaceWater::Dry);
        assert_eq!(
            world
                .materials()
                .iter()
                .filter(|material| material.potential_weakness)
                .count(),
            usize::from(seed == 64)
        );
        for core in [CoreId::West, CoreId::East] {
            assert!(
                world
                    .materials()
                    .iter()
                    .any(|material| material.core == Some(core))
            );
        }
        for material in world.materials() {
            assert!(material.chart.is_none());
            assert_ne!(material.id.0, material.face.0);
            let face = g.face(material.face).unwrap();
            let other = rg.face(material.face).unwrap();
            assert_eq!(face.witness, other.witness);
            assert_eq!(face.loops, other.loops);
            assert_eq!(g.edge_neighbors(face.id), rg.edge_neighbors(face.id));
            assert_eq!(
                world.ground_triangles(face.id).collect::<Vec<_>>(),
                repeat.ground_triangles(face.id).collect::<Vec<_>>()
            );
            let witness = read(&world, face.witness);
            assert_eq!(witness, read(&repeat, face.witness));
            assert_eq!(witness.location, Location::Face(face.id));
            assert_eq!(witness.sectors[0].material.id, material.id);
            for usage in face.loops.iter().flatten() {
                let edge = g.edge(usage.edge).unwrap();
                for vertex in [edge.start, edge.end] {
                    assert_eq!(
                        g.vertex(vertex).unwrap().direction,
                        rg.vertex(vertex).unwrap().direction
                    );
                }
            }
        }
        assert_eq!(world.thermal_field(), repeat.thermal_field());
        assert!(world.thermal_field().is_some());
        contour_lengths(&world)
    });
    assert_ne!(
        a.len(),
        b.len(),
        "a fixed rim count would mask the old sector template"
    );
    // The sorted lengths are invariant under rotation and cyclic relabeling.
    assert!(a.iter().zip(b).any(|(a, b)| (a - b).abs() > 0.01));
}

const UNKNOWN: PlateMembership =
    PlateMembership::Unresolved(PlateGap::InheritedOceanBoundariesUnrecorded);

#[test]
fn the_ocean_has_material_without_a_global_plate_or_a_far_side_seam() {
    for seed in [2056, 0, 64] {
        let w = InitialWorld::create(seed).unwrap();
        assert_eq!(w.identity().history.0, 589824 + seed as u64);
        for m in w.materials() {
            let expected = match m.crust {
                Crust::Continental => PlateMembership::Known(P),
                Crust::Oceanic => UNKNOWN,
            };
            assert_eq!(m.carrier, expected);
            assert_eq!(w.geometry().face(m.face).unwrap().carrier, expected);
        }
        assert!(!w.zones().is_empty());
        for (i, zone) in w.zones().iter().enumerate() {
            for other in &w.zones()[..i] {
                assert_ne!(zone.lower_bank, other.lower_bank);
                assert_eq!(
                    zone.lower_bank
                        .membership()
                        .same_plate(other.lower_bank.membership()),
                    None
                );
            }
        }
        let remote = [[-1., 0., 0.], [-1., 0.4, 0.1], [-1., -0.5, 0.1]];
        for ray in remote {
            let reading = read(&w, direction(ray));
            assert!(matches!(reading.location, Location::Face(_)));
            assert!(reading.fronts.is_empty());
            let side = &reading.sectors[0];
            assert_eq!(side.material.crust, Crust::Oceanic);
            assert_eq!(side.material.origin, Origin::InitialInventory);
            assert_eq!(
                side.material.formation_year,
                Knowledge::Unknown(UnknownReason::OmittedPrehistory)
            );
            assert_eq!(side.material.carrier, UNKNOWN);
            assert_eq!(side.material.carrier.same_plate(UNKNOWN), None);
            assert_eq!(
                side.material.carrier.same_plate(PlateMembership::Known(P)),
                None
            );
            assert!(matches!(side.water, SurfaceWater::Sea { .. }));
        }
    }
}

#[test]
fn explicit_assignments_in_saved_vector_profiles_round_trip_unchanged() {
    use tectonic_core::initial_world::{E, W};
    for (profile, seed, bytes) in [
        (
            "model-c-vector-v1",
            0,
            include_bytes!("data/vector-v1-0.vts").as_slice(),
        ),
        (
            "model-c-vector-v2",
            64,
            include_bytes!("data/vector-v2-64.vts").as_slice(),
        ),
    ] {
        let legacy = InitialWorld::resume(bytes).unwrap();
        assert_eq!(legacy.profile(), profile);
        assert_eq!(legacy.snapshot().unwrap(), bytes);
        assert_ne!(
            legacy.identity(),
            InitialWorld::create(seed).unwrap().identity()
        );
        for (zone, plate) in legacy.zones().iter().zip([W, E]) {
            assert_eq!(zone.lower_bank, LowerBank::Global(plate));
            let front = zone.segments[0];
            let reading = read(&legacy, front.direction(legacy.geometry(), 0.5).unwrap());
            assert_eq!(reading.fronts[0].zone, zone.id);
            assert_eq!(reading.fronts[0].segment, front);
            assert_eq!(reading.fronts[0].lower_bank, LowerBank::Global(plate));
            assert_eq!(
                legacy
                    .material_by_id(front.lower())
                    .unwrap()
                    .carrier
                    .known(),
                Some(plate)
            );
            assert_eq!(
                legacy
                    .material_by_id(front.upper())
                    .unwrap()
                    .carrier
                    .known(),
                Some(P)
            );
        }
    }
}

#[test]
fn fronts_have_closed_proper_intervals_and_water_only_moves_the_shore() {
    for seed in [0, 64, 2056, 1028] {
        let world = InitialWorld::create(seed).unwrap();
        let repeat = InitialWorld::create(seed).unwrap();
        let world = InitialWorld::resume(&world.snapshot().unwrap()).unwrap();
        let geometry = world.geometry();
        for zone in world.zones() {
            let raised = world.compare_water_level(120.).unwrap();
            let points = zone.probe_directions(geometry).unwrap();
            for (at, marked) in points.into_iter().zip([false, true, true, true, false]) {
                let reading = read(&world, at);
                assert_eq!(reading, read(&repeat, at));
                assert_eq!(reading.fronts, raised.locate(DATE, at, 0.).unwrap().fronts);
                assert_eq!(reading.fronts.len(), usize::from(marked));
                assert_eq!(reading.sectors.len(), 2);
                assert!(
                    reading
                        .sectors
                        .iter()
                        .all(|side| side.material.carrier == UNKNOWN)
                );
                if marked {
                    let contact = reading.fronts[0];
                    assert_eq!(contact.zone, zone.id);
                    assert_eq!(contact.upper_plate, P);
                    assert_eq!(contact.lower_bank, LowerBank::Local { zone: zone.id });
                    assert!(
                        world
                            .slabs()
                            .iter()
                            .any(|s| s.id == contact.slab && s.lower_bank == contact.lower_bank)
                    );
                }
            }
            for (i, &front) in zone.segments.iter().enumerate() {
                assert_eq!(front.interval[0] == 0., i != 0);
                assert_eq!(front.interval[1] == 1., i + 1 != zone.segments.len());
                let middle = read(&world, front.direction(geometry, 0.5).unwrap());
                assert_eq!(middle.location, Location::Edge(front.traversal.edge));
                assert_eq!(middle.fronts[0].segment, front);
                let mut ids = [middle.sectors[0].material.id, middle.sectors[1].material.id];
                if !front.traversal.forward {
                    ids.reverse();
                }
                assert_eq!(ids, [front.left, front.right]);
                for f in [0., 1.] {
                    let at = front.direction(geometry, f).unwrap();
                    let reading = read(&world, at);
                    assert_eq!(reading.fronts.len(), 1);
                    assert_eq!(reading.fronts[0].zone, zone.id);
                    assert_eq!(reading.fronts[0].slab, zone.slab.unwrap());
                    assert_eq!(reading.fronts, raised.locate(DATE, at, 0.).unwrap().fronts);
                }
            }
        }

        let edge = *crust_contour(&world).first().unwrap();
        let rim = geometry.minor_arc_point(edge, 0.5).unwrap();
        let crust_boundary = read(&world, rim);
        assert_eq!(crust_boundary.location, Location::Edge(edge));
        let continental = crust_boundary
            .sectors
            .iter()
            .find(|side| side.material.crust == Crust::Continental)
            .unwrap()
            .material;
        assert!(
            crust_boundary
                .sectors
                .iter()
                .any(|side| side.material.crust == Crust::Oceanic)
        );

        let [high, low1, low2] = world.ground_triangles(continental.face).next().unwrap();
        assert!(high.height_m > 120.0 && low1.height_m == -120.0 && low2.height_m == -120.0);
        let at_height = |height| {
            let f = (high.height_m - height) / (high.height_m - low1.height_m);
            direction(std::array::from_fn(|i| {
                (1.0 - f) * high.ray[i] + f * (low1.ray[i] + low2.ray[i]) / 2.0
            }))
        };
        let raised = world.compare_water_level(120.0).unwrap();
        for (height, wet_before, wet_after) in [
            (-60.0, true, true),
            (60.0, false, true),
            (180.0, false, false),
        ] {
            let at = at_height(height);
            let before = read(&world, at);
            let after = raised.locate(DATE, at, 0.0).unwrap();
            assert_eq!(before.location, Location::Face(continental.face));
            assert_eq!(before.location, after.location);
            let mut sample = after.sectors[0].clone();
            assert!((sample.ground_m - height).abs() < HEIGHT_BOUND_M);
            assert_eq!(
                matches!(before.sectors[0].water, SurfaceWater::Sea { .. }),
                wet_before
            );
            assert_eq!(matches!(sample.water, SurfaceWater::Sea { .. }), wet_after);
            sample.water = before.sectors[0].water;
            assert_eq!(sample, before.sectors[0]);
        }
        let shore = at_height(0.0);
        let shifted = at_height(120.0);
        assert!(angular_distance(shore, shifted) * geometry.radius_m() > 100.0);
        assert!(read(&world, shore).sectors[0].ground_m.abs() < HEIGHT_BOUND_M);
        assert!(
            (raised.locate(DATE, shifted, 0.0).unwrap().sectors[0].ground_m - 120.0).abs()
                < HEIGHT_BOUND_M
        );
        let front = world.zones()[0].segments[0]
            .direction(geometry, 0.5)
            .unwrap();
        for at in [rim, front] {
            let original = read(&world, at);
            let after = raised.locate(DATE, at, 0.0).unwrap();
            assert_eq!(original.location, after.location);
            assert_eq!(original.fronts, after.fronts);
            for (old, mut new) in original.sectors.into_iter().zip(after.sectors) {
                new.water = old.water;
                assert_eq!(old, new);
            }
        }
    }
}

#[test]
fn refining_a_coastal_portion_preserves_all_geological_readings() {
    for seed in [0, 64, 2056, 1028] {
        let original = InitialWorld::create(seed).unwrap();
        let world = InitialWorld::resume(&original.snapshot().unwrap()).unwrap();
        let g = world.geometry();
        let rim = *crust_contour(&world).first().unwrap();
        let face = g
            .incidence(rim)
            .unwrap()
            .iter()
            .map(|side| side.face)
            .find(|&face| world.material(face).unwrap().crust == Crust::Continental)
            .unwrap();
        let polygon = g.face(face).unwrap();
        let boundary = &polygon.loops[0];
        let cut = [boundary[0], boundary[2]].map(|usage| CutPoint {
            edge: usage.edge,
            fraction: 0.5,
        });
        let [p, q] = cut.map(|point| g.minor_arc_point(point.edge, point.fraction).unwrap().xyz());
        let seam = direction(std::array::from_fn(|i| p[i] + q[i]));
        let toward_crust_edge = g.minor_arc_point(rim, 0.5).unwrap().xyz();
        let sides = [-1e-6, 1e-6].map(|epsilon| {
            direction(std::array::from_fn(|i| {
                seam.xyz()[i] + epsilon * toward_crust_edge[i]
            }))
        });
        assert!(angular_distance(sides[0], sides[1]) * g.radius_m() > 2.0 * POSITION_BOUND_M);
        let tracked = world.marker_groups()[&face].markers[0];
        let mut probes = vec![
            seam,
            sides[0],
            sides[1],
            world.fixed_direction(),
            tracked.direction,
            g.minor_arc_point(rim, 0.5).unwrap(),
            g.minor_arc_point(cut[0].edge, 0.5).unwrap(),
            direction([-1., 0., 0.]),
            direction([-1., 0.4, 0.1]),
        ];
        for zone in world.zones() {
            probes.extend(zone.probe_directions(g).unwrap());
            for &front in &zone.segments {
                let points = front.probe_directions(g).unwrap();
                probes.extend(points);
                // Probe interiors on both banks as well as the exact shared arc.
                for (sign, portion) in [(-1., front.lower()), (1., front.upper())] {
                    let at = direction(std::array::from_fn(|i| {
                        points[2].xyz()[i] + sign * 1e-6 * front.lower_to_upper.xyz()[i]
                    }));
                    let bank = read(&original, at);
                    assert!(bank.fronts.is_empty());
                    assert_eq!(bank.sectors.len(), 1);
                    assert_eq!(bank.sectors[0].material.id, portion);
                    assert_eq!(bank.sectors[0].material.carrier, UNKNOWN);
                    probes.push(at);
                }
            }
        }
        let before: Vec<_> = probes.iter().map(|&at| read(&original, at)).collect();
        assert!(
            before[..3]
                .iter()
                .all(|reading| reading.location == Location::Face(face))
        );
        let original = original.follow(DATE, tracked.id).unwrap();
        let mut calculated = CalculatedWorld::new(&world).unwrap();
        let baseline = g.counts();
        let marker_count = world.marker_groups().len() * 3;
        let compare = |world: &CalculatedWorld<'_>| {
            for (&at, expected) in probes.iter().zip(&before).rev() {
                let result = world.locate(DATE, at, 0.0).unwrap();
                assert_eq!(result.reading, *expected);
                for id in result.cells {
                    let cell = world.mesh().cell(id).unwrap();
                    let m = expected
                        .sectors
                        .iter()
                        .find(|s| s.material.id == cell.material)
                        .unwrap();
                    assert_eq!(cell.carrier, m.material.carrier);
                }
            }
            let after = world.follow(DATE, tracked.id).unwrap();
            assert_eq!(after.marker, original.marker);
            assert_eq!(after.observation.reading, original.reading);
            assert_eq!(world.mesh().markers().count(), marker_count);
        };
        compare(&calculated);
        let children = calculated.split(face, cut).unwrap();
        assert_eq!(
            calculated.mesh().counts(),
            (baseline.0 + 2, baseline.1 + 3, baseline.2 + 1)
        );
        assert_eq!(g.counts(), baseline);
        let mesh = calculated.mesh();
        let parent_area = world.material(face).unwrap().area_m2;
        let child_area = children
            .into_iter()
            .map(|id| {
                let cell = mesh.cell(id).unwrap();
                assert_eq!(cell.material, polygon.material);
                cell.area_m2
            })
            .sum::<f64>();
        let area_error_m2 = (parent_area - child_area).abs();
        assert!(area_error_m2 <= AREA_BOUND_M2);
        eprintln!(
            "seed {seed}: portion {} split area residual {area_error_m2:.9} m²",
            polygon.material.0
        );
        let at = |direction| calculated.locate(DATE, direction, 0.0).unwrap().cells;
        assert_eq!(at(seam).len(), 2);
        let [left, right] = sides.map(at);
        assert_eq!(left.len(), 1);
        assert_eq!(right.len(), 1);
        assert_ne!(left, right);
        let intervals = mesh
            .intervals(EdgeUse {
                edge: cut[0].edge,
                forward: true,
            })
            .unwrap();
        assert_eq!(intervals.len(), 2);
        compare(&calculated);
        assert_eq!(
            calculated
                .coarsen(
                    face,
                    ErrorInterval {
                        lower: 0.0,
                        upper: 0.0
                    },
                    0.0
                )
                .unwrap(),
            CellId::Root(face)
        );
        assert_eq!(calculated.mesh().counts(), baseline);
        compare(&calculated);
        assert_eq!(
            calculated.locate(DATE, seam, 0.0).unwrap().cells,
            vec![CellId::Root(face)]
        );
        assert!(world.events().is_empty());
    }
}

#[test]
fn angular_boundary_band_keeps_relief_available_for_both_banks() {
    for seed in [0, 64, 2056, 1028] {
        let world = InitialWorld::create(seed).unwrap();
        let geometry = world.geometry();
        let edges: BTreeSet<_> = world
            .materials()
            .iter()
            .flat_map(|material| {
                geometry
                    .face(material.face)
                    .unwrap()
                    .loops
                    .iter()
                    .flatten()
                    .map(|usage| usage.edge)
            })
            .collect();
        for edge in edges {
            let stored = geometry.edge(edge).unwrap();
            let [a, b] =
                [stored.start, stored.end].map(|id| geometry.vertex(id).unwrap().direction.xyz());
            let normal = direction([
                a[1] * b[2] - a[2] * b[1],
                a[2] * b[0] - a[0] * b[2],
                a[0] * b[1] - a[1] * b[0],
            ])
            .xyz();
            let midpoint = geometry.minor_arc_point(edge, 0.5).unwrap();
            let exact = read(&world, midpoint);
            for offset in [-1.9e-12, 1.9e-12] {
                let at = direction(std::array::from_fn(|i| {
                    midpoint.xyz()[i] + offset * normal[i]
                }));
                let actual = read(&world, at);
                assert_eq!(actual.location, Location::Edge(edge));
                assert_eq!(actual.sectors.len(), 2);
                for (observed, expected) in actual.sectors.iter().zip(&exact.sectors) {
                    assert_eq!(observed.material, expected.material);
                    assert!((observed.ground_m - expected.ground_m).abs() <= HEIGHT_BOUND_M);
                }
            }
        }
    }
}

#[test]
fn the_entire_seeded_inventory_and_s0_date_replay() {
    use tectonic_core::{geometry::Date, initial_world::ReadError};

    for seed in [0, 64, 2056, 1028] {
        let original = InitialWorld::create(seed).unwrap();
        let bytes = original.snapshot().unwrap();
        let restored = InitialWorld::resume(&bytes).unwrap();
        assert_eq!(restored.snapshot().unwrap(), bytes);
        assert_eq!(restored.geometry().radius_m(), 6_000_000.0);
        assert_eq!(restored.geometry().date(), DATE);
        assert_eq!(restored.materials(), original.materials());
        assert_eq!(restored.marker_groups(), original.marker_groups());
        assert_eq!(restored.water_connectivity(), original.water_connectivity());
        assert_eq!(restored.zones(), original.zones());
        assert_eq!(restored.slabs(), original.slabs());
        assert_eq!(restored.anomalies(), original.anomalies());
        assert_eq!(restored.events(), original.events());

        for material in original.materials().iter().rev() {
            let face = original.geometry().face(material.face).unwrap();
            let usage = face.loops[0][0];
            let geometry = original.geometry();
            let edge = geometry.edge(usage.edge).unwrap();
            assert_eq!(
                restored.geometry().incidence(edge.id),
                geometry.incidence(edge.id)
            );
            assert_eq!(
                restored.geometry().fan(edge.start),
                geometry.fan(edge.start)
            );
            for at in [
                geometry.vertex(edge.start).unwrap().direction,
                geometry.minor_arc_point(edge.id, 0.5).unwrap(),
                face.witness,
            ] {
                assert_eq!(read(&restored, at), read(&original, at));
            }
        }
        for group in original.marker_groups().values().rev() {
            for marker in group.markers.into_iter().rev() {
                assert_eq!(
                    restored.follow(DATE, marker.id),
                    original.follow(DATE, marker.id)
                );
            }
        }
        let future = Date {
            elapsed_years: 1,
            revision: 1,
        };
        let error = Err(ReadError::UnavailableDate {
            requested: future,
            available: DATE,
        });
        assert_eq!(
            restored.locate(future, restored.fixed_direction(), 0.0),
            error
        );
        assert_eq!(
            restored.follow(future, restored.tracked_marker()),
            Err(ReadError::UnavailableDate {
                requested: future,
                available: DATE
            }),
        );
    }
}

#[test]
fn independent_cratons_are_inland_holes_in_one_common_crust() {
    let mut counts = BTreeSet::new();
    for seed in [0, 64, 514, 1028, 1542, 65535] {
        let w = InitialWorld::create(seed).unwrap();
        let g = w.geometry();
        let central = w.material_by_id(w.tracked_marker().portion).unwrap();
        let matrix = g.face(central.face).unwrap();
        let mut ids = BTreeSet::new();
        let raised = w.compare_water_level(120.).unwrap();
        for m in w.materials().iter().filter(|m| m.core.is_some()) {
            assert!(ids.insert(m.core.unwrap()));
            assert_eq!(m.carrier.known(), Some(P));
            let core = g.face(m.face).unwrap();
            assert_eq!(core.loops.len(), 1);
            // The very same arcs must enclose the hole with opposite uses.
            let boundary: BTreeSet<_> = core.loops[0].iter().map(|u| u.twin()).collect();
            assert!(
                matrix.loops[1..]
                    .iter()
                    .any(|hole| hole.iter().copied().collect::<BTreeSet<_>>() == boundary)
            );
            assert_eq!(
                g.edge_neighbors(m.face).unwrap(),
                BTreeSet::from([central.face])
            );
            for edge in &core.loops[0] {
                let at = g.minor_arc_point(edge.edge, 0.5).unwrap();
                let sides = read(&w, at).sectors;
                assert_eq!(sides.len(), 2);
                assert!(
                    sides
                        .iter()
                        .all(|side| side.material.crust == Crust::Continental
                            && side.material.carrier.known() == Some(P)
                            && side.water == SurfaceWater::Dry)
                );
            }
            let at = core.witness;
            assert_eq!(raised.locate(DATE, at, 0.).unwrap().sectors[0].material, *m);
        }
        assert_eq!(matrix.loops.len(), ids.len() + 1);
        counts.insert(ids.len());
    }
    assert_eq!(counts, BTreeSet::from([2, 3, 4, 5]));
}

#[test]
fn bay_exits_and_reenters_crust_on_a_single_ray() {
    // A reproducible transect on the sphere from +X at 54° in the YZ plane.
    // The projected distances straddle crossings near 0.305, 0.612 and 0.998.
    let world = InitialWorld::create(2056).unwrap();
    let angle = 54_f64.to_radians();
    let probes = [0.0, 0.44, 0.8, 1.15].map(|r| {
        let reading = read(&world, direction([1., r * angle.cos(), r * angle.sin()]));
        assert!(matches!(reading.location, Location::Face(_)));
        (reading.sectors[0].material.crust, reading.sectors[0].water)
    });
    use Crust::{Continental, Oceanic};
    assert_eq!(
        probes.map(|p| p.0),
        [Continental, Oceanic, Continental, Oceanic]
    );
    assert_eq!(
        probes.map(|p| p.1 == SurfaceWater::Dry),
        [true, false, true, false]
    );
}

#[test]
fn tapered_shelves_restore_with_positive_triangle_areas() {
    for seed in [37356, 42146, 54146, 54482, 55748, 56165, 59922] {
        let world = InitialWorld::create(seed).unwrap();
        // Restore checks the orientation of every relief triangle separately.
        let bytes = world.snapshot().unwrap();
        let loaded = InitialWorld::resume(&bytes).unwrap();
        assert_eq!(loaded.materials(), world.materials());
    }
}

#[test]
fn original_inherited_records_keep_their_coverage_and_history() {
    for bytes in [
        include_bytes!("data/vector-v3-0.vts").as_slice(),
        include_bytes!("data/vector-v3-64.vts").as_slice(),
    ] {
        let old = InitialWorld::resume(bytes).unwrap();
        assert_eq!(old.profile(), "model-c-vector-v3");
        assert_eq!(
            old.identity().history.0,
            196608 + u64::from(old.report().seed)
        );
        assert_eq!(old.snapshot().unwrap(), bytes);
        let new = InitialWorld::create(i64::from(old.report().seed)).unwrap();
        assert_eq!(old.materials(), new.materials());
        assert_eq!(old.anomalies().len(), 2);
        for a in old.anomalies() {
            let at = old.geometry().face(a.footprint).unwrap().witness;
            assert_eq!(read(&old, at).sectors[0].anomaly, Some(*a));
        }
        assert!(new.anomalies().is_empty());
        assert_eq!(old.zones().len(), 2);
        for zone in old.zones() {
            let segment = zone.segments[0];
            assert_eq!(segment.interval, [0.21, 0.73]);
            for (f, marked) in [
                (0.1, false),
                (0.21, true),
                (0.47, true),
                (0.73, true),
                (0.9, false),
            ] {
                let q = read(
                    &old,
                    old.geometry()
                        .minor_arc_point(segment.traversal.edge, f)
                        .unwrap(),
                );
                assert_eq!(q.fronts.len(), usize::from(marked));
                assert!(q.sectors.iter().all(|s| s.material.carrier == UNKNOWN));
            }
        }
    }
}

#[test]
fn corner_based_front_snapshot_keeps_its_original_traversal() {
    let bytes = include_bytes!("data/vector-v4-0.vts");
    let world = InitialWorld::resume(bytes).unwrap();
    assert_eq!(world.profile(), "model-c-vector-v4");
    assert_eq!(world.identity().history.0, 262144);
    assert_eq!(world.snapshot().unwrap(), bytes.as_slice());
    for zone in world.zones() {
        for (point, marked) in zone
            .probe_directions(world.geometry())
            .unwrap()
            .into_iter()
            .zip([false, true, true, true, false])
        {
            assert_eq!(read(&world, point).fronts.len(), usize::from(marked));
        }
    }
}

#[test]
fn y_based_front_snapshot_keeps_its_original_traversal() {
    let bytes = include_bytes!("data/vector-v5-0.vts");
    let world = InitialWorld::resume(bytes).unwrap();
    assert_eq!(world.profile(), "model-c-vector-v5");
    assert_eq!(world.identity().history.0, 327680);
    assert_eq!(world.snapshot().unwrap(), bytes.as_slice());
    for zone in world.zones() {
        for (point, marked) in zone
            .probe_directions(world.geometry())
            .unwrap()
            .into_iter()
            .zip([false, true, true, true, false])
        {
            assert_eq!(read(&world, point).fronts.len(), usize::from(marked));
        }
    }
}
#[test]
fn strongest_harmonic_snapshot_keeps_its_original_traversal() {
    let bytes = include_bytes!("data/vector-v6-0.vts");
    let world = InitialWorld::resume(bytes).unwrap();
    assert_eq!(world.profile(), "model-c-vector-v6");
    assert_eq!(world.identity().history.0, 393216);
    assert_eq!(world.snapshot().unwrap(), bytes.as_slice());
    for zone in world.zones() {
        for (point, marked) in zone
            .probe_directions(world.geometry())
            .unwrap()
            .into_iter()
            .zip([false, true, true, true, false])
        {
            assert_eq!(read(&world, point).fronts.len(), usize::from(marked));
        }
    }
}
