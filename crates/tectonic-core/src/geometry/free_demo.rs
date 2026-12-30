//! A frozen spherical example with a shared contour, a partial fault and a point.

use serde::{Deserialize, Serialize};

use std::f64::consts::PI;

use super::{
    Date, Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Feature, Location, PlateId,
    PlateMembership, QueryError, Subdivision, SurfaceRecords, TOLERANCE, Vertex, VertexId,
    arc::{Arc, Node},
};
use crate::{
    HistoryId, HistoryIdentity, MaterialId,
    snapshot::{self, SnapshotError},
};

const DATE: Date = Date {
    elapsed_years: 1200,
    revision: 7,
};
const RADIUS_M: f64 = 6_371_000.0;
const CONTOUR: [[f64; 2]; 7] = [
    [-34.0, -19.0],
    [-10.0, -34.0],
    [4.0, -13.0],
    [25.0, -32.0],
    [34.0, 4.0],
    [10.0, 27.0],
    [-29.0, 19.0],
];
pub const REGION: FaceId = FaceId(41);
pub const EXTERIOR: FaceId = FaceId(73);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub struct FaultId(pub u64);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub struct PointId(pub u64);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Fault {
    pub id: FaultId,
    pub edge: EdgeId,
    /// Closed angular fractions in the stored direction of the shared edge.
    pub fractions: [f64; 2],
    pub ends: [Direction; 2],
}

