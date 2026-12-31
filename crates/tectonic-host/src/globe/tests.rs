mod camera;
mod free_geometry;

use super::session::{GlobeSession, Observation, Witness};
use tectonic_core::{
    geometry::{Direction, EdgeUse, Feature, Location},
    initial_world::{
        Crust, DATE, FaceKey, HEIGHT_BOUND_M, InitialWorld, Knowledge, LowerBank, Origin, P,
        POSITION_BOUND_M, Reading, SurfaceWater, UnknownReason,
    },
};

fn build_scene(
    world: &InitialWorld,
    settings: super::scene::ViewSettings,
    regions: impl IntoIterator<Item = tectonic_core::geometry::FaceId>,
) -> [bevy::prelude::Mesh; 3] {
    let eye = super::orbit::Orbit::new(world.fixed_direction())
        .transform()
        .translation;
    super::scene::build_scene(
        world,
        settings,
        regions,
        super::scene::DisplayDetail::new(eye, 800, super::orbit::FIELD_OF_VIEW),
    )
}

fn build_meshes(
    world: &InitialWorld,
    layer: super::scene::Layer,
    grid: bool,
    regions: impl IntoIterator<Item = tectonic_core::geometry::FaceId>,
) -> [bevy::prelude::Mesh; 2] {
    let settings = super::scene::ViewSettings {
        layer,
        grid,
        ..Default::default()
    };
    let [surface, lines, wire] = build_scene(world, settings, regions);
    assert_eq!(wire.count_vertices(), 0);
    [surface, lines]
}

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
            assert_eq!(side.material.carrier.known(), Some(P));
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
                assert_eq!(side.excess_k.unwrap(), 0.0);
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
                        .map(|side| side.excess_k.unwrap())
                        .collect::<Vec<_>>(),
                    [0.0, 20.0]
                );
                let reversed = reading
                    .oriented_edge(EdgeUse {
                        edge,
                        forward: false,
                    })
                    .unwrap();
                assert_eq!(reversed.map(|side| side.excess_k.unwrap()), [20.0, 0.0]);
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
                        .filter(|side| side.excess_k.unwrap() != 0.0)
                        .map(|side| (side.material.chart.unwrap(), side.excess_k.unwrap()))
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
    use super::scene::{Layer, visible_faces};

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
            assert_eq!(
                mesh.count_vertices(),
                initial_count
                    - build_meshes(session.world(), Layer::Crust, true, [hidden])[0]
                        .count_vertices()
            );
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
        .find(|zone| zone.lower_bank == LowerBank::Global(E))
        .unwrap();
    let expected_segment = zone.segments[1];
    let expected_zone = zone.id;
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
    assert_eq!(reading.fronts.len(), 1);
    assert_eq!(reading.fronts[0].zone, expected_zone);
    assert_eq!(reading.fronts[0].segment, expected_segment);
    let banks = reading.oriented_edge(expected_segment.traversal).unwrap();
    assert_eq!(
        banks.map(|side| side.material.carrier.known()),
        [Some(P), Some(E)]
    );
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
        scene::{Layer, visible_faces},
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
        scene::{Layer, visible_faces},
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
                    && geometry.face(material.face).unwrap().loops.len() == 1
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
            for segment in &zone.segments {
                for f in [0., 0.5, 1.] {
                    assert!(near_front(segment.direction(geometry, f).unwrap()));
                }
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
fn only_local_contacts_are_drawn_on_the_inherited_ocean() {
    use super::{
        orbit::scene_point,
        scene::{Layer, rgb, visible_faces},
    };
    use bevy::{
        mesh::VertexAttributeValues,
        prelude::{Mesh, Vec3},
    };

    fn colors(mesh: &Mesh) -> &[[f32; 4]] {
        let Some(VertexAttributeValues::Float32x4(colors)) = mesh.attribute(Mesh::ATTRIBUTE_COLOR)
        else {
            panic!("missing mesh colors")
        };
        colors
    }
    for seed in [2056, 0, 64] {
        let fresh = InitialWorld::create(seed).unwrap();
        let copy = InitialWorld::resume(&fresh.snapshot().unwrap()).unwrap();
        for world in [&fresh, &copy] {
            for layer in [Layer::Plates, Layer::Subduction] {
                let [surface, lines] = build_meshes(world, layer, true, visible_faces(world, None));
                if layer == Layer::Plates {
                    let legend = layer.legend(world);
                    let color_for = |label| {
                        let (_, hex) = legend.iter().find(|(name, _)| *name == label).unwrap();
                        rgb(*hex).extend(1.).to_array()
                    };
                    let known = color_for("P · known extent");
                    let unknown = color_for("Plate unresolved");
                    assert_ne!(known, unknown);
                    assert_eq!(legend.len(), 3);
                    let fills = colors(&surface);
                    assert!(fills.contains(&known) && fills.contains(&unknown));
                    assert!(fills.iter().all(|c| *c == known || *c == unknown));
                    let ocean = world
                        .materials()
                        .iter()
                        .filter(|m| m.crust == Crust::Oceanic)
                        .map(|m| m.face);
                    let [sea, _] = build_meshes(world, layer, false, ocean);
                    assert!(colors(&sea).iter().all(|c| *c == unknown));
                }
                let Some(VertexAttributeValues::Float32x3(points)) =
                    lines.attribute(Mesh::ATTRIBUTE_POSITION)
                else {
                    panic!("missing line positions")
                };
                let expected = if layer == Layer::Plates {
                    0xa1ced5
                } else {
                    0xffc583
                };
                assert!(
                    colors(&lines)
                        .iter()
                        .all(|c| *c == rgb(expected).extend(1.).to_array())
                );
                let points: Vec<_> = points
                    .iter()
                    .map(|p| Vec3::from_array(*p).normalize())
                    .collect();
                let mut covered = vec![false; points.len()];
                for segment in world.zones().iter().flat_map(|z| &z.segments) {
                    let [a, b] = [0., 1.]
                        .map(|f| scene_point(segment.direction(world.geometry(), f).unwrap()));
                    let normal = a.cross(b).normalize();
                    let mut range = [f32::INFINITY, f32::NEG_INFINITY];
                    let mut tooth = false;
                    for (point, on_front) in points.iter().zip(&mut covered) {
                        let along = point.dot(normal.cross(a)).atan2(point.dot(a));
                        if along >= -1e-6
                            && along <= a.cross(b).length().atan2(a.dot(b)) + 1e-6
                            && point.dot(normal).abs() <= 0.023
                        {
                            *on_front = true;
                            range = [range[0].min(along), range[1].max(along)];
                            tooth |= point.dot(scene_point(segment.lower_to_upper)) > 0.02;
                        }
                    }
                    assert!(
                        range[0].abs() < 1e-6
                            && (range[1] - a.cross(b).length().atan2(a.dot(b))).abs() < 1e-6
                    );
                    if a.distance(b) >= 0.026 {
                        assert_eq!(tooth, layer == Layer::Subduction);
                    }
                }
                assert!(
                    covered.into_iter().all(|on_front| on_front),
                    "unexpected plate edge"
                );
            }
        }
    }
}

#[test]
fn legacy_long_ocean_boundaries_clear_the_surface_between_strip_vertices() {
    use super::{
        orbit::scene_point,
        scene::{Layer, rgb, visible_faces},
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
    for bytes in [
        include_bytes!("../../../tectonic-core/tests/data/vector-v1-0.vts").as_slice(),
        include_bytes!("../../../tectonic-core/tests/data/vector-v2-64.vts").as_slice(),
    ] {
        let world = InitialWorld::resume(bytes).unwrap();
        let seed = world.report().seed;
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
            let ocean = world
                .materials()
                .iter()
                .find(|m| m.carrier.known() == Some(W))
                .unwrap();
            let contact: Vec<EdgeId> =
                geometry
                    .face(ocean.face)
                    .unwrap()
                    .loops
                    .iter()
                    .flatten()
                    .map(|side| side.edge)
                    .filter(|&edge| {
                        geometry.incidence(edge).unwrap().iter().any(|side| {
                            world.material(side.face).unwrap().carrier.known() == Some(E)
                        })
                    })
                    .collect();
            assert_eq!(contact.len(), 2);
            for edge in contact {
                let [left, right] = geometry
                    .incidence(edge)
                    .unwrap()
                    .map(|side| world.material(side.face).unwrap().carrier.known().unwrap());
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

#[test]
fn snapshot_globe_repeats_named_probes_and_preserves_a_failed_live_reload() {
    use super::{
        orbit::{Orbit, sphere_observation},
        probe_report::probes,
        scene::{Layer, visible_faces},
        session::Observation,
    };
    use bevy::prelude::Vec2;
    use tectonic_core::{
        geometry::calculation::{CutPoint, ErrorInterval},
        initial_world::{CalculatedWorld, Crust, HEIGHT_BOUND_M, SurfaceWater},
    };

    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("world.vts");
    for seed in [0, 64, 2056] {
        let fresh = InitialWorld::create(seed).unwrap();
        crate::snapshot_file::write(&path, &fresh).unwrap();
        let mut session = GlobeSession::from_world(fresh);
        let probe_points = probes(session.world());
        let q = |direction| Observation {
            direction,
            uncertainty_m: 0.0,
        };
        let mut expected = Vec::new();
        for (name, at) in &probe_points {
            session.select(q(*at)).unwrap();
            let reading = &session.fixed.as_ref().unwrap().reading;
            if name == "Remote ocean" {
                assert!(matches!(reading.location, Location::Face(_)));
                assert_eq!(reading.sectors[0].material.origin, Origin::InitialInventory);
                assert_eq!(reading.sectors[0].material.carrier.known(), None);
            } else if name == "Shelf" {
                assert_eq!(reading.sectors[0].material.crust, Crust::Continental);
                assert!(matches!(reading.sectors[0].water, SurfaceWater::Sea { .. }));
                assert!((reading.sectors[0].ground_m + 60.0).abs() <= HEIGHT_BOUND_M);
            } else if name.contains(" front ") {
                assert_eq!(reading.sectors.len(), 2);
                assert_eq!(
                    reading.fronts.is_empty(),
                    name.ends_with("Before") || name.ends_with("After")
                );
            }
            expected.push(reading.clone());
        }
        let marker = session.world().tracked_marker();
        session.pin(marker).unwrap();
        let pin = session.pinned.clone();
        let previous = session.generation;
        session.load(&path).unwrap();
        assert_ne!(
            session.generation, previous,
            "reloading the same seed must rebuild meshes"
        );
        assert!(session.fixed.is_none() && session.pinned.is_none());

        let mut orbit = Orbit::new(session.world().fixed_direction());
        orbit.rotate(Vec2::new(26.0, -21.0));
        orbit.zoom(1.0);
        let transform = orbit.transform();
        let cursor = sphere_observation(
            transform.translation.as_dvec3(),
            transform.forward().as_dvec3(),
            0.0004,
            session.world().geometry().radius_m(),
        )
        .unwrap();
        session.select(cursor).unwrap();
        assert_eq!(
            session.fixed.as_ref().unwrap().reading,
            session
                .world()
                .locate(DATE, cursor.direction, cursor.uncertainty_m)
                .unwrap(),
        );
        session.pin(marker).unwrap();
        for ((name, at), baseline) in probe_points.iter().zip(&expected).rev() {
            if name.contains(" front ") {
                let camera = Orbit::new(*at).transform();
                let ray = sphere_observation(
                    camera.translation.as_dvec3(),
                    camera.forward().as_dvec3(),
                    0.001,
                    session.world().geometry().radius_m(),
                )
                .unwrap();
                session.select(ray).unwrap();
                let picked = &session.fixed.as_ref().unwrap().reading;
                assert_eq!(
                    *picked,
                    session
                        .world()
                        .locate(DATE, ray.direction, ray.uncertainty_m)
                        .unwrap()
                );
                assert!(matches!(picked.location, Location::Uncertain { .. }));
                assert!(picked.fronts.is_empty());
            }
            session.select(q(*at)).unwrap();
            assert_eq!(&session.fixed.as_ref().unwrap().reading, baseline, "{name}");
            assert_eq!(session.pinned, pin);
            if name == "Shared edge" || name == "Junction" {
                let hide = session.neighboring_view().unwrap();
                for layer in [Layer::Subduction, Layer::Plates, Layer::Water, Layer::Crust] {
                    let [mesh, _] = build_meshes(
                        session.world(),
                        layer,
                        false,
                        visible_faces(session.world(), Some(hide)).rev(),
                    );
                    assert!(mesh.count_vertices() > 0);
                    session.select(q(*at)).unwrap();
                    assert_eq!(&session.fixed.as_ref().unwrap().reading, baseline);
                    assert_eq!(session.pinned, pin);
                }
            }
        }

        // A newly built calculation mesh changes only local cell ownership.
        let shelf = expected[probe_points
            .iter()
            .position(|(name, _)| name == "Shelf")
            .unwrap()]
        .sectors[0]
            .material
            .face;
        let polygon = session.world().geometry().face(shelf).unwrap();
        let boundary = &polygon.loops[0];
        let cut = [boundary[0], boundary[2]].map(|usage| CutPoint {
            edge: usage.edge,
            fraction: 0.5,
        });
        let mut calculated = CalculatedWorld::new(session.world()).unwrap();
        let check_calculation = |calculated: &CalculatedWorld<'_>| {
            for ((name, at), baseline) in probe_points.iter().zip(&expected).rev() {
                assert_eq!(
                    &calculated.locate(DATE, *at, 0.0).unwrap().reading,
                    baseline,
                    "{name}",
                );
            }
            let m = calculated.follow(DATE, marker).unwrap();
            let pin = pin.as_ref().unwrap();
            assert_eq!(m.marker, pin.marker);
            assert_eq!(m.observation.reading, pin.reading);
        };
        check_calculation(&calculated);
        calculated.split(shelf, cut).unwrap();
        check_calculation(&calculated);
        calculated
            .coarsen(
                shelf,
                ErrorInterval {
                    lower: 0.0,
                    upper: 0.0,
                },
                0.0,
            )
            .unwrap();
        check_calculation(&calculated);

        let bytes = std::fs::read(&path).unwrap();
        let replace_record = |before, after| edit_snapshot_record(&bytes, before, after);
        let broken = replace_record(r#""slab":{"Inherited":0}"#, r#""slab":"East""#);
        let first = first_interval(&bytes);
        let future = replace_record(
            r#""formation_year":{"Unknown":"OmittedPrehistory"}"#,
            r#""formation_year":{"Known":1}"#,
        );
        let whole_front = replace_record(first, r#""interval":[0.0,1.0]"#);
        let near_start = replace_record(first, r#""interval":[1e-12,0.73]"#);
        let near_end = replace_record(first, r#""interval":[0.21,0.999999999999]"#);
        let material_velocity = replace_record(
            r#""formation_year":"#,
            r#""velocity_m_per_year":42,"formation_year":"#,
        );
        let front_velocity =
            replace_record(r#""interval":"#, r#""velocity_m_per_year":42,"interval":"#);
        let mut wrong_version = bytes.clone();
        wrong_version[b"vectorTectonic ".len()] = b'9';
        let generation = session.generation;
        session.select_witness(Witness::Edge).unwrap();
        let edge = session.fixed.as_ref().unwrap().reading.clone();
        for (damaged, reason) in [
            (broken.as_bytes(), "MissingSlab"),
            (future.as_bytes(), "FutureFormation"),
            (whole_front.as_bytes(), "ImproperFrontExtent"),
            (near_start.as_bytes(), "ImproperFrontExtent"),
            (near_end.as_bytes(), "ImproperFrontExtent"),
            (
                material_velocity.as_bytes(),
                "unknown field `velocity_m_per_year`",
            ),
            (
                front_velocity.as_bytes(),
                "unknown field `velocity_m_per_year`",
            ),
            (wrong_version.as_slice(), "unsupported snapshot version"),
            (&bytes[..bytes.len() - 13], "checksum mismatch"),
        ] {
            std::fs::write(&path, damaged).unwrap();
            let error = session.load(&path).unwrap_err().to_string();
            assert!(error.contains(reason), "expected {reason}, got {error}");
            assert_eq!(session.generation, generation);
            assert_eq!(session.world().snapshot().unwrap(), bytes);
            assert_eq!(session.fixed.as_ref().unwrap().reading, edge);
            assert_eq!(session.pinned, pin);
            session.select_witness(Witness::Edge).unwrap();
            assert_eq!(session.fixed.as_ref().unwrap().reading, edge);
        }
    }
}

fn first_interval(bytes: &[u8]) -> &str {
    let payload = std::str::from_utf8(bytes).unwrap();
    let interval = &payload[payload.find(r#""interval":["#).unwrap()..];
    &interval[..=interval.find(']').unwrap()]
}

fn edit_snapshot_record(bytes: &[u8], before: &str, after: &str) -> String {
    let newline = bytes.iter().position(|&byte| byte == b'\n').unwrap();
    let header = std::str::from_utf8(&bytes[..newline]).unwrap();
    let (prefix, _) = header.rsplit_once(' ').unwrap();
    let payload = std::str::from_utf8(&bytes[newline + 1..]).unwrap();
    let edited = payload.replacen(before, after, 1);
    assert_ne!(edited, payload);
    let checksum = crc32fast::hash(edited.as_bytes());
    format!("{prefix} {checksum:08x}\n{edited}")
}

#[test]
fn collapsed_front_reload_preserves_world_and_both_selections() {
    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("collapsed.vts");
    let mut accepted = Vec::new();
    for seed in [0, 64] {
        let mut session = GlobeSession::new(seed).unwrap();
        let original = session.world().snapshot().unwrap();
        session.select_witness(Witness::Edge).unwrap();
        session.pin(session.world().tracked_marker()).unwrap();
        let fixed = session.fixed.as_ref().unwrap().reading.clone();
        let pin = session.pinned.clone();
        let generation = session.generation;
        let edited = edit_snapshot_record(
            &original,
            first_interval(&original),
            r#""interval":[0.01,0.010000000000000002]"#,
        );
        std::fs::write(&path, edited).unwrap();
        match session.load(&path) {
            Ok(()) => accepted.push(seed),
            Err(error) => {
                assert!(error.to_string().contains("ImproperFrontExtent"));
                assert_eq!(session.generation, generation);
                assert_eq!(session.world().snapshot().unwrap(), original);
                assert_eq!(session.fixed.as_ref().unwrap().reading, fixed);
                assert_eq!(session.pinned, pin);
            }
        }
    }
    assert!(
        accepted.is_empty(),
        "installed collapsed front for seeds {accepted:?}"
    );
}

#[test]
fn narrow_front_uses_only_finite_geometry_within_its_extent() {
    use super::{
        orbit::scene_point,
        scene::{Layer, rgb},
    };
    use bevy::{
        mesh::VertexAttributeValues,
        prelude::{Mesh, Vec3},
    };
    use tectonic_core::geometry::Location;

    let mut nonfinite = Vec::new();
    let mut overlay_failures = Vec::new();
    for seed in [0, 64] {
        // Preserve the frozen two-front geometry for this f32 resolution control.
        let original = if seed == 0 {
            include_bytes!("../../../tectonic-core/tests/data/vector-v3-0.vts").as_slice()
        } else {
            include_bytes!("../../../tectonic-core/tests/data/vector-v3-64.vts").as_slice()
        };
        for (interval, scene_endpoints_coincide) in [
            (r#""interval":[0.01,0.0100000001]"#, true),
            (r#""interval":[0.01,0.0105]"#, false),
        ] {
            let bytes = edit_snapshot_record(&original, r#""interval":[0.21,0.73]"#, interval);
            let world = InitialWorld::resume(bytes.as_bytes()).unwrap();
            let geometry = world.geometry();
            let zone = &world.zones()[0];
            let front = zone.segments[0];
            let [before, start, middle, end, after] = front.probe_directions(geometry).unwrap();
            assert_ne!(start, middle);
            assert_ne!(middle, end);
            let [a, b] = [start, end].map(scene_point);
            assert_eq!(a == b, scene_endpoints_coincide);
            if scene_endpoints_coincide {
                assert_eq!(scene_point(middle), a);
            }
            for (at, marked) in [before, start, middle, end, after]
                .into_iter()
                .zip([false, true, true, true, false])
            {
                let read = world.locate(DATE, at, 0.0).unwrap();
                assert_eq!(read.location, Location::Edge(front.traversal.edge));
                assert_eq!(read.fronts.len(), usize::from(marked));
                if marked {
                    assert_eq!(read.fronts[0].zone, zone.id);
                    assert_eq!(read.fronts[0].segment, front);
                }
            }

            // Both contacts share these material supports. Isolate the west
            // strip spatially below, without inferring plate IDs from a face.
            let ocean = world.material_by_id(front.lower()).unwrap().face;
            let [_, lines] = build_meshes(&world, Layer::Subduction, false, [ocean]);
            let (
                Some(VertexAttributeValues::Float32x3(positions)),
                Some(VertexAttributeValues::Float32x3(normals)),
                Some(VertexAttributeValues::Float32x4(colors)),
            ) = (
                lines.attribute(Mesh::ATTRIBUTE_POSITION),
                lines.attribute(Mesh::ATTRIBUTE_NORMAL),
                lines.attribute(Mesh::ATTRIBUTE_COLOR),
            )
            else {
                panic!("expected line positions, normals and colors");
            };
            assert!(!positions.is_empty(), "the east front remains visible");
            if positions
                .iter()
                .chain(normals)
                .flatten()
                .any(|value| !value.is_finite())
            {
                nonfinite.push((seed, interval));
                continue;
            }

            let amber = rgb(0xffc583).extend(1.0).to_array();
            let outline: Vec<_> = positions
                .iter()
                .zip(colors)
                .filter_map(|(&point, &color)| (color == amber).then_some(Vec3::from_array(point)))
                .filter(|p| p.distance(a) < 0.1)
                .collect();
            if scene_endpoints_coincide {
                assert!(outline.is_empty());
            } else {
                let a = a.normalize();
                let b = b.normalize();
                let along = (b - a).normalize();
                let extent = a.distance(b);
                if outline.len() != 6
                    || outline.into_iter().any(|point| {
                        let distance = (point.normalize() - a).dot(along);
                        distance < -1e-6 || distance > extent + 1e-6
                    })
                {
                    overlay_failures.push((seed, interval));
                }
            }
        }
    }
    assert!(
        nonfinite.is_empty() && overlay_failures.is_empty(),
        "non-finite mesh: {nonfinite:?}. Overlay extends beyond the front: {overlay_failures:?}"
    );
}

#[test]
fn continental_mesh_follows_ground_and_display_triangles_only_on_visible_crust() {
    use super::scene::{ContinentalMesh, Layer, TRIANGLE_EDGE, ViewSettings, rgb, visible_faces};
    use bevy::{
        mesh::VertexAttributeValues,
        prelude::{Mesh, Vec3},
    };

    fn vertices(mesh: &Mesh) -> &[[f32; 3]] {
        let Some(VertexAttributeValues::Float32x3(points)) =
            mesh.attribute(Mesh::ATTRIBUTE_POSITION)
        else {
            panic!("missing positions")
        };
        points
    }

    let world = InitialWorld::create(2056).unwrap();
    let shelf = world
        .materials()
        .iter()
        .find(|m| {
            m.crust == Crust::Continental
                && world
                    .ground_triangles(m.face)
                    .flatten()
                    .any(|v| v.height_m < 0.0)
        })
        .unwrap()
        .face;
    let settings = |triangles| ViewSettings {
        layer: Layer::Crust,
        triangles,
        ..Default::default()
    };
    let [base, _, _] = build_scene(&world, settings(ContinentalMesh::Off), [shelf]);
    let [surface, relief, empty] = build_scene(&world, settings(ContinentalMesh::Relief), [shelf]);
    assert_eq!(vertices(&surface), vertices(&base));
    assert_eq!(empty.count_vertices(), 0);
    let Some(VertexAttributeValues::Float32x4(colors)) = relief.attribute(Mesh::ATTRIBUTE_COLOR)
    else {
        panic!("missing line colors")
    };
    let endpoints = vertices(&relief)
        .iter()
        .zip(colors)
        .filter(|(_, color)| **color == rgb(TRIANGLE_EDGE).extend(1.).to_array())
        .map(|(p, _)| Vec3::from_array(*p).normalize())
        .collect::<Vec<_>>();
    for v in world.ground_triangles(shelf).flatten() {
        let [x, y, z] = v.ray;
        let expected = Vec3::new(x as f32, z as f32, -(y as f32)).normalize();
        assert!(endpoints.iter().any(|p| p.distance(expected) < 0.0012));
    }

    let display = settings(ContinentalMesh::Display);
    let [surface, _, wire] = build_scene(&world, display, [shelf]);
    assert_eq!(vertices(&surface), vertices(&base));
    assert_eq!(wire.count_vertices(), surface.count_vertices() * 2);
    let (facets, remainder) = vertices(&surface).as_chunks::<3>();
    assert!(remainder.is_empty());
    let (edges, remainder) = vertices(&wire).as_chunks::<6>();
    assert!(remainder.is_empty());
    for (tri, [a, b, c, d, e, f]) in facets.iter().zip(edges) {
        assert_eq!([a, c, e], [f, b, d]);
        for v in tri {
            let lifted = (Vec3::from_array(*v) * 1.0001).to_array();
            assert!([a, c, e].contains(&&lifted));
        }
    }

    let faces = visible_faces(&world, Some(shelf)).collect::<Vec<_>>();
    let continental = faces
        .iter()
        .copied()
        .filter(|&id| world.material(id).unwrap().crust == Crust::Continental)
        .collect::<Vec<_>>();
    let [expected, _, _] = build_scene(&world, settings(ContinentalMesh::Off), continental);
    let [_, _, wire] = build_scene(&world, display, faces);
    assert_eq!(wire.count_vertices(), expected.count_vertices() * 2);
    let [_, _, wire] = build_scene(
        &world,
        ViewSettings {
            layer: Layer::Water,
            ..display
        },
        [shelf],
    );
    assert_eq!(wire.count_vertices(), 0);
}

#[test]
fn signed_heat_mesh_picks_and_inspector_follow_the_saved_field() {
    use super::{
        inspector::heat_description,
        orbit::{FIELD_OF_VIEW, scene_point, sphere_observation},
        scene::{self, DisplayDetail, Layer, ViewSettings, heat_color, visible_faces},
    };
    use bevy::{
        mesh::VertexAttributeValues,
        prelude::{Mesh, Vec3},
    };
    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("thermal.vts");
    let mut session = GlobeSession::new(0).unwrap();
    crate::snapshot_file::write(&path, session.world()).unwrap();
    let original = InitialWorld::create(0).unwrap();
    let field = original.thermal_field().unwrap();
    let equator: Vec<_> = (0..360)
        .map(|lon| {
            let (s, c) = f64::from(lon).to_radians().sin_cos();
            direction([c, s, 0.])
        })
        .collect();
    let mut sizes = Vec::new();
    for (eye, height) in [(Vec3::X * 2., 800), (-Vec3::X * 9., 480)] {
        let w = session.world();
        let [mesh, _, _] = scene::build_scene(
            w,
            ViewSettings {
                layer: Layer::Heat,
                ..Default::default()
            },
            visible_faces(w, None),
            DisplayDetail::new(eye, height, FIELD_OF_VIEW),
        );
        let Some(VertexAttributeValues::Float32x3(points)) =
            mesh.attribute(Mesh::ATTRIBUTE_POSITION)
        else {
            panic!()
        };
        let Some(VertexAttributeValues::Float32x4(colors)) = mesh.attribute(Mesh::ATTRIBUTE_COLOR)
        else {
            panic!()
        };
        assert_eq!(points.len(), colors.len());
        assert!(!points.is_empty());
        sizes.push(points.len());
        let expected =
            |p: Vec3| heat_color(field.sample(direction([p.x as f64, -(p.z as f64), p.y as f64])));
        let mut worst = 0_f32;
        for (tri, rgb) in points.chunks_exact(3).zip(colors.chunks_exact(3)) {
            let mut center = Vec3::ZERO;
            let mut average = Vec3::ZERO;
            for (&p, &[r, g, b, a]) in tri.iter().zip(rgb) {
                assert_eq!(a, 1.);
                let p = Vec3::from_array(p);
                let color = Vec3::new(r, g, b);
                assert!((color - expected(p)).abs().max_element() <= 1e-5);
                center += p;
                average += color / 3.;
            }
            worst = worst.max((average - expected(center)).abs().max_element());
        }
        eprintln!(
            "{} heat vertices, worst centroid error {worst}",
            points.len()
        );
        assert!(worst <= 0.025);
        for (sign, name) in [(1., "Warm"), (-1., "Cool")] {
            let target = *equator
                .iter()
                .max_by(|&&a, &&b| (sign * field.sample(a)).total_cmp(&(sign * field.sample(b))))
                .unwrap();
            let at = scene_point(target).as_dvec3();
            let eye = at * eye.length() as f64;
            let pick = sphere_observation(
                eye,
                -eye.normalize(),
                0.0004,
                original.geometry().radius_m(),
            )
            .unwrap();
            session.select(pick).unwrap();
            let reading = &session.fixed.as_ref().unwrap().reading;
            assert_eq!(
                reading,
                &original
                    .locate(DATE, pick.direction, pick.uncertainty_m)
                    .unwrap()
            );
            let x = reading.relative_heat.unwrap();
            assert!((x - field.sample(target)).abs() <= 1e-5);
            let text = heat_description(x);
            assert!(
                text.contains(name)
                    && text.contains(&format!("{x:+.5}"))
                    && text.contains("dimensionless")
            );
            assert!((heat_color(x).x - heat_color(x).z) * sign as f32 > 0.);
        }
        session.replace(64).unwrap();
        session.load(&path).unwrap();
    }
    assert_ne!(sizes[0], sizes[1]);
}

#[test]
fn material_weakness_mesh_picks_and_inspector() {
    use super::{
        inspector::weakness_description,
        orbit::{FIELD_OF_VIEW, scene_point, sphere_observation},
        scene::{self, DisplayDetail, Layer, ViewSettings, weakness_color},
    };
    use bevy::{
        mesh::VertexAttributeValues,
        prelude::{Mesh, Vec3},
    };
    use tectonic_core::geometry::FaceId;
    let folder = tempfile::tempdir().unwrap();
    let path = folder.path().join("material.vts");
    let mut session = GlobeSession::new(0).unwrap();
    crate::snapshot_file::write(&path, session.world()).unwrap();
    let original = InitialWorld::create(0).unwrap();
    let mut sizes = Vec::new();
    for (eye, height) in [(Vec3::X * 2., 800), (-Vec3::X * 9., 480)] {
        let w = session.world();
        let mut count = 0;
        let mut worst = 0_f32;
        for m in w.materials() {
            let [mesh, _, _] = scene::build_scene(
                w,
                ViewSettings {
                    layer: Layer::Weakness,
                    ..Default::default()
                },
                [m.face],
                DisplayDetail::new(eye, height, FIELD_OF_VIEW),
            );
            let Some(VertexAttributeValues::Float32x3(points)) =
                mesh.attribute(Mesh::ATTRIBUTE_POSITION)
            else {
                panic!()
            };
            let Some(VertexAttributeValues::Float32x4(colors)) =
                mesh.attribute(Mesh::ATTRIBUTE_COLOR)
            else {
                panic!()
            };
            assert_eq!(points.len(), colors.len());
            assert!(!points.is_empty());
            count += points.len();
            let expected = |p: Vec3| {
                let at = direction([p.x as f64, -(p.z as f64), p.y as f64]);
                let value = original.weakness(m.id, at).relative.unwrap();
                weakness_color(Some(value))
            };
            for (tri, rgb) in points.chunks_exact(3).zip(colors.chunks_exact(3)) {
                let mut center = Vec3::ZERO;
                let mut average = Vec3::ZERO;
                for (&p, &[r, g, b, a]) in tri.iter().zip(rgb) {
                    assert_eq!(a, 1.);
                    let p = Vec3::from_array(p);
                    let color = Vec3::new(r, g, b);
                    assert!((color - expected(p)).abs().max_element() <= 1e-5);
                    center += p;
                    average += color / 3.;
                }
                worst = worst.max((average - expected(center)).abs().max_element());
            }
        }
        sizes.push(count);
        eprintln!("{count} weakness vertices, worst centroid error {worst}");
        assert!(worst <= 0.025);
        let mut picked = Vec::new();
        for face in [FaceId(1000), FaceId(1003)] {
            for m in &original.marker_groups()[&face].markers[..2] {
                let eye = scene_point(m.direction).as_dvec3() * eye.length() as f64;
                let pick = sphere_observation(
                    eye,
                    -eye.normalize(),
                    0.0004,
                    original.geometry().radius_m(),
                )
                .unwrap();
                session.select(pick).unwrap();
                let side = &session.fixed.as_ref().unwrap().reading.sectors[0];
                assert_eq!(side.material.face, face);
                let x = side.weakness.relative.unwrap();
                let reference = original.locate(DATE, m.direction, 0.).unwrap().sectors[0].weakness;
                assert!((x - reference.relative.unwrap()).abs() <= 1e-5);
                let label = weakness_description(side);
                assert!(
                    label.contains(&format!("{x:.5}"))
                        && label.contains("assumed felsic")
                        && label.contains(if face == FaceId(1000) {
                            "diffuse damage"
                        } else {
                            "intact"
                        })
                );
                picked.push(weakness_color(Some(x)));
            }
        }
        assert!(picked[0].distance(picked[1]) > 0.01);
        assert!(picked[1].distance(picked[2]) > 0.1);
        session.replace(64).unwrap();
        session.load(&path).unwrap();
    }
    assert_ne!(sizes[0], sizes[1]);
}
