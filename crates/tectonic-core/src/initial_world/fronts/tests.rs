use super::*;
use crate::geometry::{Edge, EdgeId, Face, Vertex, VertexId};

fn at(lon: f64, lat: f64) -> Direction {
    let (s, c) = lon.to_radians().sin_cos();
    let (z, r) = lat.to_radians().sin_cos();
    Direction::from_xyz([r * c, r * s, z]).unwrap()
}

fn support(split: bool, bend: bool) -> Subdivision {
    let mut points = vec![at(0., 0.)];
    if split {
        points.push(at(12., 0.));
    }
    if bend {
        points.extend([at(12., 18.), at(0., 18.)]);
    } else {
        points.extend([at(30., 0.), at(15., 25.)]);
    }
    loop_geometry(points, at)
}

fn loop_geometry(points: Vec<Direction>, at: impl Fn(f64, f64) -> Direction) -> Subdivision {
    oriented_loop(points, at, false)
}

fn oriented_loop(
    points: Vec<Direction>,
    at: impl Fn(f64, f64) -> Direction,
    reversed: bool,
) -> Subdivision {
    let n = points.len() as u64;
    let vertices = points
        .into_iter()
        .enumerate()
        .map(|(i, direction)| Vertex {
            id: VertexId(i as u64),
            direction,
        })
        .collect();
    let edges = (0..n)
        .map(|i| Edge {
            id: EdgeId(i),
            start: VertexId(i),
            end: VertexId((i + 1) % n),
            via: vec![],
        })
        .collect();
    let ring: Vec<_> = (0..n)
        .map(|i| EdgeUse {
            edge: EdgeId(i),
            forward: true,
        })
        .collect();
    // Keep the apron on the same physical side when edge storage reverses.
    let ring = if reversed {
        ring.into_iter().rev().map(EdgeUse::twin).collect()
    } else {
        ring
    };
    let faces = vec![
        Face {
            id: crate::initial_world::vector::APRON,
            material: MaterialId(1),
            carrier: crate::initial_world::UNRESOLVED_OCEAN,
            witness: at(6., 4.),
            loops: vec![ring.clone()],
        },
        Face {
            id: crate::initial_world::vector::EXTERIOR,
            material: MaterialId(2),
            carrier: crate::initial_world::UNRESOLVED_OCEAN,
            witness: at(6., -4.),
            loops: vec![ring.into_iter().rev().map(EdgeUse::twin).collect()],
        },
    ];
    Subdivision::new(DATE, 6e6, vertices, edges, faces).unwrap()
}

fn fixed(split: bool, bend: bool, from: f64, to: f64) -> crate::initial_world::InitialWorld {
    // Replace only the front validator's inputs. The fixture has no relief.
    let mut world = crate::initial_world::InitialWorld::create(0).unwrap();
    world.geometry = support(split, bend);
    for m in &mut world.materials {
        if let Some(face) = world.geometry.face(m.face) {
            m.id = face.material;
        }
    }
    let path: Vec<_> = world
        .geometry
        .face(crate::initial_world::vector::APRON)
        .unwrap()
        .loops[0]
        .iter()
        .map(|&u| inherited::leg(&world.geometry, u).unwrap())
        .collect();
    world.zones.truncate(1);
    world.slabs.truncate(1);
    world.zones[0].segments =
        inherited::section(&world.geometry, &path, from.to_radians(), to.to_radians());
    world
}

