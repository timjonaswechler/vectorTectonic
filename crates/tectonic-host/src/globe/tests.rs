mod free_geometry;

use super::session::{GlobeSession, Observation, Witness};
use tectonic_core::{
    geometry::{Direction, EdgeUse, Feature, Location},
    initial_world::{
        Crust, DATE, FaceKey, HEIGHT_BOUND_M, InitialWorld, Knowledge, Origin, P, POSITION_BOUND_M,
        Reading, SurfaceWater, UnknownReason,
    },
};

fn direction(xyz: [f64; 3]) -> Direction {
    Direction::from_xyz(xyz).unwrap()
}

fn keys(reading: &Reading) -> Vec<FaceKey> {
    reading
        .sectors
        .iter()
        .map(|side| side.material.chart.unwrap())
        .collect()
}

#[test]
fn seed_zero_witnesses_and_pin_match_the_worked_example_and_headless_reads() {
    let headless = InitialWorld::cube_fixture(0).unwrap();
    let mut session = GlobeSession::cube_fixture(0).unwrap();
    for (witness, probe) in [
        (Witness::Interior, direction([24.0, 2.0, 1.0])),
        (Witness::Edge, direction([6.0, 1.0, -0.5])),
        (Witness::Vertex, direction([6.0, 1.0, 0.0])),
    ] {
        session.select_witness(witness).unwrap();
        let selection = session.fixed.as_ref().unwrap();
        let reference = headless.locate(DATE, probe, 0.0).unwrap();
        let reading = &selection.reading;
        assert_eq!(selection.observation.uncertainty_m, 0.0);
        let chord = reading
            .direction
            .xyz()
            .into_iter()
            .zip(probe.xyz())
            .map(|(a, b)| (a - b).powi(2))
            .sum::<f64>()
            .sqrt();
        let displacement_m = 2.0 * (chord / 2.0).asin() * headless.geometry().radius_m();
        assert!(displacement_m <= POSITION_BOUND_M);
        assert_eq!(reading.location, reference.location);
        assert_eq!(reading.fronts, reference.fronts);
        assert_eq!(reading.date, DATE);
        assert_eq!(reading.water_level_m, 0.0);
        assert_eq!(keys(reading), keys(&reference));
        assert_eq!(reading.sectors.len(), reference.sectors.len());

        for (side, expected) in reading.sectors.iter().zip(reference.sectors) {
            assert_eq!(side.material, expected.material);
            assert_eq!(side.edge_use, expected.edge_use);
            assert_eq!(side.edge_neighbors, expected.edge_neighbors);
            assert_eq!(side.vertex_only_neighbors, expected.vertex_only_neighbors);
            assert_eq!(side.excess_k, expected.excess_k);
            assert_eq!(side.anomaly, expected.anomaly);
            assert_eq!(side.material.crust, Crust::Continental);
            assert_eq!(side.material.carrier, P);
            assert_eq!(side.material.origin, Origin::InitialInventory);
            assert_eq!(
                side.material.formation_year,
                Knowledge::Unknown(UnknownReason::OmittedPrehistory)
            );
            assert!(side.material.cover.is_empty());
            assert!((side.ground_m - 240.0).abs() <= HEIGHT_BOUND_M);
            assert_eq!(side.water, SurfaceWater::Dry);
            assert_eq!(side.last_event, None);
        }

        let face = FaceKey::plus_x;
        match witness {
            Witness::Interior => {
                assert_eq!(
                    reading.location,
                    Location::Face(face(0, 0).face_id().unwrap())
                );
                let side = &reading.sectors[0];
                assert_eq!(side.material.core, None);
                assert_eq!(side.excess_k, 0.0);
                assert_eq!(
                    side.edge_neighbors,
                    [face(-1, 0), face(1, 0), face(0, -1), face(0, 1)]
                        .map(|key| key.face_id().unwrap())
                        .into()
                );
                let warm = face(1, -1).face_id().unwrap();
                assert!(!side.edge_neighbors.contains(&warm));
                assert!(side.vertex_only_neighbors.contains(&warm));
                assert!(
                    side.edge_neighbors
                        .contains(&session.neighboring_view().unwrap())
                );
            }
            Witness::Edge => {
                let Location::Edge(edge) = reading.location else {
                    panic!("expected edge")
                };
                assert_eq!(edge, headless.edge_id([6, 1, -1], [6, 1, 0]).unwrap());
                assert_eq!(keys(reading), [face(0, -1), face(1, -1)]);
                assert_eq!(
                    reading
                        .sectors
                        .iter()
                        .map(|side| side.excess_k)
                        .collect::<Vec<_>>(),
                    [0.0, 20.0]
                );
                let reversed = reading
                    .oriented_edge(EdgeUse {
                        edge,
                        forward: false,
                    })
                    .unwrap();
                assert_eq!(reversed.map(|side| side.excess_k), [20.0, 0.0]);
            }
            Witness::Vertex => {
                assert_eq!(
                    reading.location,
                    Location::Vertex(headless.vertex_id([6, 1, 0]).unwrap())
                );
                let mut actual = keys(reading);
                let start = actual.iter().position(|key| *key == face(0, -1)).unwrap();
                actual.rotate_left(start);
                assert_eq!(actual, [face(0, -1), face(1, -1), face(1, 0), face(0, 0)]);
                assert_eq!(
                    reading
                        .sectors
                        .iter()
                        .filter(|side| side.excess_k != 0.0)
                        .map(|side| (side.material.chart.unwrap(), side.excess_k))
                        .collect::<Vec<_>>(),
                    [(face(1, -1), 20.0)]
                );
            }
        }
    }

    let marker = headless.tracked_marker();
    session.pin(marker).unwrap();
    assert_eq!(session.pinned, Some(headless.follow(DATE, marker).unwrap()));
    assert_eq!(session.fixed.as_ref().unwrap().reading.sectors.len(), 4);
    assert_eq!(session.pinned.as_ref().unwrap().reading.sectors.len(), 1);
    assert!(session.world().events().is_empty());
}

