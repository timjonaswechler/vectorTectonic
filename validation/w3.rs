//! Compiled in a disposable workspace by w3.py alongside the frozen renderer.
#![allow(dead_code)]
#[path = "../src/globe/orbit.rs"]
mod orbit;
#[path = "../src/globe/probe_report.rs"]
mod probe_report;
#[path = "../src/globe/scene.rs"]
mod scene;
#[path = "../src/globe/session.rs"]
mod session;
#[path = "../src/snapshot_file.rs"]
mod snapshot_file;
#[path = "uniform/scene.rs"]
mod uniform;

use bevy::{
    camera::{CameraProjection, RenderTargetInfo},
    math::DVec3,
    mesh::VertexAttributeValues,
    prelude::*,
};
use orbit::{FIELD_OF_VIEW, Orbit, scene_point};
use scene::{DisplayDetail, Layer, ViewSettings, build_scene, visible_faces};
use session::GlobeSession;
use std::{
    collections::{BTreeMap, HashSet},
    hash::Hash,
    time::Instant,
};
use tectonic_core::{
    geometry::{Direction, FaceId},
    initial_world::{Crust, DATE, GroundVertex, InitialWorld, RADIUS_M, SurfaceWater},
};

fn seeds() -> impl Iterator<Item = i64> {
    (0..=255).map(|i| i * 257).chain([64])
}

fn scene_at(w: &InitialWorld, layer: Layer, pose: Transform, hidden: Option<FaceId>) -> [Mesh; 3] {
    build_scene(
        w,
        ViewSettings {
            layer,
            hidden,
            ..default()
        },
        visible_faces(w, hidden),
        DisplayDetail::new(pose.translation, 800, FIELD_OF_VIEW),
    )
}

fn cost(old: bool) {
    for seed in seeds() {
        let w = InitialWorld::create(seed).unwrap();
        let bytes = w.snapshot().unwrap();
        let path = seed.to_string();
        if old {
            std::fs::write(path, &bytes).unwrap()
        } else {
            assert_eq!(std::fs::read(path).unwrap(), bytes)
        }
        let home = Orbit::new(w.fixed_direction()).transform();
        let [(crust, c), (water, d)] = [Layer::Crust, Layer::Water].map(|layer| {
            let start = Instant::now();
            let meshes = if old {
                let layer = if layer == Layer::Water {
                    uniform::Layer::Water
                } else {
                    uniform::Layer::Crust
                };
                uniform::build_scene(
                    &w,
                    uniform::ViewSettings { layer, ..default() },
                    uniform::visible_faces(&w, None),
                )
            } else {
                scene_at(&w, layer, home, None)
            };
            let us = start.elapsed().as_micros();
            (std::hint::black_box(&meshes)[0].count_vertices() / 3, us)
        });
        println!(
            r#"W3 {{"seed":{seed},"crust":{crust},"water":{water},"pair_us":{},"bytes":{}}}"#,
            c + d,
            bytes.len()
        );
    }
}
#[test]
fn uniform_cost() {
    cost(true)
}
#[test]
fn adaptive_cost() {
    cost(false)
}

// Every directed edge occurs once and has exactly one reverse, even if a
// duplicated triangle appears after its neighbors have already been visited.
fn closed<T: Copy + Hash + Eq>(tris: impl Iterator<Item = [T; 3]>) -> bool {
    let mut sides = HashSet::with_capacity(tris.size_hint().0 * 3);
    for [a, b, c] in tris {
        for (p, q) in [(a, b), (b, c), (c, a)] {
            if p == q || !sides.insert((p, q)) {
                return false;
            }
        }
    }
    sides.iter().all(|&(p, q)| sides.contains(&(q, p)))
}

fn area([a, b, c]: [DVec3; 3]) -> f64 {
    let det = a.dot(b.cross(c));
    assert!(det > 0.);
    2. * det.atan2(1. + a.dot(b) + b.dot(c) + c.dot(a)) * RADIUS_M.powi(2)
}

