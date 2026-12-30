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
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Direction(pub(super) Vector);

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
            Ok(Self(vector))
        } else {
            Err(serde::de::Error::custom("expected a finite unit direction"))
        }
    }
}

impl Direction {
    pub fn from_xyz(xyz: [f64; 3]) -> Option<Self> {
        Vector(xyz).unit().map(Self)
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

    pub(crate) fn angle(self, other: Self) -> f64 {
        // The chord formula retains small separations and is also stable near antipodes.
        2.0 * (self.0 - other.0).norm().atan2((self.0 + other.0).norm())
    }

    pub(super) fn tangent(self, toward: Self) -> Option<Vector> {
        let delta = toward.0 - self.0;
        (delta - self.0 * delta.dot(self.0)).unit()
    }
}

#[derive(Clone, Copy, Eq, PartialEq)]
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
}

impl Arc {
    pub fn new(edge: EdgeId, nodes: [Node; 2], ends: [Direction; 2]) -> Option<Self> {
        let [a, b] = ends;
        let length = a.angle(b);
        if !(MIN_ARC..=PI - MIN_ARC).contains(&length) {
            return None;
        }
        let sum = a.0 + b.0;
        let midpoint = Direction(sum.unit()?);
        // Use the smaller of the sum and difference to avoid cancellation in the cross product.
        let cross = if length <= FRAC_PI_2 {
            a.0.cross(b.0 - a.0)
        } else {
            a.0.cross(sum)
        };
        Some(Self {
            edge,
            nodes,
            ends,
            midpoint,
            chord_radius: (midpoint.0 - a.0).norm().max((midpoint.0 - b.0).norm()),
            normal: cross.unit()?,
        })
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
        if let Some(foot) = projection.unit().map(Direction)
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
        [Direction(intersection), Direction(intersection * -1.0)]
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
