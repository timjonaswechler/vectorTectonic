//! Shared minor great-circle arcs and location queries on a dated sphere.

use serde::{Deserialize, Serialize};

mod arc;
pub mod calculation;
pub mod free_demo;
pub mod strain;

use std::collections::{BTreeMap, BTreeSet};
use std::f64::consts::{PI, TAU};
use std::ops::Range;

pub use arc::Direction;
pub(crate) use arc::TOLERANCE;
use arc::{Arc, Node};

use crate::MaterialId;

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub struct VertexId(pub u64);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub struct EdgeId(pub u64);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub struct FaceId(pub u64);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub struct PlateId(pub u64);

/// Equality compares the stored evidence. Use same_plate for a geological comparison.
/// Numeric assignments retain their representation in earlier snapshots.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum PlateMembership {
    Unresolved(PlateGap),
    #[serde(untagged)]
    Known(PlateId),
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum PlateGap {
    InheritedOceanBoundariesUnrecorded,
}

impl PlateMembership {
    pub fn known(self) -> Option<PlateId> {
        match self {
            Self::Known(id) => Some(id),
            Self::Unresolved(_) => None,
        }
    }

    /// Neither a shared plate nor a boundary follows from missing assignments.
    pub fn same_plate(self, other: Self) -> Option<bool> {
        Some(self.known()? == other.known()?)
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Date {
    pub elapsed_years: u64,
    pub revision: u64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Vertex {
    pub id: VertexId,
    #[serde(with = "arc::vertex_direction")]
    pub direction: Direction,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Edge {
    pub id: EdgeId,
    pub start: VertexId,
    pub end: VertexId,
    /// Intermediate directions on the ordered trace. They have no junction identities.
    pub via: Vec<Direction>,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
#[serde(deny_unknown_fields)]
pub struct EdgeUse {
    pub edge: EdgeId,
    pub forward: bool,
}

impl EdgeUse {
    pub fn twin(self) -> Self {
        Self {
            forward: !self.forward,
            ..self
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(deny_unknown_fields)]
pub struct Face {
    pub id: FaceId,
    pub material: MaterialId,
    pub carrier: PlateMembership,
    /// A direction in the open face. On a sphere this fixes which side of a loop is used.
    pub witness: Direction,
    /// Each cycle keeps the face on its left, including cycles around holes.
    pub loops: Vec<Vec<EdgeUse>>,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Incidence {
    pub face: FaceId,
    pub edge_use: EdgeUse,
    pub previous: EdgeUse,
    pub next: EdgeUse,
}

/// The sector counterclockwise from this outgoing use, viewed from outside the planet.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Sector {
    pub outgoing: EdgeUse,
    pub face: FaceId,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum Feature {
    Face(FaceId),
    Edge(EdgeId),
    Vertex(VertexId),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum UncertaintyReason {
    PositionUncertainty,
    NumericalResolution,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Location {
    Face(FaceId),
    Edge(EdgeId),
    Vertex(VertexId),
    Uncertain {
        center: Direction,
        radius_m: f64,
        candidates: BTreeSet<Feature>,
        reason: UncertaintyReason,
    },
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum QueryError {
    InvalidUncertainty,
}

/// A witness in the open region on the indicated side of an edge's first arc.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct CoverageSide {
    pub edge: EdgeId,
    pub left: bool,
    pub count: usize,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum GeometryError {
    InvalidRadius,
    DuplicateVertex(VertexId),
    DuplicateEdge(EdgeId),
    DuplicateFace(FaceId),
    MissingVertex(VertexId),
    MissingEdge(EdgeId),
    UnusedVertex(VertexId),
    InvalidArc {
        edge: EdgeId,
        segment: usize,
    },
    ArcConflict {
        first: EdgeId,
        second: EdgeId,
    },
    InvalidLoop(FaceId),
    InvalidWitness(FaceId),
    InvalidIncidence(EdgeId),
    InvalidFan(VertexId),
    Coverage {
        gap: Option<CoverageSide>,
        overlap: Option<CoverageSide>,
    },
    UnresolvedCoverage(EdgeId),
}

#[derive(Clone, Copy)]
enum AngleProbe {
    Direction(Direction),
    Side { arc: usize, left: bool },
}

struct Boundary {
    uses: Vec<EdgeUse>,
    witness_angle: f64,
}

struct Arrangement {
    edges: BTreeMap<EdgeId, Range<usize>>,
    arcs: Vec<Arc>,
}

impl Arrangement {
    fn new(
        vertices: &BTreeMap<VertexId, Vertex>,
        edges: &BTreeMap<EdgeId, Edge>,
    ) -> Result<Self, GeometryError> {
        let mut arcs = Vec::new();
        let mut ranges = BTreeMap::new();
        let mut used = BTreeSet::new();
        for edge in edges.values() {
            let endpoint = |id| {
                vertices
                    .get(&id)
                    .map(|v| (Node::Vertex(id), v.direction))
                    .ok_or(GeometryError::MissingVertex(id))
            };
            let mut last = endpoint(edge.start)?;
            let end = endpoint(edge.end)?;
            let path = edge
                .via
                .iter()
                .copied()
                .enumerate()
                .map(|(i, point)| (Node::Support(edge.id, i), point))
                .chain([end]);
            let start = arcs.len();
            for (segment, next) in path.enumerate() {
                let arc = Arc::new(edge.id, [last.0, next.0], [last.1, next.1]).ok_or(
                    GeometryError::InvalidArc {
                        edge: edge.id,
                        segment,
                    },
                )?;
                arcs.push(arc);
                last = next;
            }
            ranges.insert(edge.id, start..arcs.len());
            used.extend([edge.start, edge.end]);
        }
        Arc::share_support(&mut arcs);
        for (i, arc) in arcs.iter().enumerate() {
            for other in &arcs[..i] {
                if arc.conflicts(other) {
                    return Err(GeometryError::ArcConflict {
                        first: other.edge,
                        second: arc.edge,
                    });
                }
            }
        }
        if let Some(id) = vertices.keys().find(|id| !used.contains(id)) {
            return Err(GeometryError::UnusedVertex(*id));
        }
        Ok(Self {
            edges: ranges,
            arcs,
        })
    }

    fn solid_angle(&self, uses: &[EdgeUse], probe: AngleProbe) -> f64 {
        uses.iter()
            .map(|usage| {
                let angle: f64 = self.edges[&usage.edge]
                    .clone()
                    .map(|index| {
                        match probe {
                            AngleProbe::Direction(direction) => {
                                self.arcs[index].solid_angle(direction)
                            }
                            AngleProbe::Side { arc, left } if index == arc => {
                                // At the midpoint the triangle opens to an entire hemisphere.
                                // Take its one-sided limit to evaluate the adjacent open cell.
                                if left { -TAU } else { TAU }
                            }
                            AngleProbe::Side { arc, .. } => {
                                self.arcs[index].solid_angle(self.arcs[arc].midpoint)
                            }
                        }
                    })
                    .sum();
                if usage.forward { angle } else { -angle }
            })
            .sum()
    }

    fn multiplicity(&self, boundary: &Boundary, probe: AngleProbe) -> Option<i32> {
        // The fan of spherical triangles changes by 4π when the query crosses an arc.
        // Relative to an interior witness, this measures the oriented coverage.
        let turns =
            (boundary.witness_angle - self.solid_angle(&boundary.uses, probe)) / (2.0 * TAU);
        let winding = turns.round();
        ((turns - winding).abs() <= 1e-7).then_some(1 + winding as i32)
    }

    fn check_coverage(
        &self,
        boundaries: &BTreeMap<FaceId, Boundary>,
        incidence: &BTreeMap<EdgeId, Vec<Incidence>>,
    ) -> Result<(), GeometryError> {
        let side = |edge, left| {
            let probe = AngleProbe::Side {
                arc: self.edges[&edge].start,
                left,
            };
            let mut count = 0;
            for boundary in boundaries.values() {
                match self.multiplicity(boundary, probe) {
                    Some(1) => count += 1,
                    Some(0) => {}
                    _ => return Err(GeometryError::UnresolvedCoverage(edge)),
                }
            }
            Ok(CoverageSide { edge, left, count })
        };

        // Open cells are connected through arc crossings on the sphere. The count changes
        // only at an edge whose two use totals differ. Its two sides therefore suffice to
        // witness every nonconstant multiplicity, even when total covered area balances.
        let mut changed_edges = incidence
            .iter()
            .filter_map(|(&edge, uses)| {
                let forward = uses.iter().filter(|u| u.edge_use.forward).count();
                (forward != uses.len() - forward).then_some(edge)
            })
            .peekable();

        let mut gap = None;
        let mut overlap = None;
        if changed_edges.peek().is_none() {
            let edge = *self
                .edges
                .keys()
                .next()
                .expect("validated face has a boundary");
            let sample = side(edge, true)?;
            gap = (sample.count == 0).then_some(sample);
            overlap = (sample.count > 1).then_some(sample);
        } else {
            for edge in changed_edges {
                let sides = [side(edge, true)?, side(edge, false)?];
                let local_gap = sides.into_iter().find(|s| s.count == 0);
                let local_overlap = sides.into_iter().find(|s| s.count > 1);
                if local_gap.is_some() && local_overlap.is_some() {
                    return Err(GeometryError::Coverage {
                        gap: local_gap,
                        overlap: local_overlap,
                    });
                }
                gap = gap.or(local_gap);
                overlap = overlap.or(local_overlap);
            }
        }
        if gap.is_some() || overlap.is_some() {
            return Err(GeometryError::Coverage { gap, overlap });
        }
        Ok(())
    }
}

/// An immutable, validated subdivision for one date and revision.
///
/// Edges may contain bends. Input boundaries must already share IDs and be split
/// at intersections. Each face has an interior witness and at least one cycle.
/// Material and plate references are independent of edge and vertex IDs.
pub struct Subdivision {
    date: Date,
    radius_m: f64,
    vertices: BTreeMap<VertexId, Vertex>,
    edges: BTreeMap<EdgeId, Edge>,
    faces: BTreeMap<FaceId, Face>,
    arrangement: Arrangement,
    boundaries: BTreeMap<FaceId, Boundary>,
    incidence: BTreeMap<EdgeId, [Incidence; 2]>,
    fans: BTreeMap<VertexId, Vec<Sector>>,
}

/// Authoritative geometry. Restoring it rebuilds arcs, incidence and junction fans.
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SurfaceRecords {
    pub date: Date,
    pub radius_m: f64,
    pub vertices: Vec<Vertex>,
    pub edges: Vec<Edge>,
    pub faces: Vec<Face>,
}

impl SurfaceRecords {
    pub fn restore(self) -> Result<Subdivision, GeometryError> {
        Subdivision::new(
            self.date,
            self.radius_m,
            self.vertices,
            self.edges,
            self.faces,
        )
    }
}

impl Subdivision {
    pub fn records(&self) -> SurfaceRecords {
        SurfaceRecords {
            date: self.date,
            radius_m: self.radius_m,
            vertices: self.vertices.values().cloned().collect(),
            edges: self.edges.values().cloned().collect(),
            faces: self.faces.values().cloned().collect(),
        }
    }

    pub fn new(
        date: Date,
        radius_m: f64,
        vertices: Vec<Vertex>,
        edges: Vec<Edge>,
        faces: Vec<Face>,
    ) -> Result<Self, GeometryError> {
        if !radius_m.is_finite() || radius_m <= 0.0 {
            return Err(GeometryError::InvalidRadius);
        }
        let mut vertex_map = BTreeMap::new();
        for vertex in vertices {
            let id = vertex.id;
            if vertex_map.insert(id, vertex).is_some() {
                return Err(GeometryError::DuplicateVertex(id));
            }
        }
        let mut edge_map = BTreeMap::new();
        for edge in edges {
            let id = edge.id;
            if edge_map.insert(id, edge).is_some() {
                return Err(GeometryError::DuplicateEdge(id));
            }
        }
        let mut face_map = BTreeMap::new();
        for face in faces {
            let id = face.id;
            if face_map.insert(id, face).is_some() {
                return Err(GeometryError::DuplicateFace(id));
            }
        }
        if face_map.is_empty() {
            return Err(GeometryError::InvalidLoop(FaceId(0)));
        }
        let arrangement = Arrangement::new(&vertex_map, &edge_map)?;

        let mut boundaries = BTreeMap::new();
        let mut uses_by_edge: BTreeMap<EdgeId, Vec<Incidence>> =
            edge_map.keys().map(|&id| (id, Vec::new())).collect();
        for face in face_map.values() {
            let boundary = Self::prepare_face(face, &edge_map, &arrangement, &mut uses_by_edge)?;
            boundaries.insert(face.id, boundary);
        }
        arrangement.check_coverage(&boundaries, &uses_by_edge)?;

        let mut incidence = BTreeMap::new();
        for (edge, mut uses) in uses_by_edge {
            uses.sort_by_key(|u| !u.edge_use.forward);
            let Ok([forward, reverse]): Result<[Incidence; 2], _> = uses.try_into() else {
                return Err(GeometryError::InvalidIncidence(edge));
            };
            if !forward.edge_use.forward || reverse.edge_use.forward || forward.face == reverse.face
            {
                return Err(GeometryError::InvalidIncidence(edge));
            }
            incidence.insert(edge, [forward, reverse]);
        }
        let fans = Self::build_fans(&vertex_map, &edge_map, &arrangement, &incidence)?;
        Ok(Self {
            date,
            radius_m,
            vertices: vertex_map,
            edges: edge_map,
            faces: face_map,
            arrangement,
            boundaries,
            incidence,
            fans,
        })
    }

    fn prepare_face(
        face: &Face,
        edges: &BTreeMap<EdgeId, Edge>,
        arrangement: &Arrangement,
        incidence: &mut BTreeMap<EdgeId, Vec<Incidence>>,
    ) -> Result<Boundary, GeometryError> {
        let mut seen_edges = BTreeSet::new();
        let mut vertices_by_loop = BTreeMap::new();
        let mut uses = Vec::new();
        let mut witness_angle = 0.0;
        if face.loops.is_empty() {
            return Err(GeometryError::InvalidLoop(face.id));
        }
        for (loop_index, cycle) in face.loops.iter().enumerate() {
            if cycle.is_empty() {
                return Err(GeometryError::InvalidLoop(face.id));
            }
            let mut first = None;
            let mut end = None;
            for (i, &edge_use) in cycle.iter().enumerate() {
                let edge = edges
                    .get(&edge_use.edge)
                    .ok_or(GeometryError::MissingEdge(edge_use.edge))?;
                let (start, next) = if edge_use.forward {
                    (edge.start, edge.end)
                } else {
                    (edge.end, edge.start)
                };
                if !seen_edges.insert(edge.id)
                    || end.is_some_and(|end| end != start)
                    || vertices_by_loop
                        .insert(start, loop_index)
                        .is_some_and(|prior| prior != loop_index)
                {
                    return Err(GeometryError::InvalidLoop(face.id));
                }
                first.get_or_insert(start);
                end = Some(next);
                if arrangement.edges[&edge.id]
                    .clone()
                    .any(|i| arrangement.arcs[i].contains(face.witness))
                {
                    return Err(GeometryError::InvalidWitness(face.id));
                }
                incidence
                    .get_mut(&edge.id)
                    .expect("known edge")
                    .push(Incidence {
                        face: face.id,
                        edge_use,
                        previous: cycle[(i + cycle.len() - 1) % cycle.len()],
                        next: cycle[(i + 1) % cycle.len()],
                    });
            }
            if first != end {
                return Err(GeometryError::InvalidLoop(face.id));
            }
            let cycle_angle = arrangement.solid_angle(cycle, AngleProbe::Direction(face.witness));
            let boundary = Boundary {
                uses: cycle.clone(),
                witness_angle: cycle_angle,
            };
            // The witness must be on the intended side of every boundary component.
            Self::check_left_sides(face.id, &boundary, arrangement)?;
            witness_angle += cycle_angle;
            uses.extend(cycle);
        }
        let boundary = Boundary {
            uses,
            witness_angle,
        };
        if face.loops.len() > 1 {
            // The combined cycles must also delimit one region (no nested or reversed holes).
            Self::check_left_sides(face.id, &boundary, arrangement)?;
        }
        Ok(boundary)
    }

    fn check_left_sides(
        face: FaceId,
        boundary: &Boundary,
        arrangement: &Arrangement,
    ) -> Result<(), GeometryError> {
        for usage in &boundary.uses {
            // A whole edge has the same incident region along its chain of arcs.
            let probe = AngleProbe::Side {
                arc: arrangement.edges[&usage.edge].start,
                left: usage.forward,
            };
            if arrangement.multiplicity(boundary, probe) != Some(1) {
                return Err(GeometryError::InvalidWitness(face));
            }
        }
        Ok(())
    }

    fn build_fans(
        vertices: &BTreeMap<VertexId, Vertex>,
        edges: &BTreeMap<EdgeId, Edge>,
        arrangement: &Arrangement,
        incidence: &BTreeMap<EdgeId, [Incidence; 2]>,
    ) -> Result<BTreeMap<VertexId, Vec<Sector>>, GeometryError> {
        let mut outgoing: BTreeMap<VertexId, Vec<(EdgeUse, Direction)>> =
            vertices.keys().map(|&id| (id, Vec::new())).collect();
        for edge in edges.values() {
            let range = arrangement.edges[&edge.id].clone();
            for (id, forward, toward) in [
                (edge.start, true, arrangement.arcs[range.start].ends[1]),
                (edge.end, false, arrangement.arcs[range.end - 1].ends[0]),
            ] {
                outgoing.get_mut(&id).expect("validated endpoint").push((
                    EdgeUse {
                        edge: edge.id,
                        forward,
                    },
                    toward,
                ));
            }
        }
        let get = |usage: EdgeUse| incidence[&usage.edge][usize::from(!usage.forward)];
        let mut fans = BTreeMap::new();
        for (vertex, rays) in outgoing {
            let center = vertices[&vertex].direction;
            let anchor = rays
                .iter()
                .min_by_key(|(usage, _)| *usage)
                .ok_or(GeometryError::InvalidFan(vertex))?;
            let x = center
                .tangent(anchor.1)
                .ok_or(GeometryError::InvalidFan(vertex))?;
            let y = center.0.cross(x);
            let mut ordered = Vec::with_capacity(rays.len());
            for &(usage, toward) in &rays {
                let tangent = center
                    .tangent(toward)
                    .ok_or(GeometryError::InvalidFan(vertex))?;
                let angle = if usage == anchor.0 {
                    0.0
                } else {
                    tangent.dot(y).atan2(tangent.dot(x)).rem_euclid(TAU)
                };
                ordered.push((angle, usage));
            }
            ordered.sort_by(|a, b| a.0.total_cmp(&b.0));
            let mut fan = Vec::with_capacity(ordered.len());
            for (i, &(angle, usage)) in ordered.iter().enumerate() {
                let (next_angle, next) = ordered[(i + 1) % ordered.len()];
                let opening = if i + 1 == ordered.len() {
                    next_angle + TAU - angle
                } else {
                    next_angle - angle
                };
                let incoming = get(next.twin());
                let face = get(usage).face;
                if opening <= TOLERANCE || incoming.face != face || incoming.next != usage {
                    return Err(GeometryError::InvalidFan(vertex));
                }
                fan.push(Sector {
                    outgoing: usage,
                    face,
                });
            }
            fans.insert(vertex, fan);
        }
        Ok(fans)
    }

    pub fn date(&self) -> Date {
        self.date
    }

    pub fn radius_m(&self) -> f64 {
        self.radius_m
    }

    /// The number of junctions, geological edges and faces, respectively.
    pub fn counts(&self) -> (usize, usize, usize) {
        (self.vertices.len(), self.edges.len(), self.faces.len())
    }

    pub fn vertex(&self, id: VertexId) -> Option<&Vertex> {
        self.vertices.get(&id)
    }

    /// Sample a single stored minor arc at a fraction of its angular length.
    pub fn minor_arc_point(&self, id: EdgeId, fraction: f64) -> Option<Direction> {
        let edge = self.edge(id)?;
        if !edge.via.is_empty() || !(0.0..=1.0).contains(&fraction) {
            return None;
        }
        Some(self.arrangement.arcs[self.arrangement.edges[&id].start].point(fraction))
    }

    /// Left of the stored traversal, using the plane used by location queries.
    pub(crate) fn minor_arc_normal(&self, id: EdgeId) -> Option<Direction> {
        let range = self.arrangement.edges.get(&id)?;
        (range.len() == 1).then(|| self.arrangement.arcs[range.start].left())
    }

    /// Fraction and endpoint comparison band for a direction already on this arc.
    pub(crate) fn minor_arc_fraction(&self, id: EdgeId, point: Direction) -> Option<(f64, f64)> {
        let edge = self.edge(id)?;
        if !edge.via.is_empty() {
            return None;
        }
        let a = self.vertex(edge.start)?.direction;
        let b = self.vertex(edge.end)?.direction;
        let length = a.angle(b);
        Some((a.angle(point) / length, TOLERANCE / length))
    }

    pub fn edge(&self, id: EdgeId) -> Option<&Edge> {
        self.edges.get(&id)
    }

    pub fn face(&self, id: FaceId) -> Option<&Face> {
        self.faces.get(&id)
    }

    /// The forward (left) and reverse (right) uses of the stored trace.
    pub fn incidence(&self, id: EdgeId) -> Option<[Incidence; 2]> {
        self.incidence.get(&id).copied()
    }

    pub fn fan(&self, id: VertexId) -> Option<&[Sector]> {
        self.fans.get(&id).map(Vec::as_slice)
    }

    pub fn edge_neighbors(&self, id: FaceId) -> Option<BTreeSet<FaceId>> {
        let face = self.face(id)?;
        Some(
            face.loops
                .iter()
                .flatten()
                .map(|usage| self.incidence[&usage.edge][usize::from(usage.forward)].face)
                .collect(),
        )
    }

    pub fn vertex_only_neighbors(&self, id: FaceId) -> Option<BTreeSet<FaceId>> {
        let neighbors = self.edge_neighbors(id)?;
        Some(
            self.fans
                .values()
                .filter(|fan| fan.iter().any(|sector| sector.face == id))
                .flat_map(|fan| fan.iter().map(|sector| sector.face))
                .filter(|face| *face != id && !neighbors.contains(face))
                .collect(),
        )
    }

    /// Locate a certified direction (zero uncertainty), or all features possible within
    /// a closed cap of the given surface radius in metres. The angular comparison band
    /// is 2e-12 rad. Positive-radius comparisons include features within that band of
    /// cap contact conservatively.
    pub fn locate(&self, center: Direction, uncertainty_m: f64) -> Result<Location, QueryError> {
        if !uncertainty_m.is_finite() || uncertainty_m < 0.0 {
            return Err(QueryError::InvalidUncertainty);
        }
        let Some(feature) = self.certified_location(center) else {
            return Ok(Location::Uncertain {
                center,
                radius_m: uncertainty_m,
                candidates: self
                    .faces
                    .keys()
                    .copied()
                    .map(Feature::Face)
                    .chain(self.edges.keys().copied().map(Feature::Edge))
                    .chain(self.vertices.keys().copied().map(Feature::Vertex))
                    .collect(),
                reason: UncertaintyReason::NumericalResolution,
            });
        };
        if uncertainty_m == 0.0 {
            return Ok(Self::single_location(feature));
        }
        let reach = (uncertainty_m / self.radius_m).min(PI) + TOLERANCE;
        let mut candidates = BTreeSet::from([feature]);
        for (&id, vertex) in &self.vertices {
            if center.angle(vertex.direction) <= reach {
                candidates.insert(Feature::Vertex(id));
            }
        }
        for (&id, arcs) in &self.arrangement.edges {
            if arcs
                .clone()
                .any(|arc| self.arrangement.arcs[arc].distance(center) <= reach)
            {
                candidates.insert(Feature::Edge(id));
                candidates.extend(self.incidence[&id].map(|u| Feature::Face(u.face)));
            }
        }
        if candidates.len() == 1 {
            Ok(Self::single_location(feature))
        } else {
            Ok(Location::Uncertain {
                center,
                radius_m: uncertainty_m,
                candidates,
                reason: UncertaintyReason::PositionUncertainty,
            })
        }
    }

    fn single_location(feature: Feature) -> Location {
        match feature {
            Feature::Face(id) => Location::Face(id),
            Feature::Edge(id) => Location::Edge(id),
            Feature::Vertex(id) => Location::Vertex(id),
        }
    }

    fn certified_location(&self, direction: Direction) -> Option<Feature> {
        let unique = |features: BTreeSet<Feature>| {
            if features.len() == 1 {
                features.first().copied()
            } else {
                None
            }
        };
        let vertices: BTreeSet<_> = self
            .vertices
            .values()
            .filter(|v| direction.angle(v.direction) <= TOLERANCE)
            .map(|v| Feature::Vertex(v.id))
            .collect();
        if !vertices.is_empty() {
            return unique(vertices);
        }
        let edges: BTreeSet<_> = self
            .arrangement
            .arcs
            .iter()
            .filter(|arc| arc.contains(direction))
            .map(|arc| Feature::Edge(arc.edge))
            .collect();
        if !edges.is_empty() {
            return unique(edges);
        }
        let mut faces = BTreeSet::new();
        for (&face, boundary) in &self.boundaries {
            match self
                .arrangement
                .multiplicity(boundary, AngleProbe::Direction(direction))
            {
                Some(1) => {
                    faces.insert(Feature::Face(face));
                }
                Some(0) => {}
                _ => return None,
            }
        }
        unique(faces)
    }
}
