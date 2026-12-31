use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::{
    HistoryIdentity,
    geometry::{SurfaceRecords, TOLERANCE},
    snapshot::{self, SnapshotError},
};

use super::{
    AREA_BOUND_M2, Anomaly, Crust, DATE, Direction, E, EventId, FaceId, HEIGHT_BOUND_M,
    INITIAL_LEVEL_M, InitialWorld, LowerBank, MarkerGroup, Material, P, POSITION_BOUND_M, PROFILE,
    RADIUS_M, SeedReport, Slab, SlabId, Terrain, UpperSide, W, Zone, ZoneId, chart,
    vector::ReliefRecords,
};

const FRAME: &str = "planet-fixed; +X origin; +Y east; +Z north";
const UNITS: &str = "m, m², Pa, K, radians, elapsed model years";

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Records {
    identity: HistoryIdentity,
    frame: String,
    units: String,
    // These describe generation for the inspector. Restoration consumes the
    // records below directly, regardless of the seed value in this report.
    report: SeedReport,
    surface: SurfaceRecords,
    materials: Vec<Material>,
    relief: ReliefRecords,
    water_level_m: f64,
    markers: Vec<MarkerGroup>,
    observation_face: FaceId,
    zones: Vec<Zone>,
    slabs: Vec<Slab>,
    anomalies: Vec<Anomaly>,
    #[serde(
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "read_field"
    )]
    thermal: Option<super::ThermalField>,
    #[serde(
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "read_field"
    )]
    properties: Option<Vec<super::MaterialProperties>>,
    events: Vec<EventId>,
}

// An absent key is a legacy save. Explicit null is never a field.
fn read_field<'de, T: Deserialize<'de>, D: serde::Deserializer<'de>>(
    d: D,
) -> Result<Option<T>, D::Error> {
    T::deserialize(d).map(Some)
}

impl InitialWorld {
    /// Capture the validated seeded starting world at its current date.
    pub fn snapshot(&self) -> Result<Vec<u8>, SnapshotError> {
        let Terrain::Vector(relief) = &self.terrain else {
            return Err(SnapshotError::IncompatibleModel);
        };
        snapshot::encode(
            self.profile(),
            &Records {
                identity: self.identity,
                frame: FRAME.into(),
                units: UNITS.into(),
                report: self.report,
                surface: self.geometry.records(),
                materials: self.materials.clone(),
                relief: relief.records(),
                water_level_m: self.water.level_m,
                markers: self.markers.values().cloned().collect(),
                observation_face: self.observation_face,
                zones: self.zones.clone(),
                slabs: self.slabs.clone(),
                anomalies: self.anomalies.clone(),
                thermal: self.thermal.clone(),
                properties: self.properties.clone(),
                events: self.events().to_vec(),
            },
        )
    }

    /// Restore one complete S0 without invoking the generator.
    pub fn resume(bytes: &[u8]) -> Result<Self, SnapshotError> {
        for profile in [
            PROFILE,
            super::THERMAL_PROFILE,
            super::FRONT_PROFILE,
            super::HARMONIC_PROFILE,
            super::Y_PROFILE,
            super::CORNER_PROFILE,
            super::INHERITED_PROFILE,
            super::CONTINENT_PROFILE,
            super::LEGACY_PROFILE,
        ] {
            match snapshot::decode::<Records>(profile, bytes) {
                Err(SnapshotError::IncompatibleModel) => continue,
                result => return result?.restore(profile),
            }
        }
        Err(SnapshotError::IncompatibleModel)
    }
}

