//! Frozen TECH-05 comparison. The field partition is an immutable pair of
//! spherical subdomains, independent of every subsequent calculation cut.
//! Evaluate their restrictions lazily at the requested direction. A cell can
//! intersect both supports, even if neither contains its centre.

use super::{Column, Continuation, Model, Participant, Phase};
use crate::geometry::{
    Direction, FaceId, Location, PlateId, PlateMembership, Subdivision,
    calculation::{
        CalculationMarker, CalculationMesh, CellId, CellStock, Cut, Distribution, ErrorInterval,
        Limits, MeshError,
    },
};

/// Symmetric tangent components and the radial diagonal (no radial shear).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Tensor {
    pub xx: f64,
    pub xy: f64,
    pub yy: f64,
    pub rr: f64,
}

impl Tensor {
    /// Passive change to axes turned counterclockwise about the outward normal.
    pub fn in_frame(self, radians: f64) -> Self {
        let (s, c) = radians.sin_cos();
        Self {
            xx: c * c * self.xx + 2.0 * s * c * self.xy + s * s * self.yy,
            xy: s * c * (self.yy - self.xx) + (c * c - s * s) * self.xy,
            yy: s * s * self.xx - 2.0 * s * c * self.xy + c * c * self.yy,
            rr: self.rr,
        }
    }