#[test]
fn uncertainty_and_seed_replacement_cannot_leak_an_old_selection() {
    let mut session = GlobeSession::cube_fixture(0).unwrap();
    let edge = Witness::Edge.direction(session.world());
    let pick = Observation {
        direction: edge,
        uncertainty_m: 100.0,
    };
    session.select(pick).unwrap();
    let selected = &session.fixed.as_ref().unwrap().reading;
    assert_eq!(
        *selected,
        session.world().locate(DATE, edge, 100.0).unwrap()
    );
    assert!(selected.sectors.is_empty());
    let Location::Uncertain { candidates, .. } = &selected.location else {
        panic!("a cursor-sized region straddles both sides of the edge");
    };
    for key in [FaceKey::plus_x(0, -1), FaceKey::plus_x(1, -1)] {
        assert!(candidates.contains(&Feature::Face(key.face_id().unwrap())));
    }

    session.pin(session.world().tracked_marker()).unwrap();
    assert!(session.replace(-1).is_err());
    assert!(session.replace(65536).is_err());
    assert_eq!(session.world().report().seed, 0);
    assert!(session.fixed.is_some());
    assert!(session.pinned.is_some());

    session.replace(1).unwrap();
    assert_eq!(session.world().report().seed, 1);
    assert!(session.fixed.is_none());
    assert!(session.pinned.is_none());
    session.select_witness(Witness::Interior).unwrap();
    assert_eq!(
        keys(&session.fixed.as_ref().unwrap().reading),
        [FaceKey::plus_x(0, 0)]
    );
    assert_ne!(
        session.world().fixed_direction(),
        direction([24.0, 2.0, 1.0])
    );
    assert_eq!(session.world().geometry().date(), DATE);
    assert!(session.world().events().is_empty());
}

