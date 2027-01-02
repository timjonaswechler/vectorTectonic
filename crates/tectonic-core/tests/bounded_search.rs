//! Run the real matrix separately with the example. Here mutations are
//! injected into controlled records and receipts to exercise every gate.
#[path = "../examples/bounded_search/harness/mod.rs"]
mod harness;
use harness::{evidence::*, selection::*, verify::*, *};
use tectonic_core::coupled::control;

fn selection(seed: u8) -> Selection {
    select(&chart(seed), &mut vec![]).unwrap()
}
fn fixture(s: &Selection) -> Evidence {
    let d = control::control().2;
    let shares = s
        .probes
        .iter()
        .map(|p| {
            let key = p.reference;
            Share {
                reference: key,
                support: vec![key],
                boundary_error_m: 0.,
                dates: d
                    .dates()
                    .into_iter()
                    .map(|year| Reading {
                        year: year as u64,
                        parent: key.origin,
                        portion: key.origin,
                        centre: [p.chart_x as f64, key.v as f64],
                        strain: 0.,
                        error: d.strain.minimum / 128.,
                        cause: Some(Cause::Balanced),
                        solid_m: Some(240.),
                        water_m: Some(0.),
                        width_m: 1.,
                    })
                    .collect(),
            }
        })
        .collect();
    Evidence {
        shares,
        affine_cover: true,
        balanced_throughout: true,
        uniform_section_and_loading: false,
    }
}
fn stretch(share: &mut Share, e: f64) {
    for (i, r) in share.dates.iter_mut().enumerate().skip(1) {
        r.strain = e / i as f64;
        r.width_m = 1. + r.strain;
        r.cause = Some(if i == 1 {
            Cause::TransmittedLoad
        } else {
            Cause::Release
        });
        r.solid_m = Some(240. - 2250. * r.strain);
    }
}
fn local(s: &Selection) -> Evidence {
    let mut data = fixture(s);
    data.balanced_throughout = false;
    stretch(&mut data.shares[24], 0.004);
    data
}
fn evaluate(data: &Evidence) -> Finding {
    screen(&selection(0), data, &control::control().2, &mut vec![])
}
fn receipts() -> Audit {
    Audit {
        passed: ROWS
            .iter()
            .flat_map(|(_, names)| names.iter().map(|s| s.to_string()))
            .collect(),
        modes: MODES.map(String::from).to_vec(),
        failure: None,
    }
}