    fn components(self) -> [f64; 4] {
        [self.xx, self.xy, self.yy, self.rr]
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Sample {
    /// Exact material-frame state. The continuation fixture's numerical
    /// supports are omitted. Stock and ancestry belong to the live mesh.
    pub column: Column,
    pub angle_rad: f64,
    pub stress_over_e: Tensor,
    pub elastic: Tensor,
    pub plastic: Tensor,
}

impl Sample {
    fn project(column: &Column, angle_rad: f64) -> Self {
        let tensor = |ppm: i64, transverse: f64| {
            let xx = ppm as f64 / 1e6;
            Tensor {
                xx,
                xy: 0.,
                yy: transverse * xx,
                rr: transverse * xx,
            }
            .in_frame(angle_rad)
        };
        Self {
            column: column.clone(),
            angle_rad,
            stress_over_e: tensor(column.stress_over_e_ppm, 0.),
            elastic: tensor(column.elastic_ppm, -0.5),
            plastic: tensor(column.plastic_ppm, -0.5),
        }
    }

    // Only the two prescribed, independent columns. Stress traction on
    // opposite ends balances, lateral traction vanishes. No bonded interface.
    fn validate(&self, original: &Self) -> Result<f64, MeshError> {
        let invalid = MeshError::InvalidResolutionEvidence;
        if self.column != original.column || !self.angle_rad.is_finite() {
            return Err(invalid);
        }
        let mut worst = 0.0_f64;
        for (tensor, reference) in [
            (self.stress_over_e, original.stress_over_e),
            (self.elastic, original.elastic),
            (self.plastic, original.plastic),
        ] {
            let common = tensor.in_frame(-self.angle_rad);
            for (a, b) in common.components().into_iter().zip(reference.components()) {
                let error = (a - b).abs();
                if !error.is_finite() || error > 1e-15 {
                    return Err(invalid);
                }
                worst = worst.max(error);
            }
        }
        let c = &self.column;
        let stress = self.stress_over_e.in_frame(-self.angle_rad);
        let plastic = self.plastic.in_frame(-self.angle_rad);
        let elastic = self.elastic.in_frame(-self.angle_rad);
        let a = c.accumulated_ppm as f64 / 1e6;
        let height = 240.0 + 4500.0 * (elastic.rr + plastic.rr);
        if (stress.xx - elastic.xx).abs() > 1e-15
            || stress.xx.abs() > 0.001 + 0.5 * a + 1e-15
            || stress.xx * plastic.xx < 0.0
            || (height - c.solid_um as f64 / 1e6).abs() >= 0.005
        {
            return Err(invalid);
        }
        Ok(worst)
    }

    /// Prescribed elastic unloading from this retained record, without
    /// advancing the history cursor or creating geological events.
    pub fn unload(&self, year: u32) -> Option<Column> {
        if !(1000..=2000).contains(&year) {
            return None;
        }
        let delta = -self.column.stress_over_e_ppm * i64::from(year - 1000) / 1000;
        let mut result = self.column.loaded(&Model::prescribed(), delta);
        if result.phase == Phase::Unloading && year == 2000 {
            result.phase = Phase::Released;
        }
        Some(result)
    }
}

struct Projection {
    samples: [Sample; 2],
    max_error: f64,
}

pub struct FrozenStrip<'a> {
    history: &'a Continuation,
    mesh: CalculationMesh<'a>,
    field: CalculationMesh<'a>,
    supports: [CellId; 2],
    revisions: Vec<Projection>,
}

impl<'a> FrozenStrip<'a> {
    /// The tagged side of the supplied equal-area field partition carries
    /// the peak. The opposite side is the independent zero-load control.
    /// Supply the field cut from the left flank to the right in material
    /// order, regardless of how the individual geological edges are stored.
    pub fn new(
        base: &'a Subdivision,
        history: &'a Continuation,
        middle: FaceId,
        marker: CalculationMarker,
        partition: Cut,
    ) -> Result<Self, MeshError> {
        let peak = history.live();
        let mut loaded = peak.columns[Participant::Tension as usize].clone();
        let mut quiet = history.checkpoints()[0].columns[Participant::Tension as usize].clone();
        let invalid = MeshError::UnsupportedSupport(middle);
        let face = base.face(middle).ok_or_else(|| invalid.clone())?;
        if peak.year != 1000
            || base.date().elapsed_years != u64::from(peak.year)
            || base.date().revision != u64::from(peak.revision)
            || loaded.portions[1] != face.material
            || face.carrier != PlateMembership::Known(PlateId(u64::from(loaded.carrier)))
        {
            return Err(invalid);
        }
        // Join the physical profile to the two actual incident banks before
        // allocating calculation IDs. The outer face is not a profile end.
        let [left, _, right] = loaded.portions;
        for (endpoint, portion) in partition.into_iter().zip([left, right]) {
            let neighbor = base
                .incidence(endpoint.edge)
                .and_then(|banks| banks.into_iter().find(|bank| bank.face != middle))
                .and_then(|bank| base.face(bank.face));
            if !neighbor
                .is_some_and(|bank| bank.material == portion && bank.carrier == face.carrier)
            {
                return Err(invalid);
            }
        }
        let limits = Limits {
            area_m2: 0.0005,
            stock_kg: 0.0005,
            share: 0.00000625,
        };
        let stock = CellStock {
            cell: CellId::Root(middle),
            origin: face.material,
            layer: 0,
            kg: loaded
                .supports
                .iter()
                .map(|s| f64::from(s.tracer_g))
                .sum::<f64>()
                / 1000.,
        };
        let mesh = CalculationMesh::from_distributions(
            base,
            limits,
            vec![marker],
            [Distribution::Uniform(stock)],
        )?;
        let mut field = CalculationMesh::new(base, limits, vec![], vec![])?;
        let mut supports = field.split(middle, partition)?;
        let [a, b] = supports.map(|id| field.cell(id).unwrap().area_m2);
        let tagged = field
            .locate(marker.position, 0.)
            .map_err(|_| MeshError::Marker(marker.id))?;
        if (a - b).abs() > limits.area_m2
            || tagged.geology != Location::Face(middle)
            || tagged.cells.len() != 1
            || !supports.contains(&tagged.cells[0])
        {
            return Err(invalid);
        }
        if tagged.cells[0] != supports[0] {
            supports.swap(0, 1);
        }
        loaded.supports.clear();
        quiet.supports.clear();
        let samples = [loaded, quiet].map(|c| Sample::project(&c, 0.));
        let original = Projection {
            samples,
            max_error: 0.,
        };
        Ok(Self {
            history,
            mesh,
            field,
            supports,
            revisions: vec![original],
        })
    }

