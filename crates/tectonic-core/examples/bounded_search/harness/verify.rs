//! Evidence sources for the controlled matrix. A zero exit with a filtered
//! or ignored test cannot supply a receipt. Do not retain timing noise.
use super::evidence::Finding;
use serde::Serialize;
use std::process::Command;

pub const ROWS: [(&str, &[&str]); 10] = [
    (
        "Start",
        &[
            "independent_vector_inventory_replays_for_both_seeds_and_changes_intrinsic_shape",
            "independent_cratons_are_inland_holes_in_one_common_crust",
            "initial_world::fronts::tests::inherited_contacts_survive_every_loop_origin_and_orientation",
            "initial_world::fronts::tests::equatorial_sections_survive_a_split_bend_and_reversal",
            "seed_64_is_observable_but_blocked",
        ],
    ),
    (
        "Inherited ocean",
        &[
            "the_ocean_has_material_without_a_global_plate_or_a_far_side_seam",
            "refining_a_coastal_portion_preserves_all_geological_readings",
            "fronts_have_closed_proper_intervals_and_water_only_moves_the_shore",
        ],
    ),
    (
        "Observation",
        &[
            "history::tests::fixed_site_and_material_on_both_maps",
            "seam_rotation_shear_and_shortening",
            "yield_reversal_and_duration",
        ],
    ),
    (
        "Spatial comparison",
        &[
            "frozen_peak_retains_both_histories_across_rotated_cuts_and_neighbor_changes",
            "calculation_cut_on_frozen_strip_preserves_coverage_and_each_stock",
            "rigid_seam_rotation_requires_resolved_offsets",
        ],
    ),
    (
        "Query counterexample",
        &[
            "two_105_km_profiles_and_taper",
            "a_dated_strip_keeps_location_and_material_marker_distinct",
        ],
    ),
    (
        "Terrain",
        &[
            "history::tests::backward_after_eviction_height_water_and_inverse_gaps",
            "balanced_strip_refinement_and_concurrent_relief",
        ],
    ),
    (
        "Positive (controlled only)",
        &[
            "strict_two_sided_d_and_finite_registration",
            "independent_triggers_and_atomic_exhaustion",
        ],
    ),
    (
        "Repeat",
        &[
            "branches_cut_twins_and_restart",
            "adaptive_conflict_and_shared_missing_event",
        ],
    ),
    (
        "Counterexample",
        &[
            "matched_material_controls_and_limits",
            "same_intake_does_not_determine_force_or_moment",
        ],
    ),
    (
        "Causal check",
        &[
            "four_controls_and_cut_twins_preserve_the_other_sources",
            "neither",
            "neither_cut",
            "subduction",
            "subduction_cut",
            "heat",
            "heat_cut",
            "both",
            "both_cut",
        ],
    ),
];

pub const MODES: [&str; 10] = [
    "half time",
    "half space",
    "rotate",
    "joint",
    "fresh",
    "fresh + read",
    "S0",
    "S0 + read",
    "mid",
    "mid + read",
];

#[derive(Debug, Default, Serialize)]
pub struct Audit {
    pub passed: Vec<String>,
    pub modes: Vec<String>,
    pub failure: Option<Finding>,
}

impl Audit {
    pub fn check(&self) -> Result<(), Finding> {
        if let Some(reason) = &self.failure {
            return Err(reason.clone());
        }
        for (row, names) in ROWS {
            for name in names {
                if self.passed.iter().filter(|n| n == name).count() != 1 {
                    return Err(Finding::Gap(format!("{row}: missing or duplicate {name}")));
                }
            }
        }
        if self.modes != MODES {
            return Err(Finding::Gap(format!(
                "incomplete refinement or replay: {:?}",
                self.modes
            )));
        }
        Ok(())
    }
}

pub fn controls() -> Audit {
    let mut audit = Audit::default();
    let result = Command::new("cargo")
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .args([
            "test",
            "--locked",
            "-p",
            "tectonic-core",
            "--lib",
            "--test",
            "vector_world",
            "--test",
            "spherical_geometry",
            "--test",
            "preflight",
            "--test",
            "drivers",
            "--test",
            "material_response",
            "--test",
            "coupled_interval",
            "--test",
            "adaptive_interval",
            "--",
            "--exact",
            "--test-threads=1",
            "--format=pretty",
        ])
        .args(ROWS.iter().flat_map(|(_, names)| names.iter()))
        .output();
    match result {
        Err(err) => audit.failure = Some(Finding::Shared(err.to_string())),
        Ok(output) => {
            let log = String::from_utf8_lossy(&output.stdout);
            for line in log.lines() {
                if let Some(name) = line
                    .strip_prefix("test ")
                    .and_then(|s| s.strip_suffix(" ... ok"))
                {
                    audit.passed.push(name.into());
                }
            }
            if !output.status.success() {
                let reason = format!("{} {}", log, String::from_utf8_lossy(&output.stderr));
                audit.failure = Some(if log.contains(" ... FAILED") {
                    Finding::Broken(reason)
                } else {
                    Finding::Shared(reason)
                });
            }
        }
    }
    audit
}