#[test]
fn orbit_rays_pick_the_front_of_the_sphere_and_forward_boundary_uncertainty() {
    use super::orbit::{Orbit, scene_point, sphere_observation};
    use bevy::prelude::Vec2;

    let mut session = GlobeSession::cube_fixture(0).unwrap();
    let radius_m = session.world().geometry().radius_m();
    let mut orbit = Orbit::new(session.world().fixed_direction());
    for (delta, zoom) in [(Vec2::ZERO, 0.0), (Vec2::new(34.0, -18.0), 2.0)] {
        orbit.rotate(delta);
        orbit.zoom(zoom);
        let eye = orbit.transform().translation.as_dvec3();
        assert!(sphere_observation(eye, eye.normalize(), 0.001, radius_m).is_none());
        for witness in [Witness::Interior, Witness::Edge, Witness::Vertex] {
            let target = witness.direction(session.world());
            let scene = scene_point(target).as_dvec3();
            let ray = (scene - eye).normalize();
            let pick = sphere_observation(eye, ray, 0.001, radius_m).unwrap();
            assert!(pick.uncertainty_m > 0.0);
            let actual = pick.direction.xyz();
            assert!(
                actual
                    .into_iter()
                    .zip(target.xyz())
                    .all(|(a, b)| (a - b).abs() < 1e-6)
            );
            session.select(pick).unwrap();
            let displayed = &session.fixed.as_ref().unwrap().reading;
            assert_eq!(
                *displayed,
                session
                    .world()
                    .locate(DATE, pick.direction, pick.uncertainty_m)
                    .unwrap()
            );
            if witness == Witness::Interior {
                assert_eq!(keys(displayed), [FaceKey::plus_x(0, 0)]);
            } else {
                assert!(matches!(displayed.location, Location::Uncertain { .. }));
                assert!(displayed.sectors.is_empty());
            }
        }
    }
    assert_eq!(session.world().geometry().date(), DATE);
    assert!(session.world().events().is_empty());
}

#[test]
fn layers_and_neighboring_view_rebuilds_preserve_the_same_three_world_reads() {
    use super::scene::{Layer, build_meshes, visible_faces};

    let mut session = GlobeSession::cube_fixture(0).unwrap();
    let witnesses = [Witness::Interior, Witness::Edge, Witness::Vertex];
    let expected = witnesses.map(|witness| {
        session.select_witness(witness).unwrap();
        session.fixed.as_ref().unwrap().reading.clone()
    });
    let tracked = session.world().tracked_marker();
    session.pin(tracked).unwrap();
    let pin = session.pinned.clone();
    session.select_witness(Witness::Edge).unwrap();
    let hidden = session.neighboring_view().unwrap();
    let initial_cells = visible_faces(session.world(), None).count();
    let initial_count = build_meshes(
        session.world(),
        Layer::Crust,
        true,
        visible_faces(session.world(), None),
    )[0]
    .count_vertices();

    for layer in Layer::ALL {
        let visible: Vec<_> = visible_faces(session.world(), Some(hidden)).collect();
        assert_eq!(visible.len(), initial_cells - 1);
        assert!(!visible.contains(&hidden));
        let [mesh, _] = build_meshes(session.world(), layer, true, visible.into_iter().rev());
        if layer == Layer::Crust {
            assert_eq!(mesh.count_vertices(), initial_count - 150);
        }
        assert!(mesh.count_vertices() > 0);
        for (witness, expected) in witnesses.iter().zip(&expected).rev() {
            session.select_witness(*witness).unwrap();
            assert_eq!(&session.fixed.as_ref().unwrap().reading, expected);
        }
        assert_eq!(session.pinned, pin);
    }

    assert_eq!(session.world().geometry().date(), DATE);
    assert!(session.world().events().is_empty());
}

#[test]
fn an_uncertain_front_pick_offers_an_exact_core_witness_with_both_banks_and_polarity() {
    use super::session::exact_feature;
    use tectonic_core::initial_world::E;

    let mut session = GlobeSession::cube_fixture(0).unwrap();
    let zone = session
        .world()
        .zones()
        .iter()
        .find(|zone| zone.lower_plate == E)
        .unwrap();
    let expected_segment = zone.segments[1];
    let edge = expected_segment.traversal.edge;
    let feature = Feature::Edge(edge);
    let exact = exact_feature(session.world(), feature).unwrap();
    session
        .select(Observation {
            uncertainty_m: 500.0,
            ..exact
        })
        .unwrap();

    let reading = &session.fixed.as_ref().unwrap().reading;
    let Location::Uncertain { candidates, .. } = &reading.location else {
        panic!("a cursor observation on the active front must be uncertain");
    };
    assert!(candidates.contains(&feature));
    assert!(reading.fronts.is_empty());

    session
        .select(exact_feature(session.world(), feature).unwrap())
        .unwrap();
    let reading = &session.fixed.as_ref().unwrap().reading;
    assert_eq!(reading.location, Location::Edge(edge));
    assert_eq!(
        reading.fronts.as_slice(),
        &[(tectonic_core::initial_world::ZoneId::East, expected_segment)]
    );
    let banks = reading.oriented_edge(expected_segment.traversal).unwrap();
    assert_eq!(banks.map(|side| side.material.carrier), [P, E]);
    assert_eq!(
        banks.map(|side| side.material.id),
        [expected_segment.upper(), expected_segment.lower()]
    );
    assert!(banks.into_iter().all(|side| {
        (side.ground_m + 3800.0).abs() <= HEIGHT_BOUND_M
            && matches!(side.water, SurfaceWater::Sea { depth_m } if (depth_m - 3800.0).abs() <= HEIGHT_BOUND_M)
    }));
}

