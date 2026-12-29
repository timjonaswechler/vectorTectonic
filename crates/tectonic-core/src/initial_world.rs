//! The bounded model C reference world at t0. See INITIAL_WORLD.md for its chart
//! and assumptions. All IDs are local to a world and stable under chart rotation.
//!
//! The 65,536 inputs give a synthetic family rather than a landscape diversity
//! estimate. For example, seeds 0 and 128 differ only in an inactive location bit.
//! Relief is a continuous piecewise-linear field in the original cube chart.
//! Its diagonals subdivide height support alone. Heights and levels are metres
//! above the reference sphere, temperatures are differences in kelvin, and the
//! slab records record attachment and polarity without a depth or motion model.
//! Positions and heights have separate bounds. The uncertainty parameter of a
//! read applies to geological location. Water and ground values describe its
//! certified sectors at the query direction. The comparison view varies only
//! the water level at t0. All state is in memory.

mod chart;
mod fronts;
mod water;

use water::WaterMap;
pub use water::{
    ContactSectors, EXTERIOR_SOURCE, INITIAL_LEVEL_M, SurfaceWater, WaterConnectivity, WaterError,
    WaterView,
};

pub use fronts::{
    Anomaly, AnomalyId, FrontSegment, Slab, SlabId, ThermalReference, UpperSide, Zone, ZoneId,
};

use std::collections::{BTreeMap, BTreeSet};

use crate::MaterialId;
use crate::geometry::{
    Date, Direction, EdgeId, EdgeUse, FaceId, GeometryError, Location, PlateId, QueryError,
    Subdivision, VertexId,
};

