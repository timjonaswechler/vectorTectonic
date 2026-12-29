use std::collections::{BTreeMap, BTreeSet};
use std::f64::consts::{FRAC_PI_2, PI};

use tectonic_core::MaterialId;
use tectonic_core::geometry::{
    CoverageSide, Date, Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Feature, GeometryError,
    Location, PlateId, Subdivision, UncertaintyReason, Vertex, VertexId,
};

const STRIP_RADIUS: f64 = 6_371_000.0;
const CUBE_RADIUS: f64 = 6_000_000.0;
// Fixed before running the comparisons. The strip design budgets half a millimetre,
// 2,000 times smaller than either side probe's clearance. Cube positions are analytic
// rays, with over 100 km between neighboring lattice directions.
const POSITION_LIMIT_M: f64 = 0.0005;
const HALF_AREA_LIMIT_M2: f64 = 0.0005;
const L: FaceId = FaceId(0);
const M: FaceId = FaceId(1);
const R: FaceId = FaceId(2);
const N: FaceId = FaceId(3);
const J: VertexId = VertexId(5);
const P: PlateId = PlateId(0);

type Point = [i32; 3];

struct Input {
    vertices: Vec<Vertex>,
    edges: Vec<Edge>,
    faces: Vec<Face>,
}

impl Input {
    // Fixture edge IDs come from sorted endpoint keys, independently of face visits.
    fn from_loops(vertices: Vec<Vertex>, regions: Vec<(FaceId, Direction, Vec<VertexId>)>) -> Self {
        let pairs = |cycle: &[VertexId]| {
            cycle
                .iter()
                .copied()
                .zip(cycle.iter().copied().cycle().skip(1))
                .collect::<Vec<_>>()
        };
        let keys: BTreeSet<_> = regions
            .iter()
            .flat_map(|(_, _, cycle)| pairs(cycle))
            .map(|(a, b)| (a.min(b), a.max(b)))
            .collect();
        let indices: BTreeMap<_, _> = keys
            .into_iter()
            .enumerate()
            .map(|(index, key)| (key, EdgeId(index as u64)))
            .collect();
        let edges = indices
            .iter()
            .map(|(&(start, end), &id)| Edge {
                id,
                start,
                end,
                via: Vec::new(),
            })
            .collect();
        let faces = regions
            .into_iter()
            .map(|(id, witness, cycle)| Face {
                id,
                material: MaterialId(id.0),
                carrier: P,
                witness,
                loops: vec![
                    pairs(&cycle)
                        .into_iter()
                        .map(|(a, b)| EdgeUse {
                            edge: indices[&(a.min(b), a.max(b))],
                            forward: a < b,
                        })
                        .collect(),
                ],
            })
            .collect();
        Self {
            vertices,
            edges,
            faces,
        }
    }

    fn edge(&self, a: VertexId, b: VertexId) -> EdgeId {
        self.edges
            .iter()
            .find(|edge| (edge.start, edge.end) == (a.min(b), a.max(b)))
            .unwrap()
            .id
    }

    fn build(self, radius: f64, date: Date) -> Result<Subdivision, GeometryError> {
        Subdivision::new(date, radius, self.vertices, self.edges, self.faces)
    }

    fn transform(&mut self, f: impl Fn(Direction) -> Direction) {
        for vertex in &mut self.vertices {
            vertex.direction = f(vertex.direction);
        }
        for edge in &mut self.edges {
            for point in &mut edge.via {
                *point = f(*point);
            }
        }
        for face in &mut self.faces {
            face.witness = f(face.witness);
        }
    }

    fn reverse_visits_and_edges(&mut self) {
        self.vertices.reverse();
        self.edges.reverse();
        self.faces.reverse();
        for edge in &mut self.edges {
            std::mem::swap(&mut edge.start, &mut edge.end);
            edge.via.reverse();
        }
        for face in &mut self.faces {
            for cycle in &mut face.loops {
                cycle.rotate_left(1);
                for edge_use in cycle {
                    edge_use.forward = !edge_use.forward;
                }
            }
        }
    }
}

fn ray(xyz: [f64; 3]) -> Direction {
    Direction::from_xyz(xyz).unwrap()
}

fn angular_distance(a: Direction, b: Direction) -> f64 {
    let a = a.xyz();
    let b = b.xyz();
    let distance = |sign: f64| {
        a.iter()
            .zip(b)
            .map(|(a, b)| (a + sign * b).powi(2))
            .sum::<f64>()
            .sqrt()
    };
    2.0 * distance(-1.0).atan2(distance(1.0))
}