impl Records {
    fn restore(self, profile: &'static str) -> Result<InitialWorld, SnapshotError> {
        let invalid = SnapshotError::InvalidRecord;
        if self.frame != FRAME || self.units != UNITS {
            return Err(SnapshotError::IncompatibleModel);
        }
        // The envelope model label is outside the payload checksum. Keep
        // old plate assignments and geometry in their original namespace.
        let base = match profile {
            PROFILE => super::MATERIAL_HISTORY_BASE,
            super::THERMAL_PROFILE => super::THERMAL_HISTORY_BASE,
            super::FRONT_PROFILE => super::FRONT_HISTORY_BASE,
            super::HARMONIC_PROFILE => super::HARMONIC_HISTORY_BASE,
            super::Y_PROFILE => super::Y_HISTORY_BASE,
            super::CORNER_PROFILE => super::CORNER_HISTORY_BASE,
            super::INHERITED_PROFILE => super::INHERITED_HISTORY_BASE,
            super::CONTINENT_PROFILE => super::CONTINENT_HISTORY_BASE,
            super::LEGACY_PROFILE => 0,
            _ => return Err(SnapshotError::IncompatibleModel),
        };
        if !(base..=base + u64::from(u16::MAX)).contains(&self.identity.history.0) {
            return Err(SnapshotError::IncompatibleModel);
        }
        if self.surface.date != DATE
            || self.surface.radius_m != RADIUS_M
            || self.water_level_m != INITIAL_LEVEL_M
            || !self.events.is_empty()
        {
            return Err(invalid("S0 date, radius, water datum or history"));
        }
        if self.report.deep_floor_m >= 0 || self.report.highland_m <= 0 {
            return Err(invalid("profile elevation metadata"));
        }
        let geometry = self.surface.restore().map_err(SnapshotError::Geometry)?;
        let mut relief = self.relief.restore(&geometry)?;
        let mut materials = self.materials;
        materials.sort_by_key(|material| material.face);
        for material in &materials {
            if geometry.face(material.face).is_none()
                || material.chart.is_some()
                || material.predecessor.is_some()
                || material.surface_exit.is_some()
                || material.surface_share != 1.0
                || (material.area_m2 - relief.area(material.face)).abs() > AREA_BOUND_M2
            {
                return Err(invalid("material record or relief area"));
            }
        }
        // Verify material ownership before querying any side or marker.
        let faces: BTreeSet<_> = materials.iter().map(|material| material.face).collect();
        if faces.len() != materials.len() || faces.len() != geometry.counts().2 {
            return Err(invalid("material inventory coverage"));
        }
        if (profile == PROFILE) != self.properties.is_some()
            || self.properties.as_ref().is_some_and(|records| {
                records.len() != materials.len()
                    || materials
                        .iter()
                        .any(|m| records.iter().filter(|r| r.portion == m.id).count() != 1)
            })
        {
            return Err(invalid("material properties or portion coverage"));
        }
        let mut markers = BTreeMap::new();
        for group in self.markers {
            if markers.insert(group.face, group).is_some() {
                return Err(invalid("duplicate marker group"));
            }
        }
        if !markers.contains_key(&self.observation_face)
            || materials.iter().any(|material| {
                markers.contains_key(&material.face) != (material.crust == Crust::Continental)
            })
            || markers.keys().any(|face| !faces.contains(face))
        {
            return Err(invalid("marker group coverage or q₀/m₀ reference"));
        }
        for group in markers.values() {
            let neighbors = geometry.edge_neighbors(group.face).unwrap();
            let linked = [group.across, group.along];
            let count = neighbors
                .iter()
                .filter(|id| markers.contains_key(id))
                .count();
            if group.across.is_none()
                || group.across == group.along
                || group.along.is_some() != (count >= 2)
                || linked
                    .into_iter()
                    .flatten()
                    .any(|id| !markers.contains_key(&id) || !neighbors.contains(&id))
            {
                return Err(invalid("adjacent marker group"));
            }
            for (i, marker) in group.markers.iter().enumerate() {
                let next = group.markers[(i + 1) % 3].direction;
                let length = chart::distance(marker.direction, next);
                let [u, v] = marker.offsets;
                if usize::from(marker.id.ordinal) != i
                    || !u.is_finite()
                    || !v.is_finite()
                    || u < 0.0
                    || v < 0.0
                    || u + v > 1.0
                    || !marker.ground_m.is_finite()
                    || !group.distances_m[i].is_finite()
                    || (group.distances_m[i] - length).abs() > POSITION_BOUND_M
                {
                    return Err(invalid("marker coordinates or side length"));
                }
                let (direction, height) = relief.reference_position(group.face, marker.offsets);
                if chart::distance(direction, marker.direction) > POSITION_BOUND_M
                    || (height - marker.ground_m).abs() > HEIGHT_BOUND_M
                {
                    return Err(invalid("marker position or height"));
                }
            }
        }
        relief.build_relief(&materials);
        let water = relief.water_map(self.water_level_m);
        let world = InitialWorld {
            profile,
            identity: self.identity,
            report: self.report,
            terrain: Terrain::Vector(relief),
            geometry,
            materials,
            markers,
            observation_face: self.observation_face,
            zones: self.zones,
            slabs: self.slabs,
            anomalies: self.anomalies,
            thermal: self.thermal,
            properties: self.properties,
            water,
        };
        world.validate().map_err(SnapshotError::InvalidStart)?;
        world.validate_snapshot_fronts()?;
        Ok(world)
    }
}