#[test]
fn normal_globe_and_headless_share_vector_witnesses_across_seed_and_view_changes() {
    use super::{
        orbit::{Orbit, sphere_observation},
        scene::{Layer, build_meshes, visible_faces},
    };
    use bevy::prelude::Vec2;

    let mut session = GlobeSession::new(0).unwrap();
    for seed in [0, 64] {
        session.replace(seed).unwrap();
        assert!(session.fixed.is_none() && session.pinned.is_none());
        let headless = InitialWorld::create(seed).unwrap();
        assert!(!session.world().is_cube_fixture());
        for witness in [Witness::Interior, Witness::Edge, Witness::Vertex] {
            session.select_witness(witness).unwrap();
            let fixed = session.fixed.as_ref().unwrap();
            assert_eq!(
                fixed.reading,
                headless
                    .locate(DATE, fixed.observation.direction, 0.0)
                    .unwrap()
            );
            assert!(
                fixed
                    .reading
                    .sectors
                    .iter()
                    .all(|side| side.material.chart.is_none())
            );
        }
        let marker = headless.tracked_marker();
        session.pin(marker).unwrap();
        assert_eq!(session.pinned, Some(headless.follow(DATE, marker).unwrap()));
        let mut orbit = Orbit::new(headless.fixed_direction());
        orbit.rotate(Vec2::new(25.0, -30.0));
        orbit.zoom(1.0);
        let transform = orbit.transform();
        let eye = transform.translation.as_dvec3();
        let ray = transform.forward().as_dvec3();
        let picked = sphere_observation(eye, ray, 0.0004, headless.geometry().radius_m()).unwrap();
        session.select(picked).unwrap();
        let neighbor = session.neighboring_view().unwrap();
        for layer in Layer::ALL {
            let [mesh, _] = build_meshes(
                session.world(),
                layer,
                false,
                visible_faces(session.world(), Some(neighbor)).rev(),
            );
            assert!(mesh.count_vertices() > 0);
            let fixed = session.fixed.as_ref().unwrap();
            assert_eq!(
                fixed.reading,
                headless
                    .locate(DATE, picked.direction, picked.uncertainty_m)
                    .unwrap()
            );
            assert_eq!(session.pinned, Some(headless.follow(DATE, marker).unwrap()));
        }
        assert!(session.replace(-1).is_err());
        assert_eq!(session.world().report().seed, seed as u16);
        assert!(session.fixed.is_some() && session.pinned.is_some());
    }
}

