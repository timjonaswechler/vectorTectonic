//! A second subdivision at one geological date. Stock transfer assumes a frozen,
//! recorded uniform density per origin and layer on each original support.

mod topology;

use std::collections::{BTreeMap, BTreeSet};

use crate::MaterialId;
use crate::initial_world::MarkerId;

use super::{
    Date, Direction, EdgeId, EdgeUse, FaceId, GeometryError, Location, PlateMembership, QueryError,
    Subdivision,
};
use topology::Topology;

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum CellId {
    Root(FaceId),
    Child {
        root: FaceId,
        cut: usize,
        side: CutSide,
    },
}

impl CellId {
    pub fn parent_face(self) -> FaceId {
        match self {
            Self::Root(face) | Self::Child { root: face, .. } => face,
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum CutSide {
    Left,
    Right,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CutPoint {
    pub edge: EdgeId,
    /// Fraction of the minor arc in its stored forward direction, strictly between 0 and 1.
    pub fraction: f64,
}

pub type Cut = [CutPoint; 2];

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct EdgeInterval {
    pub edge: EdgeId,
    pub fractions: [f64; 2],
    pub directions: [Direction; 2],
    /// In order, the cell using the arc forward and the cell using it in reverse.
    pub cells: [CellId; 2],
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cell {
    pub id: CellId,
    pub material: MaterialId,
    pub carrier: PlateMembership,
    pub area_m2: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct CalculationLocation {
    pub geology: Location,
    /// Cells touching the certified direction, or possible cells for a position cap.
    pub cells: Vec<CellId>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CalculationMarker {
    pub id: MarkerId,
    pub position: Direction,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Limits {
    pub area_m2: f64,
    pub stock_kg: f64,
    pub share: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct CellStock {
    pub cell: CellId,
    pub origin: MaterialId,
    pub layer: u64,
    pub kg: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Overlap {
    pub source: CellId,
    pub destination: CellId,
    pub area_m2: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Contribution {
    pub source: CellId,
    pub destination: CellStock,
    pub share_of_source: f64,
}

/// Geometrical revision history and transfer evidence in the frozen geological date.
#[derive(Clone, Debug, PartialEq)]
pub struct Change {
    pub date: Date,
    pub calculation_revision: usize,
    pub overlaps: [Overlap; 2],
    pub stock: Vec<Contribution>,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub enum MeshError {
    InvalidLimits,
    UnknownDistribution(CellId),
    UnknownFace(FaceId),
    AlreadySplit(FaceId),
    NotSplit(FaceId),
    UnsupportedSupport(FaceId),
    InvalidCut(FaceId),
    Geometry(GeometryError),
    Area(FaceId),
    Marker(MarkerId),
    Stock(CellId),
    InvalidResolutionEvidence,
    UnsafeMerge(FaceId),
}

/// Absolute reconstruction error, with uncertainty included in the bounds.
/// For merging, the bounds must describe the proposed parent over its entire support.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ErrorInterval {
    pub lower: f64,
    pub upper: f64,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ResolutionDecision {
    Keep,
    Refine,
    Coarsen,
}

#[derive(Clone, Copy)]
struct Split {
    id: usize,
    cut: Cut,
}

pub struct CalculationMesh<'a> {
    base: &'a Subdivision,
    limits: Limits,
    markers: Vec<CalculationMarker>,
    owners: Vec<CellId>,
    root_stock: Vec<CellStock>,
    stock: Vec<CellStock>,
    split_ids: Vec<(FaceId, Cut)>,
    splits: BTreeMap<FaceId, Split>,
    topology: Option<Topology>,
    changes: Vec<Change>,
}

/// A total alone does not determine the stock in either child.
pub enum Distribution {
    Uniform(CellStock),
    TotalOnly(CellStock),
}

impl<'a> CalculationMesh<'a> {
    /// Refuse exact redistribution when a support lacks a density law.
    pub fn from_distributions(
        base: &'a Subdivision,
        limits: Limits,
        markers: Vec<CalculationMarker>,
        stocks: impl IntoIterator<Item = Distribution>,
    ) -> Result<Self, MeshError> {
        let uniform = stocks
            .into_iter()
            .map(|stock| match stock {
                Distribution::Uniform(record) => Ok(record),
                Distribution::TotalOnly(record) => Err(MeshError::UnknownDistribution(record.cell)),
            })
            .collect::<Result<Vec<_>, _>>()?;
        Self::new(base, limits, markers, uniform)
    }

    /// Start with one calculation cell per geological face. The stock input declares
    /// uniform kg per area on these root supports. Omit unrecorded stocks.
    pub fn new(
        base: &'a Subdivision,
        limits: Limits,
        markers: Vec<CalculationMarker>,
        stock: Vec<CellStock>,
    ) -> Result<Self, MeshError> {
        if [limits.area_m2, limits.stock_kg, limits.share]
            .into_iter()
            .any(|value| !value.is_finite() || value <= 0.0)
            || limits.share >= 1.0
        {
            return Err(MeshError::InvalidLimits);
        }
        let mut keys = BTreeSet::new();
        for entry in &stock {
            let CellId::Root(face) = entry.cell else {
                return Err(MeshError::Stock(entry.cell));
            };
            if base.face(face).is_none()
                || !entry.kg.is_finite()
                || entry.kg < 0.0
                || !keys.insert(stock_key(entry))
            {
                return Err(MeshError::Stock(entry.cell));
            }
        }
        let mut marker_keys = BTreeSet::new();
        let mut owners = Vec::with_capacity(markers.len());
        for marker in &markers {
            let Ok(Location::Face(face)) = base.locate(marker.position, 0.0) else {
                return Err(MeshError::Marker(marker.id));
            };
            if base.faces[&face].material != marker.id.portion
                || !marker_keys.insert((marker.id.portion.0, marker.id.ordinal))
            {
                return Err(MeshError::Marker(marker.id));
            }
            owners.push(CellId::Root(face));
        }
        Ok(Self {
            base,
            limits,
            markers,
            owners,
            root_stock: stock.clone(),
            stock,
            split_ids: Vec::new(),
            splits: BTreeMap::new(),
            topology: None,
            changes: Vec::new(),
        })
    }

    pub fn date(&self) -> Date {
        self.base.date()
    }

    pub fn counts(&self) -> (usize, usize, usize) {
        self.topology
            .as_ref()
            .map_or_else(|| self.base.counts(), |topology| topology.surface.counts())
    }

    pub fn cell(&self, id: CellId) -> Option<Cell> {
        let root = self.base.face(id.parent_face())?;
        let area_m2 = match id {
            CellId::Root(face) if !self.splits.contains_key(&face) => {
                topology::area(self.base, face)
            }
            CellId::Root(_) => return None,
            CellId::Child { .. } => self.topology.as_ref()?.areas.get(&id).copied()?,
        };
        Some(Cell {
            id,
            material: root.material,
            carrier: root.carrier,
            area_m2,
        })
    }

    pub fn cells_in(&self, face: FaceId) -> Vec<CellId> {
        match self.splits.get(&face) {
            Some(split) => children(face, split.id).to_vec(),
            None if self.base.face(face).is_some() => vec![CellId::Root(face)],
            None => Vec::new(),
        }
    }

    pub fn intervals(&self, usage: EdgeUse) -> Option<Vec<EdgeInterval>> {
        let edge = self.base.edge(usage.edge)?;
        let mut intervals = match &self.topology {
            Some(topology) => topology.intervals(usage.edge),
            None => vec![EdgeInterval {
                edge: edge.id,
                fractions: [0.0, 1.0],
                directions: [edge.start, edge.end].map(|id| self.base.vertices[&id].direction),
                cells: self
                    .base
                    .incidence(edge.id)?
                    .map(|side| CellId::Root(side.face)),
            }],
        };
        if !usage.forward {
            intervals.reverse();
            for interval in &mut intervals {
                interval.fractions.reverse();
                interval.directions.reverse();
                interval.cells.reverse();
            }
        }
        Some(intervals)
    }

    pub fn locate(
        &self,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<CalculationLocation, QueryError> {
        match &self.topology {
            Some(topology) => topology.locate(direction, uncertainty_m),
            None => {
                let geology = self.base.locate(direction, uncertainty_m)?;
                let cells = topology::touching(self.base, &geology)
                    .into_iter()
                    .map(CellId::Root)
                    .collect();
                Ok(CalculationLocation { geology, cells })
            }
        }
    }

    /// The immutable marker inventory, with a single reduction owner per ID.
    pub fn markers(&self) -> impl Iterator<Item = (CalculationMarker, CellId)> + '_ {
        self.markers
            .iter()
            .copied()
            .zip(self.owners.iter().copied())
    }

    pub fn stock(&self) -> &[CellStock] {
        &self.stock
    }

    pub fn changes(&self) -> &[Change] {
        &self.changes
    }

    pub fn decision(
        &self,
        face: FaceId,
        error: ErrorInterval,
        tolerance: f64,
    ) -> Result<ResolutionDecision, MeshError> {
        if self.base.face(face).is_none() {
            return Err(MeshError::UnknownFace(face));
        }
        if !(error.lower.is_finite()
            && error.upper.is_finite()
            && tolerance.is_finite()
            && 0.0 <= error.lower
            && error.lower <= error.upper
            && tolerance >= 0.0)
        {
            return Err(MeshError::InvalidResolutionEvidence);
        }
        Ok(match self.splits.contains_key(&face) {
            true if error.upper <= tolerance => ResolutionDecision::Coarsen,
            false if error.lower > tolerance => ResolutionDecision::Refine,
            _ => ResolutionDecision::Keep,
        })
    }

    /// Apply a specified cut, including forced cuts in a frozen fixture.
    pub fn split(&mut self, root: FaceId, mut cut: Cut) -> Result<[CellId; 2], MeshError> {
        if self.base.face(root).is_none() {
            return Err(MeshError::UnknownFace(root));
        }
        if self.splits.contains_key(&root) {
            return Err(MeshError::AlreadySplit(root));
        }
        cut.sort_by_key(|point| point.edge);
        let id = self
            .split_ids
            .iter()
            .position(|entry| *entry == (root, cut))
            .unwrap_or(self.split_ids.len());
        let mut splits = self.splits.clone();
        splits.insert(root, Split { id, cut });
        let candidate = Topology::build(self.base, &splits, self.limits)?;
        let owners = self.owners_for(Some(&candidate))?;
        let children = children(root, id);
        let areas = children.map(|child| candidate.areas[&child]);
        let parent_area = topology::area(self.base, root);
        let parent = CellId::Root(root);
        let overlaps = std::array::from_fn(|i| Overlap {
            source: parent,
            destination: children[i],
            area_m2: areas[i],
        });
        let mut contributions = Vec::new();
        for source in self.stock.iter().filter(|entry| entry.cell == parent) {
            let shares = areas.map(|area| area / parent_area);
            let amounts = shares.map(|share| share * source.kg);
            if !within(shares.iter().sum::<f64>(), 1.0, self.limits.share)
                || !within(amounts.iter().sum::<f64>(), source.kg, self.limits.stock_kg)
            {
                return Err(MeshError::Stock(parent));
            }
            contributions.extend((0..2).map(|i| Contribution {
                source: parent,
                destination: CellStock {
                    cell: children[i],
                    kg: amounts[i],
                    ..*source
                },
                share_of_source: shares[i],
            }));
        }
        if id == self.split_ids.len() {
            self.split_ids.push((root, cut));
        }
        self.stock.retain(|entry| entry.cell != parent);
        self.stock
            .extend(contributions.iter().map(|entry| entry.destination));
        self.publish(splits, Some(candidate), owners, overlaps, contributions);
        Ok(children)
    }

    /// Rejoin both siblings only when reconstruction is resolved and each supplied
    /// fine stock observation agrees with its frozen origin and overlap destination.
    pub fn coarsen(
        &mut self,
        root: FaceId,
        error: ErrorInterval,
        tolerance: f64,
        fine_stock: &[CellStock],
    ) -> Result<CellId, MeshError> {
        let split = self.splits.get(&root).ok_or(MeshError::NotSplit(root))?;
        if self.decision(root, error, tolerance)? != ResolutionDecision::Coarsen {
            return Err(MeshError::UnsafeMerge(root));
        }
        let children = children(root, split.id);
        let parent = CellId::Root(root);
        let expected: BTreeMap<_, _> = self
            .stock
            .iter()
            .filter(|entry| children.contains(&entry.cell))
            .map(|entry| (stock_key(entry), entry.kg))
            .collect();
        let mut actual = BTreeMap::new();
        for entry in fine_stock {
            let key = stock_key(entry);
            if entry.kg < 0.0
                || !expected
                    .get(&key)
                    .is_some_and(|&kg| within(entry.kg, kg, self.limits.stock_kg))
                || actual.insert(key, entry.kg).is_some()
            {
                return Err(MeshError::Stock(entry.cell));
            }
        }
        if actual.len() != expected.len() {
            return Err(MeshError::Stock(parent));
        }
        let sources: Vec<_> = self
            .root_stock
            .iter()
            .filter(|entry| entry.cell == parent)
            .copied()
            .collect();
        let mut contributions = Vec::new();
        for stock in &sources {
            let keys = children.map(|cell| stock_key(&CellStock { cell, ..*stock }));
            if !within(
                actual[&keys[0]] + actual[&keys[1]],
                stock.kg,
                self.limits.stock_kg,
            ) {
                return Err(MeshError::Stock(parent));
            }
            contributions.extend(keys.map(|key| Contribution {
                source: key.0,
                destination: CellStock {
                    kg: actual[&key],
                    ..*stock
                },
                share_of_source: 1.0,
            }));
        }
        let areas = children.map(|child| self.topology.as_ref().unwrap().areas[&child]);
        let overlaps = std::array::from_fn(|i| Overlap {
            source: children[i],
            destination: parent,
            area_m2: areas[i],
        });
        let mut splits = self.splits.clone();
        splits.remove(&root);
        let candidate = if splits.is_empty() {
            None
        } else {
            Some(Topology::build(self.base, &splits, self.limits)?)
        };
        let owners = self.owners_for(candidate.as_ref())?;
        self.stock.retain(|entry| !children.contains(&entry.cell));
        self.stock.extend(sources);
        self.publish(splits, candidate, owners, overlaps, contributions);
        Ok(parent)
    }

    fn owners_for(&self, candidate: Option<&Topology>) -> Result<Vec<CellId>, MeshError> {
        self.markers
            .iter()
            .zip(&self.owners)
            .map(|(marker, owner)| {
                let original = owner.parent_face();
                let Some(topology) = candidate else {
                    return Ok(CellId::Root(original));
                };
                let located = topology
                    .locate(marker.position, 0.0)
                    .map_err(|_| MeshError::Marker(marker.id))?;
                if located.geology != Location::Face(original) {
                    return Err(MeshError::Marker(marker.id));
                }
                located
                    .cells
                    .into_iter()
                    .min()
                    .ok_or(MeshError::Marker(marker.id))
            })
            .collect()
    }

    fn publish(
        &mut self,
        splits: BTreeMap<FaceId, Split>,
        topology: Option<Topology>,
        owners: Vec<CellId>,
        overlaps: [Overlap; 2],
        stock: Vec<Contribution>,
    ) {
        self.splits = splits;
        self.topology = topology;
        self.owners = owners;
        self.stock.sort_by_key(stock_key);
        self.changes.push(Change {
            date: self.date(),
            calculation_revision: self.changes.len() + 1,
            overlaps,
            stock,
        });
    }
}

fn children(root: FaceId, cut: usize) -> [CellId; 2] {
    [CutSide::Left, CutSide::Right].map(|side| CellId::Child { root, cut, side })
}

fn stock_key(entry: &CellStock) -> (CellId, u64, u64) {
    (entry.cell, entry.origin.0, entry.layer)
}

fn within(observed: f64, expected: f64, limit: f64) -> bool {
    (observed - expected).abs() <= limit
}
