use Term::{Absent, Assumed, Disabled, Known, Unknown};
use tectonic_core::{
    HistoryId, HistoryIdentity, MaterialId,
    geometry::{EdgeId, FaceId, PlateMembership},
    initial_world::{DATE, InitialWorld, PROFILE},
    preflight::{contract::*, *},
};

#[test]
fn seed_64_is_observable_but_blocked() {
    let world = InitialWorld::create(64).unwrap();
    let bytes = world.snapshot().unwrap();
    let restored = InitialWorld::resume(&bytes).unwrap();
    for w in [&world, &restored] {
        let start = inspect(w).unwrap();
        assert_eq!(start.profile, PROFILE);
        let reading = start.marker.reading;
        assert_eq!(reading.date, DATE);
        assert_eq!(reading.identity, HistoryIdentity::root(HistoryId(589888)));
        let sample = &reading.sectors[0];
        assert_eq!(sample.material.id, MaterialId(20002));
        assert_eq!((sample.ground_m, reading.water_level_m), (240., 0.));
        assert!((reading.relative_heat.unwrap() + 0.066994).abs() < 1e-6);
        assert!((sample.weakness.relative.unwrap() - 0.583447).abs() < 1e-6);
        let zone = &start.zones[0];
        assert_eq!(zone.slab, Some(start.slabs[0].id));
        assert_eq!(zone.lower_bank, start.slabs[0].lower_bank);
        let leg = zone.segments[0];
        assert_eq!(leg.traversal.edge, EdgeId(87));
        assert_eq!(
            (leg.left, leg.right),
            (MaterialId(20005), MaterialId(20006))
        );
        for id in [leg.left, leg.right] {
            assert!(matches!(
                w.material_by_id(id).unwrap().carrier,
                PlateMembership::Unresolved(_)
            ));
        }
        for (edge, faces) in [(87, [1030, 1020]), (8, [1020, 1000])] {
            let sides = w.geometry().incidence(EdgeId(edge)).unwrap();
            assert!(
                faces
                    .iter()
                    .all(|&id| sides.iter().any(|side| side.face == FaceId(id)))
            );
        }
        assert!(start.missing.contains(&"traction"));
        assert!(start.missing.contains(&"physical clock"));
        assert_eq!(w.snapshot().unwrap(), bytes);
    }
}