#[test]
fn equatorial_sections_survive_a_split_bend_and_reversal() {
    for (from, to) in [(6_f64, 18_f64), (9., 27.)] {
        for (split, bend) in [(false, false), (true, false), (true, true)] {
            let mut world = fixed(split, bend, from, to);
            world.validate_fronts().unwrap();
            let g = &world.geometry;
            let zone = &world.zones[0];
            let directions = zone.probe_directions(g).unwrap();
            assert!(directions[1].angle(at(from, 0.)) <= TOLERANCE);
            let end = if bend { at(12., to - 12.) } else { at(to, 0.) };
            assert!(directions[3].angle(end) <= TOLERANCE);
            let expected = if split {
                vec![12. - from, to - 12.]
            } else {
                vec![to - from]
            };
            assert_eq!(zone.segments.len(), expected.len());
            for (&leg, degrees) in zone.segments.iter().zip(expected) {
                assert!((inherited::length(g, leg) - degrees.to_radians()).abs() <= TOLERANCE);
                assert_eq!(leg.upper_side, UpperSide::Left);
                let mid = leg.direction(g, 0.5).unwrap();
                for (sign, id) in [(1., leg.upper()), (-1., leg.lower())] {
                    let p = Direction::from_xyz(std::array::from_fn(|i| {
                        mid.xyz()[i] + sign * 1e-6 * leg.lower_to_upper.xyz()[i]
                    }))
                    .unwrap();
                    let Location::Face(face) = g.locate(p, 0.).unwrap() else {
                        panic!("missing bank")
                    };
                    assert_eq!(g.face(face).unwrap().material, id);
                }
            }
            let point = |d: f64| {
                if bend && d > 12. {
                    at(12., d - 12.)
                } else {
                    at(d, 0.)
                }
            };
            let delta = 1e-9_f64.to_degrees();
            let mut reversed = zone.clone();
            reversed.segments = zone.segments.iter().rev().map(|s| s.reversed()).collect();
            for (p, q) in directions
                .into_iter()
                .zip(reversed.probe_directions(g).unwrap().into_iter().rev())
            {
                assert!(p.angle(q) <= TOLERANCE);
            }
            for z in [zone, &reversed] {
                for (d, marked) in [
                    (from - delta, false),
                    (from, true),
                    (from + delta, true),
                    (12., true),
                    (21., to > 21.),
                    (to - delta, true),
                    (to, true),
                    (to + delta, false),
                ] {
                    let p = point(d);
                    let contact = z.contact_at(g, &g.locate(p, 0.).unwrap(), p);
                    assert_eq!(contact.is_some(), marked);
                    if let Some(c) = contact {
                        assert_eq!(c.zone, zone.id);
                        assert_eq!(Some(c.slab), zone.slab);
                        assert_eq!(c.lower_bank, zone.lower_bank);
                        assert_eq!(c.segment.upper(), MaterialId(1));
                    }
                }
            }
            assert!(
                reversed
                    .segments
                    .iter()
                    .all(|s| s.upper_side == UpperSide::Right)
            );
            world.zones[0] = reversed;
            world.validate_fronts().unwrap();
            if split {
                world.zones[0].segments[0].left = MaterialId(99);
                assert!(world.validate_fronts().is_err());
            }
        }
    }
    assert!(((0.73_f64 - 0.21) * 30. - 15.6).abs() < TOLERANCE);
    assert!(((0.73_f64 - 0.21) * 12. - 6.24).abs() < TOLERANCE);
}

#[test]
fn adding_a_collinear_vertex_cannot_change_the_draw() {
    let a = support(false, false);
    let b = support(true, false);
    compare_draws(&a, &b);
}

fn compare_draws(a: &Subdivision, b: &Subdivision) {
    for seed in 0..32 {
        let (old, slabs) = inherited(a, seed).unwrap();
        let (new, after) = inherited(b, seed).unwrap();
        assert_eq!(slabs, after);
        assert_eq!(old.len(), new.len());
        for (x, y) in old.iter().zip(new) {
            assert_eq!(
                (x.id, x.date, x.lower_bank, x.slab),
                (y.id, y.date, y.lower_bank, y.slab)
            );
            assert_eq!(x.upper_plate, y.upper_plate);
            for s in x.segments.iter().chain(&y.segments) {
                assert_eq!(
                    (s.upper_side, s.upper(), s.lower()),
                    (UpperSide::Left, MaterialId(1), MaterialId(2))
                );
            }
            for (p, q) in x
                .probe_directions(a)
                .unwrap()
                .into_iter()
                .zip(y.probe_directions(b).unwrap())
            {
                assert!(p.angle(q) <= TOLERANCE);
            }
        }
    }
}

