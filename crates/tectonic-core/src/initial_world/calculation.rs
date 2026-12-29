use crate::geometry::calculation::{
    CalculationLocation, CalculationMarker, CalculationMesh, CellId, Cut, ErrorInterval, Limits,
    MeshError,
};
use crate::geometry::{Date, Direction, FaceId};

use super::{AREA_BOUND_M2, InitialWorld, Marker, MarkerId, ReadError, Reading, check_date};

#[derive(Clone, Debug, PartialEq)]
pub struct CalculatedReading {
    pub reading: Reading,
    pub cells: Vec<CellId>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct CalculatedFollowed {
    pub marker: Marker,
    pub observation: CalculatedReading,
}

/// A headless calculation view of the same S0. Point lookup uses the current
/// calculation topology. Material and field sampling use the original S0 supports.
pub struct CalculatedWorld<'a> {
    world: &'a InitialWorld,
    mesh: CalculationMesh<'a>,
}

impl<'a> CalculatedWorld<'a> {
    pub fn new(world: &'a InitialWorld) -> Result<Self, MeshError> {
        let markers = world
            .marker_groups()
            .values()
            .flat_map(|group| group.markers)
            .map(|marker| CalculationMarker {
                id: marker.id,
                position: marker.direction,
            })
            .collect();
        let mesh = CalculationMesh::new(
            world.geometry(),
            Limits {
                area_m2: AREA_BOUND_M2,
                stock_kg: 0.0005,
                share: 0.00000625,
            },
            markers,
            Vec::new(),
        )?;
        Ok(Self { world, mesh })
    }

    pub fn mesh(&self) -> &CalculationMesh<'_> {
        &self.mesh
    }

    pub fn split(&mut self, face: FaceId, cut: Cut) -> Result<[CellId; 2], MeshError> {
        self.mesh.split(face, cut)
    }

    pub fn coarsen(
        &mut self,
        face: FaceId,
        error: ErrorInterval,
        tolerance: f64,
    ) -> Result<CellId, MeshError> {
        self.mesh.coarsen(face, error, tolerance, &[])
    }

    pub fn locate(
        &self,
        date: Date,
        direction: Direction,
        uncertainty_m: f64,
    ) -> Result<CalculatedReading, ReadError> {
        check_date(date)?;
        let CalculationLocation { geology, cells } = self
            .mesh
            .locate(direction, uncertainty_m)
            .map_err(ReadError::Geometry)?;
        let reading = self
            .world
            .reading_at(&self.world.water, date, direction, geology);
        Ok(CalculatedReading { reading, cells })
    }

    pub fn follow(&self, date: Date, marker: MarkerId) -> Result<CalculatedFollowed, ReadError> {
        check_date(date)?;
        let marker = self.world.marker(marker)?;
        let observation = self.locate(date, marker.direction, 0.0)?;
        Ok(CalculatedFollowed {
            marker,
            observation,
        })
    }
}
