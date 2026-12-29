use std::collections::{BTreeMap, BTreeSet};

use super::{
    CalculationLocation, CellId, EdgeInterval, Limits, MeshError, Split, children, within,
};
use crate::geometry::arc::{TOLERANCE, Vector};
use crate::geometry::{
    AngleProbe, Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Feature, Location, QueryError,
    Subdivision, UncertaintyReason, Vertex, VertexId,
};

pub(super) struct Topology {
    pub surface: Subdivision,
    pub areas: BTreeMap<CellId, f64>,
    cells: BTreeMap<FaceId, CellId>,
    // Each original edge keeps an ordered, exhaustive partition of its forward support.
    intervals: BTreeMap<EdgeId, Vec<(EdgeId, [f64; 2])>>,
    original_edges: BTreeMap<EdgeId, EdgeId>,
    inserted_vertices: BTreeMap<VertexId, EdgeId>,
}

impl Topology {
    pub fn build(
        base: &Subdivision,
        splits: &BTreeMap<FaceId, Split>,
        limits: Limits,
    ) -> Result<Self, MeshError> {
        let mut breakpoints: BTreeMap<EdgeId, Vec<f64>> = BTreeMap::new();
        for (&root, split) in splits {
            let face = &base.faces[&root];
            check_convex(base, face)?;
            let [a, b] = split.cut;
            if a.edge == b.edge {
                return Err(MeshError::InvalidCut(root));
            }
            for point in split.cut {
                if !face.loops[0].iter().any(|side| side.edge == point.edge)
                    || !(0.0 < point.fraction && point.fraction < 1.0)
                {
                    return Err(MeshError::InvalidCut(root));
                }
                breakpoints
                    .entry(point.edge)
                    .or_default()
                    .push(point.fraction);
            }
        }

        let mut vertices = base.vertices.clone();
        let mut edges = base.edges.clone();
        let mut vertex_ids = spare_ids(base.vertices.keys().map(|id| id.0));
        let mut edge_ids = spare_ids(base.edges.keys().map(|id| id.0));
        let mut face_ids = spare_ids(base.faces.keys().map(|id| id.0));
        let mut original_edges = BTreeMap::new();
        let mut intervals = BTreeMap::new();
        let mut inserted_vertices = BTreeMap::new();
        for (&id, edge) in &base.edges {
            let Some(mut fractions) = breakpoints.remove(&id) else {
                intervals.insert(id, vec![(id, [0.0, 1.0])]);
                original_edges.insert(id, id);
                continue;
            };
            fractions.sort_by(f64::total_cmp);
            fractions.dedup();
            let a = vertices[&edge.start].direction;
            let b = vertices[&edge.end].direction;
            let length = a.angle(b);
            let tangent = a.tangent(b).expect("a validated minor arc");
            let mut start = (0.0, edge.start);
            let mut segments = Vec::new();
            for f in fractions.into_iter().chain([1.0]) {
                let end = if f == 1.0 {
                    edge.end
                } else {
                    let (sine, cosine) = (length * f).sin_cos();
                    let direction = (a.0 * cosine + tangent * sine)
                        .unit()
                        .map(Direction)
                        .expect("an interior point on a validated minor arc");
                    let id = VertexId(vertex_ids.next().unwrap());
                    vertices.insert(id, Vertex { id, direction });
                    inserted_vertices.insert(id, edge.id);
                    id
                };
                let segment = if segments.is_empty() {
                    id
                } else {
                    EdgeId(edge_ids.next().unwrap())
                };
                original_edges.insert(segment, id);
                edges.insert(
                    segment,
                    Edge {
                        id: segment,
                        start: start.1,
                        end,
                        via: Vec::new(),
                    },
                );
                segments.push((segment, [start.0, f]));
                start = (f, end);
            }
            intervals.insert(id, segments);
        }

        let mut faces = Vec::new();
        let mut cells = BTreeMap::new();
        for (&id, original) in &base.faces {
            let mut face = original.clone();
            for cycle in &mut face.loops {
                *cycle = cycle
                    .iter()
                    .flat_map(|usage| {
                        let segments = &intervals[&usage.edge];
                        (0..segments.len()).map(move |index| EdgeUse {
                            edge: segments[if usage.forward {
                                index
                            } else {
                                segments.len() - 1 - index
                            }]
                            .0,
                            forward: usage.forward,
                        })
                    })
                    .collect();
            }
            let Some(split) = splits.get(&id) else {
                faces.push(face);
                cells.insert(id, CellId::Root(id));
                continue;
            };
            let [a, b] = split.cut.map(|point| {
                let (segment, _) = intervals[&point.edge]
                    .iter()
                    .find(|(_, [_, end])| *end == point.fraction)
                    .expect("registered cut fraction");
                edges[segment].end
            });
            let seam = EdgeId(edge_ids.next().unwrap());
            edges.insert(
                seam,
                Edge {
                    id: seam,
                    start: a,
                    end: b,
                    via: Vec::new(),
                },
            );
            let cycle = &face.loops[0];
            let endpoints = [a, b].map(|vertex| {
                cycle
                    .iter()
                    .position(|usage| start_end(&edges[&usage.edge], *usage).0 == vertex)
                    .expect("cut endpoint on expanded boundary")
            });
            // The forward cut is on the left child's boundary. Each inherited
            // segment appears in exactly one child with its original orientation.
            for (i, cell) in children(id, split.id).into_iter().enumerate() {
                let start = endpoints[1 - i];
                let end = endpoints[i];
                let mut boundary: Vec<_> = cycle
                    .iter()
                    .copied()
                    .cycle()
                    .skip(start)
                    .take((end + cycle.len() - start) % cycle.len())
                    .collect();
                boundary.push(EdgeUse {
                    edge: seam,
                    forward: i == 0,
                });
                let sum = boundary.iter().fold(Vector([0.0; 3]), |sum, usage| {
                    let start = start_end(&edges[&usage.edge], *usage).0;
                    sum + vertices[&start].direction.0
                });
                let witness = sum.unit().map(Direction).ok_or(MeshError::InvalidCut(id))?;
                let raw_id = FaceId(face_ids.next().unwrap());
                cells.insert(raw_id, cell);
                faces.push(Face {
                    id: raw_id,
                    loops: vec![boundary],
                    witness,
                    ..face.clone()
                });
            }
        }
        let surface = Subdivision::new(
            base.date(),
            base.radius_m(),
            vertices.into_values().collect(),
            edges.into_values().collect(),
            faces,
        )
        .map_err(MeshError::Geometry)?;
        let areas: BTreeMap<_, _> = cells
            .iter()
            .filter(|(_, id)| matches!(id, CellId::Child { .. }))
            .map(|(&raw_id, &id)| (id, area(&surface, raw_id)))
            .collect();
        for (&root, split) in splits {
            let [a, b] = children(root, split.id).map(|child| areas[&child]);
            let parent = area(base, root);
            if !(0.0 < a && a < parent && 0.0 < b && b < parent)
                || !within(a + b, parent, limits.area_m2)
            {
                return Err(MeshError::Area(root));
            }
        }
        Ok(Self {
            surface,
            areas,
            cells,
            intervals,
            original_edges,
            inserted_vertices,
        })
    }