impl InitialWorld {
    fn validate_snapshot_fronts(&self) -> Result<(), SnapshotError> {
        let invalid = SnapshotError::InvalidRecord;
        // The variable profile checks inventory, polarity and conflicts in validate_fronts.
        if matches!(
            self.profile,
            PROFILE
                | super::THERMAL_PROFILE
                | super::FRONT_PROFILE
                | super::HARMONIC_PROFILE
                | super::Y_PROFILE
                | super::CORNER_PROFILE
        ) {
            return Ok(());
        }
        let [west, east] = self.zones.as_slice() else {
            return Err(invalid("legacy zone inventory"));
        };
        if (west.id, east.id) != (ZoneId::West, ZoneId::East)
            || self.slabs.iter().map(|slab| slab.id).collect::<Vec<_>>()
                != [SlabId::West, SlabId::East]
            || west.segments.iter().any(|a| {
                east.segments.iter().any(|b| {
                    a.traversal == b.traversal
                        && a.interval[0] <= b.interval[1]
                        && b.interval[0] <= a.interval[1]
                })
            })
        {
            return Err(invalid("zone, slab or anomaly inventory"));
        }
        for (zone, lower, slab) in [(west, W, SlabId::West), (east, E, SlabId::East)] {
            let bank = if self.profile == super::INHERITED_PROFILE {
                LowerBank::Local { zone: zone.id }
            } else {
                LowerBank::Global(lower)
            };
            if zone.date != DATE
                || zone.upper_plate != P
                || zone.lower_bank != bank
                || zone.slab != Some(slab)
                || zone.segments.is_empty()
            {
                return Err(invalid("dated front inventory"));
            }
            for &segment in &zone.segments {
                let edge = self.geometry.edge(segment.traversal.edge).unwrap();
                let [a, b] = [edge.start, edge.end]
                    .map(|id| self.geometry.vertex(id).unwrap().direction.xyz());
                let normal = chart::cross(a, b);
                let toward_upper = match segment.upper_side {
                    UpperSide::Left => normal,
                    UpperSide::Right => normal.map(|x| -x),
                };
                let expected = Direction::from_xyz(toward_upper).unwrap();
                if !edge.via.is_empty()
                    || chart::distance(expected, segment.lower_to_upper) > TOLERANCE * RADIUS_M
                {
                    return Err(invalid("front polarity"));
                }
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use crate::initial_world::{InvalidStart, Knowledge};

    use super::*;

    #[test]
    fn changing_the_header_cannot_turn_a_new_continent_into_a_legacy_world() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        let original = String::from_utf8(bytes).unwrap();
        for profile in [
            super::super::THERMAL_PROFILE,
            super::super::FRONT_PROFILE,
            super::super::HARMONIC_PROFILE,
            super::super::Y_PROFILE,
            super::super::CORNER_PROFILE,
            super::super::INHERITED_PROFILE,
            super::super::LEGACY_PROFILE,
            super::super::CONTINENT_PROFILE,
        ] {
            let renamed = original.replacen(PROFILE, profile, 1);
            assert!(matches!(
                InitialWorld::resume(renamed.as_bytes()),
                Err(SnapshotError::IncompatibleModel)
            ));
        }
    }

    #[test]
    fn only_explicit_unknowns_and_attached_local_banks_are_valid_in_the_inherited_ocean() {
        use crate::geometry::PlateMembership;
        let bytes = InitialWorld::create(2056).unwrap().snapshot().unwrap();
        let original = || snapshot::decode::<Records>(PROFILE, &bytes).unwrap();
        let rejected = |r: Records| {
            assert!(InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).is_err());
        };

        // Corrupt both copies consistently. Checking agreement alone would accept them.
        for (crust, wrong) in [
            (Crust::Oceanic, PlateMembership::Known(W)),
            (Crust::Oceanic, PlateMembership::Known(P)),
            (Crust::Continental, super::super::UNRESOLVED_OCEAN),
        ] {
            let mut r = original();
            let m = r.materials.iter_mut().find(|m| m.crust == crust).unwrap();
            m.carrier = wrong;
            r.surface
                .faces
                .iter_mut()
                .find(|f| f.id == m.face)
                .unwrap()
                .carrier = wrong;
            rejected(r);
        }
        let mut r = original();
        r.slabs[0].lower_bank = r.slabs[1].lower_bank;
        rejected(r);
        let mut r = original();
        r.zones[1].segments = r.zones[0].segments.clone();
        rejected(r);
        let mut r = original();
        r.zones[0].lower_bank = LowerBank::Global(W);
        r.slabs[0].lower_bank = LowerBank::Global(W);
        rejected(r);

        for (list, key) in [
            ("/materials", "carrier"),
            ("/surface/faces", "carrier"),
            ("/zones", "lower_plate"),
            ("/slabs", "lower_plate"),
        ] {
            let mut edited = serde_json::to_value(original()).unwrap();
            let record = edited
                .pointer_mut(list)
                .unwrap()
                .as_array_mut()
                .unwrap()
                .last_mut()
                .unwrap();
            assert!(record.as_object_mut().unwrap().remove(key).is_some());
            assert!(matches!(
                InitialWorld::resume(&snapshot::encode(PROFILE, &edited).unwrap()),
                Err(SnapshotError::Records(_))
            ));
        }
        let mut r = original();
        let ocean = r
            .materials
            .iter_mut()
            .find(|m| m.crust == Crust::Oceanic)
            .unwrap();
        ocean.formation_year = Knowledge::Known(-100);
        let restored = InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).unwrap();
        let ocean = restored
            .materials()
            .iter()
            .find(|m| m.crust == Crust::Oceanic)
            .unwrap();
        assert_eq!(ocean.formation_year, Knowledge::Known(-100));
        assert_eq!(ocean.carrier, super::super::UNRESOLVED_OCEAN);
    }

