//! Closed, homogeneous 100 km strip under known collinear end forces.
//! Dates label ordered stages of the synthetic experiment only. No clock,
//! creep, world evolution, redistribution or relief feedback.
use super::{Contract, Exact, Loads, Response, Section, check_control, exact, reading};
use crate::{MaterialId, geometry::PlateId};
use num_traits::{Signed, Zero};

#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Law {
    ElasticControl,
    Hardening,
}

/// Provenance for Y0. The optional matched trial uses two hypothetical
/// compositions with fixed structure. No mineral ordering is implied.
#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq)]
pub enum Strength {
    Specified,
    Trial {
        composition: Composition,
        damage: f64,
    },
}

#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Composition {
    A,
    B,
}

impl Strength {
    /// Synthetic substitutions only. Intact S = 3 or 6 Pa at 500 K.
    /// g(D) = 1 - D/2 and f(T) = 1 - (T - 500 K)/200 K.
    /// Require agreement with the exact point supplied to preflight.
    fn matches(self, temperature_k: f64, yield_pa: f64) -> Option<bool> {
        let Self::Trial {
            composition,
            damage,
        } = self
        else {
            return Some(true);
        };
        if !(0. ..=1.).contains(&damage) || !(500. ..=600.).contains(&temperature_k) {
            return None;
        }
        let intact = match composition {
            Composition::A => 3.,
            Composition::B => 6.,
        };
        let damage_factor = exact(1.)? - exact(damage)? / exact(2.)?;
        let thermal_factor = (exact(700.)? - exact(temperature_k)?) / exact(200.)?;
        Some(exact(intact)? * damage_factor * thermal_factor == exact(yield_pa)?)
    }
}

/// The central support is section.material. The same homogeneous solution
/// applies in the two bonded flanks. Keep their incidence in reference order.
#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq)]
pub struct Support {
    pub section: Section,
    pub carrier: PlateId,
    pub strength: Strength,
    pub neighbors: [MaterialId; 2],
}

/// Piecewise linear force history, normalized to the balanced reference cut.
/// The sign may reverse. Each turning point must be present in the input.
#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct Stage {
    pub year: u64,
    pub per_mille: i16,
}

#[derive(serde::Serialize, Clone, Debug, PartialEq)]
pub struct Record {
    pub support: Support,
    pub stage: Stage,
    pub law: Law,
    pub temperature_k: f64,
    pub initial_resistance_pa: f64,
    pub force_n: f64,
    pub stress_pa: f64,
    pub resistance_pa: f64,
    pub elastic: f64,
    /// Signed elastic strain recovered since the largest load on this branch
    /// is available by differencing elastic readings. This increment counts
    /// only the unloading part of the current segment.
    pub recovered_increment: f64,
    pub signed_plastic: f64,
    pub accumulated_plastic: f64,
    pub transverse: f64,
    pub thickness_m: f64,
    pub solid_m: f64,
    pub water_m: f64,
    pub plastic_work_j: f64,
    pub elastic_energy_j: f64,
    pub external_work_j: f64,
    pub work_residual_j: f64,
}

impl Record {
    pub fn stretch(&self) -> f64 {
        1. + (self.elastic + self.signed_plastic)
    }
    pub fn follow_m(&self, reference_m: f64) -> f64 {
        self.stretch() * reference_m
    }
    pub fn reference_at_m(&self, site_m: f64) -> f64 {
        site_m / self.stretch()
    }
    pub fn above_water_m(&self) -> f64 {
        self.solid_m - self.water_m
    }
}

