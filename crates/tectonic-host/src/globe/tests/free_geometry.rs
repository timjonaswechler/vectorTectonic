mod mesh;

use bevy::{
    math::{DQuat, DVec3},
    mesh::VertexAttributeValues,
    prelude::{EulerRot, Mesh, Vec2},
};
use tectonic_core::{
    MaterialId,
    geometry::{
        Direction, EdgeId, FaceId, Location,
        free_demo::{self, DemoWorld, Probe},
    },
};

use crate::globe::{
    orbit::{Orbit, sphere_observation},
    scene::rgb,
};
use mesh::{Triangle, direction, subdivide, vector};

const PROBES: [Probe; 8] = [
    Probe::Inside,
    Probe::Outside,
    Probe::Point,
    Probe::BeforeFault,
    Probe::FaultStart,
    Probe::FaultMiddle,
    Probe::FaultEnd,
    Probe::AfterFault,
];

#[test]
fn both_tessellations_cross_the_shared_contour_at_nonvertices() {
    let world = DemoWorld::sample();
    let restored = DemoWorld::resume(&world.snapshot().unwrap()).unwrap();
    let surface = world.surface();
    let edge = surface.edge(EdgeId(205)).unwrap();
    let [a, b] = [edge.start, edge.end].map(|id| vector(surface.vertex(id).unwrap().direction));
    let mut crossings = Vec::new();
    for (depth, count) in [(1, 32), (2, 128)] {
        let grid = Tessellation::new(depth);
        for probe in PROBES.into_iter().rev() {
            let point = probe.direction(&world);
            assert!(!grid.cells_at(point).is_empty());
            assert_eq!(
                restored.read(surface.date(), point, 0.0),
                world.read(surface.date(), point, 0.0)
            );
        }
        assert_eq!(grid.triangles.len(), count);
        assert_eq!(grid.edges().count(), 3 * count / 2);
        let crossed: Vec<_> = grid
            .edges()
            .filter_map(|[u, v]| {
                let axis = a.cross(b).cross(u.cross(v)).normalize();
                [axis, -axis]
                    .into_iter()
                    .find(|&p| strictly_between(a, p, b) && strictly_between(u, p, v))
                    .map(|point| ([u, v], point))
            })
            .collect();
        assert!(!crossed.is_empty(), "grid {count} must cross edge 205");
        for &([u, v], point) in &crossed {
            let query = direction(point);
            assert_eq!(grid.cells_at(query).len(), 2);
            let read = world.read(surface.date(), query, 0.0).unwrap();
            assert_eq!(restored.read(surface.date(), query, 0.0).unwrap(), read);
            assert_eq!(read.location, Location::Edge(EdgeId(205)));
            let mut faces = [u, v].map(|toward| {
                let query = direction(point.lerp(toward, 1e-5));
                let read = world.read(surface.date(), query, 0.0).unwrap();
                let Location::Face(face) = read.location else {
                    panic!("expected an open region on each side of the crossing");
                };
                face
            });
            faces.sort_unstable();
            assert_eq!(faces, [FaceId(41), FaceId(73)]);
        }
        crossings.push(crossed);
    }
    assert!(crossings[1].iter().any(|&(_, point)| {
        crossings[0]
            .iter()
            .all(|&(_, old)| point.distance(old) > 1e-6)
    }));
}

fn strictly_between(a: DVec3, point: DVec3, b: DVec3) -> bool {
    let normal = a.cross(b).normalize();
    a.cross(point).dot(normal) > 1e-6 && point.cross(b).dot(normal) > 1e-6
}

#[test]
fn fine_interior_edge_changes_cells_but_keeps_geological_material() {
    let original = DemoWorld::sample();
    let world = DemoWorld::resume(&original.snapshot().unwrap()).unwrap();
    let [coarse, fine] = [1, 2].map(Tessellation::new);
    let read = |point| {
        world
            .read(world.surface().date(), direction(point), 0.0)
            .unwrap()
    };
    let (a, b, midpoint, coarse_cells) = fine
        .edges()
        .find_map(|[a, b]| {
            let point = (a + b).normalize();
            let coarse_cells = coarse.cells_at(direction(point));
            (coarse_cells.len() == 1
                && [a, point, b]
                    .into_iter()
                    .all(|p| read(p).location == Location::Face(FaceId(41))))
            .then_some((a, b, point, coarse_cells))
        })
        .expect("extra fine-mesh edge strictly inside the polygon");
    let fine_cells = fine.cells_at(direction(midpoint));
    assert_eq!(fine_cells.len(), 2);
    let normal = a.cross(b).normalize();
    let mut adjacent = Vec::new();
    let expected = read(midpoint);
    assert_eq!(
        original
            .read(world.surface().date(), direction(midpoint), 0.0)
            .unwrap(),
        expected
    );
    assert_eq!(expected.regions[0].material, MaterialId(601));
    assert_eq!(expected.regions[0].neighbors, [FaceId(73)]);
    for side in [-1.0, 1.0] {
        let offset = midpoint + side * 1e-5 * normal;
        assert_eq!(read(offset), expected);
        assert_eq!(coarse.cells_at(direction(offset)), coarse_cells);
        let cells = fine.cells_at(direction(offset));
        assert_eq!(cells.len(), 1);
        adjacent.extend(cells);
    }
    adjacent.sort_unstable();
    assert_eq!(adjacent, fine_cells);
}

