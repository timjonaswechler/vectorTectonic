use std::collections::BTreeMap;
use std::f64::consts::{FRAC_PI_2, PI};
use std::ops::{Add, Mul, Sub};

use serde::{Deserialize, Deserializer, Serialize, Serializer};

use super::{EdgeId, VertexId};

// An angular roundoff band (~13 micrometres on the strip sphere). Endpoints and
// arcs that cannot be distinguished at this resolution are rejected at construction.
pub(crate) const TOLERANCE: f64 = 2e-12;
const MIN_ARC: f64 = 64.0 * TOLERANCE;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Vector(pub [f64; 3]);

impl Vector {
    pub fn dot(self, other: Self) -> f64 {
        let [a, b, c] = self.0;
        let [x, y, z] = other.0;
        a * x + b * y + c * z
    }

    pub fn cross(self, other: Self) -> Self {
        let [a, b, c] = self.0;
        let [x, y, z] = other.0;
        Self([b * z - c * y, c * x - a * z, a * y - b * x])
    }

    pub fn norm(self) -> f64 {
        self.dot(self).sqrt()
    }

    pub fn unit(self) -> Option<Self> {
        let scale = self.0.into_iter().map(f64::abs).fold(0.0, f64::max);
        if scale == 0.0 || !self.0.into_iter().all(f64::is_finite) {
            return None;
        }
        let scaled = Self(self.0.map(|x| x / scale));
        Some(scaled * scaled.norm().recip())
    }
}

impl Add for Vector {
    type Output = Self;

    fn add(self, other: Self) -> Self {
        Self(std::array::from_fn(|i| self.0[i] + other.0[i]))
    }
}

impl Sub for Vector {
    type Output = Self;

    fn sub(self, other: Self) -> Self {
        Self(std::array::from_fn(|i| self.0[i] - other.0[i]))
    }
}

impl Mul<f64> for Vector {
    type Output = Self;

    fn mul(self, factor: f64) -> Self {
        Self(self.0.map(|x| x * factor))
    }
}

/// A unit vector in the planet-fixed frame. North is +Z and east at +X is +Y.
#[derive(Clone, Copy)]
pub struct Direction(pub(super) Vector, Option<[Vector; 2]>);

// A sampled position may later become a vertex. Its original support
// disambiguates short legs next to real bends, but is not part of spatial
// equality or the wire representation of an ordinary observation.
impl PartialEq for Direction {
    fn eq(&self, other: &Self) -> bool {
        self.0 == other.0
    }
}
impl std::fmt::Debug for Direction {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_tuple("Direction").field(&self.0).finish()
    }
}

pub(super) mod vertex_direction {
    use super::*;
    #[derive(Serialize, Deserialize)]
    #[serde(untagged, deny_unknown_fields)]
    enum Record {
        Position(Direction),
        Sample {
            position: Direction,
            support: [Direction; 2],
        },
    }
    pub fn serialize<S: Serializer>(point: &Direction, output: S) -> Result<S::Ok, S::Error> {
        match point.1 {
            None => Record::Position(*point),
            Some(ends) => Record::Sample {
                position: *point,
                support: ends.map(Direction::plain),
            },
        }
        .serialize(output)
    }
    pub fn deserialize<'de, D: Deserializer<'de>>(input: D) -> Result<Direction, D::Error> {
        match Record::deserialize(input)? {
            Record::Position(p) => Ok(p),
            Record::Sample {
                position,
                support: [a, b],
            } => {
                let length = a.angle(b);
                if (MIN_ARC..=PI - MIN_ARC).contains(&length)
                    && (a.angle(position) + position.angle(b) - length).abs() <= TOLERANCE
                    && a.plane(b)
                        .is_some_and(|n| n.dot(position.0).abs() <= 16. * f64::EPSILON)
                {
                    Ok(Direction(position.0, Some([a.0, b.0])))
                } else {
                    Err(serde::de::Error::custom("invalid sampled vertex support"))
                }
            }
        }
    }
}

impl Serialize for Direction {
    fn serialize<S: Serializer>(&self, output: S) -> Result<S::Ok, S::Error> {
        self.xyz().serialize(output)
    }
}