impl Fault {
    pub fn length_rad(self) -> f64 {
        self.ends[0].angle(self.ends[1])
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Point {
    pub id: PointId,
    pub direction: Direction,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Region {
    pub face: FaceId,
    pub material: MaterialId,
    pub neighbors: Vec<FaceId>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Reading {
    pub identity: HistoryIdentity,
    pub date: Date,
    pub location: Location,
    pub regions: Vec<Region>,
    /// Features within the query cap, including exact contact at zero radius.
    pub fault: Option<FaultId>,
    pub point: Option<PointId>,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ReadError {
    UnavailableDate,
    InvalidQuery(QueryError),
}

const MODEL: &str = "free-geometry-fixture-v1";
const IDENTITY: HistoryIdentity = HistoryIdentity::root(HistoryId(2 << u16::BITS));

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Records {
    identity: HistoryIdentity,
    surface: SurfaceRecords,
    fault: Fault,
    point: Point,
}

pub struct DemoWorld {
    identity: HistoryIdentity,
    surface: Subdivision,
    fault: Fault,
    fault_arc: Arc,
    point: Point,
}

impl DemoWorld {
    pub fn sample() -> Self {
        let vertices: Vec<_> = CONTOUR
            .into_iter()
            .enumerate()
            .map(|(i, lon_lat)| Vertex {
                id: VertexId(101 + i as u64),
                direction: degrees(lon_lat),
            })
            .collect();
        let edges: Vec<_> = (0..vertices.len())
            .map(|i| Edge {
                id: EdgeId(200 + i as u64),
                start: vertices[i].id,
                end: vertices[(i + 1) % vertices.len()].id,
                via: Vec::new(),
            })
            .collect();
        let contour: Vec<_> = edges
            .iter()
            .map(|edge| EdgeUse {
                edge: edge.id,
                forward: true,
            })
            .collect();
        let complement = contour.iter().rev().map(|edge| edge.twin()).collect();
        let faces = vec![
            Face {
                id: REGION,
                material: MaterialId(601),
                carrier: PlateMembership::Known(PlateId(11)),
                witness: degrees([0.0, 0.0]),
                loops: vec![contour],
            },
            Face {
                id: EXTERIOR,
                material: MaterialId(602),
                carrier: PlateMembership::Known(PlateId(12)),
                witness: degrees([180.0, 0.0]),
                loops: vec![complement],
            },
        ];
        let surface = Subdivision::new(DATE, RADIUS_M, vertices, edges, faces)
            .expect("pinned spherical demo subdivision");
        let edge = EdgeId(205);
        let fractions = [0.23, 0.72];
        let ends = fractions.map(|f| contour_position(&surface, edge, f));
        Self {
            identity: IDENTITY,
            surface,
            fault: Fault {
                id: FaultId(701),
                edge,
                fractions,
                ends,
            },
            fault_arc: Arc::new(edge, [Node::Support(edge, 0), Node::Support(edge, 1)], ends)
                .expect("pinned fault subarc"),
            point: Point {
                id: PointId(801),
                direction: degrees([-12.0, 9.0]),
            },
        }
    }

    pub fn snapshot(&self) -> Result<Vec<u8>, SnapshotError> {
        snapshot::encode(
            MODEL,
            &Records {
                identity: self.identity,
                surface: self.surface.records(),
                fault: self.fault,
                point: self.point,
            },
        )
    }

    pub fn resume(bytes: &[u8]) -> Result<Self, SnapshotError> {
        let Records {
            identity,
            surface,
            fault,
            point,
        } = snapshot::decode(MODEL, bytes)?;
        let invalid = SnapshotError::InvalidRecord;
        if surface
            .faces
            .iter()
            .any(|face| face.carrier.known().is_none())
        {
            return Err(invalid("missing explicit demo plate"));
        }
        let surface = surface.restore().map_err(SnapshotError::Geometry)?;
        let [start, end] = fault.fractions;
        if !(0.0 < start && start < end && end < 1.0) {
            return Err(invalid("fault interval"));
        }
        for (fraction, endpoint) in fault.fractions.into_iter().zip(fault.ends) {
            if surface
                .minor_arc_point(fault.edge, fraction)
                .is_none_or(|expected| expected.angle(endpoint) > TOLERANCE)
            {
                return Err(invalid("fault endpoint or contour reference"));
            }
        }
        if !matches!(surface.locate(point.direction, 0.0), Ok(Location::Face(_))) {
            return Err(invalid("interior point"));
        }
        let fault_arc = Arc::new(
            fault.edge,
            [Node::Support(fault.edge, 0), Node::Support(fault.edge, 1)],
            fault.ends,
        )
        .ok_or_else(|| invalid("fault arc"))?;
        Ok(Self {
            identity,
            surface,
            fault,
            fault_arc,
            point,
        })
    }

    pub fn identity(&self) -> HistoryIdentity {
        self.identity
    }

    pub fn surface(&self) -> &Subdivision {
        &self.surface
    }

    pub fn fault(&self) -> Fault {
        self.fault
    }

    pub fn point(&self) -> Point {
        self.point
    }

    pub fn read(
        &self,
        date: Date,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<Reading, ReadError> {
        if date != self.surface.date() {
            return Err(ReadError::UnavailableDate);
        }
        let location = self
            .surface
            .locate(direction, uncertainty_m)
            .map_err(ReadError::InvalidQuery)?;
        let mut faces = Vec::new();
        match &location {
            Location::Face(face) => faces.push(*face),
            Location::Edge(edge) => {
                faces.extend(self.surface.incidence(*edge).unwrap().map(|side| side.face));
            }
            Location::Vertex(vertex) => {
                faces.extend(
                    self.surface
                        .fan(*vertex)
                        .unwrap()
                        .iter()
                        .map(|side| side.face),
                );
            }
            Location::Uncertain { candidates, .. } => {
                faces.extend(candidates.iter().filter_map(|feature| match feature {
                    Feature::Face(face) => Some(*face),
                    _ => None,
                }));
            }
        }
        faces.sort_unstable();
        faces.dedup();
        let regions = faces
            .into_iter()
            .map(|face| Region {
                face,
                material: self.surface.face(face).unwrap().material,
                neighbors: self
                    .surface
                    .edge_neighbors(face)
                    .unwrap()
                    .into_iter()
                    .collect(),
            })
            .collect();

        let reach = (uncertainty_m / self.surface.radius_m()).min(PI) + TOLERANCE;
        Ok(Reading {
            identity: self.identity,
            date,
            location,
            regions,
            fault: (self.fault_arc.distance(direction) <= reach).then_some(self.fault.id),
            point: (direction.angle(self.point.direction) <= reach).then_some(self.point.id),
        })
    }
}

/// Exact observations for the free geometry regression fixture.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Probe {
    Inside,
    Outside,
    Point,
    BeforeFault,
    FaultStart,
    FaultMiddle,
    FaultEnd,
    AfterFault,
}

impl Probe {
    pub fn direction(self, world: &DemoWorld) -> Direction {
        let fault = world.fault;
        match self {
            Self::Inside => world.surface.face(REGION).unwrap().witness,
            Self::Outside => degrees([42.0, 8.0]),
            Self::Point => world.point.direction,
            Self::BeforeFault => contour_position(&world.surface, fault.edge, 0.1),
            Self::FaultStart => fault.ends[0],
            Self::FaultMiddle => {
                let [start, end] = fault.fractions;
                contour_position(&world.surface, fault.edge, (start + end) / 2.0)
            }
            Self::FaultEnd => fault.ends[1],
            Self::AfterFault => contour_position(&world.surface, fault.edge, 0.88),
        }
    }
}

fn degrees([lon, lat]: [f64; 2]) -> Direction {
    Direction::from_lon_lat(lon.to_radians(), lat.to_radians()).expect("pinned lon/lat")
}

fn contour_position(surface: &Subdivision, edge: EdgeId, fraction: f64) -> Direction {
    let edge = surface.edge(edge).unwrap();
    let [a, b] = [edge.start, edge.end].map(|id| surface.vertex(id).unwrap().direction);
    let angle = a.angle(b);
    let start_weight = ((1.0 - fraction) * angle).sin() / angle.sin();
    let end_weight = (fraction * angle).sin() / angle.sin();
    Direction::from_xyz((a.0 * start_weight + b.0 * end_weight).0).expect("minor arc")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_unknown_fields_in_free_geometry_features() {
        let bytes = DemoWorld::sample().snapshot().unwrap();
        let baseline: serde_json::Value = snapshot::decode(MODEL, &bytes).unwrap();
        let mut missed = Vec::new();
        for key in ["fault", "point"] {
            let mut edited = baseline.clone();
            edited[key]
                .as_object_mut()
                .unwrap()
                .insert("velocity_m_per_year".into(), 42.into());
            let bytes = snapshot::encode(MODEL, &edited).unwrap();
            if !matches!(DemoWorld::resume(&bytes), Err(SnapshotError::Records(error))
                if error.to_string().contains("unknown field `velocity_m_per_year`"))
            {
                missed.push(key);
            }
        }
        assert!(
            missed.is_empty(),
            "unknown fields accepted or misdiagnosed in {missed:?}"
        );
        assert_eq!(
            DemoWorld::resume(&bytes).unwrap().snapshot().unwrap(),
            bytes
        );
    }
}