    #[test]
    fn loader_uses_the_stored_inventory_when_seed_provenance_disagrees() {
        let world = InitialWorld::create(0).unwrap();
        let other = InitialWorld::create(64).unwrap();
        let mut records: Records = snapshot::decode(PROFILE, &world.snapshot().unwrap()).unwrap();
        records.report.seed = other.report().seed;
        let field = records.thermal.clone();
        records.materials[0].stored_stress_pa = Knowledge::Known(123.0);
        let at = world.fixed_direction();
        let restored = InitialWorld::resume(&snapshot::encode(PROFILE, &records).unwrap()).unwrap();
        assert_eq!(restored.report().seed, 64);
        assert_eq!(restored.fixed_direction(), at);
        assert_ne!(other.fixed_direction(), at);
        assert_eq!(restored.thermal, field);
        let sample = &restored.locate(DATE, at, 0.0).unwrap().sectors[0];
        assert_eq!(sample.material.id, world.tracked_marker().portion);
        assert_eq!(sample.material.stored_stress_pa, Knowledge::Known(123.0));
    }

    #[test]
    fn legacy_inventory_preserves_nondefault_kelvin_and_rejects_unknown_fields() {
        let profile = super::super::HARMONIC_PROFILE;
        let mut r: Records =
            snapshot::decode(profile, include_bytes!("../../tests/data/vector-v6-0.vts")).unwrap();
        r.report.seed = 64;
        r.anomalies[0].excess_k = 37.;
        let w = InitialWorld::resume(&snapshot::encode(profile, &r).unwrap()).unwrap();
        let at = w
            .geometry()
            .face(w.anomalies()[0].footprint)
            .unwrap()
            .witness;
        assert_eq!(
            w.locate(DATE, at, 0.).unwrap().sectors[0].excess_k,
            Some(37.)
        );
        let mut edited = serde_json::to_value(r).unwrap();
        edited["anomalies"][0]["velocity_m_per_year"] = 42.into();
        assert!(
            matches!(InitialWorld::resume(&snapshot::encode(profile,&edited).unwrap()),Err(SnapshotError::Records(error)) if error.to_string().contains("unknown field `velocity_m_per_year`"))
        );
    }