#[test]
fn vector_layers_paint_submerged_crust_and_draw_only_the_recorded_front() {
    use super::{
        orbit::scene_point,
        scene::{Layer, build_meshes, visible_faces},
    };
    use bevy::{mesh::VertexAttributeValues, prelude::Vec3};

    let mut session = GlobeSession::new(0).unwrap();
    for seed in [0, 64] {
        session.replace(seed).unwrap();
        let world = session.world();
        let geometry = world.geometry();
        let coast = world
            .materials()
            .iter()
            .find(|material| {
                material.crust == Crust::Continental
                    && geometry
                        .edge_neighbors(material.face)
                        .unwrap()
                        .iter()
                        .any(|id| world.material(*id).unwrap().crust == Crust::Oceanic)
            })
            .unwrap();
        let [high, low1, low2] = world.ground_triangles(coast.face).next().unwrap();
        let at_height = |height| {
            let f = (high.height_m - height) / (high.height_m - low1.height_m);
            direction(std::array::from_fn(|i| {
                (1.0 - f) * high.ray[i] + f * (low1.ray[i] + low2.ray[i]) / 2.0
            }))
        };
        let [land, shelf] = [at_height(100.0), at_height(-60.0)];
        let side = |at| world.locate(DATE, at, 0.0).unwrap().sectors.remove(0);
        assert_eq!(side(land).water, SurfaceWater::Dry);
        assert!(matches!(side(shelf).water, SurfaceWater::Sea { .. }));
        assert_eq!(side(land).material, side(shelf).material);
        let positions = |mesh: &bevy::mesh::Mesh| {
            let Some(VertexAttributeValues::Float32x3(positions)) =
                mesh.attribute(bevy::mesh::Mesh::ATTRIBUTE_POSITION)
            else {
                panic!("expected mesh positions")
            };
            positions.clone()
        };
        let color_at = |mesh: &bevy::mesh::Mesh, direction| {
            let ray = scene_point(direction);
            let Some(VertexAttributeValues::Float32x4(colors)) =
                mesh.attribute(bevy::mesh::Mesh::ATTRIBUTE_COLOR)
            else {
                panic!("expected mesh colors")
            };
            for (index, triangle) in positions(mesh).chunks_exact(3).enumerate() {
                let [a, b, c] = [triangle[0], triangle[1], triangle[2]].map(Vec3::from_array);
                let weights = [
                    ray.dot(b.cross(c)),
                    ray.dot(c.cross(a)),
                    ray.dot(a.cross(b)),
                ];
                let sum: f32 = weights.into_iter().sum();
                if sum > 0.0 && weights.into_iter().all(|w| w >= -3e-4 * sum) {
                    let colors = &colors[3 * index..3 * index + 3];
                    return std::array::from_fn::<_, 4, _>(|channel| {
                        colors
                            .iter()
                            .zip(weights)
                            .map(|(color, w)| color[channel] * w / sum)
                            .sum::<f32>()
                    });
                }
            }
            panic!("surface mesh did not cover probe")
        };
        let scene = |layer| build_meshes(world, layer, false, visible_faces(world, None));
        let [water, shore] = scene(Layer::Water);
        let [crust, crust_outline] = scene(Layer::Crust);
        let dry = color_at(&water, land);
        let wet = color_at(&water, shelf);
        assert!(dry[1] > dry[2] && wet[2] > wet[1]);
        let continental = color_at(&crust, shelf);
        assert!(
            continental
                .into_iter()
                .zip(color_at(&crust, land))
                .all(|(a, b)| (a - b).abs() < 1e-5)
        );
        assert!(shore.count_vertices() > 0 && crust_outline.count_vertices() > 0);
        let [_, fronts] = scene(Layer::Subduction);
        let Some(VertexAttributeValues::Float32x4(colors)) =
            fronts.attribute(bevy::mesh::Mesh::ATTRIBUTE_COLOR)
        else {
            panic!("expected front colors")
        };
        let amber = super::scene::rgb(0xffc583).extend(1.0).to_array();
        let near_front = |at| {
            let point = scene_point(at);
            positions(&fronts)
                .into_iter()
                .zip(colors)
                .any(|(vertex, color)| {
                    *color == amber && Vec3::from_array(vertex).normalize().distance(point) < 0.02
                })
        };
        for zone in world.zones() {
            let front = zone.segments[0];
            assert!(near_front(front.direction(geometry, 0.5).unwrap()));
            for fraction in [0.0, 1.0] {
                assert!(!near_front(
                    geometry
                        .minor_arc_point(front.traversal.edge, fraction)
                        .unwrap()
                ));
            }
        }
        let observation = Observation {
            direction: shelf,
            uncertainty_m: 0.0,
        };
        let exact = world.locate(DATE, shelf, 0.0).unwrap();
        session.select(observation).unwrap();
        assert_eq!(session.fixed.as_ref().unwrap().reading, exact);
    }
}

