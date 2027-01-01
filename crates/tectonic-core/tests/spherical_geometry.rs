use std::collections::{BTreeMap, BTreeSet};
use std::f64::consts::{FRAC_PI_2, PI};

use tectonic_core::MaterialId;
use tectonic_core::geometry::{
    CoverageSide, Date, Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Feature, GeometryError,
    Location, PlateId, PlateMembership, Subdivision, UncertaintyReason, Vertex, VertexId,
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
const P: PlateMembership = PlateMembership::Known(PlateId(0));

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

#[test]
fn calculation_cut_on_frozen_strip_preserves_coverage_and_each_stock() {
    use tectonic_core::geometry::calculation::{
        CalculationMarker, CalculationMesh, CellId, CellStock, CutPoint, ErrorInterval, Limits,
        MeshError, ResolutionDecision,
    };
    use tectonic_core::initial_world::MarkerId;

    const KG: f64 = 0.0005;
    const SHARE: f64 = 0.00000625;
    // Reserve room for reference and floating-point evaluation in these narrow,
    // well-conditioned strip cells. The angular geometry band accounts for
    // roughly 0.000013 m at this radius. The area reserve is over 500 ulps at M.
    const POSITION_RESERVE_M: f64 = 0.00002;
    const AREA_RESERVE_M2: f64 = 0.00005;
    const STOCK_RESERVE_KG: f64 = 0.0000001;
    const SHARE_RESERVE: f64 = 0.000000001;
    let input = strip(STATIONS_1, false);
    let lm = input.edge(VertexId(1), J);
    let mr = input.edge(VertexId(2), VertexId(6));
    let geology = input.build(STRIP_RADIUS, T1).unwrap();
    let m = CalculationMarker {
        id: MarkerId {
            portion: MaterialId(M.0),
            ordinal: 0,
        },
        position: strip_point(42_025.0, 0.0),
    };
    // These are frozen observations. The same record is joined by the marker ID
    // through all calculation revisions.
    let marker_history =
        BTreeMap::from([((m.id.portion.0, m.id.ordinal), (T1, P, "H1", 130.0, 0.05))]);
    let l = CellStock {
        cell: CellId::Root(L),
        origin: MaterialId(L.0),
        layer: 0,
        kg: 20.0,
    };
    let mid = CellStock {
        cell: CellId::Root(M),
        origin: MaterialId(M.0),
        layer: 0,
        kg: 80.0,
    };
    let limits = Limits {
        area_m2: HALF_AREA_LIMIT_M2,
        stock_kg: KG,
        share: SHARE,
    };
    use tectonic_core::geometry::calculation::Distribution;
    assert!(matches!(
        CalculationMesh::from_distributions(
            &geology,
            limits,
            vec![m],
            [Distribution::Uniform(l), Distribution::TotalOnly(mid)]
        ),
        Err(MeshError::UnknownDistribution(CellId::Root(M)))
    ));
    let mut mesh = CalculationMesh::new(&geology, limits, vec![m], vec![l, mid]).unwrap();
    let cut = [lm, mr].map(|edge| CutPoint {
        edge,
        fraction: 0.5,
    });
    let q = strip_point(41_000.0, 0.0);
    let j = strip_point(41_000.0, 10_000.0);
    let observed_area = |width: f64| {
        4.0 * STRIP_RADIUS.powi(2)
            * ((10_000.0 / STRIP_RADIUS).sin() * (width / (2.0 * STRIP_RADIUS)).tan()).atan()
    };
    let area = |actual: f64, expected: f64| {
        assert!(
            (actual - expected).abs() + AREA_RESERVE_M2 <= HALF_AREA_LIMIT_M2,
            "area {actual} vs {expected}"
        );
    };
    let preserved = |mesh: &CalculationMesh<'_>| {
        assert_eq!(mesh.date(), T1);
        assert_eq!(geology.counts(), (8, 10, 4));
        assert_eq!(geology.edge_neighbors(M), Some(BTreeSet::from([L, R, N])));
        assert_eq!(mesh.locate(q, 0.0).unwrap().geology, Location::Edge(lm));
        assert_eq!(mesh.locate(j, 0.0).unwrap().geology, Location::Vertex(J));
        assert_cycle(&fan(&geology, J), &[L, M, N]);
        let tracked = mesh.locate(m.position, 0.0).unwrap();
        assert_eq!(tracked.geology, Location::Face(M));
        let owners: Vec<_> = mesh.markers().collect();
        let [(marker, owner)] = owners.as_slice() else {
            panic!("expected exactly one marker")
        };
        assert_eq!(*marker, m);
        assert!(tracked.cells.contains(owner));
        assert_eq!(
            marker_history[&(marker.id.portion.0, marker.id.ordinal)],
            (T1, P, "H1", 130.0, 0.05)
        );
        for (x, face) in [(40_999.0, L), (41_001.0, M)] {
            assert_eq!(
                mesh.locate(strip_point(x, 0.0), 0.0).unwrap().geology,
                Location::Face(face)
            );
        }
        area(
            mesh.cell(CellId::Root(L)).unwrap().area_m2,
            observed_area(41_000.0),
        );
        area(
            mesh.cell(CellId::Root(R)).unwrap().area_m2,
            observed_area(41_000.0),
        );
    };

    let flat = ErrorInterval {
        lower: 0.0,
        upper: 0.0,
    };
    let unresolved = ErrorInterval {
        lower: 0.0,
        upper: 2.0,
    };
    let resolved_miss = ErrorInterval {
        lower: 2.0,
        upper: 3.0,
    };
    assert_eq!(mesh.counts(), (8, 10, 4));
    assert_eq!(mesh.stock(), &[l, mid]);
    assert_eq!(
        mesh.decision(M, resolved_miss, 1.0),
        Ok(ResolutionDecision::Refine)
    );
    assert_eq!(mesh.decision(N, flat, 1.0), Ok(ResolutionDecision::Keep));
    let n_read = mesh.locate(ray([-1.0, 0.0, 0.0]), 0.0).unwrap();
    let n_cell = mesh.cell(CellId::Root(N));
    area(
        mesh.cell(CellId::Root(M)).unwrap().area_m2,
        observed_area(20_500.0),
    );
    preserved(&mesh);

    let [north, south] = mesh.split(M, cut).unwrap();
    assert_eq!(mesh.counts(), (10, 13, 5));
    assert_eq!(
        mesh.locate(m.position, 0.0).unwrap().cells,
        vec![north, south]
    );
    assert_eq!(mesh.locate(ray([-1.0, 0.0, 0.0]), 0.0).unwrap(), n_read);
    assert_eq!(mesh.cell(CellId::Root(N)), n_cell);
    preserved(&mesh);
    for (edge, x, expected) in [
        (
            lm,
            41_000.0,
            [[CellId::Root(L), south], [CellId::Root(L), north]],
        ),
        (
            mr,
            61_500.0,
            [[south, CellId::Root(R)], [north, CellId::Root(R)]],
        ),
    ] {
        let forward = EdgeUse {
            edge,
            forward: true,
        };
        let intervals = mesh.intervals(forward).unwrap();
        let reverse = mesh.intervals(forward.twin()).unwrap();
        assert_eq!(intervals.len(), 2);
        assert_eq!(reverse.len(), 2);
        for i in 0..2 {
            assert_eq!(intervals[i].cells, expected[i]);
            assert_eq!(reverse[1 - i].cells, [expected[i][1], expected[i][0]]);
            assert_eq!(
                intervals[i].fractions,
                [i as f64 / 2.0, (i + 1) as f64 / 2.0]
            );
            assert_eq!(
                reverse[1 - i].fractions,
                [intervals[i].fractions[1], intervals[i].fractions[0]]
            );
            for end in 0..2 {
                let direction = intervals[i].directions[end];
                assert_eq!(direction, reverse[1 - i].directions[1 - end]);
                let expected = strip_point(x, -10_000.0 + 10_000.0 * (i + end) as f64);
                assert!(
                    angular_distance(direction, expected) * STRIP_RADIUS + POSITION_RESERVE_M
                        <= POSITION_LIMIT_M
                );
            }
        }
    }
    let fine = [north, south].map(|cell| CellStock {
        cell,
        kg: 40.0,
        ..mid
    });
    assert_eq!(mesh.stock().len(), 3);
    assert_eq!(mesh.stock()[0], l);
    for (observed, expected) in mesh.stock()[1..].iter().zip(fine) {
        assert_eq!(
            (observed.cell, observed.origin, observed.layer),
            (expected.cell, expected.origin, expected.layer)
        );
        assert!((observed.kg - expected.kg).abs() + STOCK_RESERVE_KG <= KG);
        let cell = mesh.cell(observed.cell).unwrap();
        assert_eq!((cell.material, cell.carrier), (MaterialId(M.0), P));
        area(cell.area_m2, 205_000_092.698_316_43);
    }
    let split_record = &mesh.changes()[0];
    assert_eq!(
        (split_record.date, split_record.calculation_revision),
        (T1, 1)
    );
    for (i, overlap) in split_record.overlaps.iter().enumerate() {
        assert_eq!(
            (overlap.source, overlap.destination),
            (mid.cell, fine[i].cell)
        );
        area(overlap.area_m2, mesh.cell(fine[i].cell).unwrap().area_m2);
        assert!((split_record.stock[i].share_of_source - 0.5).abs() + SHARE_RESERVE <= SHARE);
    }
    let total_stock: f64 = mesh.stock().iter().map(|stock| stock.kg).sum();
    assert!((total_stock - 100.0).abs() + STOCK_RESERVE_KG <= KG);
    area(
        split_record
            .overlaps
            .iter()
            .map(|overlap| overlap.area_m2)
            .sum(),
        observed_area(20_500.0),
    );

    let reading_before_rejections = mesh.locate(q, 0.0).unwrap();
    let [mut smaller, mut larger] = fine;
    smaller.kg = 39.0;
    larger.kg = 41.0;
    assert_eq!(
        mesh.coarsen(M, flat, 1.0, &[smaller, larger]),
        Err(MeshError::Stock(north))
    );
    for bad in [
        [fine[1], fine[1]],
        [
            CellStock {
                layer: 1,
                ..fine[0]
            },
            fine[1],
        ],
    ] {
        assert!(matches!(
            mesh.coarsen(M, flat, 1.0, &bad),
            Err(MeshError::Stock(_))
        ));
    }
    let wrong_origin = CellStock {
        origin: l.origin,
        ..fine[0]
    };
    assert_eq!(
        mesh.coarsen(M, flat, 1.0, &[wrong_origin, fine[1]]),
        Err(MeshError::Stock(north))
    );
    assert_eq!(
        mesh.coarsen(M, unresolved, 1.0, &fine),
        Err(MeshError::UnsafeMerge(M))
    );
    let bad_cut = [cut[0], cut[0]];
    assert_eq!(mesh.split(L, bad_cut), Err(MeshError::InvalidCut(L)));
    assert_eq!(mesh.locate(q, 0.0).unwrap(), reading_before_rejections);
    assert_eq!(mesh.counts(), (10, 13, 5));
    assert_eq!(mesh.changes().len(), 1);
    preserved(&mesh);

    assert_eq!(mesh.coarsen(M, flat, 1.0, &fine), Ok(CellId::Root(M)));
    let merge_record = &mesh.changes()[1];
    assert_eq!(
        (merge_record.date, merge_record.calculation_revision),
        (T1, 2)
    );
    for (source, (overlap, contribution)) in fine
        .into_iter()
        .zip(merge_record.overlaps.iter().zip(&merge_record.stock))
    {
        assert_eq!(
            (overlap.source, overlap.destination),
            (source.cell, mid.cell)
        );
        area(overlap.area_m2, 205_000_092.698_316_43);
        assert_eq!(contribution.source, source.cell);
        assert_eq!(contribution.destination, CellStock { kg: 40.0, ..mid });
    }
    area(
        merge_record.overlaps.iter().map(|o| o.area_m2).sum(),
        observed_area(20_500.0),
    );
    assert_eq!(mesh.counts(), (8, 10, 4));
    assert_eq!(mesh.stock(), &[l, mid]);
    for edge in [lm, mr] {
        assert_eq!(
            mesh.intervals(EdgeUse {
                edge,
                forward: true
            })
            .unwrap()
            .len(),
            1
        );
    }
    preserved(&mesh);

    assert_eq!(mesh.split(M, [cut[1], cut[0]]), Ok([north, south]));
    mesh.coarsen(M, flat, 1.0, &fine).unwrap();
    assert_eq!(mesh.counts(), (8, 10, 4));
    assert_eq!(mesh.stock(), &[l, mid]);
    preserved(&mesh);
}

