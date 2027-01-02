//! Read-only S0 inventory and a separate, bounded synthetic preflight.
//! Neither result authorizes world integration. No physical world calibration,
//! approved evolution rules or justified world D manifest exist yet.
pub mod contract;
pub mod strip;
use crate::{
    HistoryIdentity, MaterialId,
    geometry::Date,
    initial_world::{DATE, Followed, InitialWorld, ReadError, Slab, Zone},
};
use contract::{Contract, upper_sum};
use num_rational::BigRational as Exact;
use num_traits::{Signed, ToPrimitive, Zero};

#[derive(Debug)]
pub struct BlockedWorld<'a> {
    pub profile: &'static str,
    pub marker: Followed,
    pub zones: &'a [Zone],
    pub slabs: &'a [Slab],
    pub missing: &'static [&'static str],
}

/// Return observed H, W, solid and water with their original knowledge states.
/// A connection is eligible only. There is deliberately no synthetic override.
pub fn inspect(world: &InitialWorld) -> Result<BlockedWorld<'_>, ReadError> {
    Ok(BlockedWorld {
        profile: world.profile(),
        marker: world.follow(DATE, world.tracked_marker())?,
        zones: world.zones(),
        slabs: world.slabs(),
        missing: &[
            "dated slab geometry, density and coupling",
            "traction",
            "basal and external reactions",
            "signed cut, section and global force and moment closure",
            "initial stress tensor",
            "physical clock",
            "thermal calibration and transport",
            "material calibration and evolution",
            "thickness, vertical support and feedback",
            "world approvals and justified D registration",
        ],
    })
}