fn cancellation() {
    // Eight congruent octants. Replace the first by the last, preserving winding.
    let [x, y, z] = [DVec3::X, DVec3::Y, DVec3::Z];
    let mut sphere = [
        [x, y, z],
        [y, -x, z],
        [-x, -y, z],
        [-y, x, z],
        [y, x, -z],
        [-x, y, -z],
        [-y, -x, -z],
        [x, -y, -z],
    ];
    let valid =
        |s: &[[DVec3; 3]]| closed(s.iter().map(|t| t.map(|p| p.to_array().map(f64::to_bits))));
    let sum = |s: &[[DVec3; 3]]| s.iter().copied().map(area).sum::<f64>();
    let before = sum(&sphere);
    assert!(valid(&sphere));
    sphere[0] = sphere[7];
    assert_eq!(before, sum(&sphere));
    assert!(!valid(&sphere));
}

type Relief = BTreeMap<FaceId, Vec<[GroundVertex; 3]>>;
fn physical(w: &InitialWorld, mesh: &Relief) -> (f64, f64) {
    assert!(closed(
        mesh.values()
            .flatten()
            .map(|t| t.map(|v| v.ray.map(f64::to_bits)))
    ));
    let mut residual = 0_f64;
    let mut height = 0_f64;
    for m in w.materials() {
        let mut total = 0.;
        for t in &mesh[&m.face] {
            let rays = t.map(|v| DVec3::from_array(v.ray));
            total += area(rays.map(DVec3::normalize));
            let at = Direction::from_xyz(rays.into_iter().sum::<DVec3>().to_array()).unwrap();
            let reading = w.locate(DATE, at, 0.).unwrap();
            let [s] = reading.sectors.as_slice() else {
                panic!("ambiguous centroid")
            };
            assert_eq!(s.material, *m);
            height =
                height.max((s.ground_m - t.iter().map(|v| v.height_m).sum::<f64>() / 3.).abs());
        }
        residual = residual.max((total - m.area_m2).abs());
    }
    assert!(residual < 10. && height < 1e-6);
    (residual, height)
}

fn positions(mesh: &Mesh) -> &[[f32; 3]] {
    let Some(VertexAttributeValues::Float32x3(p)) = mesh.attribute(Mesh::ATTRIBUTE_POSITION) else {
        panic!()
    };
    p
}
fn colors(mesh: &Mesh) -> &[[f32; 4]] {
    let Some(VertexAttributeValues::Float32x4(p)) = mesh.attribute(Mesh::ATTRIBUTE_COLOR) else {
        panic!()
    };
    p
}

fn screen(mesh: &Mesh, eye: Vec3, target: Vec3) -> (f64, usize) {
    let triangles = positions(mesh).as_chunks::<3>().0;
    assert!(closed(
        triangles.iter().map(|t| t.map(|v| v.map(f32::to_bits)))
    ));
    let axis = eye.as_dvec3().normalize();
    let distance = eye.as_dvec3().length();
    let focal = 400. / (FIELD_OF_VIEW as f64 / 2.).tan();
    let project = |p: DVec3| (p - axis * p.dot(axis)) * focal / (distance - p.dot(axis));
    let mut error = 0_f64;
    let mut near = 0;
    for t in triangles {
        let [a, b, c] = t.map(|v| Vec3::from_array(v).as_dvec3());
        assert!(a.dot(b.cross(c)) > 0.);
        near += usize::from((a + b + c).normalize().distance(target.as_dvec3()) < 0.15);
        for (u, v) in [(a, b), (b, c), (c, a)] {
            for t in [0.25, 0.5, 0.75] {
                let p = u.lerp(v, t);
                error = error.max(project(p).distance(project(p.normalize())));
            }
        }
    }
    assert!(error <= 0.5);
    (error, near)
}