impl<'de> Deserialize<'de> for Direction {
    fn deserialize<D: Deserializer<'de>>(input: D) -> Result<Self, D::Error> {
        let vector = Vector(<[f64; 3]>::deserialize(input)?);
        if (vector.norm() - 1.0).abs() <= 8.0 * f64::EPSILON {
            // Preserve the stored components bit for bit.
            Ok(Self::plain(vector))
        } else {
            Err(serde::de::Error::custom("expected a finite unit direction"))
        }
    }
}

impl Direction {
    pub(super) fn plain(v: Vector) -> Self {
        Self(v, None)
    }

    fn plane(self, b: Self) -> Option<Vector> {
        let chord = if self.angle(b) <= FRAC_PI_2 {
            b.0 - self.0
        } else {
            b.0 + self.0
        };
        self.0.cross(chord).unit()
    }

    fn shared_source(self, b: Self) -> Option<[Vector; 2]> {
        [self.1, b.1].into_iter().flatten().find(|ends| {
            [self, b]
                .into_iter()
                .all(|p| ends.contains(&p.0) || p.1 == Some(*ends))
        })
    }

    pub fn from_xyz(xyz: [f64; 3]) -> Option<Self> {
        Vector(xyz).unit().map(Self::plain)
    }

    /// Longitude and latitude in radians. All longitudes agree at either pole.
    pub fn from_lon_lat(longitude: f64, latitude: f64) -> Option<Self> {
        if !longitude.is_finite() || !(-FRAC_PI_2..=FRAC_PI_2).contains(&latitude) {
            return None;
        }
        if latitude.abs() == FRAC_PI_2 {
            return Self::from_xyz([0.0, 0.0, latitude.signum()]);
        }
        let longitude = longitude % (2.0 * PI);
        let (east, west) = if longitude.abs() == PI {
            (0.0, -1.0)
        } else {
            longitude.sin_cos()
        };
        let (north, equator) = latitude.sin_cos();
        Self::from_xyz([west * equator, east * equator, north])
    }

    pub fn xyz(self) -> [f64; 3] {
        self.0.0
    }

    /// Original endpoints retained by an interior minor-arc sample.
    pub(crate) fn sampled_endpoints(self) -> Option<[Self; 2]> {
        self.1.map(|ends| ends.map(Self::plain))
    }

    pub(crate) fn angle(self, other: Self) -> f64 {
        // The chord formula retains small separations and is also stable near antipodes.
        2.0 * (self.0 - other.0).norm().atan2((self.0 + other.0).norm())
    }

    pub(super) fn tangent(self, toward: Self) -> Option<Vector> {
        // Both chords project to the same tangent. Use the shorter
        // one so near-antipodal interpolation retains the arc plane.
        let delta = if self.0.dot(toward.0) < 0. {
            toward.0 + self.0
        } else {
            toward.0 - self.0
        };
        (delta - self.0 * delta.dot(self.0)).unit()
    }
}

#[derive(Clone, Copy, Eq, Ord, PartialEq, PartialOrd)]
pub(super) enum Node {
    Vertex(VertexId),
    Support(EdgeId, usize),
}

pub(super) struct Arc {
    pub edge: EdgeId,
    pub nodes: [Node; 2],
    pub ends: [Direction; 2],
    pub midpoint: Direction,
    chord_radius: f64,
    normal: Vector,
    tangent: Vector,
    source: Option<[Vector; 2]>,
}

impl Arc {
    pub fn new(edge: EdgeId, nodes: [Node; 2], ends: [Direction; 2]) -> Option<Self> {
        let [a, b] = ends;
        let length = a.angle(b);
        if !(MIN_ARC..=PI - MIN_ARC).contains(&length) {
            return None;
        }
        let sum = a.0 + b.0;
        let midpoint = Direction::plain(sum.unit()?);
        let mut arc = Self {
            edge,
            nodes,
            ends,
            midpoint,
            chord_radius: (midpoint.0 - a.0).norm().max((midpoint.0 - b.0).norm()),
            normal: a.plane(b)?,
            tangent: a.tangent(b)?,
            source: None,
        };
        if let Some(source) = a.shared_source(b) {
            let [from, to] = source.map(Direction::plain);
            let normal = from.plane(to)?;
            arc.set_plane(normal, source);
        }
        Some(arc)
    }

