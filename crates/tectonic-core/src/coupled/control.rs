//! Frozen IMP-11 synthetic prior. Never a source of world inputs.
use crate::{
    HistoryId, HistoryIdentity, MaterialId,
    initial_world::DATE,
    preflight::{contract::*, *},
};
use Term::{Absent, Disabled, Known};

pub fn contrast(minimum: f64) -> Contrast {
    let e = Errors {
        input: minimum / 256.,
        model: 0.,
        space: 0.,
        time_and_event: 0.,
        transfer: 0.,
        solver: 0.,
        rounding: 0.,
        reference: 0.,
    };
    Contrast {
        minimum,
        reconstruction: [e; 2],
        repeat: [e; 2],
    }
}

pub fn control() -> (Loads, Response, Contract) {
    let section = Section {
        identity: HistoryIdentity::root(HistoryId(1)),
        date: DATE,
        material: MaterialId(1),
        frame: 1,
        inland_axis: [1, 0, 0],
        pressure_pa: 100.,
    };
    let loads = Loads {
        section,
        connected: Known(1.),
        density_excess_kg_m3: Known(10.),
        coupling: Known(1.),
        footprint_m: [1., 3.],
        cut_m: 4.,
        contact_area_m2: 2.,
        traction_pa: Known(-6.),
        transfer: Transfer::Uniform,
        basal_n: Absent,
        before_n: Known(0.),
        behind_n: Known(12.),
        offset_m: 0.,
        near_error_n: 0.,
        far_error_n: 0.,
    };
    let response = Response {
        section,
        mean_axial_stress_supported: true,
        area_m2: Known(3.),
        initial_stress_pa: Known(0.),
        modulus_pa: 2000.,
        hardening_pa: 1000.,
        yield_pa: Range { low: 2., high: 2. },
        temperature_k: Known(500.),
        thermal_range_k: Range {
            low: 400.,
            high: 600.,
        },
        pressure_range_pa: Range {
            low: 80.,
            high: 120.,
        },
        fixed_exposure_supported: true,
        fixed_material_supported: true,
        distortion_limit: 0.01,
        thickness_m: Known(30000.),
        density_kg_m3: Known(2800.),
        instantaneous_support: true,
        feedback: Disabled,
        solid_m: 240.,
        water_m: 0.,
        seconds_per_year: Known(10.),
        valid_years: Range {
            low: 0.,
            high: 4000.,
        },
        rate_range_per_s: Range {
            low: 0.,
            high: 0.01,
        },
        peak_creep_per_s: Known(1e-7),
    };
    let balance = Balance {
        limit: 0.1,
        uncertainty: [0.001; 2],
    };
    let d = Contract {
        basis: Basis::SyntheticPrior,
        justification: "analytic strip controls only".into(),
        generator: "strip-1".into(),
        model: "uniform-1".into(),
        law: "hardening-1".into(),
        build: "strip-build-1".into(),
        reduction_order: "near then far v1".into(),
        rules: "D-1".into(),
        caps: Caps {
            horizon_years: 2000.,
            step_years: 10.,
            spacing_m: 1.,
            iterations: 100,
            retries: 4,
            cells: 10000,
            accepted_steps: 1000,
            event_groups: 40,
        },
        clearance_m: contrast(8.),
        width_m: contrast(4.),
        event_years: contrast(1.),
        strain: contrast(0.001),
        shear_rad: contrast(0.001),
        solid_m: contrast(1.),
        water_m: contrast(1.),
        stress_pa: contrast(2.),
        yield_margin_pa: contrast(1.),
        load_n: contrast(2.),
        temperature_k: contrast(1.),
        thickness_m: contrast(1.),
        stock_kg: contrast(1.),
        area_m2: contrast(4.),
        boundary_m2: [0.1; 2],
        quadrature_m2: [0.1; 2],
        force_n: balance,
        torque_nm: balance,
        work_j: balance,
        mass_kg: balance,
        work_residual_j: 0.,
        mass_residual_kg: 0.,
    };
    (loads, response, d)
}