fn fill(mesh: &Mesh, at: Direction) -> Option<bool> {
    let ray = scene_point(at).as_dvec3();
    positions(mesh)
        .as_chunks::<3>()
        .0
        .iter()
        .enumerate()
        .find_map(|(i, t)| {
            let [a, b, c] = t.map(|v| Vec3::from_array(v).as_dvec3());
            if [(a, b), (b, c), (c, a)]
                .into_iter()
                .any(|(u, v)| u.cross(v).dot(ray) < 0.)
            {
                return None;
            }
            let blue = colors(mesh)[3 * i][2] > colors(mesh)[3 * i][1];
            assert!(
                colors(mesh)[3 * i..3 * i + 3]
                    .iter()
                    .all(|c| (c[2] > c[1]) == blue)
            );
            Some(blue)
        })
}

fn passage(w: &InitialWorld, layer: Layer, mesh: &Mesh) {
    let a = DVec3::new(0.8142555187404802, 0.573084541416542, 0.09253139245717201);
    let b = DVec3::new(0.8215735263648748, 0.5649714820492959, 0.07631621877036752);
    for t in [-0.05, 0.05, 0.25, 0.5, 0.75, 0.95, 1.05] {
        let at = Direction::from_xyz(a.lerp(b, t).to_array()).unwrap();
        let q = w.locate(DATE, at, 0.).unwrap();
        let s = &q.sectors[0];
        let wet = (0.0..1.0).contains(&t);
        assert_eq!(matches!(s.water, SurfaceWater::Sea { .. }), wet);
        assert_eq!(
            fill(mesh, at),
            Some(if layer == Layer::Water {
                wet
            } else {
                s.material.crust == Crust::Oceanic
            })
        );
    }
}

fn poses(w: &InitialWorld, at: Direction) -> [Transform; 4] {
    let home = Orbit::new(w.fixed_direction()).transform();
    let close = |d| {
        let mut o = Orbit::new(d);
        o.zoom(10.);
        o.transform()
    };
    let p = DVec3::from_array(at.xyz());
    let angle = (1. / 1.55_f64).acos();
    let limb = Direction::from_xyz(
        (angle.cos() * p + angle.sin() * DVec3::Z.cross(p).normalize()).to_array(),
    )
    .unwrap();
    [home, close(at), close(limb), home]
}

fn pick(pose: Transform, session: &mut GlobeSession, reference: &InitialWorld) -> bool {
    let mut camera = Camera::default();
    camera.computed.target_info = Some(RenderTargetInfo {
        physical_size: UVec2::new(1240, 800),
        scale_factor: 1.,
    });
    camera.computed.clip_from_view = PerspectiveProjection {
        fov: FIELD_OF_VIEW,
        aspect_ratio: 1.55,
        ..default()
    }
    .get_clip_from_view();
    let observation =
        orbit::pick(&camera, &pose.into(), Vec2::new(620., 400.), 1., RADIUS_M).unwrap();
    let expected = reference
        .locate(DATE, observation.direction, observation.uncertainty_m)
        .unwrap();
    session.select(observation).unwrap();
    assert_eq!(session.fixed.as_ref().unwrap().reading, expected);
    let exact = reference.locate(DATE, observation.direction, 0.).unwrap();
    if !expected.sectors.is_empty() {
        assert_eq!(expected.sectors, exact.sectors)
    }
    expected.sectors.is_empty()
}