fn tilted(lon: f64, lat: f64) -> Direction {
    let (sin, cos) = lon.to_radians().sin_cos();
    let (z, r) = lat.to_radians().sin_cos();
    let (x, y) = (r * cos, r * sin);
    let u = 0.6 * x + 0.8 * z;
    Direction::from_xyz([-0.8 * x + 0.6 * z, 0.6 * u - 0.8 * y, 0.8 * u + 0.6 * y]).unwrap()
}

#[test]
fn rotated_short_leg_keeps_the_same_physical_tips_and_identity() {
    let mut points = vec![tilted(-0.0001, 0.), tilted(30., 0.), tilted(15., 25.)];
    let original = loop_geometry(points.clone(), tilted);
    points.insert(1, tilted(0., 0.));
    let split = loop_geometry(points, tilted);
    compare_draws(&original, &split);
    for g in [original, split] {
        let mut world = fixed(false, false, 6., 18.);
        world.geometry = g;
        (world.zones, world.slabs) = inherited(&world.geometry, 0).unwrap();
        world.validate_fronts().unwrap();
    }
}

#[test]
fn reversed_bend_rejects_even_a_sub_tolerance_join_gap() {
    let mut world = fixed(true, true, 6., 18.);
    let zone = &mut world.zones[0];
    zone.segments = zone.segments.iter().rev().map(|s| s.reversed()).collect();
    world.validate_fronts().unwrap();
    world.zones[0].segments[1].interval[0] = 1e-14;
    assert!(world.validate_fronts().is_err());
}

#[test]
fn a_shallow_bend_survives_nearby_samples_on_either_side_and_cyclic_reindexing() {
    let [a, b, c, d] = [
        tilted(-10., 0.),
        tilted(0., 0.),
        tilted(30., 0.0003),
        tilted(15., 25.),
    ];
    let original = loop_geometry(vec![a, b, c, d], tilted);
    let before = tilted(-0.000004, 0.);
    let after = original
        .minor_arc_point(EdgeId(1), 0.000004_f64.to_radians() / b.angle(c))
        .unwrap();
    let farther = original.minor_arc_point(EdgeId(1), 0.5).unwrap();
    for mut samples in [
        vec![a, before, b, c, d],
        vec![a, b, after, c, d],
        vec![a, tilted(-5., 0.), before, b, after, farther, c, d],
    ] {
        for _ in 0..samples.len() {
            let split = loop_geometry(samples.clone(), tilted);
            compare_draws(&original, &split);
            let mut world = fixed(false, false, 6., 18.);
            world.geometry = split;
            (world.zones, world.slabs) = inherited(&world.geometry, 0).unwrap();
            world.validate_fronts().unwrap();
            samples.rotate_left(1);
        }
    }
}

#[test]
fn interpolated_points_cannot_displace_the_reference_at_a_nearly_flat_turn() {
    for latitude in [0.0000003, 0.00000029, 0.00000031] {
        let [a, b, c, d] = [
            tilted(-10., 0.),
            tilted(0., 0.),
            tilted(30., latitude),
            tilted(15., 25.),
        ];
        let original = loop_geometry(vec![a, b, c, d], tilted);
        for f in [0.999999903, 0.999999902, 0.999999904] {
            let p = original.minor_arc_point(EdgeId(0), f).unwrap();
            let q = original.minor_arc_point(EdgeId(1), 1. - f).unwrap();
            for mut points in [
                vec![a, p, b, c, d],
                vec![a, b, q, c, d],
                vec![a, p, b, q, c, d],
            ] {
                let split = loop_geometry(points.clone(), tilted);
                compare_draws(&original, &split);
                points.rotate_left(2);
                compare_draws(&original, &loop_geometry(points, tilted));
                let mut world = fixed(false, false, 6., 18.);
                world.geometry = split;
                (world.zones, world.slabs) = inherited(&world.geometry, 0).unwrap();
                world.validate_fronts().unwrap();
            }
        }
        let mut world = fixed(false, false, 6., 18.);
        world.geometry = original;
        (world.zones, world.slabs) = inherited(&world.geometry, 0).unwrap();
        world.validate_fronts().unwrap();
    }
}