#[test]
fn coarsening_keeps_breakpoints_still_needed_by_an_adjacent_cut() {
    use tectonic_core::geometry::calculation::{
        CalculationMesh, CellId, CutPoint, ErrorInterval, Limits,
    };

    let input = strip(STATIONS_1, false);
    let west = input.edge(VertexId(0), VertexId(4));
    let lm = input.edge(VertexId(1), J);
    let mr = input.edge(VertexId(2), VertexId(6));
    let geology = input.build(STRIP_RADIUS, T1).unwrap();
    let limits = Limits {
        area_m2: HALF_AREA_LIMIT_M2,
        stock_kg: 0.0005,
        share: 0.00000625,
    };
    let flat = ErrorInterval {
        lower: 0.0,
        upper: 0.0,
    };
    let lm_use = EdgeUse {
        edge: lm,
        forward: true,
    };

    for (other_cut, expected_counts, q_cells) in [(0.5, (11, 15, 6), 4), (0.75, (12, 16, 6), 3)] {
        let mut mesh = CalculationMesh::new(&geology, limits, Vec::new(), Vec::new()).unwrap();
        mesh.split(
            M,
            [lm, mr].map(|edge| CutPoint {
                edge,
                fraction: 0.5,
            }),
        )
        .unwrap();
        let l_children = mesh
            .split(
                L,
                [
                    CutPoint {
                        edge: west,
                        fraction: other_cut,
                    },
                    CutPoint {
                        edge: lm,
                        fraction: other_cut,
                    },
                ],
            )
            .unwrap();
        assert_eq!(mesh.counts(), expected_counts);
        let q = strip_point(41_000.0, 0.0);
        let reading = mesh.locate(q, 0.0).unwrap();
        assert_eq!(reading.geology, Location::Edge(lm));
        assert_eq!(reading.cells.len(), q_cells);
        mesh.coarsen(M, flat, 0.0, &[]).unwrap();

        let remaining = mesh.intervals(lm_use).unwrap();
        assert_eq!(mesh.counts(), (10, 13, 5));
        assert_eq!(mesh.cells_in(L), l_children);
        assert_eq!(remaining.len(), 2);
        assert_eq!(remaining[0].fractions, [0.0, other_cut]);
        assert_eq!(remaining[1].fractions, [other_cut, 1.0]);
        for interval in remaining {
            assert!(l_children.contains(&interval.cells[0]));
            assert_eq!(interval.cells[1], CellId::Root(M));
        }
        mesh.coarsen(L, flat, 0.0, &[]).unwrap();
        assert_eq!(mesh.counts(), (8, 10, 4));
        assert_eq!(mesh.intervals(lm_use).unwrap().len(), 1);
    }
}

