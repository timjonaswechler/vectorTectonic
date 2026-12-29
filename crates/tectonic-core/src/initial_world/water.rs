use std::collections::BTreeMap;

use crate::geometry::{Date, Direction};

use super::chart::Point;
use super::{FaceKey, HEIGHT_BOUND_M, InitialWorld, ReadError, Reading};

pub const INITIAL_LEVEL_M: f64 = 0.0;
pub const EXTERIOR_SOURCE: [i8; 3] = [-6, 0, 0];

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct ContactSectors {
    pub dry: bool,
    pub exterior_sea: bool,
    pub isolated_low: bool,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum SurfaceWater {
    Dry,
    Sea {
        depth_m: f64,
    },
    /// A strictly lower piece with unknown local water supply.
    IsolatedLow,
    Contact(ContactSectors),
    Unresolved {
        sectors: ContactSectors,
        height_bound_m: f64,
    },
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct WaterConnectivity {
    pub dry_components: usize,
    pub exterior_sea: bool,
    pub isolated_low_components: usize,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum WaterError {
    NonFiniteLevel,
}

/// A read-only comparison against the same solid surface and geological state.
pub struct WaterView<'a> {
    world: &'a InitialWorld,
    map: WaterMap,
}

impl<'a> WaterView<'a> {
    pub(super) fn new(world: &'a InitialWorld, level_m: f64) -> Result<Self, WaterError> {
        if !level_m.is_finite() {
            return Err(WaterError::NonFiniteLevel);
        }
        Ok(Self {
            world,
            map: world.water_map(level_m),
        })
    }

    pub fn connectivity(&self) -> WaterConnectivity {
        self.map.connectivity()
    }

    pub fn locate(
        &self,
        date: Date,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<Reading, ReadError> {
        self.world
            .locate_in(&self.map, date, direction, uncertainty_m)
    }
}

pub(super) struct WaterMap {
    pub level_m: f64,
    dry: Components,
    wet: Components,
    sea: Option<usize>,
}

impl WaterMap {
    pub(super) fn new(heights: &BTreeMap<Point, f64>, level_m: f64) -> Self {
        let triangles: Vec<_> = FaceKey::all()
            .flat_map(|key| {
                let [a, b, c, d] = key.corners();
                [[a, b, c], [a, c, d]]
            })
            .collect();

        Self::from_triangles(
            &triangles,
            |point| heights[&point],
            EXTERIOR_SOURCE,
            level_m,
        )
    }

    pub(super) fn from_triangles<K: Copy + Ord>(
        triangles: &[[K; 3]],
        height: impl Fn(K) -> f64,
        source: K,
        level_m: f64,
    ) -> Self {
        let dry = Components::new(triangles, |point| height(point) > level_m);
        let wet = Components::new(triangles, |point| height(point) < level_m);
        let sea = triangles
            .iter()
            .position(|points| points.contains(&source))
            .filter(|_| height(source) < level_m)
            .and_then(|triangle| wet.labels[triangle]);
        Self {
            level_m,
            dry,
            wet,
            sea,
        }
    }

    pub(super) fn connectivity(&self) -> WaterConnectivity {
        WaterConnectivity {
            dry_components: self.dry.count,
            exterior_sea: self.sea.is_some(),
            isolated_low_components: self.wet.count - usize::from(self.sea.is_some()),
        }
    }

    pub(super) fn has_dry_ground(&self, face: FaceKey) -> bool {
        let first = first_triangle(face);
        self.dry.labels[first..first + 2]
            .iter()
            .any(Option::is_some)
    }

    pub(super) fn classify(&self, face: FaceKey, [u, v]: [f64; 2], ground_m: f64) -> SurfaceWater {
        let first = first_triangle(face);
        // Sufficient to cover arithmetic roundoff when a direction is on the
        // interpolation diagonal. An exact tie uses both incident triangles.
        let diagonal_bound = 1e-12;
        let incident = [u + diagonal_bound >= v, v + diagonal_bound >= u]
            .into_iter()
            .enumerate()
            .filter_map(|(index, incident)| incident.then_some(first + index));
        self.classify_triangles(incident, ground_m)
    }

    pub(super) fn is_dry(&self, triangle: usize) -> bool {
        self.dry.labels[triangle].is_some()
    }

    pub(super) fn classify_triangles(
        &self,
        incident: impl IntoIterator<Item = usize>,
        ground_m: f64,
    ) -> SurfaceWater {
        let mut sectors = ContactSectors::default();
        for triangle in incident {
            sectors.dry |= self.is_dry(triangle);
            if let Some(component) = self.wet.labels[triangle] {
                if Some(component) == self.sea {
                    sectors.exterior_sea = true;
                } else {
                    sectors.isolated_low = true;
                }
            }
        }
        let depth_m = self.level_m - ground_m;
        if depth_m > HEIGHT_BOUND_M {
            if sectors.exterior_sea {
                SurfaceWater::Sea { depth_m }
            } else {
                SurfaceWater::IsolatedLow
            }
        } else if depth_m < -HEIGHT_BOUND_M {
            SurfaceWater::Dry
        } else if depth_m == 0.0 {
            SurfaceWater::Contact(sectors)
        } else {
            SurfaceWater::Unresolved {
                sectors,
                height_bound_m: HEIGHT_BOUND_M,
            }
        }
    }
}

fn first_triangle(face: FaceKey) -> usize {
    face.face_id().expect("water uses a valid chart face").0 as usize * 2
}

struct Components {
    labels: Vec<Option<usize>>,
    count: usize,
}

impl Components {
    fn new<K: Copy + Ord>(triangles: &[[K; 3]], inside: impl Fn(K) -> bool) -> Self {
        // A strict half-plane clip of a linear triangle is either empty or a single
        // positive-area piece. A shared linear edge contributes a positive-length
        // interval exactly when at least one endpoint passes the same strict test.
        let present: Vec<_> = triangles
            .iter()
            .map(|points| points.iter().copied().any(&inside))
            .collect();
        let mut earlier: BTreeMap<_, usize> = BTreeMap::new();
        let mut neighbors = vec![Vec::new(); triangles.len()];
        for (triangle, &[a, b, c]) in triangles.iter().enumerate() {
            for [start, end] in [[a, b], [b, c], [c, a]] {
                if inside(start) || inside(end) {
                    let key = [start.min(end), start.max(end)];
                    if let Some(other) = earlier.remove(&key) {
                        neighbors[triangle].push(other);
                        neighbors[other].push(triangle);
                    } else {
                        earlier.insert(key, triangle);
                    }
                }
            }
        }
        let mut labels = vec![None; triangles.len()];
        let mut count = 0;
        for (triangle, piece) in present.into_iter().enumerate() {
            if piece && labels[triangle].is_none() {
                let mut pending = vec![triangle];
                labels[triangle] = Some(count);
                while let Some(current) = pending.pop() {
                    for &neighbor in &neighbors[current] {
                        if labels[neighbor].is_none() {
                            labels[neighbor] = Some(count);
                            pending.push(neighbor);
                        }
                    }
                }
                count += 1;
            }
        }
        Self { labels, count }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::initial_world::{DATE, InvalidStart, chart};

    #[test]
    fn d_rejects_an_enclosed_low_and_does_not_flood_through_a_point_contact() {
        let mut world = InitialWorld::cube_fixture(0).unwrap();
        // One sea source, one low meeting it at a single level vertex, and one
        // enclosed low far from that contact. All surrounding heights are +100 m.
        let touch = [-6, 1, 0];
        let near = [-6, 2, 0];
        let enclosed = [6, 0, 0];
        let super::super::Terrain::Cube { heights, .. } = &mut world.terrain else {
            unreachable!();
        };
        heights.values_mut().for_each(|height| *height = 100.0);
        for point in [EXTERIOR_SOURCE, near, enclosed] {
            heights.insert(point, -100.0);
        }
        heights.insert(touch, 0.0);
        let map = WaterMap::new(heights, INITIAL_LEVEL_M);
        assert_eq!(
            map.connectivity(),
            WaterConnectivity {
                dry_components: 1,
                exterior_sea: true,
                isolated_low_components: 2,
            }
        );

        let sample = |point| {
            world
                .locate_in(&map, DATE, chart::direction(0, point), 0.0)
                .unwrap()
        };
        for side in sample(EXTERIOR_SOURCE.map(f64::from)).sectors {
            assert_eq!(side.water, SurfaceWater::Sea { depth_m: 100.0 });
        }
        for low in [near, enclosed] {
            for side in sample(low.map(f64::from)).sectors {
                assert_eq!(side.water, SurfaceWater::IsolatedLow);
            }
        }
        let contact = sample(touch.map(f64::from));
        let mut sea = false;
        let mut isolated = false;
        for sample in contact.sectors {
            let SurfaceWater::Contact(sectors) = sample.water else {
                panic!("expected exact contact, read {:?}", sample.water);
            };
            sea |= sectors.exterior_sea;
            isolated |= sectors.isolated_low;
        }
        assert!(sea && isolated);
        world.water = map;
        assert!(matches!(
            world.validate_water(),
            Err(InvalidStart::WaterConnectivity { .. })
        ));
    }
}