    fn set_plane(&mut self, normal: Vector, source: [Vector; 2]) {
        self.source = Some(source);
        self.normal = if normal.dot(self.normal) > 0. {
            normal
        } else {
            normal * -1.
        };
        let normal = self.normal;
        self.tangent = normal.cross(self.ends[0].0).unit().unwrap();
        self.midpoint = self.point(0.5);
        self.chord_radius = self
            .ends
            .into_iter()
            .map(|p| (self.midpoint.0 - p.0).norm())
            .fold(0., f64::max);
    }

    pub(super) fn point(&self, fraction: f64) -> Direction {
        let [a, b] = self.ends;
        if fraction == 0. {
            return a;
        }
        if fraction == 1. {
            return b;
        }
        let (sin, cos) = (a.angle(b) * fraction).sin_cos();
        Direction(
            (a.0 * cos + self.tangent * sin)
                .unit()
                .expect("unit arc basis"),
            Some(self.source.unwrap_or([a.0, b.0])),
        )
    }

    pub(super) fn left(&self) -> Direction {
        Direction::plain(self.normal)
    }

    // A rounded sample close to either endpoint of a nearly antipodal
    // arc can rotate a child plane substantially. Recover the common
    // support from the two outer endpoints of each straight run. Keep
    // every original edge, vertex and incidence.
    pub(super) fn share_support(arcs: &mut [Self]) {
        let mut incident = BTreeMap::<Node, Vec<(usize, usize)>>::new();
        for (i, arc) in arcs.iter().enumerate() {
            for (end, node) in arc.nodes.into_iter().enumerate() {
                incident.entry(node).or_default().push((i, end));
            }
        }
        // A sample of an inferred run can border a plain intermediate
        // vertex. Follow the certified plane through those vertices on
        // both sides, stopping at its endpoints, a branch or a turn.
        let mut pending = Vec::new();
        for arc in arcs.iter() {
            for (node, point) in arc.nodes.into_iter().zip(arc.ends) {
                if let Some(source) = point.1 {
                    pending.push((node, source));
                }
            }
        }
        while let Some((node, source)) = pending.pop() {
            let pair = &incident[&node];
            if pair.len() != 2 {
                continue;
            }
            for &(i, u) in pair {
                let leg = &mut arcs[i];
                if leg.source.is_some() {
                    continue;
                }
                let Some(parent) = Self::new(leg.edge, leg.nodes, source.map(Direction::plain))
                else {
                    continue;
                };
                let next = leg.ends[1 - u];
                if parent.normal.dot(next.0).abs() > 16. * f64::EPSILON
                    || !parent.between_ends(next)
                {
                    continue;
                }
                leg.set_plane(parent.normal, source);
                if next.1.is_none() && !source.contains(&next.0) {
                    pending.push((leg.nodes[1 - u], source));
                }
            }
        }
        // A native subdivision is transparent to run discovery. Removing
        // the whole sampled edge instead would let an adjacent sub-run
        // pass certification even when the original run failed at a bend.
        let mut samples = vec![[None; 2]; arcs.len()];
        for pair in incident.values() {
            let &[(i, u), (j, v)] = pair.as_slice() else {
                continue;
            };
            if let Some(source) = arcs[i].ends[u].1
                && arcs[i].source == Some(source)
                && arcs[j].source == Some(source)
            {
                samples[i][u] = Some((j, v));
                samples[j][v] = Some((i, u));
            }
        }
        // Measure the same two chords at each original vertex regardless
        // of how close the nearest sample lies. Plain intermediates remain
        // part of the test even when they share an inferred plane.
        let opposite = |mut i: usize, mut u: usize| {
            while let Some((j, v)) = samples[i][1 - u] {
                (i, u) = (j, v);
            }
            arcs[i].ends[1 - u].0
        };
        let mut links = samples.clone();
        for pair in incident.values() {
            let &[(i, u), (j, v)] = pair.as_slice() else {
                continue;
            };
            if samples[i][u].is_some() {
                continue;
            }
            let a = opposite(i, u);
            let b = arcs[i].ends[u].0;
            let c = opposite(j, v);
            // Center both chords at the shared vertex. Swapping the
            // incident edges now only negates the cross product, even
            // at the rounding boundary. Certify the entire run below.
            if (a - b).cross(c - b).dot(b).abs() <= 16. * f64::EPSILON {
                links[i][u] = Some((j, v));
                links[j][v] = Some((i, u));
            }
        }
        let mut seen = vec![false; arcs.len()];
        for first in 0..arcs.len() {
            if seen[first] {
                continue;
            }
            if links[first][0].is_some() == links[first][1].is_some() {
                continue;
            }
            let start = usize::from(links[first][0].is_some());
            let mut run = vec![(first, start)];
            seen[first] = true;
            let (mut i, mut u) = (first, start);
            while let Some((j, v)) = links[i][1 - u] {
                seen[j] = true;
                run.push((j, v));
                (i, u) = (j, v);
            }
            let nodes = [arcs[first].nodes[start], arcs[i].nodes[1 - u]];
            let ends = [arcs[first].ends[start], arcs[i].ends[1 - u]];
            let Some(parent) = Self::new(arcs[first].edge, nodes, ends) else {
                continue;
            };
            if !run.iter().all(|&(j, v)| {
                let leg = &arcs[j];
                let p = leg.ends[v];
                (samples[j][v].is_some()
                    || (parent.normal.dot(p.0).abs() <= 16. * f64::EPSILON
                        && parent.between_ends(p)))
                    && (leg.normal.dot(parent.normal) > 0.) == (v == 0)
            }) {
                continue;
            }
            let source = parent.source.unwrap_or(ends.map(|p| p.0));
            for (j, _) in run {
                // Inference supplies missing support only. A certified
                // leg retains the plane that produced its native samples.
                if arcs[j].source.is_none() {
                    arcs[j].set_plane(parent.normal, source);
                }
            }
        }
    }

