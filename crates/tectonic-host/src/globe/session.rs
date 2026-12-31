use std::{error::Error, path::Path, sync::Arc};

use bevy::prelude::Resource;
use tectonic_core::{
    geometry::{Direction, FaceId, Feature},
    initial_world::{CreationError, Followed, InitialWorld, MarkerId, ReadError, Reading},
};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Witness {
    Interior,
    Edge,
    Vertex,
}

#[derive(Clone, Copy)]
pub(super) struct Observation {
    pub direction: Direction,
    pub uncertainty_m: f64,
}

pub(super) const FRONT_PROBES: [&str; 5] = ["Before", "Start", "Middle", "End", "After"];

pub(super) struct FixedLocation {
    pub observation: Observation,
    pub reading: Reading,
}

#[derive(Resource)]
pub(super) struct GlobeSession {
    world: Arc<InitialWorld>,
    pub fixed: Option<FixedLocation>,
    pub pinned: Option<Followed>,
    pub generation: u64,
}

impl GlobeSession {
    #[cfg(test)]
    pub fn new(seed: i64) -> Result<Self, CreationError> {
        Ok(Self::from_world(InitialWorld::create(seed)?))
    }

    #[cfg(test)]
    pub fn cube_fixture(seed: i64) -> Result<Self, CreationError> {
        Ok(Self::from_world(InitialWorld::cube_fixture(seed)?))
    }

    pub fn from_world(world: InitialWorld) -> Self {
        Self {
            world: Arc::new(world),
            fixed: None,
            pinned: None,
            generation: 0,
        }
    }

    pub fn replace(&mut self, seed: i64) -> Result<(), CreationError> {
        #[cfg(test)]
        if self.world.is_cube_fixture() {
            self.install(InitialWorld::cube_fixture(seed)?);
            return Ok(());
        }
        self.install(InitialWorld::create(seed)?);
        Ok(())
    }

    pub fn load(&mut self, path: &Path) -> Result<(), Box<dyn Error>> {
        self.install(crate::snapshot_file::read(path)?);
        Ok(())
    }

    fn install(&mut self, world: InitialWorld) {
        self.world = Arc::new(world);
        self.fixed = None;
        self.pinned = None;
        self.generation = self.generation.wrapping_add(1);
    }

    pub fn world(&self) -> &InitialWorld {
        &self.world
    }

    pub fn shared_world(&self) -> Arc<InitialWorld> {
        Arc::clone(&self.world)
    }

    pub fn select(&mut self, observation: Observation) -> Result<(), ReadError> {
        let reading = self.world.locate(
            self.world.geometry().date(),
            observation.direction,
            observation.uncertainty_m,
        )?;
        self.fixed = Some(FixedLocation {
            observation,
            reading,
        });
        Ok(())
    }

    pub fn select_witness(&mut self, witness: Witness) -> Result<(), ReadError> {
        self.select(Observation {
            direction: witness.direction(&self.world),
            uncertainty_m: 0.0,
        })
    }

    pub fn pin(&mut self, marker: MarkerId) -> Result<(), ReadError> {
        self.pinned = Some(self.world.follow(self.world.geometry().date(), marker)?);
        Ok(())
    }

    pub fn neighboring_view(&self) -> Option<FaceId> {
        let sectors = &self.fixed.as_ref()?.reading.sectors;
        match sectors.as_slice() {
            [interior] => interior.edge_neighbors.first().copied(),
            [_, neighbor, ..] => Some(neighbor.material.face),
            [] => None,
        }
    }
}

pub(super) fn exact_feature(world: &InitialWorld, feature: Feature) -> Option<Observation> {
    let geometry = world.geometry();
    let direction = match feature {
        Feature::Face(id) => geometry.face(id)?.witness,
        Feature::Vertex(id) => geometry.vertex(id)?.direction,
        Feature::Edge(id) => {
            let edge = geometry.edge(id)?;
            if let Some(&via) = edge.via.first() {
                via
            } else if !world.is_cube_fixture() {
                geometry.minor_arc_point(id, 0.5)?
            } else {
                // Both endpoints lie on the same cube plane. Recover that scale
                // to take the midpoint in chart coordinates before normalizing.
                let [start, end] = [edge.start, edge.end].map(|id| {
                    let xyz = geometry.vertex(id).unwrap().direction.xyz();
                    let scale = xyz.into_iter().map(f64::abs).fold(0.0, f64::max);
                    xyz.map(|component| component / scale)
                });
                Direction::from_xyz(std::array::from_fn(|i| start[i] + end[i]))?
            }
        }
    };
    Some(Observation {
        direction,
        uncertainty_m: 0.0,
    })
}

impl Witness {
    pub fn direction(self, world: &InitialWorld) -> Direction {
        if self == Self::Interior {
            return world.fixed_direction();
        }
        let feature = if world.is_cube_fixture() {
            match self {
                Self::Edge => Feature::Edge(world.edge_id([6, 1, -1], [6, 1, 0]).unwrap()),
                Self::Vertex => Feature::Vertex(world.vertex_id([6, 1, 0]).unwrap()),
                Self::Interior => unreachable!(),
            }
        } else {
            let geometry = world.geometry();
            let face = world
                .material_by_id(world.tracked_marker().portion)
                .unwrap()
                .face;
            let edge = geometry.face(face).unwrap().loops[0][0].edge;
            match self {
                Self::Edge => Feature::Edge(edge),
                Self::Vertex => Feature::Vertex(geometry.edge(edge).unwrap().start),
                Self::Interior => unreachable!(),
            }
        };
        exact_feature(world, feature).unwrap().direction
    }
}