#[test]
fn host_reads_the_same_features_after_orbit_and_zoom() {
    let world = DemoWorld::sample();
    let mut orbit = Orbit::new(Probe::Inside.direction(&world));
    for probe in PROBES {
        let point = probe.direction(&world);
        let expected = world.read(world.surface().date(), point, 0.0).unwrap();
        let start = orbit.transform();
        orbit.rotate(Vec2::new(27.0, -19.0));
        orbit.zoom(0.5);
        assert_ne!(orbit.transform().translation, start.translation);
        assert_ne!(orbit.transform().rotation, start.rotation);

        orbit.center(point);
        let camera = orbit.transform();
        let pick = sphere_observation(
            camera.translation.as_dvec3(),
            camera.forward().as_dvec3(),
            0.0007,
            world.surface().radius_m(),
        )
        .unwrap();
        let observed = world
            .read(world.surface().date(), pick.direction, pick.uncertainty_m)
            .unwrap();
        assert_eq!(observed.regions, expected.regions);
        assert_eq!(observed.point, expected.point);
        assert_eq!(observed.fault, expected.fault);
        if matches!(expected.location, Location::Edge(_)) {
            assert!(matches!(observed.location, Location::Uncertain { .. }));
        } else {
            assert_eq!(observed.location, expected.location);
        }
    }
}

#[test]
fn surface_triangles_follow_the_geology_including_the_concave_notch() {
    let world = &DemoWorld::sample();
    let surface = mesh::surface(world);
    let Some(VertexAttributeValues::Float32x3(positions)) =
        surface.attribute(Mesh::ATTRIBUTE_POSITION)
    else {
        panic!("surface mesh positions");
    };
    let Some(VertexAttributeValues::Float32x4(colors)) = surface.attribute(Mesh::ATTRIBUTE_COLOR)
    else {
        panic!("surface mesh colors");
    };
    let interior = rgb(mesh::INTERIOR).extend(1.0).to_array();
    let exterior = rgb(mesh::EXTERIOR).extend(1.0).to_array();
    let mut counts = [0; 2];
    for (triangle, colors) in positions.chunks_exact(3).zip(colors.chunks_exact(3)) {
        let [x, y, z] = std::array::from_fn(|i| {
            triangle
                .iter()
                .map(|point| f64::from(point[i]))
                .sum::<f64>()
        });
        let query = Direction::from_xyz([x, -z, y]).unwrap();
        let read = world.read(world.surface().date(), query, 0.0).unwrap();
        match read.location {
            Location::Face(free_demo::REGION) => {
                assert_eq!(colors, [interior; 3]);
                counts[0] += 1;
            }
            Location::Face(free_demo::EXTERIOR) => {
                assert_eq!(colors, [exterior; 3]);
                counts[1] += 1;
            }
            other => panic!("triangle center lies on {other:?}"),
        }
    }
    assert_eq!(counts, [7 * 1024, 21 * 1024]);
}

struct Tessellation {
    triangles: Vec<Triangle>,
}

impl Tessellation {
    fn new(depth: u32) -> Self {
        let rotation = DQuat::from_euler(EulerRot::ZYX, 0.22, -0.16, 0.27);
        let mut triangles = Vec::new();
        for x in [DVec3::X, DVec3::NEG_X] {
            for y in [DVec3::Y, DVec3::NEG_Y] {
                for z in [DVec3::Z, DVec3::NEG_Z] {
                    let mut triangle = [x, y, z].map(|point| rotation * point);
                    if x.cross(y).dot(z) < 0.0 {
                        triangle.swap(1, 2);
                    }
                    subdivide(triangle, depth, &mut |triangle| triangles.push(triangle));
                }
            }
        }
        Self { triangles }
    }

    fn edges(&self) -> impl Iterator<Item = [DVec3; 2]> + '_ {
        // The two incident triangles traverse each edge in opposite directions.
        self.triangles
            .iter()
            .flat_map(|&triangle| sides(triangle))
            .filter(|[a, b]| a.to_array() < b.to_array())
    }

    fn cells_at(&self, direction: Direction) -> Vec<usize> {
        let point = vector(direction);
        self.triangles
            .iter()
            .enumerate()
            .filter(|&(_, triangle)| {
                sides(*triangle)
                    .into_iter()
                    .all(|[a, b]| a.cross(b).normalize().dot(point) >= -2e-12)
            })
            .map(|(index, _)| index + 1)
            .collect()
    }
}

fn sides([a, b, c]: Triangle) -> [[DVec3; 2]; 3] {
    [[a, b], [b, c], [c, a]]
}