/// Solve in material axes. Use exact arithmetic through each regime change,
/// then round once per reported value. Reject uncertain inputs for this
/// point-valued history even when preflight could bound their peak.
/// The dry Airy fixture fixes crust/mantle density ratio at 0.85.
pub fn solve(
    loads: Loads,
    r: Response,
    d: &Contract,
    support: Support,
    law: Law,
    stages: &[Stage],
) -> Option<Vec<Record>> {
    let report = check_control(loads, r, d, false);
    let cut = report.cut?;
    let temperature_k = r.temperature_k.known()?;
    let [left, right] = support.neighbors;
    if !report.issues.is_empty()
        || report.ordered.is_none()
        || !support.strength.matches(temperature_k, r.yield_pa.low)?
        || support.section != r.section
        || left == right
        || [left, right].contains(&r.section.material)
        || cut.global_n != 0.
        || cut.global_nm != 0.
        || cut.error_n != 0.
        || loads.far_error_n != 0.
        || loads.offset_m != 0.
        || loads.cut_m < loads.footprint_m[1]
        || r.yield_pa.low != r.yield_pa.high
        || stages.first()
            != Some(&Stage {
                year: r.section.date.elapsed_years,
                per_mille: 0,
            })
        || stages.windows(2).any(|s| s[0].year >= s[1].year)
        || stages.len() - 1 > d.caps.accepted_steps as usize
        || Exact::from_integer((stages.last()?.year - stages[0].year).into())
            > exact(d.caps.horizon_years)?
    {
        return None;
    }
    let area = exact(r.area_m2.known()?)?;
    let volume = &area * exact(100_000.)?;
    let e = exact(r.modulus_pa)?;
    let k = exact(r.hardening_pa)?;
    let y0 = exact(r.yield_pa.low)?;
    let h0 = exact(r.thickness_m.known()?)?;
    let two = exact(2.)?;
    let mut previous = Exact::zero();
    let mut accumulated = Exact::zero();
    let mut plastic = Exact::zero();
    let mut plastic_work = Exact::zero();
    let mut external = Exact::zero();
    let mut records = Vec::with_capacity(stages.len());
    for &stage in stages {
        if stage.per_mille.unsigned_abs() > 1000 {
            return None;
        }
        let force = exact(cut.force_n)? * exact(f64::from(stage.per_mille))? / exact(1000.)?;
        let stress = &force / &area;
        let elastic = &stress / &e;
        let recovered = if previous.signum() != stress.signum() {
            previous.clone()
        } else if previous.abs() > stress.abs() {
            &previous - &stress
        } else {
            Exact::zero()
        };
        let resistance = &y0 + &k * &accumulated;
        // Integrate end-force work as trapezoids in displacement, splitting
        // exactly at signed yield even if the supplied step crosses zero.
        let mut start = previous.clone();
        let mut increment = Exact::zero();
        if law == Law::Hardening && stress.abs() > resistance {
            let onset = stress.signum() * &resistance;
            external += (&previous + &onset) * (&onset - &previous) / (&two * &e);
            start = onset;
            let da = (stress.abs() - &resistance) / &k;
            increment = stress.signum() * &da;
            plastic += &increment;
            plastic_work += (&resistance + &k * &da / &two) * &da;
            accumulated += da;
        }
        external += (&start + &stress) * ((&stress - &start) / &e + increment) / &two;
        let stored = &stress * &elastic / &two;
        let residual = reading(&((&external - &stored - &plastic_work) * &volume))?;
        let axial = &elastic + &plastic;
        if axial.abs() > exact(r.distortion_limit)? || !d.work_j.closes(residual, 0.) {
            return None;
        }
        let transverse = -axial / &two;
        let dh = &h0 * &transverse;
        let solid = exact(r.solid_m)? + &dh * exact(15.)? / exact(100.)?;
        reading(&(&solid - exact(r.water_m)?))?;
        records.push(Record {
            support,
            stage,
            law,
            temperature_k,
            initial_resistance_pa: r.yield_pa.low,
            force_n: reading(&force)?,
            stress_pa: reading(&stress)?,
            resistance_pa: reading(&(&y0 + &k * &accumulated))?,
            elastic: reading(&elastic)?,
            recovered_increment: reading(&(recovered / &e))?,
            signed_plastic: reading(&plastic)?,
            accumulated_plastic: reading(&accumulated)?,
            transverse: reading(&transverse)?,
            thickness_m: reading(&(&h0 + dh))?,
            solid_m: reading(&solid)?,
            water_m: r.water_m,
            plastic_work_j: reading(&(&plastic_work * &volume))?,
            elastic_energy_j: reading(&(stored * &volume))?,
            external_work_j: reading(&(&external * &volume))?,
            work_residual_j: residual,
        });
        previous = stress;
    }
    Some(records)
}