    pub fn intervals(&self, edge: EdgeId) -> Vec<EdgeInterval> {
        self.intervals[&edge]
            .iter()
            .map(|&(segment, fractions)| {
                let raw = &self.surface.edges[&segment];
                EdgeInterval {
                    edge,
                    fractions,
                    directions: [raw.start, raw.end].map(|id| self.surface.vertices[&id].direction),
                    cells: self.surface.incidence[&segment].map(|side| self.cells[&side.face]),
                }
            })
            .collect()
    }

    pub fn locate(
        &self,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<CalculationLocation, QueryError> {
        let raw = self.surface.locate(direction, uncertainty_m)?;
        let cells = touching(&self.surface, &raw)
            .into_iter()
            .map(|face| self.cells[&face])
            .collect();
        let geology = match raw {
            Location::Face(face) => Location::Face(self.cells[&face].parent_face()),
            Location::Edge(edge) => {
                Subdivision::single_location(self.original_feature(Feature::Edge(edge)))
            }
            Location::Vertex(vertex) => {
                Subdivision::single_location(self.original_feature(Feature::Vertex(vertex)))
            }
            Location::Uncertain {
                center,
                radius_m,
                candidates,
                reason,
            } => {
                let candidates: BTreeSet<_> = candidates
                    .into_iter()
                    .map(|feature| self.original_feature(feature))
                    .collect();
                if candidates.len() == 1 && reason == UncertaintyReason::PositionUncertainty {
                    Subdivision::single_location(*candidates.first().unwrap())
                } else {
                    Location::Uncertain {
                        center,
                        radius_m,
                        candidates,
                        reason,
                    }
                }
            }
        };
        Ok(CalculationLocation { geology, cells })
    }

    fn original_feature(&self, feature: Feature) -> Feature {
        match feature {
            Feature::Face(face) => Feature::Face(self.cells[&face].parent_face()),
            Feature::Edge(edge) => match self.original_edges.get(&edge) {
                Some(&original) => Feature::Edge(original),
                None => {
                    Feature::Face(self.cells[&self.surface.incidence[&edge][0].face].parent_face())
                }
            },
            Feature::Vertex(vertex) => match self.inserted_vertices.get(&vertex) {
                Some(&original) => Feature::Edge(original),
                None => Feature::Vertex(vertex),
            },
        }
    }
}

fn check_convex(base: &Subdivision, face: &Face) -> Result<(), MeshError> {
    let unsupported = || MeshError::UnsupportedSupport(face.id);
    let [cycle] = face.loops.as_slice() else {
        return Err(unsupported());
    };
    let sides: Vec<_> = cycle
        .iter()
        .map(|&usage| {
            let edge = &base.edges[&usage.edge];
            let (start, end) = start_end(edge, usage);
            let [a, b] = [start, end].map(|id| base.vertices[&id].direction.0);
            if !edge.via.is_empty() || face.witness.0.dot(a) <= TOLERANCE {
                return Err(unsupported());
            }
            Ok((
                start,
                end,
                a,
                (a.cross(b - a)).unit().ok_or_else(unsupported)?,
            ))
        })
        .collect::<Result<_, _>>()?;
    for (start, end, a, normal) in &sides {
        for (vertex, _, point, _) in &sides {
            if vertex != start && vertex != end && normal.dot(*point - *a) <= TOLERANCE {
                return Err(unsupported());
            }
        }
    }
    Ok(())
}

pub(super) fn area(surface: &Subdivision, face: FaceId) -> f64 {
    let face = &surface.faces[&face];
    let witness = face.witness.0;
    let angle = surface.arrangement.solid_angle(
        &surface.boundaries[&face.id].uses,
        AngleProbe::Direction(Direction(witness * -1.0)),
    );
    angle.rem_euclid(std::f64::consts::TAU * 2.0) * surface.radius_m().powi(2)
}

pub(super) fn touching(surface: &Subdivision, location: &Location) -> BTreeSet<FaceId> {
    fn insert(surface: &Subdivision, feature: Feature, faces: &mut BTreeSet<FaceId>) {
        match feature {
            Feature::Face(face) => {
                faces.insert(face);
            }
            Feature::Edge(edge) => faces.extend(surface.incidence[&edge].map(|side| side.face)),
            Feature::Vertex(vertex) => {
                faces.extend(surface.fans[&vertex].iter().map(|sector| sector.face))
            }
        }
    }
    let mut faces = BTreeSet::new();
    match *location {
        Location::Face(face) => insert(surface, Feature::Face(face), &mut faces),
        Location::Edge(edge) => insert(surface, Feature::Edge(edge), &mut faces),
        Location::Vertex(vertex) => insert(surface, Feature::Vertex(vertex), &mut faces),
        Location::Uncertain { ref candidates, .. } => {
            for &feature in candidates {
                insert(surface, feature, &mut faces);
            }
        }
    }
    faces
}

fn start_end(edge: &Edge, usage: EdgeUse) -> (VertexId, VertexId) {
    if usage.forward {
        (edge.start, edge.end)
    } else {
        (edge.end, edge.start)
    }
}

fn spare_ids(occupied: impl Iterator<Item = u64>) -> impl Iterator<Item = u64> {
    let occupied: BTreeSet<_> = occupied.collect();
    (0..=u64::MAX).filter(move |id| !occupied.contains(id))
}