    /// The loaded side follows the tension events of this branch. The
    /// quiet control uses its initial material with no subsequent load.
    pub fn source(&self) -> &Continuation {
        self.history
    }

    pub fn mesh(&self) -> &CalculationMesh<'a> {
        &self.mesh
    }

    /// Indexed by calculation revision, including zero. The same field
    /// domains apply at every revision. Return both traces at their seam.
    pub fn read(&self, revision: usize, point: Direction) -> Option<Vec<&Sample>> {
        let projection = self.revisions.get(revision)?;
        let location = self.field.locate(point, 0.).ok()?;
        if location.geology != Location::Face(self.supports[0].parent_face()) {
            return None;
        }
        let mut result = Vec::new();
        for cell in location.cells {
            let index = self.supports.iter().position(|id| *id == cell)?;
            result.push(&projection.samples[index]);
        }
        Some(result)
    }

    pub fn max_tensor_error(&self, revision: usize) -> Option<f64> {
        Some(self.revisions.get(revision)?.max_error)
    }

    fn project(&self, angle: f64) -> Result<Projection, MeshError> {
        let samples = self
            .revisions
            .last()
            .unwrap()
            .samples
            .each_ref()
            .map(|s| Sample::project(&s.column, angle));
        let mut max_error = 0.0_f64;
        for (sample, original) in samples.iter().zip(&self.revisions[0].samples) {
            max_error = max_error.max(sample.validate(original)?);
        }
        Ok(Projection { samples, max_error })
    }

    /// Stage all material checks before the mesh's atomic publication.
    pub fn refine(&mut self, face: FaceId, cut: Cut, angle: f64) -> Result<[CellId; 2], MeshError> {
        let projection = self.project(angle)?;
        let children = self.mesh.split(face, cut)?;
        self.revisions.push(projection);
        Ok(children)
    }

    pub fn merge(
        &mut self,
        face: FaceId,
        stock: &[CellStock],
        angle: f64,
    ) -> Result<CellId, MeshError> {
        let projection = self.project(angle)?;
        // Both piecewise constant records survive over their entire original
        // domains. The only reconstruction error is the frame round trip.
        let error = ErrorInterval {
            lower: 0.,
            upper: projection.max_error,
        };
        let parent = self.mesh.coarsen(face, error, 1e-15, stock)?;
        self.revisions.push(projection);
        Ok(parent)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{HistoryId, HistoryIdentity};

    #[test]
    fn averaging_loses_relief_and_hardening_independently() {
        let mut history = Continuation::new(HistoryIdentity::root(HistoryId(50)));
        history.advance();
        history.advance();
        let initial = &history.checkpoints()[0].columns[0];
        let peak = &history.live().columns[0];
        for c in [initial, peak] {
            let original = Sample::project(c, 0.);
            let mut average = c.clone();
            average.plastic_ppm = 1000;
            let bad = Sample::project(&average, 0.);
            assert_eq!(bad.unload(2000).unwrap().solid_um, 237_750_000);
            assert!(bad.validate(&original).is_err());
            let mut hardening = c.clone();
            hardening.accumulated_ppm = 1000;
            let bad = Sample::project(&hardening, 0.);
            assert_eq!(
                bad.unload(2000).unwrap().solid_um,
                original.unload(2000).unwrap().solid_um
            );
            assert!(bad.validate(&original).is_err());
        }
        let reverse = &history.live().columns[1];
        let sample = Sample::project(reverse, 0.63);
        sample.validate(&Sample::project(reverse, 0.)).unwrap();
        let released = sample.unload(2000).unwrap();
        assert_eq!(
            (released.plastic_ppm, released.accumulated_ppm),
            (-2000, 2000)
        );
    }
}