#[test]
fn the_dated_strip_reopens_its_surfaces_marker_and_ordered_height_history() {
    use serde::{Deserialize, Serialize};
    use tectonic_core::{BranchId, HistoryId, HistoryIdentity, geometry::SurfaceRecords};

    #[derive(Serialize, Deserialize)]
    struct StripSave<'a> {
        identity: HistoryIdentity,
        q: Direction,
        marker_portion: MaterialId,
        marker_ordinal: u8,
        #[serde(borrow)]
        frames: Vec<StripFrame<'a>>,
    }

    #[derive(Serialize, Deserialize)]
    struct StripFrame<'a> {
        surface: SurfaceRecords,
        marker_direction: Direction,
        ground_m: f64,
        event: Option<&'a str>,
    }

    let t2 = Date {
        elapsed_years: 2,
        revision: 2,
    };
    let stations_2 = [0.0, 42_000.0, 63_000.0, 105_000.0];
    let write = |identity, heights: [(f64, Option<&str>); 3]| {
        let q = strip_point(41_000.0, 0.0);
        let frames = [(T0, STATIONS_0), (T1, STATIONS_1), (t2, stations_2)]
            .into_iter()
            .zip(heights)
            .map(|((date, stations), (ground_m, event))| {
                let surface = strip(stations, false).build(STRIP_RADIUS, date).unwrap();
                let position = stations[1] + (stations[2] - stations[1]) / 20.0;
                StripFrame {
                    surface: surface.records(),
                    marker_direction: strip_point(position, 0.0),
                    ground_m,
                    event,
                }
            })
            .collect();
        serde_json::to_vec(&StripSave {
            identity,
            q,
            marker_portion: MaterialId(M.0),
            marker_ordinal: 0,
            frames,
        })
        .unwrap()
    };

    let origin = HistoryIdentity::root(HistoryId(3 << u16::BITS));
    let flat = HistoryIdentity {
        branch: BranchId(1),
        ..origin
    };
    let excursion = [(100.0, None), (130.0, Some("H1")), (100.0, Some("H2"))];
    let steady = [(100.0, None); 3];
    let files = [
        (origin, write(origin, excursion)),
        (flat, write(flat, steady)),
    ];
    let elm = strip(STATIONS_1, false).edge(VertexId(1), J);
    let expectations = [
        (T0, Location::Face(M), 0.0),
        (T1, Location::Edge(elm), 1_025.0),
        (t2, Location::Face(L), 2_050.0),
    ];
    let mut at_t1 = Vec::new();
    for ((expected_identity, bytes), heights) in files.into_iter().zip([excursion, steady]).rev() {
        let StripSave {
            identity,
            q,
            marker_portion,
            marker_ordinal,
            frames,
        } = serde_json::from_slice(&bytes).unwrap();
        assert_eq!(identity, expected_identity);
        assert_eq!(identity.history, origin.history);
        assert_eq!((marker_portion, marker_ordinal), (MaterialId(M.0), 0));
        assert_eq!(
            frames
                .iter()
                .filter_map(|frame| frame.event)
                .collect::<Vec<_>>(),
            heights
                .into_iter()
                .filter_map(|(_, event)| event)
                .collect::<Vec<_>>(),
        );

        for ((frame, (date, at_q, moved_m)), (height, event)) in frames
            .into_iter()
            .zip(expectations.clone())
            .zip(heights)
            .rev()
        {
            let surface = frame.surface.restore().unwrap();
            assert_eq!(surface.date(), date);
            assert_eq!(surface.radius_m(), STRIP_RADIUS);
            assert_eq!(surface.locate(q, 0.0), Ok(at_q));
            assert_eq!(
                surface.locate(frame.marker_direction, 0.0),
                Ok(Location::Face(M))
            );
            assert_eq!(surface.face(M).unwrap().material, marker_portion);
            assert_eq!(surface.face(M).unwrap().carrier, P);
            assert_eq!(
                surface.edge_neighbors(M).unwrap(),
                BTreeSet::from([L, R, N])
            );
            let measured = angular_distance(q, frame.marker_direction) * STRIP_RADIUS;
            assert!((measured - moved_m).abs() <= POSITION_LIMIT_M);
            assert!((frame.ground_m - height).abs() <= 0.000001);
            assert_eq!(frame.event, event);
            if date == T1 {
                assert_edge(&surface, elm, L, M);
                let junction = strip_point(41_000.0, 10_000.0);
                assert_eq!(surface.locate(junction, 0.0), Ok(Location::Vertex(J)));
                assert_cycle(&fan(&surface, J), &[L, M, N]);
                at_t1.push((identity, marker_portion, marker_ordinal, frame.ground_m));
            }
            eprintln!(
                "strip history {} branch {}, t{}: m–q {:.9} m, m height {} m, event {:?}",
                identity.history.0,
                identity.branch.0,
                date.revision,
                measured,
                frame.ground_m,
                frame.event
            );
        }
    }
    assert_eq!(
        at_t1,
        [
            (flat, MaterialId(M.0), 0, 100.0),
            (origin, MaterialId(M.0), 0, 130.0)
        ]
    );
}