fn strip_point(x_m: f64, north_m: f64) -> Direction {
    let (sin_lon, cos_lon) = (x_m / STRIP_RADIUS).sin_cos();
    let (sin_lat, cos_lat) = (north_m / STRIP_RADIUS).sin_cos();
    ray([cos_lon * cos_lat, sin_lon * cos_lat, sin_lat])
}

const T0: Date = Date {
    elapsed_years: 0,
    revision: 0,
};
// A distinct test date for the second observation. No elapsed duration enters the geometry.
const T1: Date = Date {
    elapsed_years: 1,
    revision: 1,
};
const STATIONS_0: [f64; 4] = [0.0, 40_000.0, 60_000.0, 100_000.0];
const STATIONS_1: [f64; 4] = [0.0, 41_000.0, 61_500.0, 102_500.0];

fn strip(stations: [f64; 4], split_middle: bool) -> Input {
    let mut vertices: Vec<_> = [-10_000.0, 10_000.0]
        .into_iter()
        .flat_map(|y| stations.map(|x| strip_point(x, y)))
        .enumerate()
        .map(|(id, direction)| Vertex {
            id: VertexId(id as u64),
            direction,
        })
        .collect();
    let region =
        |face, point, ids: &[u64]| (face, point, ids.iter().copied().map(VertexId).collect());
    let mid = |i: usize, y| strip_point((stations[i] + stations[i + 1]) / 2.0, y);
    let mut regions = vec![region(N, ray([-1.0, 0.0, 0.0]), &[3, 2, 1, 0, 4, 5, 6, 7])];
    if split_middle {
        vertices.extend([1, 2].into_iter().map(|i| Vertex {
            id: VertexId(7 + i as u64),
            direction: strip_point(stations[i], 0.0),
        }));
        regions.extend([
            region(L, mid(0, 0.0), &[0, 1, 8, 5, 4]),
            region(M, mid(1, -5_000.0), &[1, 2, 9, 8]),
            region(FaceId(4), mid(1, 5_000.0), &[8, 9, 6, 5]),
            region(R, mid(2, 0.0), &[2, 3, 7, 6, 9]),
        ]);
    } else {
        regions.extend([
            region(L, mid(0, 0.0), &[0, 1, 5, 4]),
            region(M, mid(1, 0.0), &[1, 2, 6, 5]),
            region(R, mid(2, 0.0), &[2, 3, 7, 6]),
        ]);
    }
    let mut input = Input::from_loops(vertices, regions);
    if split_middle {
        input
            .faces
            .iter_mut()
            .find(|f| f.id == FaceId(4))
            .unwrap()
            .material = MaterialId(M.0);
    }
    input
}

fn assert_cycle(actual: &[FaceId], expected: &[FaceId]) {
    assert_eq!(actual.len(), expected.len());
    assert!(
        (0..actual.len()).any(|start| {
            actual
                .iter()
                .cycle()
                .skip(start)
                .take(actual.len())
                .eq(expected)
        }),
        "{actual:?} has a different cyclic order from {expected:?}"
    );
}

fn fan(mesh: &Subdivision, vertex: VertexId) -> Vec<FaceId> {
    mesh.fan(vertex)
        .unwrap()
        .iter()
        .map(|sector| sector.face)
        .collect()
}

fn assert_edge(mesh: &Subdivision, edge: EdgeId, forward: FaceId, reverse: FaceId) {
    let [a, b] = mesh.incidence(edge).unwrap();
    assert_eq!(
        (a.face, a.edge_use),
        (
            forward,
            EdgeUse {
                edge,
                forward: true
            }
        )
    );
    assert_eq!(
        (b.face, b.edge_use),
        (
            reverse,
            EdgeUse {
                edge,
                forward: false
            }
        )
    );
    for usage in [a, b] {
        let face = mesh.face(usage.face).unwrap();
        let cycle = face
            .loops
            .iter()
            .find(|cycle| cycle.contains(&usage.edge_use))
            .unwrap();
        let i = cycle.iter().position(|u| *u == usage.edge_use).unwrap();
        assert_eq!(usage.previous, cycle[(i + cycle.len() - 1) % cycle.len()]);
        assert_eq!(usage.next, cycle[(i + 1) % cycle.len()]);
    }
}

