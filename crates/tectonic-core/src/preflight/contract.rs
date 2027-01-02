//! D registration for the closed strip vocabulary. No seed or measured outcome
//! is an input to registration. All distances in metres, all times in years.
use super::{nonnegative, positive};

#[derive(serde::Serialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Basis {
    SyntheticPrior,
    GeometryFixture,
    ArithmeticFixture,
    ObservedOutcome,
    Unjustified,
}

#[derive(serde::Serialize, Clone, Copy, Debug)]
pub struct Errors {
    pub input: f64,
    pub model: f64,
    pub space: f64,
    pub time_and_event: f64,
    pub transfer: f64,
    pub solver: f64,
    pub rounding: f64,
    pub reference: f64,
}

impl Errors {
    fn total(self) -> Option<f64> {
        [
            self.input,
            self.model,
            self.space,
            self.time_and_event,
            self.transfer,
            self.solver,
            self.rounding,
            self.reference,
        ]
        .into_iter()
        .try_fold(0., |sum, e| nonnegative(e).then(|| upper_sum(sum, e)))
    }
}

// Round outward even when a small addend would disappear.
pub(super) fn upper_sum(a: f64, b: f64) -> f64 {
    let (sum, tail) = super::two_sum(a, b);
    if tail > 0. { sum.next_up() } else { sum }
}

#[derive(serde::Serialize, Clone, Copy, Debug)]
pub struct Contrast {
    pub minimum: f64,
    /// Independent absolute bounds for both operands of each comparison.
    pub reconstruction: [Errors; 2],
    pub repeat: [Errors; 2],
}

impl Contrast {
    pub(super) fn covers_input(self, bound: f64) -> bool {
        [self.repeat, self.reconstruction]
            .into_iter()
            .flatten()
            .all(|e| e.input >= bound)
    }

    fn resolves(self, shared_min: f64, extra: f64) -> bool {
        positive(self.minimum)
            && [self.reconstruction, self.repeat]
                .into_iter()
                .all(|[a, b]| {
                    a.total()
                        .zip(b.total())
                        .is_some_and(|(x, y)| upper_sum(upper_sum(x, y), extra) * 4. < shared_min)
                })
    }
}

#[derive(serde::Serialize, Clone, Copy, Debug)]
pub struct Balance {
    pub limit: f64,
    pub uncertainty: [f64; 2],
}

impl Balance {
    pub(super) fn closes(self, residual: f64, extra: f64) -> bool {
        let [a, b] = self.uncertainty;
        positive(self.limit)
            && nonnegative(a)
            && nonnegative(b)
            && nonnegative(extra)
            && upper_sum(upper_sum(residual.abs(), extra), upper_sum(a, b)) < self.limit
    }
}

#[derive(serde::Serialize, Clone, Copy, Debug)]
pub struct Caps {
    pub horizon_years: f64,
    pub step_years: f64,
    pub spacing_m: f64,
    pub iterations: u64,
    pub retries: u64,
    pub cells: u64,
    pub accepted_steps: u64,
    pub event_groups: u64,
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct Contract {
    pub basis: Basis,
    pub justification: String,
    pub generator: String,
    pub model: String,
    pub law: String,
    pub build: String,
    pub reduction_order: String,
    pub rules: String,
    pub caps: Caps,
    pub clearance_m: Contrast,
    pub width_m: Contrast,
    pub event_years: Contrast,
    pub strain: Contrast,
    pub shear_rad: Contrast,
    pub solid_m: Contrast,
    pub water_m: Contrast,
    pub stress_pa: Contrast,
    pub yield_margin_pa: Contrast,
    pub load_n: Contrast,
    pub temperature_k: Contrast,
    pub thickness_m: Contrast,
    pub stock_kg: Contrast,
    pub area_m2: Contrast,
    /// Independently enclosed boundary band and quadrature for each side.
    pub boundary_m2: [f64; 2],
    pub quadrature_m2: [f64; 2],
    pub force_n: Balance,
    pub torque_nm: Balance,
    pub work_j: Balance,
    pub mass_kg: Balance,
    pub work_residual_j: f64,
    pub mass_residual_kg: f64,
}

impl Contract {
    pub fn dates(&self) -> [f64; 3] {
        let t = self.caps.horizon_years;
        [0., t / 2., t]
    }

    pub(super) fn check(&self, issues: &mut Vec<&'static str>) {
        if self.basis != Basis::SyntheticPrior
            || [
                &self.justification,
                &self.generator,
                &self.model,
                &self.law,
                &self.build,
                &self.reduction_order,
                &self.rules,
            ]
            .iter()
            .any(|s| s.trim().is_empty())
        {
            issues.push("registration provenance or versions");
        }
        let c = self.caps;
        if !positive(c.horizon_years)
            || !positive(c.horizon_years / 2.)
            || !positive(c.step_years)
            || c.step_years > c.horizon_years
            || !positive(c.spacing_m)
            || c.spacing_m * 4. > self.width_m.minimum
            || [
                c.iterations,
                c.retries,
                c.cells,
                c.accepted_steps,
                c.event_groups,
            ]
            .contains(&0)
        {
            issues.push("run caps or spatial sampling");
        }
        let position = self.clearance_m.minimum.min(self.width_m.minimum);
        let stress = self.stress_pa.minimum.min(self.yield_margin_pa.minimum);
        for (name, q, min) in [
            ("clearance", self.clearance_m, position),
            ("width", self.width_m, position),
            ("stress", self.stress_pa, stress),
            ("yield margin", self.yield_margin_pa, stress),
            ("event", self.event_years, self.event_years.minimum),
            ("strain", self.strain, self.strain.minimum),
            ("shear", self.shear_rad, self.shear_rad.minimum),
            ("solid", self.solid_m, self.solid_m.minimum),
            ("water", self.water_m, self.water_m.minimum),
            ("load", self.load_n, self.load_n.minimum),
            (
                "temperature",
                self.temperature_k,
                self.temperature_k.minimum,
            ),
            ("thickness", self.thickness_m, self.thickness_m.minimum),
            ("stock", self.stock_kg, self.stock_kg.minimum),
        ] {
            if !q.resolves(min, 0.) {
                issues.push(name);
            }
        }
        let area = self
            .boundary_m2
            .into_iter()
            .chain(self.quadrature_m2)
            .try_fold(0., |s, e| nonnegative(e).then(|| upper_sum(s, e)));
        if !area.is_some_and(|e| self.area_m2.resolves(self.area_m2.minimum, e)) {
            issues.push("area enclosure");
        }
        if !self.work_j.closes(self.work_residual_j, 0.) {
            issues.push("work balance");
        }
        if !self.mass_kg.closes(self.mass_residual_kg, 0.) {
            issues.push("stock balance");
        }
    }
}
