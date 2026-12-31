use super::super::{
    GlobeCamera, GlobeMesh, GlobeSession,
    orbit::{FIELD_OF_VIEW, Orbit, scene_point},
    probe_report::{probes, shelf},
    scene::{ContinentalMesh, DisplayDetail, Layer, ViewSettings, build_scene, visible_faces},
    session::Observation,
    update_meshes,
};
use bevy::{math::DVec3, mesh::VertexAttributeValues, prelude::*};
use tectonic_core::{
    geometry::Direction,
    initial_world::{Crust, DATE, InitialWorld, SurfaceWater},
};

fn poses(world: &InitialWorld) -> [Transform; 4] {
    let home = Orbit::new(world.fixed_direction()).transform();
    let at = shelf(world).unwrap();
    let p = DVec3::from_array(at.xyz());
    let angle = (1.0 / 1.55_f64).acos();
    let limb = Direction::from_xyz(
        (angle.cos() * p + angle.sin() * DVec3::Z.cross(p).normalize()).to_array(),
    )
    .unwrap();
    let close = |target| {
        let mut orbit = Orbit::new(target);
        orbit.zoom(10.);
        orbit.transform()
    };
    [home, close(at), close(limb), home]
}

fn points(mesh: &Mesh) -> &[[f32; 3]] {
    let Some(VertexAttributeValues::Float32x3(p)) = mesh.attribute(Mesh::ATTRIBUTE_POSITION) else {
        panic!()
    };
    p
}

fn metrics(mesh: &Mesh, eye: Vec3, target: Vec3) -> (usize, usize, f64) {
    let axis = eye.as_dvec3().normalize();
    let distance = eye.as_dvec3().length();
    let focal = 400. / (0.5 * FIELD_OF_VIEW as f64).tan();
    let project = |p: DVec3| (p - axis * p.dot(axis)) * (focal / (distance - p.dot(axis)));
    let mut near = 0;
    let mut max = 0_f64;
    for &[a, b, c] in points(mesh).as_chunks::<3>().0 {
        let [a, b, c] = [a, b, c].map(|p| Vec3::from_array(p).as_dvec3());
        if (a + b + c).normalize().distance(target.as_dvec3()) < 0.15 {
            near += 1;
        }
        for (u, v) in [(a, b), (b, c), (c, a)] {
            for t in [0.25, 0.5, 0.75] {
                let p = u.lerp(v, t);
                max = max.max(project(p).distance(project(p.normalize())));
            }
        }
    }
    (mesh.count_vertices() / 3, near, max)
}

fn closed(mesh: &Mesh) {
    let mut unmatched = std::collections::HashSet::new();
    for tri in points(mesh).as_chunks::<3>().0 {
        let [a, b, c] = tri.map(|p| p.map(f32::to_bits));
        for (u, v) in [(a, b), (b, c), (c, a)] {
            assert_ne!(u, v);
            if !unmatched.remove(&(v, u)) {
                assert!(unmatched.insert((u, v)));
            }
        }
    }
    assert!(unmatched.is_empty(), "{} open edges", unmatched.len());
}

fn crossing(world: &InitialWorld, layer: Layer, mesh: &Mesh) {
    // Closest pair of shore segment midpoints with wet interior and dry extensions
    // in the four-seed reference. Probe the actual projected triangles on each bank.
    let a = DVec3::new(0.8142555187404802, 0.573084541416542, 0.09253139245717201);
    let b = DVec3::new(0.8215735263648748, 0.5649714820492959, 0.07631621877036752);
    let Some(VertexAttributeValues::Float32x4(colors)) = mesh.attribute(Mesh::ATTRIBUTE_COLOR)
    else {
        panic!()
    };
    for t in [-0.05, 0.05, 0.25, 0.5, 0.75, 0.95, 1.05] {
        let at = Direction::from_xyz(a.lerp(b, t).to_array()).unwrap();
        let q = world.locate(DATE, at, 0.).unwrap();
        let wet = (0.0..1.0).contains(&t);
        assert_eq!(matches!(q.sectors[0].water, SurfaceWater::Sea { .. }), wet);
        let ray = scene_point(at).as_dvec3();
        let i = points(mesh)
            .as_chunks::<3>()
            .0
            .iter()
            .position(|tri| {
                let [a, b, c] = tri.map(|p| Vec3::from_array(p).as_dvec3());
                [(a, b), (b, c), (c, a)]
                    .into_iter()
                    .all(|(u, v)| ray.dot(u.cross(v)) >= 0.)
            })
            .expect("missing bank or channel");
        let blue = match layer {
            Layer::Water => wet,
            _ => q.sectors[0].material.crust == Crust::Oceanic,
        };
        for color in &colors[i * 3..i * 3 + 3] {
            assert_eq!(color[2] > color[1], blue);
        }
    }
}

