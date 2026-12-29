//! Engine-independent geological state and queries.

pub mod geometry;
pub mod initial_world;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct MaterialId(pub u64);

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Reading {
    pub material: MaterialId,
    /// Elapsed model years since the start of this history.
    pub elapsed_years: u64,
    pub revision: u64,
}

/// Two named samples in the fixture, independent of any camera or geometry.
#[derive(Clone, Copy, Debug)]
pub enum Probe {
    A,
    B,
}

pub struct Fixture {
    materials: [MaterialId; 2],
    elapsed_years: u64,
    revision: u64,
}

impl Fixture {
    /// A single synthetic date. Distinct nonzero values expose resets and mix-ups.
    pub fn sample() -> Self {
        Self {
            materials: [MaterialId(41), MaterialId(73)],
            elapsed_years: 1200,
            revision: 7,
        }
    }

    pub fn read(&self, probe: Probe) -> Reading {
        let material = match probe {
            Probe::A => self.materials[0],
            Probe::B => self.materials[1],
        };
        Reading {
            material,
            elapsed_years: self.elapsed_years,
            revision: self.revision,
        }
    }
}