    #[test]
    fn replay_qualifies_overlapping_local_ids_by_history_and_branch() {
        use crate::BranchId;

        let root = InitialWorld::create(0).unwrap();
        let other = InitialWorld::create(64).unwrap();
        assert_ne!(root.identity().history, other.identity().history);
        assert_eq!(root.tracked_marker(), other.tracked_marker());

        let bytes = root.snapshot().unwrap();
        let mut branch: Records = snapshot::decode(PROFILE, &bytes).unwrap();
        branch.identity.branch = BranchId(7);
        let branch_id = branch.identity;
        let branch_bytes = snapshot::encode(PROFILE, &branch).unwrap();

        for (bytes, identity) in [
            (bytes, root.identity()),
            (other.snapshot().unwrap(), other.identity()),
            (branch_bytes, branch_id),
        ] {
            let reopened = InitialWorld::resume(&bytes).unwrap();
            assert_eq!(reopened.identity(), identity);
            assert_eq!(reopened.snapshot().unwrap(), bytes);

            let at = reopened.fixed_direction();
            let q = reopened.locate(DATE, at, 0.0).unwrap();
            let m = reopened.follow(DATE, reopened.tracked_marker()).unwrap();
            assert_eq!(q.identity, identity);
            assert_eq!(m.reading.identity, identity);
            assert_eq!(m.marker.id, root.tracked_marker());
            assert_eq!(q.sectors[0].material.id, root.tracked_marker().portion);
            assert_eq!(q.sectors[0].material.carrier.known(), Some(P));
        }

        let mut incomplete = serde_json::to_value(branch).unwrap();
        incomplete["identity"]
            .as_object_mut()
            .unwrap()
            .remove("branch");
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &incomplete).unwrap()),
            Err(SnapshotError::Records(_))
        ));
    }

    #[test]
    fn rejects_future_formation_including_assumed_dates() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        for formation in [Knowledge::Known(1), Knowledge::Assumed(1)] {
            let mut records: Records = snapshot::decode(PROFILE, &bytes).unwrap();
            records.materials[0].formation_year = formation;
            let bytes = snapshot::encode(PROFILE, &records).unwrap();
            let error = InitialWorld::resume(&bytes)
                .err()
                .expect("future formation accepted");
            assert!(error.to_string().contains("FutureFormation"));
        }
        for formation in [Knowledge::Known(0), Knowledge::Assumed(-1)] {
            let mut records: Records = snapshot::decode(PROFILE, &bytes).unwrap();
            records.materials[0].formation_year = formation;
            let world =
                InitialWorld::resume(&snapshot::encode(PROFILE, &records).unwrap()).unwrap();
            assert_eq!(world.materials()[0].formation_year, formation);
        }
    }

    #[test]
    fn rejects_vector_fronts_that_reach_either_edge_vertex() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        for interval in [[0.0, 1.0], [0.0, 0.73], [0.21, 1.0]] {
            let mut records: Records = snapshot::decode(PROFILE, &bytes).unwrap();
            // Exercise a physical tip even when the generated first leg continues.
            records.zones[0].segments.truncate(1);
            records.zones[0].segments[0].interval = interval;
            let bytes = snapshot::encode(PROFILE, &records).unwrap();
            let error = InitialWorld::resume(&bytes)
                .err()
                .expect("improper vector front accepted");
            assert!(error.to_string().contains("ImproperFrontExtent"));
        }
        let cube = InitialWorld::cube_fixture(0).unwrap();
        assert!(
            cube.zones()
                .iter()
                .flat_map(|zone| &zone.segments)
                .any(|segment| segment.interval == [0.0, 1.0])
        );
    }

    #[test]
    fn rejects_vector_fronts_indistinguishable_from_vertices_or_unmarked_arc() {
        let world = InitialWorld::create(0).unwrap();
        let geometry = world.geometry();
        let front = world.zones()[0].segments[0];
        let edge = front.traversal.edge;
        let vertex = geometry.minor_arc_point(edge, 0.0).unwrap();
        let (_, band) = geometry.minor_arc_fraction(edge, vertex).unwrap();
        let bytes = world.snapshot().unwrap();
        let mut missed = Vec::new();
        for interval in [
            [1e-12, 0.73],
            [0.21, 0.999999999999],
            [1.5 * band, 0.73],
            [0.21, 1.0 - 1.5 * band],
        ] {
            let mut records: Records = snapshot::decode(PROFILE, &bytes).unwrap();
            // Exercise a physical tip even when the generated first leg continues.
            records.zones[0].segments.truncate(1);
            records.zones[0].segments[0].interval = interval;
            let file = snapshot::encode(PROFILE, &records).unwrap();
            let result = InitialWorld::resume(&file);
            if !matches!(
                result,
                Err(SnapshotError::InvalidStart(
                    InvalidStart::ImproperFrontExtent { .. }
                ))
            ) {
                missed.push(interval);
            }
        }
        assert!(
            missed.is_empty(),
            "front intervals accepted or misdiagnosed: {missed:?}"
        );
    }

    #[test]
    fn rejects_marked_front_span_that_cannot_resolve_its_three_probes() {
        let mut missed = Vec::new();
        for seed in [0, 64] {
            let world = InitialWorld::create(seed).unwrap();
            let original = world.snapshot().unwrap();
            let edge = world.zones()[0].segments[0].traversal.edge;
            let vertex = world.geometry().minor_arc_point(edge, 0.0).unwrap();
            let (_, band) = world.geometry().minor_arc_fraction(edge, vertex).unwrap();
            for interval in [[0.01, 0.010000000000000002], [0.01, 0.01 + 1.5 * band]] {
                let mut records: Records = snapshot::decode(PROFILE, &original).unwrap();
                // Exercise a physical tip even when the generated first leg continues.
                records.zones[0].segments.truncate(1);
                records.zones[0].segments[0].interval = interval;
                let file = snapshot::encode(PROFILE, &records).unwrap();
                if !matches!(
                    InitialWorld::resume(&file),
                    Err(SnapshotError::InvalidStart(
                        InvalidStart::ImproperFrontExtent { .. }
                    ))
                ) {
                    missed.push((seed, interval));
                }
            }
        }
        assert!(
            missed.is_empty(),
            "collapsed marked spans accepted or misdiagnosed: {missed:?}"
        );
    }

    #[test]
    fn replays_front_with_narrow_but_distinguishable_unmarked_gaps() {
        use crate::geometry::Location;

        for seed in [0, 64] {
            let world = InitialWorld::create(seed).unwrap();
            let geometry = world.geometry();
            let edge = world.zones()[0].segments[0].traversal.edge;
            let vertex = geometry.minor_arc_point(edge, 0.0).unwrap();
            let (_, band) = geometry.minor_arc_fraction(edge, vertex).unwrap();
            // The seeded probes usually step 1e−9 rad beyond the marked portion.
            // This valid subarc leaves less space and needs the half-gap probes.
            let gap = 8.0 * band;
            let original = world.snapshot().unwrap();
            let mut records: Records = snapshot::decode(PROFILE, &original).unwrap();
            // Isolate the same single-arc control regardless of generated joins.
            records.zones.truncate(1);
            records.slabs.truncate(1);
            records.zones[0].segments.truncate(1);
            records.zones[0].segments[0].interval = [gap, 1.0 - gap];
            let bytes = snapshot::encode(PROFILE, &records).unwrap();
            let reopened = InitialWorld::resume(&bytes).unwrap();
            let front = reopened.zones()[0].segments[0];
            assert_eq!(front.interval, [gap, 1.0 - gap]);
            let points = front.probe_directions(reopened.geometry()).unwrap();
            let reverse_points = front
                .reversed()
                .probe_directions(reopened.geometry())
                .unwrap();
            for ((point, reverse_point), marked) in points
                .into_iter()
                .zip(reverse_points.into_iter().rev())
                .zip([false, true, true, true, false])
            {
                assert!(point.angle(reverse_point) <= TOLERANCE);
                let read = reopened.locate(DATE, point, 0.0).unwrap();
                assert_eq!(read.location, Location::Edge(edge));
                assert_eq!(read.sectors.len(), 2);
                assert_eq!(
                    read.fronts,
                    if marked {
                        vec![reopened.zones()[0].contact(front)]
                    } else {
                        vec![]
                    }
                );
            }
        }
    }

    #[test]
    fn rejects_unsupported_fields_throughout_nested_vector_records() {
        let original = InitialWorld::create(0).unwrap().snapshot().unwrap();
        let baseline: serde_json::Value = snapshot::decode(PROFILE, &original).unwrap();
        let mut missed = Vec::new();
        for path in [
            "/identity",
            "/report",
            "/report/warm_faces/0",
            "/surface",
            "/surface/date",
            "/surface/vertices/0",
            "/surface/edges/0",
            "/surface/faces/0",
            "/surface/faces/0/loops/0/0",
            "/materials/0",
            "/relief",
            "/relief/vertices/0",
            "/markers/0",
            "/markers/0/markers/0",
            "/markers/0/markers/0/id",
            "/zones/0",
            "/zones/0/segments/0",
            "/zones/0/segments/0/traversal",
            "/slabs/0",
            "/thermal",
            "/thermal/waves/0",
        ] {
            let mut edited = baseline.clone();
            edited
                .pointer_mut(path)
                .unwrap()
                .as_object_mut()
                .unwrap()
                .insert("velocity_m_per_year".into(), 42.into());
            let file = snapshot::encode(PROFILE, &edited).unwrap();
            let result = InitialWorld::resume(&file);
            if !matches!(
                result,
                Err(SnapshotError::Records(error))
                    if error.to_string().contains("unknown field `velocity_m_per_year`")
            ) {
                missed.push(path);
            }
        }
        assert!(
            missed.is_empty(),
            "unknown fields accepted or misdiagnosed at {missed:?}"
        );
        assert_eq!(
            InitialWorld::resume(&original).unwrap().snapshot().unwrap(),
            original
        );
    }

    #[test]
    fn well_formed_envelopes_with_invalid_records_return_errors() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        let records = || snapshot::decode::<Records>(PROFILE, &bytes).unwrap();

        let mut missing_slab = records();
        missing_slab.zones[0].slab = Some(SlabId::East);
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &missing_slab).unwrap()),
            Err(SnapshotError::InvalidStart(InvalidStart::MissingSlab {
                zone: ZoneId::Inherited(0),
                ..
            }))
        ));

        let mut missing_edge = records();
        missing_edge.zones[0].segments[0].traversal.edge.0 = u64::MAX;
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &missing_edge).unwrap()),
            Err(SnapshotError::InvalidStart(
                InvalidStart::InvalidFront { .. }
            ))
        ));

        let mut incomplete = records();
        incomplete.markers.remove(0);
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &incomplete).unwrap()),
            Err(SnapshotError::InvalidRecord(_))
        ));
        let mut unknown_frame = records();
        unknown_frame.frame = "local renderer axes".into();
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &unknown_frame).unwrap()),
            Err(SnapshotError::IncompatibleModel)
        ));
        let mut missing_relief = serde_json::to_value(records()).unwrap();
        missing_relief["relief"]["supports"]["1000"]
            .as_array_mut()
            .unwrap()
            .pop();
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &missing_relief).unwrap()),
            Err(SnapshotError::InvalidRecord(_))
        ));
        let mut missing_date = serde_json::to_value(records()).unwrap();
        missing_date["surface"]
            .as_object_mut()
            .unwrap()
            .remove("date");
        assert!(matches!(
            InitialWorld::resume(&snapshot::encode(PROFILE, &missing_date).unwrap()),
            Err(SnapshotError::Records(_))
        ));
    }

    #[test]
    fn variable_records_reject_gaps_retracing_wrong_polarity_and_absent_inventory() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        let original = || snapshot::decode::<Records>(PROFILE, &bytes).unwrap();
        let reject =
            |r| assert!(InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).is_err());
        let mut r = original();
        r.zones.clear();
        r.slabs.clear();
        reject(r);
        let mut r = original();
        r.slabs.pop();
        reject(r);
        let mut r = original();
        r.zones[0].segments.clear();
        reject(r);
        let mut r = original();
        r.zones[0].date.revision += 1;
        reject(r);
        let mut r = original();
        r.zones[0].segments[0].lower_to_upper = Direction::from_xyz([-1., 0., 0.]).unwrap();
        reject(r);
        let mut r = original();
        r.zones[1].segments = r.zones[0]
            .segments
            .iter()
            .rev()
            .map(|s| s.reversed())
            .collect();
        reject(r);
        let mut r = original();
        for z in &mut r.zones {
            z.segments = z.segments.iter().rev().map(|s| s.reversed()).collect();
        }
        let world = InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).unwrap();
        for z in world.zones() {
            let q = z.probe_directions(world.geometry()).unwrap();
            for (p, marked) in q.into_iter().zip([false, true, true, true, false]) {
                assert_eq!(
                    world.locate(DATE, p, 0.).unwrap().fronts.len(),
                    usize::from(marked)
                );
            }
        }
        let mut r = original();
        let z = r.zones.iter_mut().find(|z| z.segments.len() > 1).unwrap();
        z.segments[1].interval[0] = 0.001;
        reject(r);
    }

    #[test]
    fn legacy_vertex_and_gap_controls_still_fail_at_both_tips() {
        let profile = super::super::INHERITED_PROFILE;
        for bytes in [
            include_bytes!("../../tests/data/vector-v3-0.vts").as_slice(),
            include_bytes!("../../tests/data/vector-v3-64.vts").as_slice(),
        ] {
            for interval in [
                [0., 1.],
                [0., 0.73],
                [0.21, 1.],
                [1e-12, 0.73],
                [0.21, 0.999999999999],
                [0.01, 0.010000000000000002],
            ] {
                let mut records: Records = snapshot::decode(profile, bytes).unwrap();
                records.zones[0].segments[0].interval = interval;
                assert!(matches!(
                    InitialWorld::resume(&snapshot::encode(profile, &records).unwrap()),
                    Err(SnapshotError::InvalidStart(
                        InvalidStart::ImproperFrontExtent { .. }
                    ))
                ));
            }
        }
    }
}