#[test]
fn camera_views() {
    for (seed, baseline) in [
        (2056, [407552, 612352]),
        (0, [428032, 600064]),
        (64, [358400, 571392]),
        (1028, [423936, 579584]),
    ] {
        let world = InitialWorld::create(seed).unwrap();
        let expected = probes(&world)
            .into_iter()
            .map(|(_, at)| world.locate(DATE, at, 0.).unwrap())
            .collect::<Vec<_>>();
        let mut session = GlobeSession::from_world(world);
        for (layer, limit) in [Layer::Crust, Layer::Water].into_iter().zip(baseline) {
            let settings = ViewSettings {
                layer,
                triangles: ContinentalMesh::Display,
                ..default()
            };
            let mut home = None;
            let mut nearby = vec![];
            let mut relief = None;
            for pose in poses(session.world()) {
                let world = session.world();
                let detail = DisplayDetail::new(pose.translation, 800, FIELD_OF_VIEW);
                let [surface, _, wire] =
                    build_scene(world, settings, visible_faces(world, None), detail);
                let m = metrics(
                    &surface,
                    pose.translation,
                    scene_point(shelf(world).unwrap()),
                );
                println!("{seed} {} {m:?}", layer.label());
                assert!(m.2 <= 0.5 && m.0 < limit);
                closed(&surface);
                if seed == 64 {
                    crossing(world, layer, &surface);
                }
                if layer == Layer::Crust {
                    let [continental, lines, _] = build_scene(
                        world,
                        ViewSettings {
                            triangles: ContinentalMesh::Relief,
                            ..settings
                        },
                        world
                            .materials()
                            .iter()
                            .filter(|m| m.crust == Crust::Continental)
                            .map(|m| m.face),
                        detail,
                    );
                    assert_eq!(points(&wire).len(), points(&continental).len() * 2);
                    for (face, edges) in points(&continental)
                        .as_chunks::<3>()
                        .0
                        .iter()
                        .zip(points(&wire).as_chunks::<6>().0)
                    {
                        for p in face {
                            assert!(edges.contains(&(Vec3::from_array(*p) * 1.0001).to_array()));
                        }
                    }
                    assert_eq!(
                        relief.get_or_insert_with(|| points(&lines).to_vec()),
                        points(&lines)
                    );
                }
                if nearby.len() == 3 {
                    assert_eq!(home.as_deref(), Some(points(&surface)));
                }
                if nearby.is_empty() {
                    home = Some(points(&surface).to_vec());
                }
                nearby.push(m.1);
                for reading in &expected {
                    session
                        .select(Observation {
                            direction: reading.direction,
                            uncertainty_m: 0.,
                        })
                        .unwrap();
                    assert_eq!(&session.fixed.as_ref().unwrap().reading, reading);
                }
            }
            assert!(nearby[1] > nearby[0] && nearby[1] > nearby[2]);
        }
    }
}

#[test]
fn bevy_rebuilds_only_when_projection_detail_changes() {
    let mut app = App::new();
    let session = GlobeSession::new(64).unwrap();
    let [home, close, limb, _] = poses(session.world());
    app.insert_resource(session)
        .init_resource::<ViewSettings>()
        .init_resource::<Assets<Mesh>>()
        .add_systems(Update, update_meshes);
    let camera = app
        .world_mut()
        .spawn((
            GlobeCamera,
            Camera::default(),
            home,
            Projection::Perspective(PerspectiveProjection {
                fov: FIELD_OF_VIEW,
                ..default()
            }),
        ))
        .id();
    let globe = app
        .world_mut()
        .spawn((GlobeMesh(0), Mesh3d::default()))
        .id();
    let mut frame = |pose, height| {
        app.world_mut().entity_mut(camera).insert(pose);
        app.world_mut().get_mut::<Camera>(camera).unwrap().viewport =
            Some(bevy::camera::Viewport {
                physical_size: UVec2::new(1240, height),
                ..default()
            });
        app.update();
        let handle = &app.world().get::<Mesh3d>(globe).unwrap().0;
        (
            handle.id(),
            app.world()
                .resource::<Assets<Mesh>>()
                .get(handle)
                .unwrap()
                .count_vertices(),
        )
    };
    let initial = frame(home, 800);
    assert_eq!(initial, frame(home, 800));
    let zoom = frame(close, 800);
    assert_ne!(initial.1, zoom.1);
    let rotated = frame(limb, 800);
    assert_ne!(zoom.1, rotated.1);
    assert!(frame(limb, 1600).1 > rotated.1);
    assert_eq!(initial.1, frame(home, 800).1);
}