#[test]
fn weak_and_tied_harmonics_preserve_both_closed_tips_across_axis_rotations() {
    for rotation in 0..3 {
        let rotate = |p: Direction| {
            if rotation == 0 {
                return p;
            }
            let mut xyz = p.xyz();
            xyz.rotate_left(rotation);
            Direction::from_xyz(xyz).unwrap()
        };
        let witness = |_: f64, y: f64| rotate(at(90., if y > 0. { 0. } else { -30. }));
        let c = 90.0001;
        let rectangle = [
            at(c - 15., -10.),
            at(c + 15., -10.),
            at(c + 15., 10.),
            at(c - 15., 10.),
        ];
        // Equal X and Z harmonics before rotation. Y has no first harmonic.
        let square = [[1., 4., -1.], [-1., 4., -1.], [-1., 4., 1.], [1., 4., 1.]]
            .map(|xyz| Direction::from_xyz(xyz).unwrap());
        for ring in [rectangle, square] {
            let points = ring.map(rotate).to_vec();
            check_resampling(points, witness, 0.4);
        }
    }
}

fn check_resampling(
    points: Vec<Direction>,
    witness: impl Fn(f64, f64) -> Direction,
    fraction: f64,
) {
    let original = loop_geometry(points.clone(), &witness);
    let (zones, slabs) = inherited(&original, 0).unwrap();
    let mut subdivided = points.clone();
    subdivided.insert(1, original.minor_arc_point(EdgeId(0), fraction).unwrap());
    for mut vertices in [points, subdivided] {
        for _ in 0..vertices.len() {
            let mut world = fixed(false, false, 6., 18.);
            world.geometry = loop_geometry(vertices.clone(), &witness);
            let g = &world.geometry;
            (world.zones, world.slabs) = inherited(g, 0).unwrap();
            world.validate_fronts().unwrap();
            assert_eq!(world.slabs, slabs);
            compare_draws(&original, g);
            for (old, new) in zones.iter().zip(&world.zones) {
                let tips = old.probe_directions(&original).unwrap();
                let current = new.probe_directions(g).unwrap();
                for i in [1, 3] {
                    let p = tips[i];
                    assert!(p.angle(current[i]) <= TOLERANCE);
                    let hit = new.contact_at(g, &g.locate(p, 0.).unwrap(), p).unwrap();
                    assert_eq!(
                        (hit.zone, hit.lower_bank, Some(hit.slab), hit.upper_plate),
                        (old.id, old.lower_bank, old.slab, old.upper_plate)
                    );
                }
            }
            vertices.rotate_left(1);
        }
    }
}

#[test]
fn nearly_antipodal_legs_preserve_the_original_contacts() {
    for gap in [0.000001, 0.00001, 0.0001, 0.001] {
        let points = vec![at(0., 0.), at(180. - gap, 0.), at(90., 30.)];
        check_resampling(points, |_, y| at(90., if y > 0. { 10. } else { -30. }), 0.4);
    }
}

#[test]
fn near_equal_axis_amplitudes_cannot_change_the_crossing() {
    for i in [1256, 1257, 1258] {
        let k = 1. + i as f64 * f64::EPSILON;
        let points = [[1., 4., -k], [-1., 4., -k], [-1., 4., k], [1., 4., k]]
            .map(|xyz| Direction::from_xyz(xyz).unwrap())
            .to_vec();
        for fraction in [0.4, 0.5, 0.6] {
            check_resampling(
                points.clone(),
                |_, y| at(90., if y > 0. { 0. } else { -30. }),
                fraction,
            );
        }
    }
}

