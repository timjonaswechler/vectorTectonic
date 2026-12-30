use std::collections::{BTreeMap, BTreeSet};

use crate::geometry::{Direction, Edge, EdgeId, EdgeUse, Face, Subdivision, Vertex, VertexId};

use super::{DATE, FaceKey, RADIUS_M, Side};

pub(super) type Point = [i8; 3];
pub(super) type EdgeKey = [Point; 2];

impl Side {
    pub(super) const ALL: [Self; 6] = [
        Self::MinusX,
        Self::PlusX,
        Self::MinusY,
        Self::PlusY,
        Self::MinusZ,
        Self::PlusZ,
    ];

    fn axis_and_sign(self) -> (usize, i8) {
        match self {
            Self::MinusX => (0, -1),
            Self::PlusX => (0, 1),
            Self::MinusY => (1, -1),
            Self::PlusY => (1, 1),
            Self::MinusZ => (2, -1),
            Self::PlusZ => (2, 1),
        }
    }

    fn axes(self) -> (usize, usize, usize, i8) {
        let (axis, sign) = self.axis_and_sign();
        match axis {
            0 => (axis, 1, 2, sign),
            1 => (axis, 0, 2, sign),
            _ => (axis, 0, 1, sign),
        }
    }
}

impl FaceKey {
    pub(super) fn all() -> impl Iterator<Item = Self> {
        Side::ALL
            .into_iter()
            .flat_map(|side| (-6..6).flat_map(move |i| (-6..6).map(move |j| Self { side, i, j })))
    }

    // Low-low, high-low, high-high, low-high in the unrotated chart.
    pub(super) fn corners(self) -> [Point; 4] {
        let (axis, u, v, sign) = self.side.axes();
        [[0, 0], [1, 0], [1, 1], [0, 1]].map(|[di, dj]| {
            let mut point = [0; 3];
            point[axis] = 6 * sign;
            point[u] = self.i + di;
            point[v] = self.j + dj;
            point
        })
    }

    pub(super) fn direction(self, turns: u8, [u, v]: [f64; 2]) -> Direction {
        let (axis, i, j, sign) = self.side.axes();
        let mut point = [0.0; 3];
        point[axis] = 6.0 * f64::from(sign);
        point[i] = f64::from(self.i) + u;
        point[j] = f64::from(self.j) + v;
        direction(turns, point)
    }

    pub(super) fn offsets(self, turns: u8, direction: Direction) -> [f64; 2] {
        let point = rotate((4 - turns) % 4, direction.xyz());
        let (axis, u, v, _) = self.side.axes();
        let scale = 6.0 / point[axis].abs();
        // Certified geometry already supplied the support. Clamp its edge roundoff.
        [
            (scale * point[u] - f64::from(self.i)).clamp(0.0, 1.0),
            (scale * point[v] - f64::from(self.j)).clamp(0.0, 1.0),
        ]
    }
}

pub(super) fn rotate(turns: u8, [x, y, z]: [f64; 3]) -> [f64; 3] {
    match turns {
        0 => [x, y, z],
        1 => [z, y, -x],
        2 => [-x, y, -z],
        _ => [-z, y, x],
    }
}

pub(super) fn direction(turns: u8, point: [f64; 3]) -> Direction {
    Direction::from_xyz(rotate(turns, point)).expect("cube directions are nonzero and finite")
}

pub(super) fn edge_key(start: Point, end: Point) -> EdgeKey {
    [start.min(end), start.max(end)]
}

pub(super) fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a.into_iter().zip(b).map(|(x, y)| x * y).sum()
}

pub(super) fn cross([a, b, c]: [f64; 3], [x, y, z]: [f64; 3]) -> [f64; 3] {
    [b * z - c * y, c * x - a * z, a * y - b * x]
}

fn length(v: [f64; 3]) -> f64 {
    dot(v, v).sqrt()
}

pub(super) fn distance(a: Direction, b: Direction) -> f64 {
    let a = a.xyz();
    let b = b.xyz();
    let delta = std::array::from_fn(|i| a[i] - b[i]);
    let sum = std::array::from_fn(|i| a[i] + b[i]);
    2.0 * length(delta).atan2(length(sum)) * RADIUS_M
}

pub(super) fn area(key: FaceKey) -> f64 {
    let [a, b, c, d] = key.corners().map(|p| direction(0, p.map(f64::from)).xyz());
    let triangle = |u, v, w| {
        2.0 * dot(u, cross(v, w))
            .abs()
            .atan2(1.0 + dot(u, v) + dot(v, w) + dot(w, u))
    };
    (triangle(a, b, c) + triangle(a, c, d)) * RADIUS_M * RADIUS_M
}

pub(super) struct Chart {
    pub points: BTreeMap<Point, VertexId>,
    pub edges: BTreeMap<EdgeKey, EdgeId>,
}

impl Chart {
    pub(super) fn new() -> Self {
        let mut points = BTreeSet::new();
        let mut edges = BTreeSet::new();
        for key in FaceKey::all() {
            let corners = key.corners();
            points.extend(corners);
            for i in 0..4 {
                edges.insert(edge_key(corners[i], corners[(i + 1) % 4]));
            }
        }
        Self {
            points: points
                .into_iter()
                .enumerate()
                .map(|(i, p)| (p, VertexId(i as u64)))
                .collect(),
            edges: edges
                .into_iter()
                .enumerate()
                .map(|(i, e)| (e, EdgeId(i as u64)))
                .collect(),
        }
    }

    pub(super) fn mesh(&self, turns: u8) -> Result<Subdivision, crate::geometry::GeometryError> {
        let vertices = self
            .points
            .iter()
            .map(|(&point, &id)| Vertex {
                id,
                direction: direction(turns, point.map(f64::from)),
            })
            .collect();

        let edges = self
            .edges
            .iter()
            .map(|(&[a, b], &id)| Edge {
                id,
                start: self.points[&a],
                end: self.points[&b],
                via: Vec::new(),
            })
            .collect();

        let faces = FaceKey::all()
            .map(|key| {
                let mut corners = key.corners();
                let (axis, sign) = key.side.axis_and_sign();
                if (axis == 1) == (sign == 1) {
                    corners.reverse();
                }
                let mut cycle: Vec<_> = (0..4)
                    .map(|i| {
                        let a = corners[i];
                        let b = corners[(i + 1) % 4];
                        EdgeUse {
                            edge: self.edges[&edge_key(a, b)],
                            forward: a < b,
                        }
                    })
                    .collect();
                let start = (0..4).min_by_key(|&i| cycle[i]).unwrap();
                cycle.rotate_left(start);
                Face {
                    id: key.face_id().expect("chart enumerates valid faces"),
                    material: key.material_id().expect("chart enumerates valid faces"),
                    carrier: super::PlateMembership::Known(key.carrier()),
                    witness: key.direction(turns, [0.5, 0.5]),
                    loops: vec![cycle],
                }
            })
            .collect();
        Subdivision::new(DATE, RADIUS_M, vertices, edges, faces)
    }
}