#[test]
fn a_dated_strip_keeps_location_and_material_marker_distinct() {
    let earlier = strip(STATIONS_0, false).build(STRIP_RADIUS, T0).unwrap();
    let input = strip(STATIONS_1, false);
    let elm = input.edge(VertexId(1), J);
    let later = input.build(STRIP_RADIUS, T1).unwrap();
    let q = strip_point(41_000.0, 0.0);
    let marker =
        |stations: [f64; 4]| strip_point(stations[1] + (stations[2] - stations[1]) / 20.0, 0.0);

    for mesh in [&earlier, &later] {
        assert_eq!(mesh.counts(), (8, 10, 4));
        assert_eq!(mesh.radius_m(), STRIP_RADIUS);
        assert_eq!(mesh.face(M).unwrap().material, MaterialId(M.0));
        assert_eq!(mesh.face(M).unwrap().carrier, P);
        assert_eq!(
            mesh.locate(ray([-1.0, 0.0, 0.0]), 0.0),
            Ok(Location::Face(N))
        );
        assert_eq!(mesh.edge_neighbors(M).unwrap(), BTreeSet::from([L, R, N]));
    }
    assert_eq!(earlier.date(), T0);
    assert_eq!(later.date(), T1);
    assert!(angular_distance(q, marker(STATIONS_0)) * STRIP_RADIUS <= POSITION_LIMIT_M);
    assert_eq!(earlier.locate(q, 0.0), Ok(Location::Face(M)));
    assert_eq!(
        earlier.locate(marker(STATIONS_0), 0.0),
        Ok(Location::Face(M))
    );
    assert_eq!(later.locate(q, 0.0), Ok(Location::Edge(elm)));
    assert_edge(&later, elm, L, M);
    assert_eq!(
        (later.edge(elm).unwrap().start, later.edge(elm).unwrap().end),
        (VertexId(1), J)
    );
    let m = marker(STATIONS_1);
    assert!((angular_distance(q, m) * STRIP_RADIUS - 1025.0).abs() <= POSITION_LIMIT_M);
    assert_eq!(later.locate(m, 0.0), Ok(Location::Face(M)));
    let j = strip_point(41_000.0, 10_000.0);
    assert_eq!(later.locate(j, 0.0), Ok(Location::Vertex(J)));
    assert_cycle(&fan(&later, J), &[L, M, N]);
    assert_eq!(earlier.locate(q, 0.0), Ok(Location::Face(M)));
}

fn assert_precision(mesh: &Subdivision, elm: EdgeId, point: impl Fn(f64) -> Direction) {
    assert_eq!(mesh.locate(point(40_999.0), 0.0), Ok(Location::Face(L)));
    assert_eq!(mesh.locate(point(41_001.0), 0.0), Ok(Location::Face(M)));
    assert_eq!(
        mesh.locate(point(41_001.0), 2.0),
        Ok(Location::Uncertain {
            center: point(41_001.0),
            radius_m: 2.0,
            candidates: BTreeSet::from([Feature::Face(L), Feature::Edge(elm), Feature::Face(M)]),
            reason: UncertaintyReason::PositionUncertainty,
        })
    );
    assert_eq!(mesh.locate(point(41_000.0), 0.0), Ok(Location::Edge(elm)));
    assert_eq!(mesh.locate(point(41_001.0), 0.5), Ok(Location::Face(M)));
    assert_eq!(mesh.locate(point(40_999.0), 0.5), Ok(Location::Face(L)));
}

#[test]
fn b_precision_reports_both_interiors_and_the_shared_arc() {
    let input = strip(STATIONS_1, false);
    let elm = input.edge(VertexId(1), J);
    let mesh = input.build(STRIP_RADIUS, T1).unwrap();
    assert_precision(&mesh, elm, |x| strip_point(x, 0.0));
    // The meridian extends past J, but the bounded edge does not.
    assert_eq!(
        mesh.locate(strip_point(41_000.0, 11_000.0), 0.0),
        Ok(Location::Face(N))
    );
}

fn rotate_z(d: Direction, angle: f64) -> Direction {
    let [x, y, z] = d.xyz();
    let (s, c) = angle.sin_cos();
    ray([c * x - s * y, s * x + c * y, z])
}

fn rotate_y(d: Direction, angle: f64) -> Direction {
    let [x, y, z] = d.xyz();
    let (s, c) = angle.sin_cos();
    ray([c * x + s * z, y, c * z - s * x])
}