#[test]
fn rotated_nearly_antipodal_subarcs_keep_the_parent_plane_and_tip_contacts() {
    let points = vec![tilted(0., 0.), tilted(179.999999, 0.), tilted(90., 30.)];
    let witness = |_: f64, y: f64| tilted(90., if y > 0. { 10. } else { -30. });
    let original = loop_geometry(points.clone(), witness);
    let parent = original.minor_arc_normal(EdgeId(0)).unwrap();
    for fraction in [1e-6, 1e-7, 1e-8, 0.4, 0.9999999, 0.99999999] {
        check_resampling(points.clone(), witness, fraction);
        let mut split = points.clone();
        let p = original.minor_arc_point(EdgeId(0), fraction).unwrap();
        assert_eq!(original.locate(p, 0.).unwrap(), Location::Edge(EdgeId(0)));
        split.insert(1, p);
        let g = loop_geometry(split, witness);
        for edge in [EdgeId(0), EdgeId(1)] {
            let leg = inherited::leg(
                &g,
                EdgeUse {
                    edge,
                    forward: true,
                },
            )
            .unwrap();
            assert!(leg.lower_to_upper.angle(parent) <= TOLERANCE);
            assert!(leg.reversed().lower_to_upper.angle(parent) <= TOLERANCE);
            for f in [0.1, 0.5, 0.9] {
                let m = leg.direction(&g, f).unwrap();
                assert!(chart::dot(m.xyz(), leg.lower_to_upper.xyz()).abs() <= TOLERANCE);
                assert_eq!(g.locate(m, 0.).unwrap(), Location::Edge(edge));
                assert_eq!(original.locate(m, 0.).unwrap(), Location::Edge(EdgeId(0)));
            }
        }
        for world in [&original, &g] {
            let (zones, _) = inherited(world, 0).unwrap();
            for s in zones.iter().flat_map(|z| &z.segments) {
                let mid = s.direction(world, 0.5).unwrap();
                assert!(chart::dot(mid.xyz(), s.lower_to_upper.xyz()).abs() <= TOLERANCE);
            }
        }
    }
}

#[test]
fn a_resolved_turn_retains_distinct_support_planes() {
    let g = loop_geometry(
        vec![
            tilted(-10., 0.),
            tilted(0., 0.),
            tilted(30., 0.0000003),
            tilted(15., 25.),
        ],
        tilted,
    );
    let [a, b] = [0, 1].map(|i| g.minor_arc_normal(EdgeId(i)).unwrap());
    assert!(a.angle(b) > TOLERANCE);
}

#[test]
fn nearly_antipodal_split_next_to_a_bend_keeps_both_tips() {
    let witness = |_: f64, y: f64| tilted(90., if y > 0. { 10. } else { -30. });
    for latitude in [0.0000029, 0.000003, 0.0000031] {
        let points = vec![
            tilted(0., 0.),
            tilted(179.999999, 0.),
            tilted(90., 30.),
            tilted(-10., latitude),
        ];
        check_resampling(points, witness, 1e-8);
    }
}