#[test]
fn long_ocean_boundaries_clear_the_surface_between_strip_vertices() {
    use super::{
        orbit::scene_point,
        scene::{Layer, build_meshes, rgb, visible_faces},
    };
    use bevy::{math::DVec3, mesh::VertexAttributeValues, prelude::Mesh};
    use tectonic_core::{
        geometry::EdgeId,
        initial_world::{E, W},
    };

    struct RadialTriangle {
        sides: [(DVec3, f64); 3],
        plane: DVec3,
        height: f64,
    }

    // The radial intersection comes from the planes of the actual rendered
    // triangles. Their stored vertices all sit at the specified radius even
    // when the triangle interiors dip below the globe.
    let triangles = |mesh: &Mesh, color: Option<[f32; 4]>| {
        let Some(VertexAttributeValues::Float32x3(positions)) =
            mesh.attribute(Mesh::ATTRIBUTE_POSITION)
        else {
            panic!("expected mesh positions");
        };
        let Some(VertexAttributeValues::Float32x4(colors)) = mesh.attribute(Mesh::ATTRIBUTE_COLOR)
        else {
            panic!("expected mesh colors");
        };
        positions
            .chunks_exact(3)
            .zip(colors.chunks_exact(3))
            .filter(|(_, colors)| color.is_none_or(|value| colors[0] == value))
            .map(|(positions, _)| {
                let [a, b, c] =
                    std::array::from_fn(|i| DVec3::from_array(positions[i].map(f64::from)));
                let normals = [b.cross(c), c.cross(a), a.cross(b)];
                let plane = normals.into_iter().sum::<DVec3>();
                let height = a.dot(normals[0]);
                RadialTriangle {
                    sides: normals.map(|normal| (normal, -2e-7 * normal.length())),
                    plane,
                    height,
                }
            })
            .collect::<Vec<_>>()
    };
    let radius = |triangles: &[RadialTriangle], ray: DVec3| {
        triangles
            .iter()
            .filter_map(|triangle| {
                let along = ray.dot(triangle.plane);
                (along > 0.0
                    && triangle
                        .sides
                        .iter()
                        .all(|(normal, bound)| ray.dot(*normal) >= *bound))
                .then(|| triangle.height / along)
            })
            .reduce(f64::max)
    };

    let mut buried = Vec::new();
    for seed in [0, 64] {
        let world = InitialWorld::create(seed).unwrap();
        let geometry = world.geometry();
        for layer in [Layer::Plates, Layer::Subduction] {
            let [surface, outlines] =
                build_meshes(&world, layer, false, visible_faces(&world, None));
            let surface = triangles(&surface, None);
            let plate_color = rgb(0xa1ced5).extend(1.0).to_array();
            let strips = triangles(&outlines, Some(plate_color));
            let Some(VertexAttributeValues::Float32x3(line_vertices)) =
                outlines.attribute(Mesh::ATTRIBUTE_POSITION)
            else {
                panic!("expected outline positions");
            };
            for edge in [EdgeId(48), EdgeId(49)] {
                let [left, right] = geometry
                    .incidence(edge)
                    .unwrap()
                    .map(|side| world.material(side.face).unwrap().carrier);
                assert!((left == W && right == E) || (left == E && right == W));
                let at = |fraction| {
                    scene_point(geometry.minor_arc_point(edge, fraction).unwrap())
                        .as_dvec3()
                        .normalize()
                };
                let [start, end] = [at(0.0), at(1.0)];
                let normal = start.cross(end).normalize();
                for center in [start, end] {
                    for lateral in [-0.002, 0.002] {
                        let corner = (center + lateral * normal).normalize() * 1.001;
                        assert!(
                            line_vertices.iter().any(|point| {
                                DVec3::from_array(point.map(f64::from)).distance(corner) < 2e-6
                            }),
                            "strip must retain its endpoint, width and radius"
                        );
                    }
                }
                let length = start.angle_between(end);
                let mut worst = None;
                for fraction in (1..96)
                    .map(|i| f64::from(i) / 96.0)
                    .chain([0.8515 / length])
                {
                    for lateral in [0.0, -0.0015, 0.0015] {
                        let ray = (at(fraction) + lateral * normal).normalize();
                        let outline = radius(&strips, ray)
                            .expect("ocean boundary strip must cover the probe");
                        let opaque =
                            radius(&surface, ray).expect("opaque globe must cover the probe");
                        let gap = outline - opaque;
                        if worst.is_none_or(|(minimum, _, _)| gap < minimum) {
                            worst = Some((gap, outline, opaque));
                        }
                    }
                }
                let (gap, outline, opaque) = worst.unwrap();
                if gap < 0.0004 {
                    buried.push(format!(
                        "seed {seed}, {} edge {}: strip {outline:.6}, surface {opaque:.6}, clearance {gap:.6}",
                        layer.label(), edge.0
                    ));
                }
            }
        }
    }
    assert!(
        buried.is_empty(),
        "ocean boundaries need radial clearance:\n{}",
        buried.join("\n")
    );
}