#[test]
fn frozen_manifest_and_s0_only() {
    let frozen = serde_json::to_value(Manifest::freeze()).unwrap();
    assert_eq!(
        frozen["seeds"],
        serde_json::json!((0..=255).collect::<Vec<_>>())
    );
    assert_eq!(frozen["dates"], serde_json::json!([0., 1000., 2000.]));
    assert_eq!(frozen["d"]["caps"]["accepted_steps"], 1000);
    assert_eq!(frozen["matrix"].as_array().unwrap().len(), 10);
    let mut input = chart(0);
    let mut excluded = vec![];
    let s = select(&input, &mut excluded).unwrap();
    assert_eq!(excluded, ["[1, 2]: ambiguous arc"]);
    assert_eq!(s.cores, [2, 3]);
    assert_eq!(s.probes.len(), 49);
    assert_eq!(s.probes.iter().filter(|p| p.eligible).count(), 25);
    assert_eq!(s.marker, s.probes[24].reference);
    input.pairs.reverse();
    assert_eq!(select(&input, &mut vec![]), Some(s));
    input.pairs[1].facing[2] = None;
    let narrowed = select(&input, &mut vec![]).unwrap();
    assert!(!narrowed.probes[10].eligible);
    input.pairs[1].facing[3] = None;
    assert!(select(&input, &mut vec![]).is_none());
}
#[test]
fn lateral_same_id_incoming_occupant_and_moved_daughter() {
    let s = selection(0);
    let mut data = fixture(&s);
    let m = 24;
    let lateral = 3;
    assert_eq!(data.shares[lateral].reference.origin, s.marker.origin);
    for (i, position) in [(lateral, [0., 0.]), (m, [0., -3.])] {
        let dates = &mut data.shares[i].dates;
        dates[1].centre = position;
        dates[1].portion = 500 + i as u32;
        dates[2].parent = dates[1].portion;
        dates[2].portion = 600;
        dates[2].centre = position;
    }
    stretch(&mut data.shares[lateral], 0.004);
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    data.shares[lateral] = fixture(&s).shares[lateral].clone();
    for r in &mut data.shares[lateral].dates[1..] {
        r.centre = [0., 0.];
    }
    data.shares[lateral].dates[2].portion = 600;
    stretch(&mut data.shares[m], -0.004);
    assert_eq!(evaluate(&data), Finding::Candidate(s.marker, 1000));
    data.shares[m].dates[2].parent = 42;
    assert!(matches!(evaluate(&data), Finding::Broken(_)));
}
#[test]
fn inseparable_merge_straddling_and_lost_or_duplicate_shares() {
    let mut data = local(&selection(0));
    let outside = data.shares[3].reference;
    data.shares[3].dates[2].portion = 600;
    data.shares[24].dates[2].portion = 600;
    data.shares[24].support.push(outside);
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    data.shares[24].support.pop();
    assert!(matches!(evaluate(&data), Finding::Candidate(..)));
    data.shares[24].boundary_error_m = 0.1;
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    data.shares[24].boundary_error_m = 0.;
    let lost = data.shares.pop().unwrap();
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    data.shares.extend([lost.clone(), lost]);
    assert!(matches!(evaluate(&data), Finding::Broken(_)));
}
#[test]
fn strict_uncertainty_cause_extent_and_concurrent_relief() {
    let s = selection(0);
    let mut data = local(&s);
    for strain in [0.001 / 128., -0.001 / 128., 1e-8] {
        stretch(&mut data.shares[24], strain);
        assert!(matches!(evaluate(&data), Finding::Gap(_)));
    }
    for mutate in [
        (|r: &mut Reading| r.error = 0.00025) as fn(&mut Reading),
        |r| r.cause = None,
        |r| r.solid_m = None,
        |r| r.solid_m = Some(240.),
        |r| r.water_m = None,
        |r| r.width_m = 1.,
    ] {
        let mut data = local(&s);
        mutate(&mut data.shares[24].dates[1]);
        assert!(matches!(evaluate(&data), Finding::Gap(_)));
    }
    data = fixture(&s);
    data.balanced_throughout = false;
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    for share in &mut data.shares {
        stretch(share, 0.004);
    }
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    data.uniform_section_and_loading = true;
    assert!(matches!(evaluate(&data), Finding::Candidate(..)));
    data.affine_cover = false;
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
}
#[test]
fn every_row_refinement_and_replay_is_mandatory() {
    let mut missing = Vec::new();
    for (_, names) in ROWS {
        let mut a = receipts();
        a.passed.retain(|n| n != names[0]);
        missing.push(a);
    }
    for mode in MODES {
        let mut a = receipts();
        a.modes.retain(|m| m != mode);
        missing.push(a);
    }
    let count = missing.len();
    let report = search(
        Manifest::freeze(),
        chart,
        |_, s, _| Ok((local(s), ())),
        |_, _, _| missing.pop().unwrap_or_else(receipts),
    );
    assert!(report.verified_control());
    assert_eq!(report.attempts.len(), count + 1);
    for (seed, a) in report.attempts[..count].iter().enumerate() {
        assert_eq!(seed, a.seed as usize);
        assert!(matches!(a.finding, Finding::Gap(_)));
    }
    assert!(
        serde_json::to_string(&report)
            .unwrap()
            .contains("Unresolved. Controlled")
    );
}
#[test]
fn quiet_exhaustion_and_first_discrepancy() {
    let report = search(
        Manifest::freeze(),
        chart,
        |_, s, _| Ok((fixture(s), ())),
        |_, _, _| panic!(),
    );
    assert_eq!(report.stop, Stop::Exhausted);
    assert_eq!(report.attempts.len(), 256);
    assert!(report.attempts.iter().all(|a| a.finding == Finding::Quiet));
    for (failure, stop) in [
        (
            Finding::Shared("physical clock".into()),
            Stop::SharedPrerequisite,
        ),
        (Finding::Broken("first invariant".into()), Stop::Invariant),
    ] {
        let report = search(
            Manifest::freeze(),
            chart,
            |seed, s, _| match seed {
                0 => Ok((fixture(s), ())),
                1 => Err(Finding::Gap("missing law".into())),
                2 => Ok((local(s), ())),
                _ => panic!(),
            },
            |_, _, _| Audit {
                failure: Some(failure.clone()),
                ..receipts()
            },
        );
        assert_eq!(report.stop, stop);
        assert_eq!(report.attempts.len(), 3);
        assert_eq!(report.attempts[2].finding, failure);
    }
}
#[test]
fn actual_strip_and_seed_free_replay() {
    let _runner: fn() -> Report = controlled;
    let s = selection(0);
    let base = strip::evolve("direct").unwrap();
    let data = strip::sample(&base, &s, &control::control().2).unwrap();
    assert!(matches!(evaluate(&data), Finding::Candidate(..)));
    let replay = strip::evolve("mid + read").unwrap();
    strip::compare(&base, &replay, "mid + read").unwrap();
}