fn positive(x: f64) -> bool {
    x.is_finite() && x > 0.
}
fn nonnegative(x: f64) -> bool {
    x.is_finite() && x >= 0.
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Term {
    Known(f64),
    Assumed(f64),
    Disabled,
    Absent,
    Unknown,
}

impl Term {
    fn known(self) -> Option<f64> {
        match self {
            Self::Known(x) if x.is_finite() => Some(x),
            _ => None,
        }
    }
    // Only optional contributions may be explicitly switched off or absent.
    fn optional_load(self) -> Option<f64> {
        match self {
            Self::Disabled | Self::Absent => Some(0.),
            _ => self.known(),
        }
    }
}

/// Both participants must identify the same dated, tension-positive SI strip.
/// x is inland, y transverse. Forces act along x, moments about z.
#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq)]
pub struct Section {
    pub identity: HistoryIdentity,
    pub date: Date,
    pub material: MaterialId,
    pub frame: u64,
    pub inland_axis: [i8; 3],
    pub pressure_pa: f64,
}

#[derive(Clone, Copy, Debug)]
pub enum Transfer {
    Uniform,
    /// Alternative representation of the same resultant, never additive.
    Edge {
        force_n: f64,
        moment_nm: f64,
    },
}

/// Flat strip. The dated connected and coupled slab projects onto [start,end].
/// The lower partner is outside this free body. Its traction acts exactly once.
/// Other loads are collinear except for the far reaction at y = offset.
#[derive(Clone, Copy, Debug)]
pub struct Loads {
    pub section: Section,
    pub connected: Term,
    pub density_excess_kg_m3: Term,
    pub coupling: Term,
    pub footprint_m: [f64; 2],
    pub cut_m: f64,
    pub contact_area_m2: f64,
    pub traction_pa: Term,
    pub transfer: Transfer,
    pub basal_n: Term,
    pub before_n: Term,
    pub behind_n: Term,
    pub offset_m: f64,
    /// Absolute uncertainty including geometry, traction, reaction and rounding.
    pub near_error_n: f64,
    pub far_error_n: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cut {
    pub force_n: f64,
    pub error_n: f64,
    pub global_n: f64,
    pub global_nm: f64,
}

// Knuth TwoSum. For a finite sum, the second component is the exact
// signed remainder lost when rounding the first component.
fn two_sum(a: f64, b: f64) -> (f64, f64) {
    let sum = a + b;
    let virtual_b = sum - a;
    (sum, (a - (sum - virtual_b)) + (b - virtual_b))
}

// Preserve each binary64 input exactly in this bounded preflight. Use
// rounded values only for display, never to choose the constitutive regime.
fn exact(x: f64) -> Option<Exact> {
    Exact::from_float(x)
}

fn reading(x: &Exact) -> Option<f64> {
    let v = x.to_f64()?;
    (v.is_finite() && (v != 0. || x.is_zero())).then_some(v)
}

fn representable(x: &Exact) -> Option<f64> {
    let v = reading(x)?;
    (exact(v)? == *x).then_some(v)
}

// Least binary64 upper enclosure for a nonnegative rational. The D
// registration compares its finite budgets against this bound.
fn ceiling(x: &Exact) -> f64 {
    let v = x.to_f64().unwrap_or(f64::INFINITY);
    if exact(v).is_some_and(|rounded| rounded < *x) {
        v.next_up()
    } else {
        v
    }
}

impl Loads {
    fn resolve(self) -> Option<Cut> {
        let [a, b] = self.footprint_m;
        let coupling = self.coupling.known()?;
        if self.connected.known()? != 1.
            || !positive(self.density_excess_kg_m3.known()?)
            || !positive(coupling)
            || coupling > 1.
            || !a.is_finite()
            || !b.is_finite()
            || !positive(b - a)
            || !self.cut_m.is_finite()
            || !positive(self.contact_area_m2)
            || !nonnegative(self.near_error_n)
            || !nonnegative(self.far_error_n)
        {
            return None;
        }
        // Traction is already the transmitted traction, not a deep pull.
        let total = exact(self.traction_pa.known()?)? * exact(self.contact_area_m2)?;
        let applied = match self.transfer {
            Transfer::Uniform if self.cut_m <= a => Exact::zero(),
            Transfer::Uniform if self.cut_m >= b => total.clone(),
            Transfer::Uniform => {
                let distance = exact(self.cut_m)? - exact(a)?;
                let width = exact(b)? - exact(a)?;
                // Preserve the strip's exact-distance and exact-share requirements.
                representable(&distance)?;
                representable(&width)?;
                let share = &total * distance / width;
                representable(&share)?;
                share
            }
            Transfer::Edge { force_n, moment_nm }
                if self.cut_m >= b && exact(force_n)? == total && moment_nm == 0. =>
            {
                total.clone()
            }
            _ => return None,
        };
        let near = exact(self.basal_n.optional_load()?)? + exact(self.before_n.optional_load()?)?;
        let far = exact(self.behind_n.known()?)?;
        let moment = -exact(self.offset_m)? * &far;
        Some(Cut {
            force_n: -representable(&(&near + applied))?,
            error_n: self.near_error_n,
            global_n: representable(&(near + total + far))?,
            global_nm: reading(&moment)?,
        })
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Range {
    pub low: f64,
    pub high: f64,
}

impl Range {
    fn contains(self, x: f64) -> bool {
        self.low.is_finite() && self.high.is_finite() && self.low <= x && x <= self.high
    }
}

/// Homogeneous dry, uniaxial, initially stress-free comparison only.
/// Fixed exposure and state, instantaneous support, diagnostic relief.
#[derive(Clone, Copy, Debug)]
pub struct Response {
    pub section: Section,
    pub mean_axial_stress_supported: bool,
    pub area_m2: Term,
    pub initial_stress_pa: Term,
    pub modulus_pa: f64,
    pub hardening_pa: f64,
    pub yield_pa: Range,
    pub temperature_k: Term,
    pub thermal_range_k: Range,
    pub pressure_range_pa: Range,
    pub fixed_exposure_supported: bool,
    pub fixed_material_supported: bool,
    pub distortion_limit: f64,
    pub thickness_m: Term,
    pub density_kg_m3: Term,
    pub instantaneous_support: bool,
    pub feedback: Term,
    pub solid_m: f64,
    pub water_m: f64,
    pub seconds_per_year: Term,
    pub valid_years: Range,
    pub rate_range_per_s: Range,
    /// Illustrative linear steady creep at peak, independent of hardening.
    pub peak_creep_per_s: Term,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Ordered {
    pub peak_pa: f64,
    pub elastic_recovery: f64,
    pub signed_plastic: f64,
    pub accumulated_plastic: f64,
}

#[derive(Debug, Default, PartialEq)]
pub struct Report {
    pub cut: Option<Cut>,
    pub ordered: Option<Ordered>,
    pub creep_remainder: Option<f64>,
    pub issues: Vec<&'static str>,
}

struct Envelope {
    ordered: Ordered,
    stress_error: Exact,
    margin_error: Exact,
    strain_error: Exact,
    peak_slope: Exact,
}

impl Response {
    fn ordered(self, cut: Cut) -> Option<Envelope> {
        let area = self.area_m2.known()?;
        let t = self.temperature_k.known()?;
        let p = self.section.pressure_pa;
        if !self.mean_axial_stress_supported
            || !positive(area)
            || self.initial_stress_pa.known()? != 0.
            || !positive(self.modulus_pa)
            || !positive(self.hardening_pa)
            || !positive(self.yield_pa.low)
            || !self.yield_pa.contains(self.yield_pa.low)
            || !positive(t)
            || !self.thermal_range_k.contains(t)
            || !nonnegative(p)
            || !self.pressure_range_pa.contains(p)
            || !self.fixed_exposure_supported
            || !self.fixed_material_supported
            || !positive(self.distortion_limit)
            || self.distortion_limit >= 1.
        {
            return None;
        }
        let area = exact(area)?;
        let peak = exact(cut.force_n)? / &area;
        let stress_error = exact(cut.error_n)? / area;
        let max = peak.abs() + &stress_error;
        let min = peak.abs() - &stress_error;
        let low = exact(self.yield_pa.low)?;
        let high = exact(self.yield_pa.high)?;
        let yields = max > low;
        // A threshold interval may establish yielding without determining
        // a unique remainder. Equality alone is still elastic.
        if yields && (min <= high || low != high) {
            return None;
        }
        let modulus = exact(self.modulus_pa)?;
        let hardening = exact(self.hardening_pa)?;
        let plastic = |stress: Exact| (stress - &low).max(Exact::zero()) / &hardening;
        if &max / &modulus + plastic(max.clone()) > exact(self.distortion_limit)? {
            return None;
        }
        let peak_pa = reading(&peak)?;
        let accumulated_plastic = reading(&plastic(peak.abs()))?;
        // After yield, the slope gains the plastic compliance, including
        // when the rounded peak would appear equal to the threshold.
        let slope = |stress: &Exact| {
            let elastic = stress / &modulus;
            if yields {
                elastic + stress / &hardening
            } else {
                elastic
            }
        };
        Some(Envelope {
            ordered: Ordered {
                peak_pa,
                elastic_recovery: reading(&(peak / &modulus))?,
                signed_plastic: accumulated_plastic.copysign(peak_pa),
                accumulated_plastic,
            },
            peak_slope: slope(&max),
            strain_error: slope(&stress_error),
            margin_error: &stress_error + (high - low),
            stress_error,
        })
    }

    fn creep(self, envelope: &Envelope, years: f64) -> Option<f64> {
        let seconds = self.seconds_per_year.known()?;
        let rate = self.peak_creep_per_s.known()?;
        if !positive(seconds)
            || !positive(years)
            || !nonnegative(rate)
            || !self.rate_range_per_s.contains(0.)
            || !self.rate_range_per_s.contains(rate)
            || (envelope.ordered.peak_pa == 0. && rate != 0.)
        {
            return None;
        }
        let ramp = exact(years)? * exact(seconds)? / exact(2.)?;
        let strain = exact(rate)? * &ramp;
        if reading(&ramp).is_none()
            || envelope.peak_slope > exact(self.rate_range_per_s.high)? * ramp
            || strain > exact(self.distortion_limit)?
        {
            return None;
        }
        Some(reading(&strain)?.copysign(envelope.ordered.peak_pa))
    }
}

/// Check the synthetic manifest without stepping or mutating a history.
/// Empty issues means only that this control is complete.
pub fn synthetic(loads: Loads, r: Response, d: &Contract) -> Report {
    check_control(loads, r, d, true)
}

fn check_control(loads: Loads, r: Response, d: &Contract, include_creep: bool) -> Report {
    let mut report = Report::default();
    let issues = &mut report.issues;
    d.check(issues);
    let year = r.section.date.elapsed_years as f64;
    let horizon = d.caps.horizon_years;
    // Only a positive remainder at the inclusive upper endpoint overruns
    // it. Advancing every rounded sum by one ULP would reject exact fits.
    let (end, remainder) = two_sum(year, horizon);
    let valid = year as u128 == u128::from(r.section.date.elapsed_years)
        && r.valid_years.contains(year)
        && r.valid_years.contains(end)
        && (end < r.valid_years.high || remainder <= 0.)
        && positive(horizon)
        && end > year;
    if !valid {
        issues.push("validity interval");
    }
    if !r.thickness_m.known().is_some_and(positive)
        || !r.density_kg_m3.known().is_some_and(positive)
        || !r.instantaneous_support
        || r.feedback != Term::Disabled
        || !r.solid_m.is_finite()
        || !r.water_m.is_finite()
    {
        issues.push("column, support or feedback");
    }
    let Some(cut) = loads.resolve() else {
        issues.push("unsupported transfer or reactions");
        return report;
    };
    report.cut = Some(cut);
    let error = upper_sum(loads.near_error_n, loads.far_error_n);
    // Check the moment before rounding it for the diagnostic cut.
    let torque = exact(loads.offset_m.abs()).and_then(|arm| {
        let force = exact(loads.behind_n.known()?.abs())? + exact(loads.far_error_n)?;
        Some(ceiling(&(arm * force)))
    });
    let before_balance = issues.len();
    if !d.force_n.closes(cut.global_n, error) {
        issues.push("force balance");
    }
    if !torque.is_some_and(|bound| d.torque_nm.closes(bound, 0.)) {
        issues.push("moment balance");
    }
    if cut.error_n > 0. && cut.force_n.abs() <= cut.error_n {
        issues.push("ambiguous cut sign");
    }
    if loads.section != r.section || r.section.inland_axis != [1, 0, 0] {
        issues.push("section mismatch");
    }
    if !valid || issues.len() != before_balance {
        return report;
    }
    if !d.load_n.covers_input(cut.error_n) {
        issues.push("load uncertainty exceeds registration");
    }
    if let Some(envelope) = r.ordered(cut) {
        report.ordered = Some(envelope.ordered);
        if !d.stress_pa.covers_input(ceiling(&envelope.stress_error))
            || !d
                .yield_margin_pa
                .covers_input(ceiling(&envelope.margin_error))
            || !d.strain.covers_input(ceiling(&envelope.strain_error))
        {
            issues.push("response uncertainty exceeds registration");
        }
        if !include_creep {
            return report;
        }
        report.creep_remainder = r.creep(&envelope, horizon);
        if report.creep_remainder.is_none() {
            issues.push("clock or creep regime");
        }
    } else {
        issues.push("stress, material, exposure or yield unresolved");
    }
    report
}