#[test]
fn frozen_peak_retains_both_histories_across_rotated_cuts_and_neighbor_changes() {
    use tectonic_core::{
        HistoryId, HistoryIdentity,
        continuation::{Continuation, Participant, frozen::FrozenStrip},
        geometry::calculation::{CalculationMarker, CellId, CutPoint, MeshError},
        initial_world::MarkerId,
    };
    let mut history = Continuation::new(HistoryIdentity::root(HistoryId(48)));
    assert!(history.advance() && history.advance());
    let saved = history.encode().unwrap();
    let mut direct = history.clone();
    assert!(direct.advance() && direct.advance());
    let date = Date {
        elapsed_years: 1000,
        revision: 2,
    };
    for rotation in [0., FRAC_PI_2] {
        let mut input = strip([0., 40_160., 60_240., 100_400.], false);
        let point = |x, y| rotate_z(strip_point(x, y), rotation);
        input.transform(|d| rotate_z(d, rotation));
        let [west, lm, mr, east] = [0, 1, 2, 3].map(|i| input.edge(VertexId(i), VertexId(i + 4)));
        let base = input.build(STRIP_RADIUS, date).unwrap();
        let cut = |a, b, f| {
            [
                CutPoint {
                    edge: a,
                    fraction: f,
                },
                CutPoint {
                    edge: b,
                    fraction: 1. - f,
                },
            ]
        };
        let marker = CalculationMarker {
            id: MarkerId {
                portion: MaterialId(1),
                ordinal: 0,
            },
            position: point(50_200., 2500.),
        };
        // Identical phase, geometry, marker and stocks cannot justify
        // silently exchanging the two profile neighbors.
        assert!(matches!(
            FrozenStrip::new(&base, &history, M, marker, cut(mr, lm, 0.5)),
            Err(MeshError::UnsupportedSupport(M))
        ));
        let mut foreign = strip([0., 40_160., 60_240., 100_400.], false);
        foreign.transform(|d| rotate_z(d, rotation));
        foreign
            .faces
            .iter_mut()
            .find(|f| f.id == R)
            .unwrap()
            .material = MaterialId(42);
        let foreign = foreign.build(STRIP_RADIUS, date).unwrap();
        assert!(matches!(
            FrozenStrip::new(&foreign, &history, M, marker, cut(lm, mr, 0.5)),
            Err(MeshError::UnsupportedSupport(M))
        ));
        let mut strip = FrozenStrip::new(&base, &history, M, marker, cut(lm, mr, 0.5)).unwrap();
        let sites = [marker.position, point(50_200., -2500.)];
        let original = sites.map(|p| strip.read(0, p).unwrap()[0].column.clone());
        assert_eq!(original[0].marker_um, 50_200_000_000);
        assert_eq!(original[0].solid_um, 231_000_000);
        assert_eq!(original[1].solid_um, 240_000_000);
        let check = |strip: &FrozenStrip<'_>| {
            let mesh = strip.mesh();
            let revision = mesh.changes().len();
            assert_eq!(mesh.date(), date);
            assert_eq!(base.edge_neighbors(M), Some(BTreeSet::from([L, R, N])));
            assert_eq!(mesh.markers().count(), 1);
            let (m, owner) = mesh.markers().next().unwrap();
            assert_eq!(m, marker);
            assert!(mesh.locate(m.position, 0.).unwrap().cells.contains(&owner));
            assert!(strip.max_tensor_error(revision).unwrap() <= 1e-15);
            for (p, expected) in sites.into_iter().zip(&original) {
                let read = strip.read(revision, p).unwrap();
                assert_eq!(read.len(), 1);
                assert_eq!(&read[0].column, expected);
                assert_eq!(mesh.locate(p, 0.).unwrap().geology, Location::Face(M));
            }
            assert_eq!(strip.read(revision, point(50_200., 0.)).unwrap().len(), 2);
            assert_eq!(strip.source().identity(), history.identity());
            assert_eq!(strip.source().encode().unwrap(), saved);
            assert_eq!(
                strip.source().read(500, Participant::Tension),
                direct.read(500, Participant::Tension)
            );
        };
        check(&strip);
        for f in [0.5, 0.25, 0.75, 0.5] {
            strip.refine(L, cut(west, lm, 0.4), 0.17).unwrap();
            check(&strip);
            strip.refine(R, cut(mr, east, 0.4), -0.31).unwrap();
            check(&strip);
            let children = strip.refine(M, cut(lm, mr, f), PI / 4.).unwrap();
            check(&strip);
            let mesh = strip.mesh();
            let revision = mesh.changes().len();
            for edge in [lm, mr] {
                let usage = EdgeUse {
                    edge,
                    forward: true,
                };
                let forward = mesh.intervals(usage).unwrap();
                assert_eq!(forward.len(), 3);
                for (a, b) in forward
                    .iter()
                    .zip(mesh.intervals(usage.twin()).unwrap().iter().rev())
                {
                    assert_eq!(a.cells, [b.cells[1], b.cells[0]]);
                    assert_eq!(a.directions, [b.directions[1], b.directions[0]]);
                }
            }
            let loaded = strip.read(revision, marker.position).unwrap()[0];
            assert!((loaded.stress_over_e.xy + 0.001).abs() < 1e-15);
            assert!((loaded.elastic.xy + 0.0015).abs() < 1e-15);
            assert!((loaded.plastic.xx - 0.0005).abs() < 1e-15);
            assert_eq!(loaded.plastic.rr, -0.001);
            assert_eq!(
                (loaded.column.plastic_ppm, loaded.column.accumulated_ppm),
                (2000, 2000)
            );
            let fine = mesh.stock().to_vec();
            assert_eq!(fine.len(), 2);
            for entry in &fine {
                assert!(children.contains(&entry.cell));
                assert!((entry.kg - 40.).abs() + 1e-7 <= 0.0005);
            }
            let journal = mesh.changes().to_owned();
            let mut bad = fine.clone();
            bad[0].kg = 39.;
            bad[1].kg = 41.;
            assert!(matches!(strip.merge(M, &bad, 0.), Err(MeshError::Stock(_))));
            assert_eq!(
                strip.merge(M, &fine, f64::NAN),
                Err(MeshError::InvalidResolutionEvidence)
            );
            assert_eq!(strip.mesh().changes(), journal);
            assert_eq!(strip.mesh().stock(), fine);
            assert!(strip.read(revision + 1, marker.position).is_none());
            check(&strip);
            strip.merge(M, &fine, 0.73).unwrap();
            check(&strip);
            for face in [L, R] {
                strip.merge(face, &[], 0.).unwrap();
                check(&strip);
            }
            assert_eq!(strip.mesh().counts(), (8, 10, 4));
            assert_eq!(strip.mesh().stock()[0].kg, 80.);
            for p in sites {
                assert_eq!(strip.mesh().locate(p, 0.).unwrap().cells, [CellId::Root(M)]);
            }
            let merged = &strip.mesh().changes()[revision];
            assert_eq!(merged.overlaps.map(|o| o.source), children);
            assert!(
                merged
                    .overlaps
                    .iter()
                    .all(|o| o.destination == CellId::Root(M))
            );
        }
        // Late reads after all changes, including every intermediate frame.
        for revision in (0..=strip.mesh().changes().len()).rev() {
            let [loaded, quiet] = sites.map(|p| strip.read(revision, p).unwrap()[0]);
            for year in [2000, 1250, 1500, 1000] {
                let mut expected = direct.read(year, Participant::Tension).unwrap();
                expected.supports.clear();
                assert_eq!(loaded.unload(year).unwrap(), expected);
                assert_eq!(quiet.unload(year).unwrap(), original[1]);
            }
            assert_eq!(loaded.unload(2000).unwrap().solid_um, 235_500_000);
            assert_eq!(quiet.unload(2000).unwrap().solid_um, 240_000_000);
        }
        // Disposable triangle fans sampled on the original M boundary.
        let mut triangles = Vec::new();
        for segments in [1, 8, 2] {
            triangles.clear();
            for side in &base.face(M).unwrap().loops[0] {
                let sample = |i| {
                    base.minor_arc_point(side.edge, i as f64 / segments as f64)
                        .unwrap()
                };
                for i in 0..segments {
                    triangles.push([point(50_200., 0.), sample(i), sample(i + 1)]);
                }
            }
            assert_eq!(triangles.len(), 4 * segments);
            check(&strip);
        }
    }
}