#[test]
fn c_reversals_seam_and_pole_preserve_physical_incidence() {
    let mut input = strip(STATIONS_1, false);
    let elm = input.edge(VertexId(1), J);
    input
        .edges
        .iter_mut()
        .find(|edge| edge.id == elm)
        .unwrap()
        .via = vec![strip_point(41_000.0, -3_000.0), strip_point(41_000.0, 0.0)];
    let seam = |direction| rotate_z(direction, PI - 41_000.0 / STRIP_RADIUS);
    input.reverse_visits_and_edges();
    input.transform(seam);
    let mesh = input.build(STRIP_RADIUS, T1).unwrap();
    for longitude in [PI, -PI] {
        let q = Direction::from_lon_lat(longitude, 0.0).unwrap();
        assert!(
            angular_distance(q, seam(strip_point(41_000.0, 0.0))) * STRIP_RADIUS
                <= POSITION_LIMIT_M
        );
        assert_eq!(mesh.locate(q, 0.0), Ok(Location::Edge(elm)));
        assert_edge(&mesh, elm, M, L);
    }
    assert_eq!(mesh.counts(), (8, 10, 4));
    assert_precision(&mesh, elm, |x| seam(strip_point(x, 0.0)));
    assert_eq!(mesh.edge_neighbors(M).unwrap(), BTreeSet::from([L, R, N]));

    for delta in [0.0, -0.003] {
        let mut input = strip(STATIONS_1, false);
        let turn = |d| {
            rotate_y(
                rotate_z(d, -41_000.0 / STRIP_RADIUS),
                10_000.0 / STRIP_RADIUS - FRAC_PI_2 + delta,
            )
        };
        input.transform(turn);
        let rotated = input.build(STRIP_RADIUS, T1).unwrap();
        let j = turn(strip_point(41_000.0, 10_000.0));
        if delta == 0.0 {
            for longitude in [-PI, 0.0, 1.0, PI] {
                let pole = Direction::from_lon_lat(longitude, FRAC_PI_2).unwrap();
                assert!(angular_distance(j, pole) * STRIP_RADIUS <= POSITION_LIMIT_M);
                assert_eq!(rotated.locate(pole, 0.0), Ok(Location::Vertex(J)));
            }
        } else {
            assert!(j.xyz()[0] < 0.0, "J must be on the far side of the pole");
        }
        assert_eq!(rotated.locate(j, 0.0), Ok(Location::Vertex(J)));
        assert_cycle(&fan(&rotated, J), &[L, M, N]);
        let original = BTreeMap::from([
            (L, BTreeSet::from([M, N])),
            (M, BTreeSet::from([L, R, N])),
            (R, BTreeSet::from([M, N])),
            (N, BTreeSet::from([L, M, R])),
        ]);
        for (face, neighbors) in original {
            assert_eq!(rotated.edge_neighbors(face).unwrap(), neighbors);
        }
        assert_precision(&rotated, elm, |x| turn(strip_point(x, 0.0)));
    }
}

fn cube() -> (
    Input,
    BTreeMap<Point, VertexId>,
    BTreeMap<(usize, i32, i32, i32), FaceId>,
) {
    let mut squares = BTreeMap::new();
    let mut points = BTreeSet::new();
    for axis in 0..3 {
        for side in [-1, 1] {
            for i in -6..6 {
                for j in -6..6 {
                    let chart = |u, v| {
                        let mut point = [0; 3];
                        point[axis] = 6 * side;
                        let mut other = (0..3).filter(|&k| k != axis);
                        point[other.next().unwrap()] = u;
                        point[other.next().unwrap()] = v;
                        point
                    };
                    let mut cycle = [
                        chart(i, j),
                        chart(i + 1, j),
                        chart(i + 1, j + 1),
                        chart(i, j + 1),
                    ];
                    if (axis == 1) == (side > 0) {
                        cycle.reverse();
                    }
                    points.extend(cycle);
                    squares.insert((axis, side, i, j), cycle);
                }
            }
        }
    }
    let vertices: BTreeMap<_, _> = points
        .into_iter()
        .enumerate()
        .map(|(id, point)| (point, VertexId(id as u64)))
        .collect();
    let faces: BTreeMap<_, _> = squares
        .keys()
        .copied()
        .enumerate()
        .map(|(id, key)| (key, FaceId(id as u64)))
        .collect();
    let input = Input::from_loops(
        vertices
            .iter()
            .map(|(&point, &id)| Vertex {
                id,
                direction: ray(point.map(f64::from)),
            })
            .collect(),
        squares
            .into_iter()
            .map(|(key, cycle)| {
                let center = std::array::from_fn(|axis| {
                    f64::from(cycle.iter().map(|p| p[axis]).sum::<i32>()) / 4.0
                });
                (
                    faces[&key],
                    ray(center),
                    cycle.iter().map(|p| vertices[p]).collect(),
                )
            })
            .collect(),
    );
    (input, vertices, faces)
}