pub const PROFILE: &str = "model-c-reference-v1";
pub const DATE: Date = Date {
    elapsed_years: 0,
    revision: 0,
};
pub const RADIUS_M: f64 = 6_000_000.0;
pub const POSITION_BOUND_M: f64 = 0.0005;
pub const HEIGHT_BOUND_M: f64 = 0.000001;
pub const AREA_BOUND_M2: f64 = 10.0;
pub const P: PlateId = PlateId(0);
pub const W: PlateId = PlateId(1);
pub const E: PlateId = PlateId(2);

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum Side {
    MinusX,
    PlusX,
    MinusY,
    PlusY,
    MinusZ,
    PlusZ,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub struct FaceKey {
    pub side: Side,
    pub i: i8,
    pub j: i8,
}

impl FaceKey {
    pub const fn plus_x(i: i8, j: i8) -> Self {
        Self {
            side: Side::PlusX,
            i,
            j,
        }
    }

    pub fn face_id(self) -> Option<FaceId> {
        if !(-6..6).contains(&self.i) || !(-6..6).contains(&self.j) {
            return None;
        }
        let side = self.side as u64;
        Some(FaceId(
            side * 144 + (self.i + 6) as u64 * 12 + (self.j + 6) as u64,
        ))
    }

    pub fn material_id(self) -> Option<MaterialId> {
        self.face_id().map(|id| MaterialId(id.0))
    }

    fn carrier(self) -> PlateId {
        match self.side {
            Side::MinusY => W,
            Side::PlusY => E,
            _ => P,
        }
    }

    fn crust(self) -> Crust {
        if self.side == Side::PlusX && (-5..=4).contains(&self.i) && (-4..=3).contains(&self.j) {
            Crust::Continental
        } else {
            Crust::Oceanic
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Crust {
    Continental,
    Oceanic,
}

#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum CoreId {
    West,
    East,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum UnknownReason {
    OmittedPrehistory,
    UnspecifiedByProfile,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Knowledge<T> {
    Known(T),
    Assumed(T),
    Unknown(UnknownReason),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Origin {
    InitialInventory,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Material {
    pub id: MaterialId,
    pub face: FaceId,
    pub chart: FaceKey,
    pub carrier: PlateId,
    pub crust: Crust,
    pub core: Option<CoreId>,
    pub potential_weakness: bool,
    pub cover: &'static [MaterialId],
    pub origin: Origin,
    pub predecessor: Option<MaterialId>,
    pub surface_share: f64,
    pub surface_exit: Option<Date>,
    pub formation_year: Knowledge<i64>,
    pub prior_strain: Knowledge<f64>,
    pub strength_pa: Knowledge<f64>,
    pub stored_stress_pa: Knowledge<f64>,
    pub area_m2: f64,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct MarkerId {
    pub portion: MaterialId,
    /// Zero-based index in the reference triangle.
    pub ordinal: u8,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Marker {
    pub id: MarkerId,
    pub carrier: PlateId,
    /// Offsets in the original chart square, in increasing chart coordinates.
    pub offsets: [f64; 2],
    pub direction: Direction,
    pub ground_m: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct MarkerGroup {
    pub face: FaceKey,
    pub markers: [Marker; 3],
    /// In order 0→1, 1→2, 2→0. The ordered triangle is counterclockwise from outside.
    pub distances_m: [f64; 3],
    /// Corresponding groups in increasing column and increasing row.
    pub across: Option<FaceKey>,
    pub along: Option<FaceKey>,
}

/// Decoded choices in original chart coordinates, with west/north first in pairs.
/// Bit assignments are fixed by the model C reference profile.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct SeedReport {
    pub seed: u16,
    pub quarter_turns: u8,
    pub shoulder_y: [i8; 2],
    pub core_extension: [bool; 2],
    pub weak_face: Option<FaceKey>,
    pub front_start_z: [i8; 2],
    pub warm_faces: [FaceKey; 2],
    pub highland_m: i16,
    pub deep_floor_m: i16,
}

impl SeedReport {
    fn decode(seed: u16) -> Self {
        let bit = |index: u8| i8::from(seed & (1_u16 << index) != 0);
        Self {
            seed,
            quarter_turns: (seed & 3) as u8,
            shoulder_y: [-2 + 4 * bit(2), -2 + 4 * bit(3)],
            core_extension: [bit(4) == 1, bit(5) == 1],
            weak_face: (bit(6) == 1).then(|| FaceKey::plus_x(-1 + bit(7), 0)),
            front_start_z: [-2 + bit(8), -2 + bit(9)],
            warm_faces: [
                FaceKey::plus_x(-3 + 2 * bit(10), -1 + bit(11)),
                FaceKey::plus_x(1 + bit(12), -1 + bit(13)),
            ],
            highland_m: 240 + 120 * i16::from(bit(14)),
            deep_floor_m: -3800 - 400 * i16::from(bit(15)),
        }
    }

    pub fn little_endian(self) -> [u8; 2] {
        self.seed.to_le_bytes()
    }
}

#[derive(Debug, PartialEq)]
pub struct CreationError {
    pub profile: &'static str,
    pub date: Date,
    pub seed: i64,
    pub reason: InvalidStart,
}

#[derive(Debug, PartialEq)]
pub enum InvalidStart {
    SeedOutOfRange,
    Geometry(GeometryError),
    CoverageCounts { observed: (usize, usize, usize) },
    SurfaceArea { observed_m2: f64, expected_m2: f64 },
    DisconnectedCarrier(PlateId),
    InvalidInventory(FaceKey),
    MissingInterveningMaterial(FaceKey),
    InvalidCore(CoreId),
    InvalidMarker(MarkerId),
    MissingSlab { zone: ZoneId, edges: [EdgeId; 3] },
    InvalidFront { zone: ZoneId, edge: EdgeId },
    InvalidAnomalies,
    WaterConnectivity { observed: WaterConnectivity },
    InvalidDryMaterial(FaceKey),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct EventId(pub u64);

#[derive(Clone, Debug, PartialEq)]
pub struct Sample {
    pub material: Material,
    /// The directed use bounding this incident sector, where applicable.
    pub edge_use: Option<EdgeUse>,
    pub edge_neighbors: BTreeSet<FaceId>,
    pub vertex_only_neighbors: BTreeSet<FaceId>,
    pub ground_m: f64,
    pub anomaly: Option<Anomaly>,
    pub excess_k: f64,
    pub water: SurfaceWater,
    pub last_event: Option<EventId>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Reading {
    pub date: Date,
    pub direction: Direction,
    pub water_level_m: f64,
    pub location: Location,
    /// One interior, left and right of the stored edge, or a cyclic vertex fan.
    /// An uncertain pick has no certified sectors.
    pub sectors: Vec<Sample>,
    pub fronts: Vec<(ZoneId, FrontSegment)>,
}

impl Reading {
    pub fn oriented_edge(&self, traversal: EdgeUse) -> Option<[&Sample; 2]> {
        if self.location != Location::Edge(traversal.edge) {
            return None;
        }
        let [left, right] = self.sectors.as_slice() else {
            return None;
        };
        Some(if traversal.forward {
            [left, right]
        } else {
            [right, left]
        })
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Followed {
    pub marker: Marker,
    pub reading: Reading,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ReadError {
    UnavailableDate { requested: Date, available: Date },
    Geometry(QueryError),
    UnknownMarker(MarkerId),
}

pub struct InitialWorld {
    report: SeedReport,
    chart: chart::Chart,
    geometry: Subdivision,
    materials: Vec<Material>,
    heights: BTreeMap<chart::Point, f64>,
    markers: BTreeMap<FaceKey, MarkerGroup>,
    zones: [Zone; 2],
    slabs: [Slab; 2],
    anomalies: [Anomaly; 2],
    water: WaterMap,
}

impl InitialWorld {
    /// Build and validate one start. Invalid inputs never select a replacement seed.
    pub fn create(seed: i64) -> Result<Self, CreationError> {
        Self::candidate(seed)?.validated()
    }

    fn candidate(seed: i64) -> Result<Self, CreationError> {
        let fail = |reason| CreationError {
            profile: PROFILE,
            date: DATE,
            seed,
            reason,
        };
        let report = SeedReport::decode(
            u16::try_from(seed).map_err(|_| fail(InvalidStart::SeedOutOfRange))?,
        );
        let chart = chart::Chart::new();
        let geometry = chart
            .mesh(report.quarter_turns)
            .map_err(|error| fail(InvalidStart::Geometry(error)))?;
        let materials = FaceKey::all().map(|key| material(report, key)).collect();
        let heights = chart
            .points
            .keys()
            .map(|&point| (point, height(report, point)))
            .collect();
        let (zones, slabs) = fronts::fronts(report, &chart, &geometry);
        let anomalies = fronts::anomalies(report);
        let water = WaterMap::new(&heights, INITIAL_LEVEL_M);
        let mut world = Self {
            report,
            chart,
            geometry,
            materials,
            heights,
            markers: BTreeMap::new(),
            zones,
            slabs,
            anomalies,
            water,
        };
        world.markers = (-3..=2)
            .flat_map(|i| [-1, 0].map(move |j| FaceKey::plus_x(i, j)))
            .map(|key| (key, world.marker_group(key)))
            .collect();
        Ok(world)
    }

    fn validated(self) -> Result<Self, CreationError> {
        self.validate().map_err(|reason| CreationError {
            profile: PROFILE,
            date: DATE,
            seed: i64::from(self.report.seed),
            reason,
        })?;
        Ok(self)
    }

    pub fn report(&self) -> SeedReport {
        self.report
    }

    pub fn geometry(&self) -> &Subdivision {
        &self.geometry
    }

    pub fn materials(&self) -> &[Material] {
        &self.materials
    }

    pub fn material(&self, face: FaceId) -> Option<&Material> {
        self.materials.get(usize::try_from(face.0).ok()?)
    }

    pub fn vertex_id(&self, chart_point: [i8; 3]) -> Option<VertexId> {
        self.chart.points.get(&chart_point).copied()
    }

    pub fn vertex_height_m(&self, chart_point: [i8; 3]) -> Option<f64> {
        self.heights.get(&chart_point).copied()
    }

    pub fn edge_id(&self, start: [i8; 3], end: [i8; 3]) -> Option<EdgeId> {
        self.chart.edges.get(&chart::edge_key(start, end)).copied()
    }

    pub fn marker_groups(&self) -> &BTreeMap<FaceKey, MarkerGroup> {
        &self.markers
    }

    pub fn fixed_direction(&self) -> Direction {
        self.markers[&FaceKey::plus_x(0, 0)].markers[0].direction
    }

    pub fn tracked_marker(&self) -> MarkerId {
        self.markers[&FaceKey::plus_x(0, 0)].markers[0].id
    }

    pub fn zones(&self) -> &[Zone; 2] {
        &self.zones
    }

    pub fn slabs(&self) -> &[Slab; 2] {
        &self.slabs
    }

    pub fn anomalies(&self) -> &[Anomaly; 2] {
        &self.anomalies
    }

    pub fn events(&self) -> &[EventId] {
        &[]
    }

    pub fn water_connectivity(&self) -> WaterConnectivity {
        self.water.connectivity()
    }

    pub fn compare_water_level(&self, level_m: f64) -> Result<WaterView<'_>, WaterError> {
        WaterView::new(self, level_m)
    }

    pub fn locate(
        &self,
        date: Date,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<Reading, ReadError> {
        self.locate_in(&self.water, date, direction, uncertainty_m)
    }

    fn locate_in(
        &self,
        water: &WaterMap,
        date: Date,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<Reading, ReadError> {
        check_date(date)?;
        let location = self
            .geometry
            .locate(direction, uncertainty_m)
            .map_err(ReadError::Geometry)?;
        let sectors = match location {
            Location::Face(face) => vec![self.sample(face, None, direction, water)],
            Location::Edge(edge) => self
                .geometry
                .incidence(edge)
                .unwrap()
                .map(|side| self.sample(side.face, Some(side.edge_use), direction, water))
                .to_vec(),
            Location::Vertex(vertex) => self
                .geometry
                .fan(vertex)
                .unwrap()
                .iter()
                .map(|sector| self.sample(sector.face, Some(sector.outgoing), direction, water))
                .collect(),
            Location::Uncertain { .. } => Vec::new(),
        };
        let fronts = self
            .zones
            .iter()
            .flat_map(|zone| {
                zone.segments.into_iter().filter_map(|segment| {
                    let touches = match location {
                        Location::Edge(edge) => segment.traversal.edge == edge,
                        Location::Vertex(vertex) => {
                            let edge = self.geometry.edge(segment.traversal.edge).unwrap();
                            edge.start == vertex || edge.end == vertex
                        }
                        _ => false,
                    };
                    touches.then_some((zone.id, segment))
                })
            })
            .collect();
        Ok(Reading {
            fronts,
            date,
            water_level_m: water.level_m,
            direction,
            location,
            sectors,
        })
    }

    pub fn follow(&self, date: Date, id: MarkerId) -> Result<Followed, ReadError> {
        check_date(date)?;
        let marker = self
            .material(FaceId(id.portion.0))
            .and_then(|material| self.markers.get(&material.chart))
            .and_then(|group| group.markers.get(usize::from(id.ordinal)))
            .copied()
            .ok_or(ReadError::UnknownMarker(id))?;
        let reading = self.locate(date, marker.direction, 0.0)?;
        Ok(Followed { marker, reading })
    }

    fn sample(
        &self,
        face: FaceId,
        edge_use: Option<EdgeUse>,
        direction: Direction,
        water: &WaterMap,
    ) -> Sample {
        let material = *self
            .material(face)
            .expect("geometry has a matching inventory");
        let offsets = material.chart.offsets(self.report.quarter_turns, direction);
        let anomaly = self
            .anomalies
            .iter()
            .find(|anomaly| anomaly.footprint == material.chart)
            .copied();
        let ground_m = self.ground(material.chart, offsets);
        Sample {
            water: water.classify(material.chart, offsets, ground_m),
            anomaly,
            excess_k: anomaly.map_or(0.0, |anomaly| anomaly.excess_k),
            material,
            edge_use,
            edge_neighbors: self.geometry.edge_neighbors(face).unwrap(),
            vertex_only_neighbors: self.geometry.vertex_only_neighbors(face).unwrap(),
            ground_m,
            last_event: None,
        }
    }

    fn ground(&self, key: FaceKey, [u, v]: [f64; 2]) -> f64 {
        let [a, b, c, d] = key.corners().map(|point| self.heights[&point]);
        if u >= v {
            a + (b - a) * (u - v) + (c - a) * v
        } else {
            a + (d - a) * (v - u) + (c - a) * u
        }
    }

    fn marker_group(&self, key: FaceKey) -> MarkerGroup {
        let mut offsets = [[0.5, 0.25], [0.75, 0.25], [0.5, 0.75]].into_iter();
        let markers = std::array::from_fn(|i| {
            let offsets = offsets.next().unwrap();
            Marker {
                id: MarkerId {
                    portion: key.material_id().unwrap(),
                    ordinal: i as u8,
                },
                carrier: key.carrier(),
                offsets,
                direction: key.direction(self.report.quarter_turns, offsets),
                ground_m: self.ground(key, offsets),
            }
        });
        MarkerGroup {
            face: key,
            distances_m: std::array::from_fn(|i| {
                chart::distance(markers[i].direction, markers[(i + 1) % 3].direction)
            }),
            markers,
            across: (key.i < 2).then(|| FaceKey::plus_x(key.i + 1, key.j)),
            along: (key.j < 0).then(|| FaceKey::plus_x(key.i, key.j + 1)),
        }
    }

    fn validate(&self) -> Result<(), InvalidStart> {
        let counts = self.geometry.counts();
        if counts != (866, 1728, 864) {
            return Err(InvalidStart::CoverageCounts { observed: counts });
        }
        for key in FaceKey::all() {
            let id = key.face_id().unwrap();
            let face = self.geometry.face(id).unwrap();
            let valid = self.material(id).is_some_and(|material| {
                material.chart == key
                    && material.id == face.material
                    && material.face == face.id
                    && material.carrier == face.carrier
                    && material.area_m2.is_finite()
                    && material.area_m2 > 0.0
                    && key.corners().iter().all(|point| {
                        self.heights
                            .get(point)
                            .is_some_and(|height| height.is_finite())
                    })
            });
            if !valid {
                return Err(InvalidStart::InvalidInventory(key));
            }
        }
        let observed_m2: f64 = self.materials.iter().map(|material| material.area_m2).sum();
        let expected_m2 = 4.0 * std::f64::consts::PI * RADIUS_M.powi(2);
        if (observed_m2 - expected_m2).abs() > AREA_BOUND_M2 {
            return Err(InvalidStart::SurfaceArea {
                observed_m2,
                expected_m2,
            });
        }
        for carrier in [P, W, E] {
            if !self.connected_faces(|material| material.carrier == carrier) {
                return Err(InvalidStart::DisconnectedCarrier(carrier));
            }
        }
        for core in [CoreId::West, CoreId::East] {
            let belongs = |material: &Material| material.core == Some(core);
            if !self.connected_faces(belongs)
                || self
                    .materials
                    .iter()
                    .filter(|material| belongs(material))
                    .any(|material| material.crust != Crust::Continental || material.carrier != P)
            {
                return Err(InvalidStart::InvalidCore(core));
            }
        }
        for i in -2..2 {
            for j in -1..=0 {
                let key = FaceKey::plus_x(i, j);
                let material = self.material(key.face_id().unwrap()).unwrap();
                if material.core.is_some()
                    || material.carrier != P
                    || material.crust != Crust::Continental
                {
                    return Err(InvalidStart::MissingInterveningMaterial(key));
                }
            }
        }
        self.validate_fronts()?;
        self.validate_water()?;
        for group in self.markers.values() {
            let [a, b, c] = group.markers.map(|marker| marker.direction.xyz());
            if chart::dot(a, chart::cross(b, c)) <= 0.0 {
                return Err(InvalidStart::InvalidMarker(group.markers[0].id));
            }
            for marker in group.markers {
                let face = group.face.face_id().unwrap();
                if self.geometry.locate(marker.direction, 0.0) != Ok(Location::Face(face))
                    || self.geometry.face(face).unwrap().carrier != marker.carrier
                {
                    return Err(InvalidStart::InvalidMarker(marker.id));
                }
            }
        }
        Ok(())
    }

    fn validate_water(&self) -> Result<(), InvalidStart> {
        let observed = self.water.connectivity();
        if observed
            != (WaterConnectivity {
                dry_components: 1,
                exterior_sea: true,
                isolated_low_components: 0,
            })
        {
            return Err(InvalidStart::WaterConnectivity { observed });
        }
        for material in &self.materials {
            let needs_dry_ground = material.core.is_some();
            let admits_dry_ground = material.carrier == P && material.crust == Crust::Continental;
            let has_dry_ground = self.water.has_dry_ground(material.chart);
            if (needs_dry_ground && !has_dry_ground) || (has_dry_ground && !admits_dry_ground) {
                return Err(InvalidStart::InvalidDryMaterial(material.chart));
            }
        }
        Ok(())
    }

    fn connected_faces(&self, belongs: impl Fn(&Material) -> bool) -> bool {
        let mut remaining: BTreeSet<_> = self
            .materials
            .iter()
            .filter(|material| belongs(material))
            .map(|material| material.face)
            .collect();
        let Some(first) = remaining.pop_first() else {
            return false;
        };
        let mut pending = vec![first];
        while let Some(face) = pending.pop() {
            for neighbor in self.geometry.edge_neighbors(face).unwrap() {
                if remaining.remove(&neighbor) {
                    pending.push(neighbor);
                }
            }
        }
        remaining.is_empty()
    }
}

fn check_date(date: Date) -> Result<(), ReadError> {
    if date != DATE {
        return Err(ReadError::UnavailableDate {
            requested: date,
            available: DATE,
        });
    }
    Ok(())
}

fn material(report: SeedReport, key: FaceKey) -> Material {
    let core = if key.side == Side::PlusX {
        match key.i {
            -3 if (-1..=i8::from(report.core_extension[0])).contains(&key.j) => Some(CoreId::West),
            2 if (-1..=i8::from(report.core_extension[1])).contains(&key.j) => Some(CoreId::East),
            _ => None,
        }
    } else {
        None
    };
    Material {
        id: key.material_id().unwrap(),
        face: key.face_id().unwrap(),
        chart: key,
        carrier: key.carrier(),
        crust: key.crust(),
        core,
        potential_weakness: report.weak_face == Some(key),
        cover: &[],
        origin: Origin::InitialInventory,
        predecessor: None,
        surface_share: 1.0,
        surface_exit: None,
        formation_year: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
        prior_strain: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
        strength_pa: Knowledge::Unknown(UnknownReason::UnspecifiedByProfile),
        stored_stress_pa: Knowledge::Assumed(0.0),
        area_m2: chart::area(key),
    }
}

fn height(report: SeedReport, [x, y, z]: chart::Point) -> f64 {
    if x == 6 {
        let highland = (-3..=3).contains(&y) && (-2..=2).contains(&z);
        let north = z == 3 && y == report.shoulder_y[0];
        let south = z == -3 && y == report.shoulder_y[1];
        if highland || north || south {
            return f64::from(report.highland_m);
        }
        if (-5..=5).contains(&y) && (-4..=4).contains(&z) {
            return -120.0;
        }
    }
    f64::from(report.deep_floor_m)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn e_withholds_the_generated_world_if_the_west_slab_link_is_removed() {
        let edges = InitialWorld::create(0).unwrap().zones()[0]
            .segments
            .map(|segment| segment.traversal.edge);
        let mut candidate = InitialWorld::candidate(0).unwrap();
        candidate.zones[0].slab = None;
        assert_eq!(
            candidate.validated().err(),
            Some(CreationError {
                profile: PROFILE,
                date: DATE,
                seed: 0,
                reason: InvalidStart::MissingSlab {
                    zone: ZoneId::West,
                    edges
                },
            }),
        );
    }
}