#[test]
fn scalar_views_reuse_meshes_while_orbiting_and_refine_afterwards() {
    use super::super::update_lighting;
    use bevy::tasks::{AsyncComputeTaskPool, TaskPool};
    use std::time::{Duration, Instant};

    AsyncComputeTaskPool::get_or_init(TaskPool::new);
    let mut app = App::new();
    let session = GlobeSession::new(2056).unwrap();
    let mut orbit = Orbit::new(session.world().fixed_direction());
    app.insert_resource(session)
        .init_resource::<ViewSettings>()
        .init_resource::<Assets<Mesh>>()
        .init_resource::<Assets<StandardMaterial>>()
        .add_systems(Update, (update_meshes, update_lighting));
    let camera = app
        .world_mut()
        .spawn((
            GlobeCamera,
            Camera {
                viewport: Some(bevy::camera::Viewport {
                    physical_size: UVec2::new(2480, 1600),
                    ..default()
                }),
                ..default()
            },
            Projection::Perspective(PerspectiveProjection {
                fov: FIELD_OF_VIEW,
                ..default()
            }),
        ))
        .id();
    let material = app
        .world_mut()
        .resource_mut::<Assets<StandardMaterial>>()
        .add(StandardMaterial::default());
    let globe = app
        .world_mut()
        .spawn((
            GlobeMesh(0),
            Mesh3d::default(),
            MeshMaterial3d(material.clone()),
        ))
        .id();
    let frame = |app: &mut App, layer, orbit: &Orbit| {
        app.world_mut().resource_mut::<ViewSettings>().layer = layer;
        app.world_mut().entity_mut(camera).insert(orbit.transform());
        app.update();
        let m = app
            .world()
            .resource::<Assets<StandardMaterial>>()
            .get(&material)
            .unwrap();
        assert_eq!(m.unlit, matches!(layer, Layer::Heat | Layer::Weakness));
        let handle = &app.world().get::<Mesh3d>(globe).unwrap().0;
        (
            handle.id(),
            app.world()
                .resource::<Assets<Mesh>>()
                .get(handle)
                .unwrap()
                .count_vertices(),
        )
    };
    let heat = frame(&mut app, Layer::Heat, &orbit);
    for _ in 0..16 {
        orbit.rotate(Vec2::new(10., 1.));
        assert_eq!(frame(&mut app, Layer::Heat, &orbit), heat);
    }
    orbit.zoom(10.);
    assert_eq!(frame(&mut app, Layer::Heat, &orbit), heat);
    assert_eq!(frame(&mut app, Layer::Heat, &orbit), heat);
    // Switch with a Heat job in flight. Its result must never replace Weakness.
    let weak = frame(&mut app, Layer::Weakness, &orbit);
    assert_ne!(weak.0, heat.0);
    for _ in 0..16 {
        orbit.rotate(Vec2::new(10., 1.));
        assert_eq!(frame(&mut app, Layer::Weakness, &orbit), weak);
    }
    let deadline = Instant::now() + Duration::from_secs(15);
    loop {
        let current = frame(&mut app, Layer::Weakness, &orbit);
        if current.0 != weak.0 {
            assert!(current.1 > weak.1);
            let world = app.world().resource::<GlobeSession>().world();
            let [reference, _, _] = build_scene(
                world,
                *app.world().resource::<ViewSettings>(),
                visible_faces(world, None),
                DisplayDetail::new(orbit.transform().translation, 1600, FIELD_OF_VIEW),
            );
            let actual = app
                .world()
                .resource::<Assets<Mesh>>()
                .get(current.0)
                .unwrap();
            assert_eq!(points(actual), points(&reference));
            let colors = |mesh: &Mesh| match mesh.attribute(Mesh::ATTRIBUTE_COLOR).unwrap() {
                VertexAttributeValues::Float32x4(colors) => colors.clone(),
                _ => panic!(),
            };
            assert_eq!(colors(actual), colors(&reference));
            break;
        }
        assert!(
            Instant::now() < deadline,
            "field refinement never completed"
        );
        std::thread::sleep(Duration::from_millis(5));
    }
    frame(&mut app, Layer::Crust, &orbit);
}