#[test]
fn short_leg_beside_a_shallow_turn_retains_its_own_bank_normal_after_repeated_splits() {
    use crate::geometry::SurfaceRecords;
    let [a, b, c, d] = [
        tilted(-10., 0.),
        tilted(0., 0.),
        tilted(30., 0.0000003),
        tilted(15., 25.),
    ];
    let original = loop_geometry(vec![a, b, c, d], tilted);
    let (zones, slabs) = inherited(&original, 2).unwrap();
    let [left, right] = [0, 1].map(|i| original.minor_arc_normal(EdgeId(i)).unwrap());
    assert!(left.angle(right) > TOLERANCE);
    for f in [0.999999902, 0.999999903, 0.999999904] {
        let sample = original.minor_arc_point(EdgeId(0), f).unwrap();
        let first = loop_geometry(vec![a, sample, b, c, d], tilted);
        let another = first.minor_arc_point(EdgeId(1), 0.5).unwrap();
        for points in [vec![a, sample, b, c, d], vec![a, sample, another, b, c, d]] {
            let count = points.len() - 3;
            let surface = loop_geometry(points, tilted);
            let bytes = serde_json::to_vec(&surface.records()).unwrap();
            let copy = serde_json::from_slice::<SurfaceRecords>(&bytes)
                .unwrap()
                .restore()
                .unwrap();
            for g in [&surface, &copy] {
                let (new, after) = inherited(g, 2).unwrap();
                assert_eq!(slabs, after);
                assert!(
                    right.angle(g.minor_arc_normal(EdgeId(count as u64)).unwrap()) <= TOLERANCE
                );
                for i in 1..count {
                    let s = new[0]
                        .segments
                        .iter()
                        .find(|s| s.traversal.edge == EdgeId(i as u64))
                        .unwrap();
                    let p = s.direction(g, 0.5).unwrap();
                    let old = zones[0]
                        .contact_at(&original, &original.locate(p, 0.).unwrap(), p)
                        .unwrap();
                    assert!(s.lower_to_upper.angle(old.segment.lower_to_upper) <= TOLERANCE);
                    assert!(left.angle(s.lower_to_upper) <= TOLERANCE);
                }
            }
        }
    }
}

#[test]
fn sampling_an_inferred_plane_preserves_plain_neighbors_and_contacts() {
    use crate::geometry::SurfaceRecords;
    let witness = |_: f64, y: f64| tilted(90., if y > 0. { 10. } else { -30. });
    let points = vec![
        tilted(0., 0.),
        tilted(0.00001, 0.),
        tilted(179.999999, 0.),
        tilted(90., 30.),
    ];
    let original = loop_geometry(points.clone(), witness);
    let normal = original.minor_arc_normal(EdgeId(0)).unwrap();
    let (zones, _) = inherited(&original, 0).unwrap();
    for first in [0, 1] {
        let mut vertices = points.clone();
        for edge in [first, first + 1, first, if first == 0 { 4 } else { 0 }] {
            let g = loop_geometry(vertices.clone(), witness);
            vertices.insert(
                edge + 1,
                g.minor_arc_point(EdgeId(edge as u64), 0.4).unwrap(),
            );
            let mut rotated = vertices.clone();
            for offset in 0..vertices.len() {
                let surface = loop_geometry(rotated.clone(), witness);
                let bytes = serde_json::to_vec(&surface.records()).unwrap();
                let copy = serde_json::from_slice::<SurfaceRecords>(&bytes)
                    .unwrap()
                    .restore()
                    .unwrap();
                let mut malformed: serde_json::Value = serde_json::from_slice(&bytes).unwrap();
                let sample = malformed["vertices"]
                    .as_array_mut()
                    .unwrap()
                    .iter_mut()
                    .find(|v| v["direction"]["support"].is_array())
                    .unwrap();
                let support = &mut sample["direction"]["support"];
                support[1] = support[0].clone();
                assert!(serde_json::from_value::<SurfaceRecords>(malformed).is_err());
                for geometry in [surface, copy] {
                    let mut world = fixed(false, false, 6., 18.);
                    world.geometry = geometry;
                    let g = &world.geometry;
                    compare_draws(&original, g);
                    for i in 0..vertices.len() - 2 {
                        let id = (i + vertices.len() - offset) % vertices.len();
                        assert!(
                            normal.angle(g.minor_arc_normal(EdgeId(id as u64)).unwrap())
                                <= TOLERANCE
                        );
                    }
                    (world.zones, world.slabs) = inherited(g, 0).unwrap();
                    world.validate_fronts().unwrap();
                    for (old, new) in zones.iter().zip(&mut world.zones) {
                        let tips = old.probe_directions(&original).unwrap();
                        for i in [1, 3] {
                            let p = tips[i];
                            let loc = g.locate(p, 0.).unwrap();
                            assert!(new.contact_at(g, &loc, p).is_some());
                        }
                        new.segments = new.segments.iter().rev().map(|s| s.reversed()).collect();
                        for i in [1, 3] {
                            let p = tips[i];
                            assert!(new.contact_at(g, &g.locate(p, 0.).unwrap(), p).is_some());
                        }
                    }
                    world.validate_fronts().unwrap();
                }
                rotated.rotate_left(1);
            }
        }
    }
}