fn contrast(minimum: f64) -> Contrast {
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

fn control() -> (Loads, Response, Contract) {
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

#[test]
fn complete_synthetic_and_ordered_without_clock() {
    let (l, r, mut d) = control();
    let base = synthetic(l, r, &d);
    assert_eq!(base, synthetic(l, r, &d));
    assert!(base.issues.is_empty(), "{base:?}");
    assert_eq!(d.dates(), [0., 1000., 2000.]);
    assert_eq!(
        base.ordered,
        Some(Ordered {
            peak_pa: 4.,
            elastic_recovery: 0.002,
            signed_plastic: 0.002,
            accumulated_plastic: 0.002
        })
    );
    let undated = synthetic(
        l,
        Response {
            seconds_per_year: Unknown,
            ..r
        },
        &d,
    );
    assert_eq!(undated.ordered, base.ordered);
    assert_eq!(undated.creep_remainder, None);
    assert!(!undated.issues.is_empty());
    d.caps.horizon_years *= 2.;
    let longer = synthetic(l, r, &d);
    assert!(longer.issues.is_empty());
    assert_eq!(longer.ordered, base.ordered);
    assert_eq!(
        longer.creep_remainder.unwrap(),
        2. * base.creep_remainder.unwrap()
    );
    let raised = synthetic(l, Response { water_m: 10., ..r }, &d);
    assert_eq!(raised.ordered, longer.ordered);
}

#[test]
fn same_intake_does_not_determine_force_or_moment() {
    let (mut l, mut r, mut d) = control();
    // Common kinematic observation, never supplied as a traction.
    let intake_mm_per_year = 40 - 10;
    for (traction, before, behind, expected) in [
        (-6., 0., 12., 12.),
        (6., 0., -12., -12.),
        (-6., 12., 0., 0.),
    ] {
        assert_eq!(intake_mm_per_year, 30);
        l.traction_pa = Known(traction);
        l.before_n = Known(before);
        l.behind_n = Known(behind);
        r.peak_creep_per_s = Known(if expected == 0. { 0. } else { 1e-7 });
        let report = synthetic(l, r, &d);
        assert!(report.issues.is_empty(), "{report:?}");
        assert_eq!(report.cut.unwrap().force_n, expected);
        let o = report.ordered.unwrap();
        assert_eq!(o.signed_plastic, expected / 6000.);
        assert_eq!(o.accumulated_plastic, o.signed_plastic.abs());
    }
    let (l, r, _) = control();
    let offset = synthetic(Loads { offset_m: 3., ..l }, r, &d);
    let cut = offset.cut.unwrap();
    assert_eq!((cut.global_n, cut.global_nm), (0., -36.));
    assert!(offset.issues.contains(&"moment balance"));
    assert!(offset.ordered.is_none());
    d.force_n.limit = 100.;
    for error in [12., 13.] {
        let ambiguous = synthetic(
            Loads {
                near_error_n: error,
                ..l
            },
            r,
            &d,
        );
        assert!(ambiguous.issues.contains(&"ambiguous cut sign"));
        assert_eq!(ambiguous.ordered, None);
    }
}

#[test]
fn equivalent_only_beyond_transfer_region() {
    let (l, r, d) = control();
    for (cut_m, force) in [(0., 0.), (2., 6.), (4., 12.)] {
        let l = Loads { cut_m, ..l };
        assert_eq!(synthetic(l, r, &d).cut.unwrap().force_n, force);
        for (force_n, moment_nm) in [(-12., 0.), (-12., 1.), (-10., 0.)] {
            let edge = Transfer::Edge { force_n, moment_nm };
            assert_eq!(
                synthetic(
                    Loads {
                        transfer: edge,
                        ..l
                    },
                    r,
                    &d
                )
                .cut
                .is_some(),
                cut_m >= 3. && force_n == -12. && moment_nm == 0.
            );
        }
    }
}

#[test]
fn missing_is_not_zero_and_uncertain_yield_is_not_permanent() {
    let (l, r, d) = control();
    for term in [Unknown, Disabled, Absent, Assumed(0.), Known(f64::NAN)] {
        let invalid = synthetic(
            Loads {
                traction_pa: term,
                behind_n: Known(0.),
                ..l
            },
            r,
            &d,
        );
        assert!(invalid.cut.is_none() && invalid.ordered.is_none());
    }
    let quiet = synthetic(
        Loads {
            traction_pa: Known(0.),
            behind_n: Known(0.),
            ..l
        },
        Response {
            peak_creep_per_s: Known(0.),
            ..r
        },
        &d,
    );
    assert!(quiet.issues.is_empty());
    assert_eq!(quiet.ordered.unwrap().signed_plastic, 0.);
    for invalid in [
        Loads {
            coupling: Unknown,
            ..l
        },
        Loads {
            connected: Absent,
            ..l
        },
        Loads {
            basal_n: Unknown,
            ..l
        },
        Loads {
            behind_n: Unknown,
            ..l
        },
        Loads {
            before_n: Unknown,
            ..l
        },
        Loads {
            near_error_n: -1.,
            ..l
        },
        Loads {
            contact_area_m2: 0.,
            ..l
        },
    ] {
        assert_eq!(synthetic(invalid, r, &d).cut, None);
    }
    for y in [3.8, 4., 4.2] {
        let o = synthetic(
            l,
            Response {
                yield_pa: Range { low: y, high: y },
                ..r
            },
            &d,
        )
        .ordered
        .unwrap();
        assert!((o.signed_plastic - if y < 4. { 0.0002 } else { 0. }).abs() < 1e-15);
    }
    for bad in [
        Response {
            yield_pa: Range {
                low: 3.8,
                high: 4.2,
            },
            ..r
        },
        Response {
            initial_stress_pa: Assumed(0.),
            ..r
        },
        Response {
            area_m2: Unknown,
            ..r
        },
        Response {
            mean_axial_stress_supported: false,
            ..r
        },
        Response {
            temperature_k: Known(700.),
            ..r
        },
        Response {
            fixed_exposure_supported: false,
            ..r
        },
        Response {
            fixed_material_supported: false,
            ..r
        },
        Response {
            distortion_limit: 0.003,
            ..r
        },
    ] {
        let result = synthetic(l, bad, &d);
        assert!(result.cut.is_some() && result.ordered.is_none());
    }
}

#[test]
fn applicability_and_independent_column_checks() {
    let (l, r, d) = control();
    for section in [
        Section {
            frame: 2,
            ..r.section
        },
        Section {
            material: MaterialId(2),
            ..r.section
        },
        Section {
            inland_axis: [-1, 0, 0],
            ..r.section
        },
        Section {
            pressure_pa: 99.,
            ..r.section
        },
        Section {
            date: tectonic_core::geometry::Date {
                revision: 1,
                ..DATE
            },
            ..r.section
        },
    ] {
        assert!(
            synthetic(l, Response { section, ..r }, &d)
                .ordered
                .is_none()
        );
    }
    for bad in [
        Response {
            valid_years: Range {
                low: 0.,
                high: 1999.,
            },
            ..r
        },
        Response {
            seconds_per_year: Known(f64::INFINITY),
            ..r
        },
        Response {
            thickness_m: Unknown,
            ..r
        },
        Response {
            density_kg_m3: Known(-1.),
            ..r
        },
        Response {
            instantaneous_support: false,
            ..r
        },
        Response {
            feedback: Unknown,
            ..r
        },
        Response {
            water_m: f64::NAN,
            ..r
        },
        Response {
            rate_range_per_s: Range {
                low: 0.,
                high: 1e-9,
            },
            ..r
        },
    ] {
        assert!(!synthetic(l, bad, &d).issues.is_empty());
    }
}

#[test]
fn strict_two_sided_d_and_finite_registration() {
    let (l, r, d) = control();
    let rejected = |change: fn(&mut Contract)| {
        let mut bad = d.clone();
        change(&mut bad);
        assert!(!synthetic(l, r, &bad).issues.is_empty(), "{bad:?}");
    };
    rejected(|d| d.basis = Basis::GeometryFixture);
    rejected(|d| d.basis = Basis::ArithmeticFixture);
    rejected(|d| d.basis = Basis::ObservedOutcome);
    rejected(|d| d.basis = Basis::Unjustified);
    rejected(|d| d.build.clear());
    rejected(|d| d.reduction_order.clear());
    rejected(|d| d.caps.retries = 0);
    rejected(|d| d.caps.horizon_years = f64::INFINITY);
    rejected(|d| d.caps.spacing_m = 1.1);
    rejected(|d| d.event_years.minimum = 0.);
    rejected(|d| d.shear_rad.repeat[1].transfer = f64::NAN);
    rejected(|d| d.strain.reconstruction[0].solver = -0.01);
    rejected(|d| d.solid_m.repeat.iter_mut().for_each(|e| e.input = 0.125));
    rejected(|d| {
        d.clearance_m
            .reconstruction
            .iter_mut()
            .for_each(|e| e.input = 0.5)
    });
    rejected(|d| d.stress_pa.repeat.iter_mut().for_each(|e| e.input = 0.125));
    rejected(|d| d.boundary_m2 = [0.4; 2]);
    rejected(|d| d.mass_residual_kg = -0.098);
    rejected(|d| d.work_residual_j = f64::NAN);
    rejected(|d| d.force_n.uncertainty = [0.05; 2]);
    rejected(|d| d.torque_nm.limit = 0.);
}

#[test]
fn peak_envelope_includes_plastic_slope_and_propagated_cut_error() {
    let (l, mut r, mut d) = control();
    r.rate_range_per_s.high = 3e-7;
    let limited = synthetic(l, r, &d);
    assert!(limited.ordered.is_some());
    assert!(limited.issues.contains(&"clock or creep regime"));
    r.rate_range_per_s.high = 7e-7;
    let uncertain = Loads {
        near_error_n: 0.001,
        ..l
    };
    assert!(synthetic(uncertain, r, &d).issues.is_empty());
    d.stress_pa.repeat[0].input = 0.;
    assert!(
        synthetic(uncertain, r, &d)
            .issues
            .contains(&"response uncertainty exceeds registration")
    );
    assert!(synthetic(l, r, &d).issues.is_empty());
    d.stress_pa = contrast(2.);
    d.strain.reconstruction[1].input = 0.;
    assert!(
        synthetic(uncertain, r, &d)
            .issues
            .contains(&"response uncertainty exceeds registration")
    );
}

#[test]
fn opposing_large_loads_preserve_small_unbalanced_force() {
    let (mut l, mut r, d) = control();
    l.traction_pa = Known(-2f64.powi(59));
    l.basal_n = Known(2f64.powi(60));
    l.before_n = Known(12.);
    l.behind_n = Known(0.);
    r.peak_creep_per_s = Known(0.);
    let report = synthetic(l, r, &d);
    let cut = report.cut.unwrap();
    assert_eq!((cut.force_n, cut.global_n), (-12., 12.));
    assert!(report.issues.contains(&"force balance"));
    assert!(report.ordered.is_none() && report.creep_remainder.is_none());
    l.before_n = Known(0.);
    assert!(synthetic(l, r, &d).issues.is_empty());
}

#[test]
fn validity_includes_exact_end_but_not_rounded_overrun() {
    let (mut l, mut r, mut d) = control();
    l.section.date.elapsed_years = 2048;
    r.section = l.section;
    r.valid_years.high = 4048.;
    for years in [2000f64.next_down(), 2000.] {
        d.caps.horizon_years = years;
        assert!(synthetic(l, r, &d).issues.is_empty());
    }
    d.caps.horizon_years = 2000f64.next_up();
    assert_eq!(2048. + d.caps.horizon_years, 4048.);
    let report = synthetic(l, r, &d);
    assert!(report.issues.contains(&"validity interval"));
    assert!(report.ordered.is_none() && report.creep_remainder.is_none());
}

#[test]
fn two_thirds_transfer_distinguishes_quiet_from_rounded_cancellation() {
    let (mut l, mut r, d) = control();
    l.footprint_m = [1., 4.];
    l.cut_m = 3.;
    l.before_n = Known(8.);
    l.behind_n = Known(4.);
    let unsupported = synthetic(l, r, &d);
    assert_eq!(unsupported.cut.unwrap().force_n, 0.);
    assert_eq!(unsupported.creep_remainder, None);
    assert!(unsupported.issues.contains(&"clock or creep regime"));

    r.peak_creep_per_s = Known(0.);
    let quiet = synthetic(l, r, &d);
    assert!(quiet.issues.is_empty(), "{quiet:?}");
    assert_eq!(quiet.cut.unwrap().force_n, 0.);
    assert_eq!(quiet.ordered.unwrap().signed_plastic, 0.);
    assert_eq!(quiet.creep_remainder, Some(0.));

    let total = 2f64.powi(58);
    l.traction_pa = Known(-total / 2.);
    l.before_n = Known(total * 2. / 3.);
    l.behind_n = Known(total - total * 2. / 3.);
    // The true cut is +32/3 N. The rounded share would give zero.
    let large = synthetic(l, r, &d);
    assert!(large.issues.contains(&"unsupported transfer or reactions"));
    assert!(large.cut.is_none() && large.ordered.is_none() && large.creep_remainder.is_none());
}

#[test]
fn interior_transfer_checks_both_distances_before_division() {
    let (mut l, r, d) = control();
    let x = 2f64.powi(54);
    for (end, cut) in [(x, 1.), (1., 0.)] {
        // With start -x, either cut-start or end-start loses one metre.
        l.footprint_m = [-x, end];
        l.cut_m = cut;
        let result = synthetic(l, r, &d);
        assert!(result.cut.is_none() && result.ordered.is_none());
    }
    // A subnormal length can still carry an exact 2/3 ratio.
    let unit = f64::from_bits(1);
    l.footprint_m = [0., 3. * unit];
    l.cut_m = 2. * unit;
    assert_eq!(synthetic(l, r, &d).cut.unwrap().force_n, 8.);
}

#[test]
fn rounded_stress_cannot_hide_yield_or_post_yield_rate() {
    for s in [1., 2f64.powi(56)] {
        let (mut l, mut r, d) = control();
        l.traction_pa = Known(-6. * s);
        l.behind_n = Known(12. * s);
        r.modulus_pa = 2000. * s;
        r.area_m2 = Known(2.4);
        let y = 5. * s;
        r.yield_pa = Range { low: y, high: y };
        r.rate_range_per_s.high = 3e-7;
        let rejected = synthetic(l, r, &d);
        assert!(rejected.creep_remainder.is_none());
        if s == 1. {
            assert!(rejected.ordered.unwrap().accumulated_plastic > 0.);
            assert!(rejected.issues.contains(&"clock or creep regime"));
        } else {
            assert!(rejected.ordered.is_none());
            assert!(!rejected.issues.is_empty());
        }
        r.yield_pa = Range {
            low: y.next_up(),
            high: y.next_up(),
        };
        let elastic = synthetic(l, r, &d);
        assert!(elastic.issues.is_empty(), "{elastic:?}");
        assert_eq!(elastic.ordered.unwrap().accumulated_plastic, 0.);
    }
}

#[test]
fn converted_input_bound_must_cover_the_unrounded_error() {
    let (mut l, r, mut d) = control();
    l.near_error_n = 0.001;
    let rounded = 0.001_f64 / 3.;
    for limit in [rounded.next_down(), rounded, rounded.next_up()] {
        d.stress_pa.repeat[0].input = limit;
        let report = synthetic(l, r, &d);
        assert_eq!(report.issues.is_empty(), limit > rounded, "{report:?}");
    }
    l.near_error_n = 0.0015;
    d.stress_pa.repeat[0].input = 0.0005;
    assert!(synthetic(l, r, &d).issues.is_empty());
}

#[test]
fn rate_and_distortion_limits_bracket_the_exact_ramp() {
    let (l, mut r, d) = control();
    // Exact peak slope 3/500 over 10000 s. Binary64 6e-7 is just below it.
    r.rate_range_per_s.high = 6e-7;
    assert!(
        synthetic(l, r, &d)
            .issues
            .contains(&"clock or creep regime")
    );
    r.rate_range_per_s.high = 6e-7_f64.next_up();
    r.distortion_limit = 0.004;
    assert!(synthetic(l, r, &d).issues.is_empty());
    r.distortion_limit = 0.004_f64.next_down();
    assert!(synthetic(l, r, &d).ordered.is_none());
}

#[test]
fn driver_strip_rejects_duplicate_transfer_and_unclosed_reactions() {
    use tectonic_core::drivers::{Pair, strip};
    let (mut l, mut r, mut d) = control();
    for (t, local, far, expected) in [
        (-6., 0., 12., 12.),
        (-6., 12., 0., 0.),
        (6., 0., -12., -12.),
    ] {
        l.traction_pa = Known(t);
        l.before_n = Known(local);
        l.behind_n = Known(far);
        r.peak_creep_per_s = Known(if expected == 0. { 0. } else { 1e-7 });
        let pair = strip(l, r, &d).unwrap();
        assert_eq!(
            pair.applied,
            Pair::Distributed {
                upper_pa: [t, 0., 0.],
                lower_pa: [-t, 0., 0.]
            }
        );
        assert_eq!(pair.cut.force_n, expected);
        assert_eq!((pair.cut.global_n, pair.cut.global_nm), (0., 0.));
        let edge = Loads {
            transfer: Transfer::Edge {
                force_n: 2. * t,
                moment_nm: 0.,
            },
            ..l
        };
        let equivalent = strip(edge, r, &d).unwrap();
        assert_eq!(equivalent.cut, pair.cut);
        assert_eq!(
            equivalent.applied,
            Pair::Edge {
                upper_n: [2. * t, 0., 0.],
                lower_n: [-2. * t, 0., 0.]
            }
        );
        assert!(
            strip(
                Loads {
                    transfer: Transfer::Edge {
                        force_n: 4. * t,
                        moment_nm: 0.
                    },
                    ..l
                },
                r,
                &d
            )
            .is_err()
        );
        assert!(
            strip(
                Loads {
                    basal_n: Known(2. * t),
                    ..l
                },
                r,
                &d
            )
            .is_err()
        );
        assert!(
            strip(
                Loads {
                    behind_n: Unknown,
                    ..l
                },
                r,
                &d
            )
            .is_err()
        );
        // Equal intake permits all three inland signs, invariant under translation.
        for u in [0, 19] {
            let [lower, trench, near, inside] = [40 + u; 4];
            assert_eq!((lower - trench, inside - near), (0, 0));
            for (inland, separation) in [(10, 0), (15, 5), (5, -5)] {
                let [lower, trench, near, inside] = [40, 10, 10, inland].map(|v| v + u);
                assert_eq!((lower - trench, inside - near), (30, separation));
                assert_eq!(strip(l, r, &d).unwrap().cut, pair.cut);
            }
        }
    }
    assert!(
        strip(Loads { offset_m: 3., ..l }, r, &d)
            .unwrap_err()
            .contains(&"moment balance")
    );
    d.basis = Basis::ObservedOutcome;
    assert!(strip(l, r, &d).is_err());
}
