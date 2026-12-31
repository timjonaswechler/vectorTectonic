//! The seeded model C starting world at t0. Geological contours own their
//! spherical topology. Relief, calculation cells and display triangles can use
//! separate supports. INITIAL_WORLD.md also describes the projected-cube fixture.

use serde::{Deserialize, Serialize};

mod calculation;
mod chart;
mod continent;
mod fronts;
mod persistence;
mod relief;
mod weakness;
pub use weakness::{Composition, Inheritance, MaterialProperties, Weakness};
mod thermal;
pub use thermal::ThermalField;
mod vector;
mod water;

pub use calculation::{CalculatedFollowed, CalculatedReading, CalculatedWorld};

use water::WaterMap;
pub use water::{
    ContactSectors, EXTERIOR_SOURCE, INITIAL_LEVEL_M, SurfaceWater, WaterConnectivity, WaterError,
    WaterView,
};

pub use fronts::{
    Anomaly, AnomalyId, FrontContact, FrontSegment, LowerBank, Slab, SlabId, ThermalReference,
    UpperSide, Zone, ZoneId,
};

use std::collections::{BTreeMap, BTreeSet};

use crate::geometry::{
    Date, Direction, EdgeId, EdgeUse, FaceId, GeometryError, Location, PlateGap, PlateId,
    PlateMembership, QueryError, Subdivision, VertexId,
};
use crate::{HistoryId, HistoryIdentity, MaterialId};

pub const PROFILE: &str = "model-c-vector-v9";
const MATERIAL_HISTORY_BASE: u64 = 9 << u16::BITS;
const THERMAL_PROFILE: &str = "model-c-vector-v8";
const THERMAL_HISTORY_BASE: u64 = 8 << u16::BITS;
const FRONT_PROFILE: &str = "model-c-vector-v7";
const HARMONIC_PROFILE: &str = "model-c-vector-v6";
const Y_PROFILE: &str = "model-c-vector-v5";
const CORNER_PROFILE: &str = "model-c-vector-v4";
const INHERITED_PROFILE: &str = "model-c-vector-v3";
const CORNER_HISTORY_BASE: u64 = 4 << u16::BITS;
const Y_HISTORY_BASE: u64 = 5 << u16::BITS;
const HARMONIC_HISTORY_BASE: u64 = 6 << u16::BITS;
const FRONT_HISTORY_BASE: u64 = 7 << u16::BITS;
const CONTINENT_PROFILE: &str = "model-c-vector-v2";
const LEGACY_PROFILE: &str = "model-c-vector-v1";
pub const CUBE_PROFILE: &str = "model-c-reference-v1";
// The first 65,536 histories belong to the first vector profile.
const INHERITED_HISTORY_BASE: u64 = 3 << u16::BITS;
const CONTINENT_HISTORY_BASE: u64 = 2 << u16::BITS;
const CUBE_HISTORY_BASE: u64 = 1 << u16::BITS;
pub const DATE: Date = Date {
    elapsed_years: 0,
    revision: 0,
};
pub const RADIUS_M: f64 = 6_000_000.0;
pub const POSITION_BOUND_M: f64 = 0.0005;
pub const HEIGHT_BOUND_M: f64 = 0.000001;
pub const AREA_BOUND_M2: f64 = 10.0;
const UNRESOLVED_OCEAN: PlateMembership =
    PlateMembership::Unresolved(PlateGap::InheritedOceanBoundariesUnrecorded);
pub const P: PlateId = PlateId(0);
pub const W: PlateId = PlateId(1);
pub const E: PlateId = PlateId(2);

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum Side {
    MinusX,
    PlusX,
    MinusY,
    PlusY,
    MinusZ,
    PlusZ,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
#[serde(deny_unknown_fields)]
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

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum Crust {
    Continental,
    Oceanic,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd)]