#[test]
fn sampling_before_a_bend_preserves_neighbors_tips_and_bank_normals() {
    use crate::geometry::SurfaceRecords;
    for (seed, end, apex) in [(0, 179.999999, 30.), (2, 30., 25.)] {
        let witness = |x: f64, y: f64| {
            if seed == 0 {
                tilted(90., if y > 0. { 10. } else { -30. })
            } else {
                tilted(x, y)
            }
        };
        let mut points = vec![
            tilted(-10., 0.0000003),
            tilted(0., 0.),
            tilted(0.00001, 0.),
            tilted(end, 0.),
            tilted(if seed == 0 { 90. } else { 15. }, apex),
        ];
        let mut old = fixed(false, false, 6., 18.);
        old.geometry = loop_geometry(points.clone(), witness);
        (old.zones, old.slabs) = inherited(&old.geometry, seed).unwrap();
        old.validate_fronts().unwrap();
        let sample = old.geometry.minor_arc_point(EdgeId(0), 0.4).unwrap();
        points.insert(1, sample);
        let surface = loop_geometry(points, witness);
        let bytes = serde_json::to_vec(&surface.records()).unwrap();
        let restored = serde_json::from_slice::<SurfaceRecords>(&bytes)
            .unwrap()
            .restore()
            .unwrap();
        for geometry in [surface, restored] {
            let mut world = fixed(false, false, 6., 18.);
            world.geometry = geometry;
            let g = &world.geometry;
            (world.zones, world.slabs) = inherited(g, seed).unwrap();
            world.validate_fronts().unwrap();
            assert_eq!(old.slabs, world.slabs);
            compare_draws(&old.geometry, g);
            for edge in 1..5 {
                let before = old.geometry.minor_arc_normal(EdgeId(edge)).unwrap();
                let after = g.minor_arc_normal(EdgeId(edge + 1)).unwrap();
                assert!(before.angle(after) <= TOLERANCE);
            }
            let mut checked_short = false;
            for (a, b) in old.zones.iter().zip(&world.zones) {
                let tips = a.probe_directions(&old.geometry).unwrap();
                for p in [tips[1], tips[3]] {
                    assert!(b.contact_at(g, &g.locate(p, 0.).unwrap(), p).is_some());
                }
                for leg in a.segments.iter().filter(|s| s.traversal.edge == EdgeId(1)) {
                    let p = leg.direction(&old.geometry, 0.5).unwrap();
                    let hit = b.contact_at(g, &g.locate(p, 0.).unwrap(), p).unwrap();
                    assert!(leg.lower_to_upper.angle(hit.segment.lower_to_upper) <= TOLERANCE);
                    checked_short = true;
                }
            }
            if seed == 2 {
                assert!(checked_short);
            }
        }
    }
}

