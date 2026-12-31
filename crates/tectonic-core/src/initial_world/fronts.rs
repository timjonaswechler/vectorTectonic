mod inherited;
#[cfg(test)]
mod tests;
use crate::MaterialId;
use crate::geometry::{
    Date, Direction, EdgeUse, FaceId, Location, PlateId, PlateMembership, Subdivision, TOLERANCE,
};
pub(super) use inherited::inherited;

use serde::{Deserialize, Serialize};

use super::chart::{self, Chart};
use super::{Crust, DATE, E, InvalidStart, P, SeedReport, W};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum ZoneId {
    West,
    East,
    Inherited(u16),
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum SlabId {
    West,
    East,
    Inherited(u16),
}

/// A local lower bank is scoped to its front. Two such references say
/// nothing about whether the same global plate sinks at both fronts.
/// Older profiles record a global plate number instead.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
#[serde(deny_unknown_fields)]
pub enum LowerBank {
    Local {
        zone: ZoneId,
    },
    #[serde(untagged)]
    Global(PlateId),
}

impl LowerBank {
    pub fn membership(self) -> PlateMembership {
        match self {
            Self::Global(id) => PlateMembership::Known(id),
            Self::Local { .. } => super::UNRESOLVED_OCEAN,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Slab {
    pub id: SlabId,
    // Keep the schema-2 key so numeric legacy records round-trip unchanged.
    #[serde(rename = "lower_plate")]
    pub lower_bank: LowerBank,
    pub date: Date,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum UpperSide {
    Left,
    Right,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct FrontSegment {
    pub traversal: EdgeUse,
    /// Closed angular fractions measured in the direction of traversal.
    pub interval: [f64; 2],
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
            interval: [1.0 - self.interval[1], 1.0 - self.interval[0]],
            left: self.right,
            right: self.left,
            upper_side: match self.upper_side {
                UpperSide::Left => UpperSide::Right,
                UpperSide::Right => UpperSide::Left,
            },
            ..self
        }
    }

    pub fn direction(self, geometry: &Subdivision, fraction: f64) -> Option<Direction> {
        if !(0.0..=1.0).contains(&fraction) {
            return None;
        }
        let [start, end] = self.interval;
        self.at_edge_fraction(geometry, start + fraction * (end - start))
    }

    /// Exact directions in Before, Start, Middle, End, After order.
    /// The outside probes use up to 1e−9 radians and at most half the gap to a vertex.
    pub fn probe_directions(self, geometry: &Subdivision) -> Option<[Direction; 5]> {
        const PROBE_OFFSET_RAD: f64 = 1e-9;
        let edge = self.traversal.edge;
        let a = geometry.minor_arc_point(edge, 0.0)?;
        let b = geometry.minor_arc_point(edge, 1.0)?;
        let offset = PROBE_OFFSET_RAD / a.angle(b);
        let [start, end] = self.interval;
        let at = |along| self.at_edge_fraction(geometry, along);
        Some([
            at(start - offset.min(start / 2.0))?,
            at(start)?,
            at((start + end) / 2.0)?,
            at(end)?,
            at(end + offset.min((1.0 - end) / 2.0))?,
        ])
    }

    fn has_distinguishable_extent(self, geometry: &Subdivision, first: bool, last: bool) -> bool {
        // A join must use the exact common vertex. Merely falling inside
        // its angular comparison band could conceal a gap between legs.
        if (!first && self.interval[0] != 0.) || (!last && self.interval[1] != 1.) {
            return false;
        }
        self.probe_directions(geometry).is_some_and(|points| {
            let [_, start, middle, end, _] = points;
            start.angle(middle) > TOLERANCE
                && middle.angle(end) > TOLERANCE
                && points
                    .into_iter()
                    .zip([false, true, true, true, false])
                    .enumerate()
                    .all(|(index, (point, marked))| {
                        if (!first && index <= 1) || (!last && index >= 3) {
                            return matches!(geometry.locate(point, 0.), Ok(Location::Vertex(_)))
                                && self.contains(geometry, point);
                        }
                        geometry.locate(point, 0.0) == Ok(Location::Edge(self.traversal.edge))
                            && self.contains(geometry, point) == marked
                    })
        })
    }

    fn at_edge_fraction(self, geometry: &Subdivision, along: f64) -> Option<Direction> {
        geometry.minor_arc_point(
            self.traversal.edge,
            if self.traversal.forward {
                along
            } else {
                1.0 - along
            },
        )
    }

    pub(super) fn contains(self, geometry: &Subdivision, direction: Direction) -> bool {
        let Some((fraction, bound)) = geometry.minor_arc_fraction(self.traversal.edge, direction)
        else {
            return false;
        };
        let along = if self.traversal.forward {
            fraction
        } else {
            1.0 - fraction
        };
        along >= self.interval[0] - bound && along <= self.interval[1] + bound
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
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Zone {
    pub id: ZoneId,
    pub date: Date,
    pub upper_plate: PlateId,
    // Keep the schema-2 key so numeric legacy records round-trip unchanged.
    #[serde(rename = "lower_plate")]
    pub lower_bank: LowerBank,
    pub segments: Vec<FrontSegment>,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub slab: Option<SlabId>,
}

/// Local evidence at a marked point. This does not assign either whole
/// material portion to a plate.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct FrontContact {
    pub zone: ZoneId,
    pub segment: FrontSegment,
    pub upper_plate: PlateId,
    pub lower_bank: LowerBank,
    pub slab: SlabId,
}

impl Zone {
    /// Outside probes belong to the two physical tips. The middle is
    /// measured halfway along the entire curve, including bends.
    pub fn probe_directions(&self, g: &Subdivision) -> Option<[Direction; 5]> {
        if let [only] = self.segments.as_slice() {
            return only.probe_directions(g);
        }
        let [before, start, ..] = self.segments.first()?.probe_directions(g)?;
        let [.., end, after] = self.segments.last()?.probe_directions(g)?;
        let mut remaining = self
            .segments
            .iter()
            .map(|&s| inherited::length(g, s))
            .sum::<f64>()
            / 2.;
        for &s in &self.segments {
            let length = inherited::length(g, s);
            if remaining <= length {
                return Some([
                    before,
                    start,
                    s.direction(g, remaining / length)?,
                    end,
                    after,
                ]);
            }
            remaining -= length;
        }
        None
    }

    // Resolve a join once, using the incoming leg in traversal order.
    pub(super) fn contact_at(
        &self,
        g: &Subdivision,
        location: &Location,
        p: Direction,
    ) -> Option<FrontContact> {
        self.segments.iter().copied().find_map(|s| {
            let touches = match *location {
                Location::Edge(e) => s.traversal.edge == e,
                Location::Vertex(v) => {
                    let edge = g.edge(s.traversal.edge)?;
                    edge.start == v || edge.end == v
                }
                _ => false,
            };
            (touches && s.contains(g, p)).then(|| self.contact(s))
        })
    }

    pub(super) fn contact(&self, segment: FrontSegment) -> FrontContact {
        FrontContact {
            zone: self.id,
            segment,
            upper_plate: self.upper_plate,
            lower_bank: self.lower_bank,
            slab: self.slab.expect("validated starting slab"),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum AnomalyId {
    West,
    East,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum ThermalReference {
    CommonInitialReference,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Anomaly {
    pub id: AnomalyId,
    pub footprint: FaceId,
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
        footprint: footprint.face_id().unwrap(),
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
        lower_bank: LowerBank::Global(lower_plate),
        segments: (0..3)
            .map(|i| {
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
                    interval: [0.0, 1.0],
                    left,
                    right,
                    upper_side,
                    lower_to_upper: Direction::from_xyz(toward_upper).unwrap(),
                }
            })
            .collect(),
        slab: Some(slab),
    });
    let slabs = layout.map(|(_, id, lower_plate, _, _, _)| Slab {
        id,
        lower_bank: LowerBank::Global(lower_plate),
        date: DATE,
    });
    (zones, slabs)
}

impl super::InitialWorld {
    pub(super) fn validate_fronts(&self) -> Result<(), InvalidStart> {
        let variable = matches!(
            self.profile,
            super::PROFILE | super::HARMONIC_PROFILE | super::Y_PROFILE | super::CORNER_PROFILE
        );
        if variable && (self.zones.is_empty() || self.slabs.len() != self.zones.len()) {
            return Err(InvalidStart::InvalidFrontInventory);
        }
        let mut ids = std::collections::BTreeSet::new();
        let mut occupied = Vec::<FrontSegment>::new();
        for zone in &self.zones {
            let edges = zone
                .segments
                .iter()
                .map(|segment| segment.traversal.edge)
                .collect();
            let attached = self.slabs.iter().any(|slab| {
                Some(slab.id) == zone.slab
                    && slab.lower_bank == zone.lower_bank
                    && slab.date == DATE
            });
            if !attached {
                return Err(InvalidStart::MissingSlab {
                    zone: zone.id,
                    edges,
                });
            }

            if variable {
                let ZoneId::Inherited(index) = zone.id else {
                    return Err(InvalidStart::InvalidFrontInventory);
                };
                if !ids.insert(index)
                    || zone.slab != Some(SlabId::Inherited(index))
                    || zone.date != DATE
                    || zone.lower_bank != (LowerBank::Local { zone: zone.id })
                    || zone.segments.is_empty()
                {
                    return Err(InvalidStart::InvalidFrontInventory);
                }
            }
            let mut last_end = None;
            for (i, &segment) in zone.segments.iter().enumerate() {
                let invalid = || InvalidStart::InvalidFront {
                    zone: zone.id,
                    edge: segment.traversal.edge,
                };
                let edge = self
                    .geometry
                    .edge(segment.traversal.edge)
                    .ok_or_else(invalid)?;
                let [mut left, mut right] = self
                    .geometry
                    .incidence(edge.id)
                    .unwrap()
                    .map(|use_| self.geometry.face(use_.face).unwrap().material);
                let (start, end) = if segment.traversal.forward {
                    (edge.start, edge.end)
                } else {
                    std::mem::swap(&mut left, &mut right);
                    (edge.end, edge.start)
                };
                let upper = self.material_by_id(segment.upper()).ok_or_else(invalid)?;
                let lower = self.material_by_id(segment.lower()).ok_or_else(invalid)?;
                let valid_banks = match zone.lower_bank {
                    LowerBank::Global(_) => {
                        upper.carrier == PlateMembership::Known(zone.upper_plate)
                    }
                    LowerBank::Local { zone: owner } => {
                        owner == zone.id
                            && zone.upper_plate == P
                            && upper.face == super::vector::APRON
                            && lower.face == super::vector::EXTERIOR
                            && upper.carrier == super::UNRESOLVED_OCEAN
                    }
                };
                if (left, right) != (segment.left, segment.right)
                    || (!variable && !segment.traversal.forward)
                    || !(0.0..segment.interval[1]).contains(&segment.interval[0])
                    || segment.interval[1] > 1.0
                    || last_end.is_some_and(|(last, fraction)| {
                        last != start || fraction != 1.0 || segment.interval[0] != 0.0
                    })
                    || (variable
                        && (upper.crust != Crust::Oceanic
                            || !edge.via.is_empty()
                            || segment.upper_side != zone.segments[0].upper_side
                            || (i > 0 && self.geometry.fan(start).unwrap().len() != 2)))
                    || !valid_banks
                    || lower.carrier != zone.lower_bank.membership()
                    || lower.crust != Crust::Oceanic
                {
                    return Err(invalid());
                }
                if !self.is_cube_fixture()
                    && !segment.has_distinguishable_extent(
                        &self.geometry,
                        !variable || i == 0,
                        !variable || i + 1 == zone.segments.len(),
                    )
                {
                    return Err(InvalidStart::ImproperFrontExtent {
                        zone: zone.id,
                        edge: edge.id,
                        interval: segment.interval,
                    });
                }
                if variable {
                    let canonical = if segment.upper_side == UpperSide::Left {
                        segment
                    } else {
                        segment.reversed()
                    };
                    let expected =
                        inherited::leg(&self.geometry, canonical.traversal).ok_or_else(invalid)?;
                    if canonical.lower_to_upper.angle(expected.lower_to_upper) > TOLERANCE {
                        return Err(invalid());
                    }
                    // Keep even the outside probes off every other marked interval.
                    let [before, _, _, _, after] = canonical
                        .probe_directions(&self.geometry)
                        .ok_or_else(invalid)?;
                    for &other in &occupied {
                        if other.traversal.edge != edge.id {
                            continue;
                        }
                        let [a, _, _, _, b] =
                            other.probe_directions(&self.geometry).ok_or_else(invalid)?;
                        // Even a positive gap must separate the closed
                        // comparison bands, or one read could claim both.
                        let (_, band) = self
                            .geometry
                            .minor_arc_fraction(edge.id, before)
                            .ok_or_else(invalid)?;
                        if (canonical.interval[0] <= other.interval[1] + 2. * band
                            && other.interval[0] <= canonical.interval[1] + 2. * band)
                            || [before, after]
                                .iter()
                                .any(|&p| other.contains(&self.geometry, p))
                            || [a, b]
                                .iter()
                                .any(|&p| canonical.contains(&self.geometry, p))
                        {
                            return Err(invalid());
                        }
                    }
                    occupied.push(canonical);
                }
                last_end = Some((end, segment.interval[1]));
            }
        }
        let [west, east] = self.anomalies;
        if west.footprint == east.footprint
            || self.anomalies.iter().any(|anomaly| {
                anomaly.date != DATE
                    || !self
                        .material(anomaly.footprint)
                        .is_some_and(|material| material.crust == Crust::Continental)
                    || !anomaly.excess_k.is_finite()
                    || anomaly.excess_k <= 0.0
            })
        {
            return Err(InvalidStart::InvalidAnomalies);
        }
        Ok(())
    }
}
