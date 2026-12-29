use crate::MaterialId;
use crate::geometry::{Date, Direction, EdgeUse, PlateId, Subdivision};

use super::chart::{self, Chart};
use super::{Crust, DATE, E, FaceKey, InvalidStart, P, SeedReport, W};

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum ZoneId {
    West,
    East,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum SlabId {
    West,
    East,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Slab {
    pub id: SlabId,
    pub lower_plate: PlateId,
    pub date: Date,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum UpperSide {
    Left,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct FrontSegment {
    pub traversal: EdgeUse,
    pub left: MaterialId,
    pub right: MaterialId,
    pub upper_side: UpperSide,
    /// Unit tangent across the arc, from lower to upper.
    pub lower_to_upper: Direction,
}

impl FrontSegment {
    pub fn reversed(self) -> Self {
        Self {
            traversal: self.traversal.twin(),
            left: self.right,
            right: self.left,
            upper_side: match self.upper_side {
                UpperSide::Left => UpperSide::Right,
                UpperSide::Right => UpperSide::Left,
            },
            ..self
        }
    }

    pub fn upper(self) -> MaterialId {
        match self.upper_side {
            UpperSide::Left => self.left,
            UpperSide::Right => self.right,
        }
    }

    pub fn lower(self) -> MaterialId {
        match self.upper_side {
            UpperSide::Left => self.right,
            UpperSide::Right => self.left,
        }
    }
}

/// A pre-existing active subduction front. Its slab is deep inventory.
#[derive(Clone, Debug, PartialEq)]
pub struct Zone {
    pub id: ZoneId,
    pub date: Date,
    pub upper_plate: PlateId,
    pub lower_plate: PlateId,
    pub segments: [FrontSegment; 3],
    pub slab: Option<SlabId>,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum AnomalyId {
    West,
    East,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ThermalReference {
    CommonInitialReference,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Anomaly {
    pub id: AnomalyId,
    pub footprint: FaceKey,
    pub date: Date,
    pub reference: ThermalReference,
    pub excess_k: f64,
}

pub(super) fn anomalies(report: SeedReport) -> [Anomaly; 2] {
    [
        (AnomalyId::West, report.warm_faces[0]),
        (AnomalyId::East, report.warm_faces[1]),
    ]
    .map(|(id, footprint)| Anomaly {
        id,
        footprint,
        date: DATE,
        reference: ThermalReference::CommonInitialReference,
        excess_k: 20.0,
    })
}

pub(super) fn fronts(
    report: SeedReport,
    chart: &Chart,
    geometry: &Subdivision,
) -> ([Zone; 2], [Slab; 2]) {
    let layout = [
        (
            ZoneId::West,
            SlabId::West,
            W,
            -6,
            report.front_start_z[0],
            UpperSide::Right,
        ),
        (
            ZoneId::East,
            SlabId::East,
            E,
            6,
            report.front_start_z[1],
            UpperSide::Left,
        ),
    ];
    let zones = layout.map(|(id, slab, lower_plate, y, start_z, upper_side)| Zone {
        id,
        date: DATE,
        upper_plate: P,
        lower_plate,
        segments: std::array::from_fn(|i| {
            let z = start_z + i as i8;
            let a = [6, y, z];
            let b = [6, y, z + 1];
            let edge = chart.edges[&[a, b]];
            let [left, right] = geometry
                .incidence(edge)
                .unwrap()
                .map(|use_| geometry.face(use_.face).unwrap().material);
            // The arc plane normal points to the left for increasing Z.
            let normal = chart::cross(
                geometry.vertex(chart.points[&a]).unwrap().direction.xyz(),
                geometry.vertex(chart.points[&b]).unwrap().direction.xyz(),
            );
            let toward_upper = match upper_side {
                UpperSide::Left => normal,
                UpperSide::Right => normal.map(|value| -value),
            };
            FrontSegment {
                traversal: EdgeUse {
                    edge,
                    forward: true,
                },
                left,
                right,
                upper_side,
                lower_to_upper: Direction::from_xyz(toward_upper).unwrap(),
            }
        }),
        slab: Some(slab),
    });
    let slabs = layout.map(|(_, id, lower_plate, _, _, _)| Slab {
        id,
        lower_plate,
        date: DATE,
    });
    (zones, slabs)
}

impl super::InitialWorld {
    pub(super) fn validate_fronts(&self) -> Result<(), InvalidStart> {
        for zone in &self.zones {
            let edges = zone.segments.map(|segment| segment.traversal.edge);
            let attached = self.slabs.iter().any(|slab| {
                Some(slab.id) == zone.slab
                    && slab.lower_plate == zone.lower_plate
                    && slab.date == DATE
            });
            if !attached {
                return Err(InvalidStart::MissingSlab {
                    zone: zone.id,
                    edges,
                });
            }

            let mut last_end = None;
            for segment in zone.segments {
                let edge = self.geometry.edge(segment.traversal.edge).unwrap();
                let [left, right] = self
                    .geometry
                    .incidence(edge.id)
                    .unwrap()
                    .map(|use_| self.geometry.face(use_.face).unwrap().material);
                let upper = self
                    .material(crate::geometry::FaceId(segment.upper().0))
                    .unwrap();
                let lower = self
                    .material(crate::geometry::FaceId(segment.lower().0))
                    .unwrap();
                if (left, right) != (segment.left, segment.right)
                    || !segment.traversal.forward
                    || last_end.is_some_and(|last| last != edge.start)
                    || upper.carrier != zone.upper_plate
                    || lower.carrier != zone.lower_plate
                    || lower.crust != Crust::Oceanic
                {
                    return Err(InvalidStart::InvalidFront {
                        zone: zone.id,
                        edge: edge.id,
                    });
                }
                last_end = Some(edge.end);
            }
        }
        let [west, east] = self.anomalies;
        if west.footprint == east.footprint
            || self.anomalies.iter().any(|anomaly| {
                anomaly.date != DATE
                    || anomaly.footprint.crust() != Crust::Continental
                    || anomaly.excess_k <= 0.0
            })
        {
            return Err(InvalidStart::InvalidAnomalies);
        }
        Ok(())
    }
}