#[test]
fn inherited_contacts_survive_every_loop_origin_and_orientation() {
    for seed in [0, 2] {
        let long = seed == 0;
        let points = vec![
            tilted(-10., 1163. * 1e-9),
            tilted(0., 0.),
            tilted(0.00001, 0.),
            if long {
                tilted(179.999999, 0.)
            } else {
                tilted(30., 0.)
            },
            if long {
                tilted(90., 30.)
            } else {
                tilted(15., 25.)
            },
        ];
        let build = |points, reversed| {
            let mut w = fixed(false, false, 6., 18.);
            w.geometry = oriented_loop(
                points,
                |x, y| {
                    if long {
                        tilted(90., if y > 0. { 10. } else { -30. })
                    } else {
                        tilted(x, y)
                    }
                },
                reversed,
            );
            (w.zones, w.slabs) = inherited(&w.geometry, seed).unwrap();
            w.validate_fronts().unwrap();
            w
        };
        let original = build(points.clone(), false);
        assert_eq!(original.zones.len(), if long { 2 } else { 1 });
        if !long {
            assert!(
                original.zones[0]
                    .segments
                    .iter()
                    .any(|s| s.traversal.edge == EdgeId(1))
            );
        }
        for reversed in [false, true] {
            let mut order = points.clone();
            if reversed {
                order.reverse();
            }
            for offset in 0..order.len() {
                let mut w = build(order.clone(), reversed);
                order.rotate_left(1);
                for restored in [false, true] {
                    if restored {
                        let bytes = serde_json::to_vec(&(w.geometry.records(), &w.zones, &w.slabs))
                            .unwrap();
                        let (records, zones, slabs): (
                            crate::geometry::SurfaceRecords,
                            Vec<Zone>,
                            Vec<Slab>,
                        ) = serde_json::from_slice(&bytes).unwrap();
                        w.geometry = records.restore().unwrap();
                        w.zones = zones;
                        w.slabs = slabs;
                        w.validate_fronts().unwrap();
                    }
                    let case = format!(
                        "seed={seed} reversed={reversed} offset={offset} restored={restored}"
                    );
                    check_original_contacts(&original, &w, &case);
                }
            }
        }
    }
}

fn check_original_contacts(
    original: &crate::initial_world::InitialWorld,
    w: &crate::initial_world::InitialWorld,
    case: &str,
) {
    const LIMIT: f64 = 2e-12;
    let contacts = |w: &crate::initial_world::InitialWorld, p: Direction| {
        let location = w.geometry.locate(p, 0.).unwrap();
        w.zones
            .iter()
            .filter_map(|z| z.contact_at(&w.geometry, &location, p))
            .collect::<Vec<_>>()
    };
    assert_eq!(original.slabs, w.slabs);
    assert_eq!(original.zones.len(), w.zones.len());
    for (z, t) in original.zones.iter().zip(&w.zones) {
        assert_eq!(
            (z.id, z.date, z.upper_plate, z.lower_bank, z.slab),
            (t.id, t.date, t.upper_plate, t.lower_bank, t.slab)
        );
        let [before, start, _, end, after] = z.probe_directions(&original.geometry).unwrap();
        let [_, a, _, b, _] = t.probe_directions(&w.geometry).unwrap();
        assert!(start.angle(a) <= LIMIT && end.angle(b) <= LIMIT, "{case}");
        for p in [before, after] {
            assert!(
                contacts(original, p).is_empty() && contacts(w, p).is_empty(),
                "{case}"
            );
        }
        let check = |p| {
            let [expected]: [FrontContact; 1] = contacts(original, p).try_into().unwrap();
            let [hit]: [FrontContact; 1] = contacts(w, p).try_into().expect(case);
            let identity = |h: FrontContact| {
                (
                    h.zone,
                    h.upper_plate,
                    h.lower_bank,
                    h.slab,
                    h.segment.upper(),
                    h.segment.lower(),
                )
            };
            assert_eq!(expected.zone, z.id);
            assert_eq!(identity(expected), identity(hit), "{case}");
            assert!(
                expected
                    .segment
                    .lower_to_upper
                    .angle(hit.segment.lower_to_upper)
                    <= LIMIT,
                "{case}"
            );
        };
        check(start);
        check(end);
        for s in &z.segments {
            let p = s.direction(&original.geometry, 0.5).unwrap();
            check(p);
            let normal = s.lower_to_upper.xyz();
            for delta in [-1e-10, 1e-10] {
                let off =
                    Direction::from_xyz(std::array::from_fn(|i| p.xyz()[i] + delta * normal[i]))
                        .unwrap();
                assert!(
                    contacts(original, off).is_empty() && contacts(w, off).is_empty(),
                    "{case}"
                );
            }
        }
    }
}
