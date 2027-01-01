//! Read-only TECH-02 histories. Coordinates are east and north arc metres from
//! +X. Only equatorial points have a material map. Dates are observation labels.
use crate::geometry::{
    Date, Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Location, PlateId, PlateMembership,
    Subdivision, Vertex, VertexId,
};
use crate::{BranchId, HistoryId, HistoryIdentity, MaterialId};

mod exposure;
pub use exposure::*;
#[cfg(test)]
mod tests;

pub const L: FaceId = FaceId(0);
pub const M: FaceId = FaceId(1);
pub const R: FaceId = FaceId(2);
pub const N: FaceId = FaceId(3);
const RADIUS: f64 = 6_371_000.0;

pub fn direction(east_m: f64, north_m: f64) -> Option<Direction> {
    if !east_m.is_finite()
        || north_m.abs() > RADIUS * std::f64::consts::FRAC_PI_2
        || !north_m.is_finite()
    {
        return None;
    }
    let (s, c) = (east_m / RADIUS).sin_cos();
    let (z, r) = (north_m / RADIUS).sin_cos();
    Direction::from_xyz([c * r, s * r, z])
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Branch {
    Distributed,
    Local,
    Flat,
    RaisedWater,
    MovingSource,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HeightEvent {
    H1,
    H2,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Relief {
    pub solid_m: i32,
    pub water_m: i32,
    /// Effective order only. The physical causes are unknown.
    pub changes: Vec<HeightEvent>,
}

#[derive(Clone, Copy, Debug, Eq)]
pub struct Marker {
    face: FaceId,
    offset: i32,
    width: i32,
}

// Equivalent reference fractions can come from different dated widths.
impl PartialEq for Marker {
    fn eq(&self, other: &Self) -> bool {
        self.face == other.face
            && i64::from(self.offset) * i64::from(other.width)
                == i64::from(other.offset) * i64::from(self.width)
    }
}

impl Marker {
    pub fn face(self) -> FaceId {
        self.face
    }
    pub fn fraction(self) -> f64 {
        self.offset as f64 / self.width as f64
    }
    fn position(self, knots: [i32; 4]) -> f64 {
        let i = self.face.0 as usize;
        knots[i] as f64 + self.fraction() * (knots[i + 1] - knots[i]) as f64
    }
}

#[derive(Debug, PartialEq)]
pub struct Reading {
    pub marker: Marker,
    pub east_m: f64,
    pub width_m: i32,
    pub extension: f64,
    pub relief: Option<Relief>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
struct Observation {
    knots: [i32; 4],
    solid_m: Option<i32>,
    change: Option<HeightEvent>,
    water_m: i32,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct StripHistory {
    identity: HistoryIdentity,
    observations: Vec<Observation>,
    anchor: Marker,
    source: Option<MovingSource>,
}

impl StripHistory {
    pub fn new(branch: Branch) -> Self {
        let excursion = matches!(branch, Branch::Distributed | Branch::RaisedWater);
        let heights = excursion || branch == Branch::Flat;
        let mut observations = vec![
            Observation {
                knots: [0, 40000, 60000, 100000],
                solid_m: heights.then_some(100),
                change: None,
                water_m: 0,
            },
            Observation {
                knots: [0, 41000, 61500, 102500],
                solid_m: heights.then_some(if excursion { 130 } else { 100 }),
                change: excursion.then_some(HeightEvent::H1),
                water_m: 0,
            },
        ];
        if branch != Branch::MovingSource {
            observations.push(Observation {
                knots: if branch == Branch::Local {
                    [0, 40000, 65000, 105000]
                } else {
                    [0, 42000, 63000, 105000]
                },
                solid_m: heights.then_some(100),
                change: excursion.then_some(HeightEvent::H2),
                water_m: if branch == Branch::RaisedWater { 10 } else { 0 },
            });
        }
        Self {
            identity: HistoryIdentity {
                history: HistoryId(2),
                branch: BranchId(branch as u64),
            },
            observations,
            anchor: Marker {
                face: M,
                offset: 1,
                width: 20,
            },
            source: (branch == Branch::MovingSource).then(MovingSource::reference),
        }
    }

    pub fn identity(&self) -> HistoryIdentity {
        self.identity
    }
    pub fn revision(&self) -> usize {
        self.observations.len() - 1
    }

    /// Rebuild disposable vector geometry. The Date ordinal is a synthetic
    /// label as in the spherical fixture. No duration is inferred.
    pub fn surface(&self, t: usize) -> Option<Subdivision> {
        Some(strip(
            self.observations.get(t)?.knots.map(f64::from),
            t as u64,
        ))
    }

    pub fn locate(&self, t: usize, point: Direction) -> Option<Location> {
        let knots = self.observations.get(t)?.knots.map(f64::from);
        let surface = self.surface(t)?;
        let coarse = surface.locate(point, 0.).ok()?;
        // A broad-phase contact is not proof of incidence. Preserve exact
        // vertices and the provenance of samples of these very arcs.
        match coarse {
            Location::Face(_) => return Some(coarse),
            // Near a corner several arc comparison bands can overlap.
            // Let the dated chart resolve the side before returning uncertainty.
            Location::Uncertain { .. } => {}
            Location::Vertex(v) if surface.vertex(v)?.direction == point => return Some(coarse),
            _ => {}
        }
        if let Some(ends) = point.sampled_endpoints() {
            for id in 0..10 {
                let edge = surface.edge(EdgeId(id))?;
                let pair = [edge.start, edge.end].map(|v| surface.vertex(v).unwrap().direction);
                if pair == ends || pair == [ends[1], ends[0]] {
                    return Some(Location::Edge(edge.id));
                }
            }
        }

        let [x, y, z] = point.xyz();
        let east = y.atan2(x) * RADIUS;
        let north = z.atan2(x.hypot(y)) * RADIUS;
        let latitude = 10_000_f64.copysign(north);
        // Precede side decisions with a roundoff guard for unit-vector
        // normalization, inverse trig and chart arithmetic. The guard can
        // withhold a side but can never by itself establish contact.
        let error = |scale: f64| 32. * f64::EPSILON * scale.abs();
        let unresolved = || {
            let mut answer = surface.locate(point, error(knots[3])).ok()?;
            if let Location::Uncertain { reason, .. } = &mut answer {
                *reason = crate::geometry::UncertaintyReason::NumericalResolution;
            }
            Some(answer)
        };
        for (i, k) in knots.into_iter().enumerate() {
            if (east - k).abs() <= error(east.abs().max(k)) {
                if north.abs() > 10_000. + error(latitude) {
                    return Some(Location::Face(N));
                }
                if north.abs() < 10_000. - error(latitude)
                    && reconstructs(north, |v| direction(k, v) == Some(point))
                {
                    return Some(Location::Edge(EdgeId([1, 3, 5, 6][i])));
                }
                return unresolved();
            }
        }
        let interval = knots.partition_point(|k| *k < east);
        let face = [N, L, M, R, N][interval];
        if face == N || north.abs() < 10_000. - error(latitude) {
            return Some(Location::Face(face));
        }
        if (north - latitude).abs() <= error(latitude)
            && reconstructs(east, |u| direction(u, latitude) == Some(point))
        {
            return Some(endpoint_location(Err(interval), north > 0.));
        }
        // In the great-circle plane through two equal-latitude endpoints,
        // tan(lat) scales with cos(longitude relative to the midpoint).
        let west = knots[interval - 1];
        let east_end = knots[interval];
        let delta = (east - (west + east_end) / 2.) / RADIUS;
        let half = (east_end - west) / (2. * RADIUS);
        let limit = RADIUS * ((10_000. / RADIUS).tan() * delta.cos() / half.cos()).atan();
        if (north.abs() - limit).abs() <= error(limit) {
            return unresolved();
        }
        Some(Location::Face(if north.abs() < limit { face } else { N }))
    }

    /// Invert a certified equatorial position in the local chart. Closed
    /// intervals retain both material endpoints at a shared meridian.
    pub fn inverse(&self, t: usize, east_m: i32) -> Option<Vec<Marker>> {
        let knots = self.observations.get(t)?.knots;
        let mut hits = Vec::new();
        for (face, w) in [L, M, R].into_iter().zip(knots.windows(2)) {
            if w[1] <= w[0] {
                return None;
            }
            if (w[0]..=w[1]).contains(&east_m) {
                hits.push(Marker {
                    face,
                    offset: east_m - w[0],
                    width: w[1] - w[0],
                });
            }
        }
        (!hits.is_empty()).then_some(hits)
    }

    pub fn follow(&self, t: usize, marker: Marker) -> Option<Reading> {
        let obs = self.observations.get(t)?;
        let i = marker.face.0 as usize;
        let width = |o: &Observation| o.knots[i + 1] - o.knots[i];
        let width_m = width(obs);
        let original = width(&self.observations[0]);
        if width_m <= 0 || original <= 0 {
            return None;
        }
        let at_anchor = marker == self.anchor;
        let relief = obs.solid_m.filter(|_| at_anchor).map(|solid_m| Relief {
            solid_m,
            water_m: obs.water_m,
            changes: self.observations[..=t]
                .iter()
                .filter_map(|o| o.change)
                .collect(),
        });
        Some(Reading {
            marker,
            east_m: marker.position(obs.knots),
            width_m,
            extension: (width_m - original) as f64 / original as f64,
            relief,
        })
    }
}

// A chart coordinate recovered via atan2 may round to a neighboring
// float. Require exact forward reconstruction, never a distance threshold.
fn reconstructs(value: f64, matches: impl Fn(f64) -> bool) -> bool {
    let (mut lo, mut hi) = (value, value);
    if matches(value) {
        return true;
    }
    for _ in 0..8 {
        lo = lo.next_down();
        hi = hi.next_up();
        if matches(lo) || matches(hi) {
            return true;
        }
    }
    false
}

// At either endpoint latitude the minor arcs bow strictly poleward
// between adjacent knots. Only an exact knot has a vertex fan.
fn endpoint_location(hit: Result<usize, usize>, north: bool) -> Location {
    match hit {
        Ok(i) => Location::Vertex(VertexId(i as u64 + if north { 4 } else { 0 })),
        Err(i) => Location::Face([N, L, M, R, N][i]),
    }
}

// Same vertex order and sorted endpoint IDs as tests/spherical_geometry.rs.
// Signed one-based uses keep each physical arc in one place.
fn strip(knots: [f64; 4], ordinal: u64) -> Subdivision {
    let vertices = [-10000., 10000.]
        .into_iter()
        .flat_map(|y| knots.map(|x| direction(x, y).unwrap()))
        .enumerate()
        .map(|(i, direction)| Vertex {
            id: VertexId(i as u64),
            direction,
        })
        .collect();
    let edges = [
        (0, 1),
        (0, 4),
        (1, 2),
        (1, 5),
        (2, 3),
        (2, 6),
        (3, 7),
        (4, 5),
        (5, 6),
        (6, 7),
    ]
    .into_iter()
    .enumerate()
    .map(|(i, (a, b))| Edge {
        id: EdgeId(i as u64),
        start: VertexId(a),
        end: VertexId(b),
        via: vec![],
    })
    .collect();
    let face = |id: FaceId, witness, uses: &[i32]| Face {
        id,
        material: MaterialId(id.0),
        carrier: PlateMembership::Known(PlateId(0)),
        witness,
        loops: vec![
            uses.iter()
                .map(|&u| EdgeUse {
                    edge: EdgeId(u.unsigned_abs() as u64 - 1),
                    forward: u > 0,
                })
                .collect(),
        ],
    };
    let mid = |i: usize| direction((knots[i] + knots[i + 1]) / 2., 0.).unwrap();
    let faces = vec![
        face(L, mid(0), &[1, 4, -8, -2]),
        face(M, mid(1), &[3, 6, -9, -4]),
        face(R, mid(2), &[5, 7, -10, -6]),
        face(
            N,
            Direction::from_xyz([-1., 0., 0.]).unwrap(),
            &[-5, -3, -1, 2, 8, 9, 10, -7],
        ),
    ];
    Subdivision::new(
        Date {
            elapsed_years: ordinal,
            revision: ordinal,
        },
        RADIUS,
        vertices,
        edges,
        faces,
    )
    .expect("validated strip topology")
}