    fn between_ends(&self, point: Direction) -> bool {
        let [a, b] = self.ends;
        self.normal.cross(a.0).dot(point.0 - a.0) >= -TOLERANCE
            && b.0.cross(self.normal).dot(point.0 - b.0) >= -TOLERANCE
    }

    pub fn contains(&self, point: Direction) -> bool {
        self.normal.dot(point.0).abs() <= TOLERANCE && self.between_ends(point)
    }

    pub fn distance(&self, point: Direction) -> f64 {
        let height = self.normal.dot(point.0);
        let projection = point.0 - self.normal * height;
        if let Some(foot) = projection.unit().map(Direction::plain)
            && self.between_ends(foot)
        {
            return height.abs().atan2(projection.norm());
        }
        point.angle(self.ends[0]).min(point.angle(self.ends[1]))
    }

    /// True for crossings, overlapping arcs, or a point contact without a shared node.
    pub fn conflicts(&self, other: &Self) -> bool {
        if (self.midpoint.0 - other.midpoint.0).norm()
            > self.chord_radius + other.chord_radius + 4.0 * TOLERANCE
        {
            return false;
        }
        let shared = self
            .nodes
            .iter()
            .filter(|n| other.nodes.contains(n))
            .count();
        if shared == 2 {
            return true;
        }
        for (&node, &point) in self.nodes.iter().zip(&self.ends) {
            if !other.nodes.contains(&node) && other.contains(point) {
                return true;
            }
        }
        for (&node, &point) in other.nodes.iter().zip(&other.ends) {
            if !self.nodes.contains(&node) && self.contains(point) {
                return true;
            }
        }
        if shared == 1 {
            // Distinct great circles intersect at antipodes. A minor arc that starts or
            // ends at their shared point cannot also contain its antipode.
            return false;
        }
        let straddles = |arc: &Self, plane: &Self| {
            let [a, b] = arc.ends.map(|d| plane.normal.dot(d.0));
            (a > 0.0 && b < 0.0) || (a < 0.0 && b > 0.0)
        };
        if !straddles(self, other) || !straddles(other, self) {
            return false;
        }
        let axis = self.normal.cross(other.normal);
        if axis.norm() <= TOLERANCE {
            // The possible crossing is unresolved at the supported precision.
            return true;
        }
        let intersection = axis.unit().expect("nonzero intersection");
        [
            Direction::plain(intersection),
            Direction::plain(intersection * -1.0),
        ]
        .into_iter()
        .any(|point| self.between_ends(point) && other.between_ends(point))
    }

    /// Signed solid angle of the triangle from the antipode of the query to this arc.
    /// Chord differences avoid subtracting nearly equal dot products near a boundary.
    pub fn solid_angle(&self, query: Direction) -> f64 {
        let [a, b] = self.ends.map(|end| end.0 - query.0);
        2.0 * (-query.0.dot(a.cross(b))).atan2(a.dot(b))
    }
}