#[test]
fn extent_requires_supported_comparison_and_independent_width() {
    let s = selection(0);
    let mut data = local(&s);
    data.shares[3].support.clear();
    assert!(matches!(evaluate(&data),Finding::Gap(reason) if reason.contains("support")));
    let mut data = local(&s);
    // Both signed estimates exceed E, but no measured spacing changed.
    // The discrepancy is smaller than the M arithmetic tolerance.
    stretch(&mut data.shares[24], 0.00004);
    for r in &mut data.shares[24].dates {
        r.width_m = 1.;
    }
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    // A replacement may not supply the original marker even when it
    // uses the same portion and carries an otherwise complete record.
    let mut data = local(&s);
    data.shares[24].support = vec![data.shares[3].reference];
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
    let mut data = local(&s);
    data.shares[24].dates.remove(1);
    assert!(matches!(evaluate(&data), Finding::Gap(_)));
}

// Receipt and routing tests use synthetic observations without a strip.
impl Source for () {
    fn check(
        &self,
        _: &Selection,
        _: &Evidence,
        _: &tectonic_core::preflight::contract::Contract,
    ) -> Result<(), String> {
        Ok(())
    }
}

#[test]
fn review_rejects_disconnected_corridor() {
    let mut start = chart(0);
    start.portions[1].x = [-2, -2];
    start.portions.push(Portion {
        id: 4,
        x: [-1, -1],
        core: Some(4),
    });
    start.portions.push(Portion {
        id: 101,
        x: [0, 2],
        core: None,
    });
    let mut exclusions = vec![];
    assert!(select(&start, &mut exclusions).is_none());
    assert!(exclusions.last().unwrap().contains("intervening core"));
}

#[test]
fn review_release_requires_loading_and_gap_cannot_mask_invariant() {
    let s = selection(0);
    let mut data = local(&s);
    data.shares[24].dates[1] = fixture(&s).shares[24].dates[1].clone();
    assert!(matches!(evaluate(&data),Finding::Gap(reason) if reason.contains("prior load")));
    let report = search(
        Manifest::freeze(),
        chart,
        |seed, s, _| {
            assert_eq!(seed, 0);
            let mut data = local(s);
            data.shares[24].dates[0].parent = 42;
            data.shares[24].dates.pop();
            Ok((data, ()))
        },
        |_, _, _| panic!(),
    );
    assert_eq!(report.stop, Stop::Invariant);
    assert!(
        matches!(&report.attempts[0].finding,Finding::Broken(reason) if reason.contains("parent: 42"))
    );
}

#[test]
fn review_distortion_and_source_are_independent_gates() {
    let mut data = local(&selection(0));
    stretch(&mut data.shares[24], 0.04);
    assert!(matches!(evaluate(&data),Finding::Broken(reason) if reason.contains("distortion")));
    for peak in [0.04, 0.004] {
        let report = search(
            Manifest::freeze(),
            chart,
            |seed, s, d| {
                assert_eq!(seed, 0);
                let run = strip::evolve("direct")?;
                let mut data = strip::sample(&run, s, d)?;
                run.check(s, &data, d).unwrap();
                for share in &mut data.shares {
                    stretch(share, peak);
                }
                if peak < 0.01 {
                    assert!(matches!(evaluate(&data), Finding::Candidate(..)));
                }
                Ok((data, run))
            },
            |_, _, _| panic!("altered observations reached verification"),
        );
        assert_eq!(report.stop, Stop::Invariant);
        let expected = if peak < 0.01 {
            "source mismatch"
        } else {
            "distortion"
        };
        assert!(
            matches!(&report.attempts[0].finding,Finding::Broken(reason) if reason.contains(expected))
        );
    }
}