#[test]
fn d_projected_cube_preserves_four_sectors_and_distinguishes_point_contacts() {
    let (input, vertices, faces) = cube();
    let v = vertices[&[6, 1, 0]];
    let e = input.edge(vertices[&[6, 1, -1]], v);
    let mesh = input.build(CUBE_RADIUS, T0).unwrap();
    // 6 * 12² squares, 4 sides with 2 uses, and 6 * 11² + 12 * 11 + 8 vertices.
    assert_eq!(mesh.counts(), (866, 1728, 864));
    let f = |i, j| faces[&(0, 1, i, j)];
    let direction = ray([6.0, 1.0, 0.0]);
    assert!(
        angular_distance(direction, mesh.vertex(v).unwrap().direction) * CUBE_RADIUS
            <= POSITION_LIMIT_M
    );
    assert_eq!(mesh.locate(direction, 0.0), Ok(Location::Vertex(v)));
    assert_cycle(&fan(&mesh, v), &[f(0, -1), f(1, -1), f(1, 0), f(0, 0)]);
    assert_eq!(
        mesh.locate(ray([6.0, 1.0, -0.5]), 0.0),
        Ok(Location::Edge(e))
    );
    assert_edge(&mesh, e, f(0, -1), f(1, -1));
    assert_eq!(
        mesh.locate(ray([6.0, 0.5, 0.25]), 0.0),
        Ok(Location::Face(f(0, 0)))
    );
    assert_eq!(
        mesh.edge_neighbors(f(0, 0)).unwrap(),
        BTreeSet::from([f(-1, 0), f(1, 0), f(0, -1), f(0, 1)])
    );
    assert!(
        mesh.vertex_only_neighbors(f(0, 0))
            .unwrap()
            .contains(&f(1, -1))
    );
    assert!(
        !mesh
            .vertex_only_neighbors(f(0, 0))
            .unwrap()
            .contains(&f(1, 0))
    );
}

#[test]
fn e_coverage_detects_both_local_defects_despite_equal_total_area() {
    assert!(strip(STATIONS_1, false).build(STRIP_RADIUS, T1).is_ok());
    assert!(strip(STATIONS_1, true).build(STRIP_RADIUS, T1).is_ok());
    let mut input = strip(STATIONS_1, true);
    let divider = input.edge(VertexId(8), VertexId(9));
    let southern = input
        .faces
        .iter()
        .find(|face| face.id == M)
        .unwrap()
        .clone();
    let northern = input
        .faces
        .iter_mut()
        .find(|face| face.id == FaceId(4))
        .unwrap();
    // The same midpoint/longitudes and mirrored latitudes give exactly equal halves.
    // Use the independent strip formula to check the scale, not a coverage calculation.
    let half_area = 2.0
        * STRIP_RADIUS.powi(2)
        * ((10_000.0 / STRIP_RADIUS).sin() * ((61_500.0 - 41_000.0) / (2.0 * STRIP_RADIUS)).tan())
            .atan();
    assert!((half_area - 205_000_092.698_316_43).abs() <= HALF_AREA_LIMIT_M2);
    assert_ne!(northern.loops, southern.loops);
    *northern = Face {
        id: FaceId(4),
        ..southern
    };
    let Err(GeometryError::Coverage {
        gap: Some(gap),
        overlap: Some(overlap),
    }) = input.build(STRIP_RADIUS, T1)
    else {
        panic!("one missing half and a duplicate half must report both coverage defects");
    };
    assert_eq!(gap.count, 0);
    assert_eq!(overlap.count, 2);
    // The equatorial divider points east. Its north side is empty and its south side
    // has two copies of M. Other edges may report a witness in the same defective cell.
    assert_eq!(
        gap,
        CoverageSide {
            edge: divider,
            left: true,
            count: 0
        }
    );
    assert_eq!(
        overlap,
        CoverageSide {
            edge: divider,
            left: false,
            count: 2
        }
    );
}