#[test]
fn replay() {
    cancellation();
    for seed in seeds() {
        eprintln!("checking {seed}");
        let w = InitialWorld::create(seed).unwrap();
        let bytes = w.snapshot().unwrap();
        assert_eq!(bytes, std::fs::read(seed.to_string()).unwrap());
        let at = probe_report::shelf(&w).unwrap();
        let q = w.locate(DATE, at, 0.).unwrap();
        let shelf = &q.sectors[0];
        assert_eq!(shelf.material.crust, Crust::Continental);
        assert!(
            (shelf.ground_m + 60.).abs() < 1e-6 && matches!(shelf.water, SurfaceWater::Sea { .. })
        );
        let rest = w.local_relief(None);
        let active = w.local_relief(Some(at));
        let count = |m: &Relief| m.values().map(Vec::len).sum::<usize>();
        let added = count(&active) - count(&rest);
        assert!(added > 0 && active[&shelf.material.face].len() > rest[&shelf.material.face].len());
        assert!(rest.iter().any(|(face, t)| active[face] == *t));
        let continental = w
            .materials()
            .iter()
            .filter(|m| m.crust == Crust::Continental)
            .map(|m| rest[&m.face].len())
            .sum::<usize>();
        let (a, h) = physical(&w, &rest);
        let (b, k) = physical(&w, &active);
        let mut session = GlobeSession::from_world(InitialWorld::resume(&bytes).unwrap());
        assert_eq!(session.world().materials(), w.materials());
        assert_eq!(session.world().identity(), w.identity());
        assert_eq!(session.world().events(), w.events());
        assert_eq!(session.world().marker_groups(), w.marker_groups());
        let readings: Vec<_> = probe_report::probes(&w)
            .into_iter()
            .map(|(_, d)| w.locate(DATE, d, 0.).unwrap())
            .collect();
        let mut worst = 0_f64;
        let mut uncertain = 0;
        for layer in [Layer::Crust, Layer::Water] {
            let mut home = None;
            let mut nearby = vec![];
            for (i, pose) in poses(&w, at).into_iter().enumerate() {
                let refine = i == 1 || i == 2;
                assert_eq!(
                    &session.world().local_relief(refine.then_some(at)),
                    if refine { &active } else { &rest }
                );
                let [surface, _, _] = scene_at(session.world(), layer, pose, None);
                let [original, _, _] = scene_at(&w, layer, pose, None);
                assert_eq!(positions(&original), positions(&surface));
                assert_eq!(colors(&original), colors(&surface));
                let (error, near) = screen(&surface, pose.translation, scene_point(at));
                worst = worst.max(error);
                nearby.push(near);
                assert_eq!(fill(&surface, at), Some(layer == Layer::Water));
                if seed == 64 {
                    passage(session.world(), layer, &surface)
                }
                if i == 1 {
                    let [hidden, _, _] =
                        scene_at(session.world(), layer, pose, Some(shelf.material.face));
                    assert_eq!(fill(&hidden, at), None);
                    let before = pick(pose, &mut session, &w);
                    let selected = session.fixed.as_ref().unwrap().reading.clone();
                    let [shown, _, _] = scene_at(session.world(), layer, pose, None);
                    assert_eq!(positions(&shown), positions(&surface));
                    assert_eq!(colors(&shown), colors(&surface));
                    assert_eq!(pick(pose, &mut session, &w), before);
                    assert_eq!(session.fixed.as_ref().unwrap().reading, selected);
                    let exact = w.locate(DATE, selected.direction, 0.).unwrap();
                    assert_eq!(exact.sectors[0].material, shelf.material);
                    assert!(matches!(exact.sectors[0].water, SurfaceWater::Sea { .. }));
                }
                uncertain += usize::from(pick(pose, &mut session, &w));
                if i == 0 || i == 3 {
                    assert_eq!(
                        home.get_or_insert_with(|| positions(&surface).to_vec()),
                        positions(&surface)
                    );
                }
                for r in &readings {
                    assert_eq!(&session.world().locate(DATE, r.direction, 0.).unwrap(), r)
                }
                assert_eq!(
                    session.world().follow(DATE, w.tracked_marker()).unwrap(),
                    w.follow(DATE, w.tracked_marker()).unwrap()
                );
            }
            assert!(nearby[1] > nearby[0] && nearby[1] > nearby[2]);
        }
        assert_eq!(bytes, session.world().snapshot().unwrap());
        assert_eq!(bytes, w.snapshot().unwrap());
        println!(
            r#"W3 {{"seed":{seed},"continental":{continental},"added":{added},"area":{},"height":{},"px":{worst},"uncertain":{uncertain}}}"#,
            a.max(b),
            h.max(k)
        );
    }
}