pub enum CoreId {
    West,
    East,
    Additional(u8),
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum UnknownReason {
    OmittedPrehistory,
    UnspecifiedByProfile,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub enum Knowledge<T> {
    Known(T),
    Assumed(T),
    Unknown(UnknownReason),
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub enum Origin {
    InitialInventory,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Material {
    pub id: MaterialId,
    pub face: FaceId,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub chart: Option<FaceKey>,
    pub carrier: PlateMembership,
    pub crust: Crust,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub core: Option<CoreId>,
    pub potential_weakness: bool,
    #[serde(deserialize_with = "empty_s0_cover")]
    pub cover: &'static [MaterialId],
    pub origin: Origin,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub predecessor: Option<MaterialId>,
    pub surface_share: f64,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub surface_exit: Option<Date>,
    pub formation_year: Knowledge<i64>,
    pub prior_strain: Knowledge<f64>,
    pub strength_pa: Knowledge<f64>,
    pub stored_stress_pa: Knowledge<f64>,
    pub area_m2: f64,
}

// S0 has no cover layers. Preserve the explicit field in the snapshot.
fn empty_s0_cover<'de, D: serde::Deserializer<'de>>(
    input: D,
) -> Result<&'static [MaterialId], D::Error> {
    <[MaterialId; 0]>::deserialize(input)?;
    Ok(&[])
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct MarkerId {
    pub portion: MaterialId,
    /// Zero-based index in the reference triangle.
    pub ordinal: u8,
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Marker {
    pub id: MarkerId,
    pub carrier: PlateId,
    /// Coefficients in the original local reference support.
    pub offsets: [f64; 2],
    pub direction: Direction,
    pub ground_m: f64,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct MarkerGroup {
    pub face: FaceId,
    pub markers: [Marker; 3],
    /// In order 0→1, 1→2, 2→0. The ordered triangle is counterclockwise from outside.
    pub distances_m: [f64; 3],
    /// Corresponding groups in the local cross-region and along-region directions.
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub across: Option<FaceId>,
    #[serde(deserialize_with = "crate::snapshot::present_option")]
    pub along: Option<FaceId>,
}

/// Seed and inherited starting parameters. Chart coordinates here are specific
/// to the projected-cube fixture. The vector profile has its own stored geometry.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct SeedReport {
    pub seed: u16,
    pub quarter_turns: u8,
    pub shoulder_y: [i8; 2],
    pub core_extension: [bool; 2],
    #[serde(deserialize_with = "crate::snapshot::present_option")]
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
    ContinentalOutline,
    Geometry(GeometryError),
    CoverageCounts {
        observed: (usize, usize, usize),
    },
    SurfaceArea {
        observed_m2: f64,
        expected_m2: f64,
    },
    DisconnectedCarrier(PlateId),
    InvalidInventory(FaceId),
    FutureFormation {
        material: MaterialId,
        formation_year: i64,
    },
    MissingInterveningMaterial(FaceId),
    InvalidCore(CoreId),
    InvalidMarker(MarkerId),
    MissingSlab {
        zone: ZoneId,
        edges: Vec<EdgeId>,
    },
    InvalidFront {
        zone: ZoneId,
        edge: EdgeId,
    },
    ImproperFrontExtent {
        zone: ZoneId,
        edge: EdgeId,
        interval: [f64; 2],
    },
    InvalidFrontInventory,
    InvalidAnomalies,
    WaterConnectivity {
        observed: WaterConnectivity,
    },
    InvalidDryMaterial(FaceId),
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, Eq, PartialEq)]
pub struct EventId(pub u64);

#[derive(Clone, Debug, PartialEq)]
pub struct Sample {
    pub weakness: Weakness,
    pub material: Material,
    /// The directed use bounding this incident sector, where applicable.
    pub edge_use: Option<EdgeUse>,
    pub edge_neighbors: BTreeSet<FaceId>,
    pub vertex_only_neighbors: BTreeSet<FaceId>,
    pub ground_m: f64,
    pub anomaly: Option<Anomaly>,
    /// Only legacy profiles assign kelvin excess by material sector.
    pub excess_k: Option<f64>,
    pub water: SurfaceWater,
    pub last_event: Option<EventId>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Reading {
    pub identity: HistoryIdentity,
    pub date: Date,
    pub direction: Direction,
    pub water_level_m: f64,
    pub location: Location,
    /// One interior, left and right of the stored edge, or a cyclic vertex fan.
    /// An uncertain pick has no certified sectors.
    pub sectors: Vec<Sample>,
    /// Dimensionless, shared across every incident sector, even for an uncertain pick.
    pub relative_heat: Option<f64>,
    pub fronts: Vec<FrontContact>,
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

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct GroundVertex {
    /// Original support ray before normalization. Interpolate here before
    /// projecting onto the sphere, for both relief sampling and drawing.
    pub ray: [f64; 3],
    pub height_m: f64,
}

enum Terrain {
    Cube {
        chart: chart::Chart,
        heights: BTreeMap<chart::Point, f64>,
    },
    Vector(vector::VectorTerrain),
}

pub struct InitialWorld {
    profile: &'static str,
    identity: HistoryIdentity,
    report: SeedReport,
    terrain: Terrain,
    geometry: Subdivision,
    materials: Vec<Material>,
    markers: BTreeMap<FaceId, MarkerGroup>,
    observation_face: FaceId,
    zones: Vec<Zone>,
    slabs: Vec<Slab>,
    anomalies: Vec<Anomaly>,
    properties: Option<Vec<MaterialProperties>>,
    thermal: Option<ThermalField>,
    water: WaterMap,
}

impl InitialWorld {
    /// Build and validate one start. Invalid inputs never select a replacement seed.
    pub fn create(seed: i64) -> Result<Self, CreationError> {
        let report = Self::decode(seed, PROFILE)?;
        vector::generate(report)
            .map_err(|reason| CreationError {
                profile: PROFILE,
                date: DATE,
                seed,
                reason,
            })?
            .validated()
    }

    /// The original projected-cube family with its hand-worked observations.
    pub fn cube_fixture(seed: i64) -> Result<Self, CreationError> {
        Self::cube_candidate(seed)?.validated()
    }

    fn decode(seed: i64, profile: &'static str) -> Result<SeedReport, CreationError> {
        u16::try_from(seed)
            .map(SeedReport::decode)
            .map_err(|_| CreationError {
                profile,
                date: DATE,
                seed,
                reason: InvalidStart::SeedOutOfRange,
            })
    }

    fn cube_candidate(seed: i64) -> Result<Self, CreationError> {
        let report = Self::decode(seed, CUBE_PROFILE)?;
        let chart = chart::Chart::new();
        let geometry = chart
            .mesh(report.quarter_turns)
            .map_err(|error| CreationError {
                profile: CUBE_PROFILE,
                date: DATE,
                seed,
                reason: InvalidStart::Geometry(error),
            })?;
        let materials = FaceKey::all()
            .map(|key| material(report, key, &geometry))
            .collect();
        let heights = chart
            .points
            .keys()
            .map(|&point| (point, height(report, point)))
            .collect();
        let (zones, slabs) = fronts::fronts(report, &chart, &geometry);
        let anomalies = fronts::anomalies(report);
        let water = WaterMap::new(&heights, INITIAL_LEVEL_M);
        let mut world = Self {
            profile: CUBE_PROFILE,
            identity: HistoryIdentity::root(HistoryId(CUBE_HISTORY_BASE + u64::from(report.seed))),
            report,
            geometry,
            materials,
            zones: zones.into(),
            slabs: slabs.into(),
            anomalies: anomalies.into(),
            properties: None,
            thermal: None,
            water,
            terrain: Terrain::Cube { chart, heights },
            markers: BTreeMap::new(),
            observation_face: FaceKey::plus_x(0, 0).face_id().unwrap(),
        };
        world.markers = (-3..=2)
            .flat_map(|i| [-1, 0].map(move |j| FaceKey::plus_x(i, j)))
            .map(|key| {
                let group = world.cube_marker_group(key);
                (group.face, group)
            })
            .collect();
        Ok(world)
    }

    pub fn is_cube_fixture(&self) -> bool {
        matches!(self.terrain, Terrain::Cube { .. })
    }

    pub fn profile(&self) -> &'static str {
        self.profile
    }

    fn validated(self) -> Result<Self, CreationError> {
        self.validate().map_err(|reason| CreationError {
            profile: self.profile(),
            date: DATE,
            seed: i64::from(self.report.seed),
            reason,
        })?;
        Ok(self)
    }

    pub fn identity(&self) -> HistoryIdentity {
        self.identity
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
        let index = self
            .materials
            .binary_search_by_key(&face, |material| material.face)
            .ok()?;
        self.materials.get(index)
    }

    pub fn material_by_id(&self, id: MaterialId) -> Option<&Material> {
        self.materials.iter().find(|material| material.id == id)
    }

    pub fn vertex_id(&self, chart_point: [i8; 3]) -> Option<VertexId> {
        let Terrain::Cube { chart, .. } = &self.terrain else {
            return None;
        };
        chart.points.get(&chart_point).copied()
    }

    pub fn vertex_height_m(&self, chart_point: [i8; 3]) -> Option<f64> {
        let Terrain::Cube { heights, .. } = &self.terrain else {
            return None;
        };
        heights.get(&chart_point).copied()
    }

    pub fn edge_id(&self, start: [i8; 3], end: [i8; 3]) -> Option<EdgeId> {
        let Terrain::Cube { chart, .. } = &self.terrain else {
            return None;
        };
        chart.edges.get(&chart::edge_key(start, end)).copied()
    }

    pub fn ground_triangles(&self, face: FaceId) -> impl Iterator<Item = [GroundVertex; 3]> + '_ {
        let (cube, vector) = match &self.terrain {
            Terrain::Cube { heights, .. } => {
                let cube = self
                    .material(face)
                    .and_then(|material| material.chart)
                    .map(|key| {
                        let [a, b, c, d] = key.corners().map(|point| GroundVertex {
                            ray: chart::rotate(self.report.quarter_turns, point.map(f64::from)),
                            height_m: heights[&point],
                        });
                        [[a, b, c], [a, c, d]]
                    });
                (cube, None)
            }
            Terrain::Vector(terrain) => (None, self.material(face).map(|_| terrain.relief(face))),
        };
        cube.into_iter()
            .flatten()
            .chain(vector.into_iter().flatten())
    }

    fn water_map(&self, level_m: f64) -> WaterMap {
        match &self.terrain {
            Terrain::Cube { heights, .. } => WaterMap::new(heights, level_m),
            Terrain::Vector(terrain) => terrain.water_map(level_m),
        }
    }

    pub fn marker_groups(&self) -> &BTreeMap<FaceId, MarkerGroup> {
        &self.markers
    }

    pub fn fixed_direction(&self) -> Direction {
        self.markers[&self.observation_face].markers[0].direction
    }

    pub fn tracked_marker(&self) -> MarkerId {
        self.markers[&self.observation_face].markers[0].id
    }

    pub fn zones(&self) -> &[Zone] {
        &self.zones
    }

    pub fn slabs(&self) -> &[Slab] {
        &self.slabs
    }

    pub fn thermal_field(&self) -> Option<&ThermalField> {
        self.thermal.as_ref()
    }

    /// Legacy kelvin footprints. Empty for continuous fields.
    pub fn anomalies(&self) -> &[Anomaly] {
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
        Ok(self.reading_at(water, date, direction, location))
    }

    fn reading_at(
        &self,
        water: &WaterMap,
        date: Date,
        direction: Direction,
        location: Location,
    ) -> Reading {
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
            .filter_map(|zone| zone.contact_at(&self.geometry, &location, direction))
            .collect();
        Reading {
            identity: self.identity,
            relative_heat: self.thermal.as_ref().map(|field| field.sample(direction)),
            fronts,
            date,
            water_level_m: water.level_m,
            direction,
            location,
            sectors,
        }
    }

    pub fn follow(&self, date: Date, id: MarkerId) -> Result<Followed, ReadError> {
        check_date(date)?;
        let marker = self.marker(id)?;
        let reading = self.locate(date, marker.direction, 0.0)?;
        Ok(Followed { marker, reading })
    }

    fn marker(&self, id: MarkerId) -> Result<Marker, ReadError> {
        self.material_by_id(id.portion)
            .and_then(|material| self.markers.get(&material.face))
            .and_then(|group| group.markers.get(usize::from(id.ordinal)))
            .copied()
            .ok_or(ReadError::UnknownMarker(id))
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
        let anomaly = self
            .anomalies
            .iter()
            .find(|anomaly| anomaly.footprint == face)
            .copied();
        let (ground_m, surface_water) = match &self.terrain {
            Terrain::Cube { heights, .. } => {
                let key = material.chart.unwrap();
                let offsets = key.offsets(self.report.quarter_turns, direction);
                let ground = cube_ground(heights, key, offsets);
                (ground, water.classify(key, offsets, ground))
            }
            Terrain::Vector(terrain) => {
                let mut incident = terrain.incident_triangles(face, direction).peekable();
                let &(_, ground) = incident.peek().expect("geological face has relief support");
                (
                    ground,
                    water.classify_triangles(incident.map(|(i, _)| i), ground),
                )
            }
        };
        Sample {
            weakness: self.weakness(material.id, direction),
            water: surface_water,
            anomaly,
            excess_k: self
                .thermal
                .is_none()
                .then(|| anomaly.map_or(0.0, |a| a.excess_k)),
            material,
            edge_use,
            edge_neighbors: self.geometry.edge_neighbors(face).unwrap(),
            vertex_only_neighbors: self.geometry.vertex_only_neighbors(face).unwrap(),
            ground_m,
            last_event: None,
        }
    }

    fn cube_marker_group(&self, key: FaceKey) -> MarkerGroup {
        let Terrain::Cube { heights, .. } = &self.terrain else {
            unreachable!("cube marker groups belong to cube terrain");
        };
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
                ground_m: cube_ground(heights, key, offsets),
            }
        });
        MarkerGroup {
            face: key.face_id().unwrap(),
            distances_m: std::array::from_fn(|i| {
                chart::distance(markers[i].direction, markers[(i + 1) % 3].direction)
            }),
            markers,
            across: (key.i < 2).then(|| FaceKey::plus_x(key.i + 1, key.j).face_id().unwrap()),
            along: (key.j < 0).then(|| FaceKey::plus_x(key.i, key.j + 1).face_id().unwrap()),
        }
    }

    fn validate(&self) -> Result<(), InvalidStart> {
        let counts = self.geometry.counts();
        if self.is_cube_fixture() && counts != (866, 1728, 864) {
            return Err(InvalidStart::CoverageCounts { observed: counts });
        }
        let mut ids = BTreeSet::new();
        let elapsed_years = self.geometry.date().elapsed_years;
        for material in &self.materials {
            if let Knowledge::Known(formation_year) | Knowledge::Assumed(formation_year) =
                material.formation_year
                && u64::try_from(formation_year).is_ok_and(|year| year > elapsed_years)
            {
                return Err(InvalidStart::FutureFormation {
                    material: material.id,
                    formation_year,
                });
            }
            let valid_carrier = match (self.profile, material.crust) {
                (
                    PROFILE | THERMAL_PROFILE | FRONT_PROFILE | HARMONIC_PROFILE | Y_PROFILE
                    | CORNER_PROFILE | INHERITED_PROFILE,
                    Crust::Continental,
                ) => material.carrier == PlateMembership::Known(P),
                (
                    PROFILE | THERMAL_PROFILE | FRONT_PROFILE | HARMONIC_PROFILE | Y_PROFILE
                    | CORNER_PROFILE | INHERITED_PROFILE,
                    Crust::Oceanic,
                ) => material.carrier == UNRESOLVED_OCEAN,
                _ => matches!(material.carrier, PlateMembership::Known(P | W | E)),
            };
            let valid = valid_carrier
                && self.geometry.face(material.face).is_some_and(|face| {
                    material.id == face.material && material.carrier == face.carrier
                })
                && ids.insert(material.id.0)
                && material.area_m2.is_finite()
                && material.area_m2 > 0.0
                && self
                    .ground_triangles(material.face)
                    .flatten()
                    .all(|point| point.height_m.is_finite());
            if !valid {
                return Err(InvalidStart::InvalidInventory(material.face));
            }
        }
        if ids.len() != counts.2 {
            return Err(InvalidStart::CoverageCounts { observed: counts });
        }
        let observed_m2: f64 = self.materials.iter().map(|material| material.area_m2).sum();
        let expected_m2 = 4.0 * std::f64::consts::PI * RADIUS_M.powi(2);
        if (observed_m2 - expected_m2).abs() > AREA_BOUND_M2 {
            return Err(InvalidStart::SurfaceArea {
                observed_m2,
                expected_m2,
            });
        }
        let required: &[PlateId] = if matches!(
            self.profile,
            PROFILE
                | THERMAL_PROFILE
                | FRONT_PROFILE
                | HARMONIC_PROFILE
                | Y_PROFILE
                | CORNER_PROFILE
                | INHERITED_PROFILE
        ) {
            &[P]
        } else {
            &[P, W, E]
        };
        for &carrier in required {
            if !self.connected_faces(|material| material.carrier == PlateMembership::Known(carrier))
            {
                return Err(InvalidStart::DisconnectedCarrier(carrier));
            }
        }
        let mut cores = BTreeSet::from([CoreId::West, CoreId::East]);
        cores.extend(self.materials.iter().filter_map(|m| m.core));
        for core in cores {
            let belongs = |material: &Material| material.core == Some(core);
            if matches!(
                self.profile,
                PROFILE
                    | THERMAL_PROFILE
                    | FRONT_PROFILE
                    | HARMONIC_PROFILE
                    | Y_PROFILE
                    | CORNER_PROFILE
                    | INHERITED_PROFILE
                    | CONTINENT_PROFILE
            ) {
                let mut pieces = self.materials.iter().filter(|m| belongs(m));
                let Some(piece) = pieces.next() else {
                    return Err(InvalidStart::InvalidCore(core));
                };
                if pieces.next().is_some()
                    || self.geometry.edge_neighbors(piece.face).unwrap()
                        != BTreeSet::from([self.observation_face])
                {
                    return Err(InvalidStart::InvalidCore(core));
                }
            }
            if !self.connected_faces(belongs)
                || self
                    .materials
                    .iter()
                    .filter(|material| belongs(material))
                    .any(|material| {
                        material.crust != Crust::Continental
                            || material.carrier != PlateMembership::Known(P)
                    })
            {
                return Err(InvalidStart::InvalidCore(core));
            }
        }
        let is_intervening = |material: &Material| {
            material.core.is_none()
                && material.carrier == PlateMembership::Known(P)
                && material.crust == Crust::Continental
        };
        if self.is_cube_fixture() {
            for i in -2..2 {
                for j in -1..=0 {
                    let face = FaceKey::plus_x(i, j).face_id().unwrap();
                    if !self.material(face).is_some_and(is_intervening) {
                        return Err(InvalidStart::MissingInterveningMaterial(face));
                    }
                }
            }
        } else {
            let face = self.observation_face;
            let neighbors = self.geometry.edge_neighbors(face).unwrap();
            let connects_both = [CoreId::West, CoreId::East].into_iter().all(|core| {
                neighbors
                    .iter()
                    .any(|&neighbor| self.material(neighbor).unwrap().core == Some(core))
            });
            if !self.material(face).is_some_and(is_intervening) || !connects_both {
                return Err(InvalidStart::MissingInterveningMaterial(face));
            }
        }
        self.validate_fronts()?;
        self.validate_heat()?;
        self.validate_water()?;
        for group in self.markers.values() {
            let [a, b, c] = group.markers.map(|marker| marker.direction.xyz());
            if chart::dot(a, chart::cross(b, c)) <= 0.0 {
                return Err(InvalidStart::InvalidMarker(group.markers[0].id));
            }
            for marker in group.markers {
                let face = group.face;
                if self.geometry.locate(marker.direction, 0.0) != Ok(Location::Face(face))
                    || self.geometry.face(face).unwrap().carrier
                        != PlateMembership::Known(marker.carrier)
                    || self.geometry.face(face).unwrap().material != marker.id.portion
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
            let admits_dry_ground = material.carrier == PlateMembership::Known(P)
                && material.crust == Crust::Continental;
            let has_dry_ground = match &self.terrain {
                Terrain::Cube { .. } => self.water.has_dry_ground(material.chart.unwrap()),
                Terrain::Vector(terrain) => terrain.has_dry_ground(material.face, &self.water),
            };
            if (needs_dry_ground && !has_dry_ground) || (has_dry_ground && !admits_dry_ground) {
                return Err(InvalidStart::InvalidDryMaterial(material.face));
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

fn material(report: SeedReport, key: FaceKey, geometry: &Subdivision) -> Material {
    let core = if key.side == Side::PlusX {
        match key.i {
            -3 if (-1..=i8::from(report.core_extension[0])).contains(&key.j) => Some(CoreId::West),
            2 if (-1..=i8::from(report.core_extension[1])).contains(&key.j) => Some(CoreId::East),
            _ => None,
        }
    } else {
        None
    };
    let face = geometry.face(key.face_id().unwrap()).unwrap();
    Material {
        crust: key.crust(),
        core,
        potential_weakness: report.weak_face == Some(key),
        area_m2: chart::area(key),
        ..inherited_material(face, Some(key))
    }
}

fn cube_ground(heights: &BTreeMap<chart::Point, f64>, key: FaceKey, [u, v]: [f64; 2]) -> f64 {
    let [a, b, c, d] = key.corners().map(|point| heights[&point]);
    if u >= v {
        a + (b - a) * (u - v) + (c - a) * v
    } else {
        a + (d - a) * (v - u) + (c - a) * u
    }
}

fn inherited_material(face: &crate::geometry::Face, chart: Option<FaceKey>) -> Material {
    Material {
        id: face.material,
        face: face.id,
        chart,
        carrier: face.carrier,
        crust: Crust::Oceanic,
        core: None,
        potential_weakness: false,
        cover: &[],
        origin: Origin::InitialInventory,
        predecessor: None,
        surface_share: 1.0,
        surface_exit: None,
        formation_year: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
        prior_strain: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
        strength_pa: Knowledge::Unknown(UnknownReason::UnspecifiedByProfile),
        stored_stress_pa: Knowledge::Assumed(0.0),
        area_m2: 0.0,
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
        let edges = InitialWorld::cube_fixture(0).unwrap().zones()[0]
            .segments
            .iter()
            .map(|segment| segment.traversal.edge)
            .collect();
        let mut candidate = InitialWorld::cube_candidate(0).unwrap();
        candidate.zones[0].slab = None;
        assert_eq!(
            candidate.validated().err(),
            Some(CreationError {
                profile: CUBE_PROFILE,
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