#[test]
fn review_summary_must_match_source() {
    let s = selection(0);
    let d = control::control().2;
    let base = strip::evolve("direct").unwrap();
    let data = strip::sample(&base, &s, &d).unwrap();
    for change in [
        (|e: &mut Evidence| e.balanced_throughout = true) as fn(&mut Evidence),
        |e| e.affine_cover = false,
        |e| e.uniform_section_and_loading = false,
    ] {
        let mut altered = data.clone();
        change(&mut altered);
        assert!(
            base.check(&s, &altered, &d)
                .unwrap_err()
                .contains("summary mismatch")
        );
    }
}

#[test]
fn review_variant_receipts_require_executed_actions() {
    let base = strip::evolve("direct").unwrap();
    for mode in MODES {
        assert!(strip::compare(&base, &base, mode).is_err());
    }
    for executed in ["rotate", "half time", "half space", "joint", "mid + read"] {
        let variant = strip::evolve(executed).unwrap();
        for requested in MODES {
            assert_eq!(
                strip::compare(&base, &variant, requested).is_ok(),
                executed == requested,
                "executed {executed}, requested {requested}"
            );
        }
    }
}

#[test]
fn review_conflict_retains_parent_and_attempt_without_successor() {
    for mode in ["direct", "rotate"] {
        let report = search(
            Manifest::freeze(),
            chart,
            |seed, s, d| {
                assert_eq!(seed, 0);
                let run = strip::execute("direct", mode == "direct")?;
                Ok((strip::sample(&run, s, d)?, run))
            },
            |_, _, _| Audit {
                failure: Some(strip::execute(mode, true).unwrap_err()),
                ..Audit::default()
            },
        );
        assert_eq!(report.stop, Stop::Invariant);
        let output = serde_json::to_value(report).unwrap();
        let attempt = &output["attempts"][0];
        let failure = &attempt["finding"]["Advance"];
        assert_eq!(failure["reason"]["Broken"], "Conflict");
        let context = &failure["context"];
        assert_eq!(context["mode"], mode);
        assert_eq!(context["attempted_years"], serde_json::json!([500, 1000]));
        assert_eq!(context["last_accepted"]["year"], 500);
        assert_eq!(context["accepted_frames"][1]["year"], 500);
        assert!(context["inventory"]["patches"].is_array());
        assert!(context["conflict"].as_str().unwrap().contains("Deep(0)"));
        assert!(context["successor"].is_null());
        if mode != "direct" {
            assert_eq!(attempt["verification"]["failure"], attempt["finding"]);
            assert!(attempt["evidence"]["shares"].is_array());
        }
    }
}

#[test]
fn review_same_core_never_reaches_observation() {
    let report = search::<()>(
        Manifest::freeze(),
        |seed| {
            let mut start = chart(seed);
            start.pairs[0].cores = [2, 2];
            start.portions[2].core = Some(2);
            start
        },
        |_, _, _| panic!("two portions of the same core reached observation"),
        |_, _, _| panic!("invalid corridor reached verification"),
    );
    assert_eq!(report.stop, Stop::Exhausted);
    assert_eq!(report.attempts.len(), 256);
    for attempt in report.attempts {
        assert!(matches!(attempt.finding, Finding::Gap(_)));
        let record = serde_json::to_value(attempt).unwrap();
        assert!(record["selection"].is_null());
        assert_eq!(
            record["exclusions"],
            serde_json::json!(["[1, 2]: ambiguous arc", "[2, 2]: same stable core"])
        );
    }
}

#[test]
fn review_same_core_exclusion_keeps_later_valid_pair() {
    let mut start = chart(0);
    let mut repeated = start.pairs[0].clone();
    repeated.cores = [2, 2];
    start.pairs.push(repeated);
    let mut excluded = Vec::new();
    assert_eq!(select(&start, &mut excluded), Some(selection(0)));
    assert_eq!(
        excluded,
        ["[1, 2]: ambiguous arc", "[2, 2]: same stable core"]
    );
}
