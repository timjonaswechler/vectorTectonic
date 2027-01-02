//! IMP-14's triangular ramp has |σ| = t/250 Pa up to reversal and
//! (2000-t)/250 afterwards. The maximum previous excess over Y divided
//! by H gives accumulated plastic strain. Its integral against Y+Ha
//! gives plastic work per volume. Uniformity makes the affine nodal
//! interpolant exact throughout 40/20/40 km, including after a split.
//! Each threshold is a point in integer years. Both limiting fields
//! coincide there, with the distinct regimes checked separately.
//!
//! Arithmetic checks only. The solver uses rational stages. For the
//! independent f64 formulas, 32 operations at unit roundoff 2^-53
//! on scales 12 N, 4 Pa, 0.005 strain, 100 km and 4000 J give less
//! than 1e-12 N or Pa, 1e-14 strain, 1e-8 m or J even allowing for
//! differenced coordinates (the inverse divides by stretch > 0.99).
//! The cell sum has at most 384 terms per body, all nonnegative,
//! so 1e-7 J covers summation. These guards tighten the M arithmetic
//! limits. They say nothing about physical uncertainty or D.
//! Each report gives maximum absolute error, year, participant index,
//! observed and analytic readings. Compare costs only for passing runs.
//! Fixed archives repeat metadata, adaptive archives factor it out.
use std::{fs, path::Path, time::Instant};
use tectonic_core::{
    continuation::Phase,
    coupled::{adaptive::Policy, *},
    drivers::Case,
    preflight::strip::Record,
};

const C: Branch = Branch {
    case: Case::Both,
    detached: false,
};

fn start(run: &Run, path: &Path) {
    fs::write(path, run.encode().unwrap()).unwrap()
}
fn advance(run: &mut Run, path: &Path, reverse: bool) {
    run.advance(
        path,
        Trial {
            reverse,
            ..Trial::default()
        },
    )
    .unwrap();
}

fn loaded(b: Branch) -> bool {
    !b.detached && matches!(b.case, Case::Both | Case::Subduction)
}

// Independent closed form. No call to the stage predictor, return mapping,
// controller or solver. All onsets are exact integer point brackets.
fn events(b: Branch) -> Vec<Group> {
    let mut list = vec![(500, 0, Cause::Yield), (500, 1, Cause::Yield)];
    if loaded(b) {
        list.push((
            if b.case == Case::Both { 375 } else { 750 },
            2,
            Cause::Yield,
        ));
    }
    for i in 0..if loaded(b) { 3 } else { 2 } {
        list.extend([(1000, i, Cause::Reversal), (2000, i, Cause::Release)]);
    }
    list.sort();
    let mut phases = [Phase::Elastic; 3];
    list.chunk_by(|a, b| a.0 == b.0)
        .map(|chunk| {
            let before = phases;
            for &(_, i, c) in chunk {
                phases[i] = match c {
                    Cause::Yield => Phase::Hardening,
                    Cause::Reversal => Phase::Unloading,
                    Cause::Release => Phase::Released,
                };
            }
            Group {
                year: chunk[0].0,
                changes: chunk.iter().map(|&(_, i, c)| (i, c)).collect(),
                before,
                after: phases,
            }
        })
        .collect()
}

#[derive(Default, Debug)]
struct Worst {
    // Absolute maximum, year, participant, observed, expected.
    errors: std::collections::BTreeMap<&'static str, (f64, u64, usize, f64, f64)>,
}

impl Worst {
    fn check(&mut self, b: Branch, i: usize, r: &Record, previous: u64) {
        let year = r.stage.year;
        let t = year as f64;
        let hot = i == 2 && matches!(b.case, Case::Heat | Case::Both);
        let y = if i != 2 {
            2.
        } else if hot {
            1.5
        } else {
            3.
        };
        let sign = if i == 1 {
            -1.
        } else if i == 2 && !loaded(b) {
            0.
        } else {
            1.
        };
        let stress = sign * t.min(2000. - t) / 250.;
        let a = ((sign.abs() * t.min(1000.) / 250. - y) / 1000.).max(0.);
        let strain = stress / 2000. + sign * a;
        let plastic = 300000. * (y * a + 500. * a * a);
        let stored = 75. * stress * stress;
        let mut check = |name, actual: f64, expected: f64, limit: f64| {
            let error = (actual - expected).abs();
            assert!(
                error < limit,
                "first mismatch {b:?} {year} {i} {name}: {actual} vs {expected}"
            );
            let entry = self
                .errors
                .entry(name)
                .or_insert((error, year, i, actual, expected));
            if error > entry.0 {
                *entry = (error, year, i, actual, expected);
            }
        };
        assert_eq!(r.temperature_k, if hot { 600. } else { 500. });
        assert_eq!(r.water_m, 0.);
        assert_eq!(r.work_residual_j, 0.);
        assert_eq!(r.stage.per_mille, (sign * t.min(2000. - t)) as i16);
        check("reaction N", -r.force_n, -3. * stress, 1e-10);
        check("stress Pa", r.stress_pa, stress, 1e-12);
        check("resistance Pa", r.resistance_pa, y + 1000. * a, 1e-12);
        check("elastic", r.elastic, stress / 2000., 1e-14);
        check("plastic", r.signed_plastic, sign * a, 1e-14);
        check("accumulated", r.accumulated_plastic, a, 1e-14);
        check(
            "recovery",
            r.recovered_increment,
            if year > 1000 {
                sign * (year - previous) as f64 / 500000.
            } else {
                0.
            },
            1e-14,
        );
        check(
            "q m",
            r.reference_at_m(50000.),
            50000. / (1. + strain),
            1e-8,
        );
        check("m m", r.follow_m(50000.), 50000. * (1. + strain), 1e-8);
        check("height m", r.solid_m, 240. - 2250. * strain, 1e-10);
        check("thickness m", r.thickness_m, 30000. - 15000. * strain, 1e-8);
        check("plastic J", r.plastic_work_j, plastic, 1e-8);
        check("external J", r.external_work_j, plastic + stored, 1e-8);
        check("stored J", r.elastic_energy_j, stored, 1e-8);
        for (x, w) in [(0., 40000.), (40000., 20000.), (60000., 40000.)] {
            check(
                "width m",
                r.follow_m(x + w) - r.follow_m(x),
                w * (1. + strain),
                1e-8,
            );
        }
        if sign == 0. {
            assert_eq!(
                (
                    r.force_n,
                    r.elastic,
                    r.signed_plastic,
                    r.solid_m,
                    r.external_work_j
                ),
                (0., 0., 0., 240., 0.)
            );
        }
    }
}

fn verify(run: &Run, reference: &Run) -> Worst {
    let b = run.branch();
    assert_eq!(run.groups(), events(b));
    assert_eq!(run.groups(), reference.groups());
    assert_eq!(run.inventory(), reference.inventory());
    assert_eq!(run.history(), reference.history());
    let mut worst = Worst::default();
    let mut previous = 0;
    for frame in run.frames() {
        for (i, r) in frame.records.iter().enumerate() {
            assert_eq!(r.stage.year, frame.year);
            assert_eq!(r.support, reference.frames()[0].records[i].support);
            worst.check(b, i, r, previous);
            if let Some(other) = reference.read(frame.year) {
                let mut expected = other.records[i].clone();
                // Increment is checked against its own interval above.
                expected.recovered_increment = r.recovered_increment;
                assert_eq!(r, &expected, "first common state {b:?} {} {i}", frame.year);
            }
        }
        previous = frame.year;
    }
    assert_eq!(previous, 2000);
    // Continuous fields, different one-sided regimes. Also check the
    // adjacent accepted samples explicitly, even on nonmatching grids.
    let first = &run.groups()[0];
    let j = run
        .frames()
        .iter()
        .position(|f| f.year == first.year)
        .unwrap();
    for &(i, _) in &first.changes {
        let [left, at, right] = std::array::from_fn(|k| &run.frames()[j + k - 1].records[i]);
        assert!(left.stress_pa.abs() < left.resistance_pa);
        assert_eq!(at.stress_pa.abs(), at.resistance_pa);
        assert_eq!(at.accumulated_plastic, 0.);
        assert!(right.accumulated_plastic > 0.);
    }
    worst
}

macro_rules! comparison {
    ($name:ident,$case:ident,$cut:literal) => {
        #[test]
        fn $name() {
            separate_refinements_rotation_joint_and_restart(Branch {
                case: Case::$case,
                detached: $cut,
            });
        }
    };
}
comparison!(neither, Neither, false);
comparison!(neither_cut, Neither, true);
comparison!(subduction, Subduction, false);
comparison!(subduction_cut, Subduction, true);
comparison!(heat, Heat, false);
comparison!(heat_cut, Heat, true);
comparison!(both, Both, false);
comparison!(both_cut, Both, true);

fn separate_refinements_rotation_joint_and_restart(b: Branch) {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("live");
    let copy = dir.path().join("restart");
    let mut reference = Run::new(b).unwrap();
    start(&reference, &path);
    let begin = Instant::now();
    for _ in 0..4 {
        advance(&mut reference, &path, false)
    }
    let elapsed = begin.elapsed();
    let worst = verify(&reference, &reference);
    eprintln!(
        "{b:?} fixed {} frames {} bytes {elapsed:?} {worst:?}",
        reference.frames().len(),
        reference.encode().unwrap().len()
    );
    for (half_time, half_space, rotate) in [
        (false, false, false),
        (true, false, false),
        (false, true, false),
        (false, false, true),
        (true, true, false),
    ] {
        let policy = Policy {
            half_time,
            half_space,
            rotate,
            ..Policy::default()
        };
        let mut run = Run::adaptive(b, policy).unwrap();
        start(&run, &path);
        let mut twin = Run::restore(&fs::read(&path).unwrap()).unwrap();
        start(&twin, &copy);
        let mut elapsed = std::time::Duration::ZERO;
        for stage in 1..=4 {
            let begin = Instant::now();
            advance(&mut run, &path, false);
            elapsed += begin.elapsed();
            advance(&mut twin, &copy, true);
            assert_eq!(run, twin, "{b:?} {policy:?} stage {stage}");
            assert_eq!(fs::read(&path).unwrap(), fs::read(&copy).unwrap());
            if stage == 3 {
                let bytes = fs::read(&copy).unwrap();
                let begin = Instant::now();
                twin = Run::restore(&bytes).unwrap();
                assert_eq!(twin.read(500), run.read(500));
                let cold = begin.elapsed();
                for n in [2, 64] {
                    for year in [1500, 500, 1250] {
                        let f = twin.read(year).unwrap();
                        let view: Vec<_> = (0..=n)
                            .map(|j| {
                                f.records
                                    .each_ref()
                                    .map(|r| r.follow_m(100000. * j as f64 / n as f64))
                            })
                            .collect();
                        assert_eq!(
                            view[n / 2],
                            run.read(year)
                                .unwrap()
                                .records
                                .each_ref()
                                .map(|r| r.follow_m(50000.))
                        );
                        drop(view);
                    }
                }
                assert_eq!(twin.encode().unwrap(), bytes);
                eprintln!("cold restore + query {cold:?}");
            }
        }
        let worst = verify(&run, &reference);
        assert!(
            run.frames()
                .windows(2)
                .all(|p| p[1].year - p[0].year <= if half_time { 5 } else { 10 })
        );
        let log = run.ledger().unwrap();
        for group in events(b) {
            for (i, cause) in group.changes {
                if cause == Cause::Yield {
                    let threatened = run
                        .frames()
                        .iter()
                        .find(|f| f.year + 10 >= group.year)
                        .unwrap()
                        .year;
                    assert_eq!(log.refined[i], Some(threatened));
                }
            }
        }
        assert_eq!(log.refined[2].is_some(), loaded(b));
        eprintln!(
            "{b:?} {policy:?} {} frames {} bytes {elapsed:?} {log:?} {worst:?}",
            run.frames().len(),
            run.encode().unwrap().len()
        );
    }
}

#[test]
fn independent_triggers_and_atomic_exhaustion() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("live");
    for (b, policy) in [
        (
            C,
            Policy {
                retries: 0,
                ..Policy::default()
            },
        ),
        (
            Branch {
                detached: true,
                ..C
            },
            Policy {
                cells: 72,
                ..Policy::default()
            },
        ),
    ] {
        let mut run = Run::adaptive(b, policy).unwrap();
        let parent = run.clone();
        start(&run, &path);
        assert_eq!(run.advance(&path, Trial::default()), Err(Stop::Limit));
        assert_eq!(run, parent);
        assert_eq!(fs::read(&path).unwrap(), parent.encode().unwrap());
        let mut clean = Run::adaptive(b, Policy::default()).unwrap();
        start(&clean, &path);
        advance(&mut clean, &path, false);
        let log = clean.ledger().unwrap();
        if b == C {
            assert_eq!(log.rejected, [(370, 380, 375)]);
        } else {
            assert!(log.rejected.is_empty());
            assert!(log.peak_cells > 72);
        }
    }
}

#[test]
fn adaptive_conflict_and_shared_missing_event() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("parent");
    let mut run = Run::adaptive(C, Policy::default()).unwrap();
    start(&run, &path);
    advance(&mut run, &path, false);
    let parent = run.clone();
    for reverse in [true, false] {
        assert_eq!(
            run.advance(
                &path,
                Trial {
                    reverse,
                    competing_exit: true,
                    ..Trial::default()
                }
            ),
            Err(Stop::Conflict)
        );
        assert_eq!(run, parent);
        assert_eq!(fs::read(&path).unwrap(), parent.encode().unwrap());
    }
    // Both endpoint-only observers omit the same first event. Check
    // against the analytic group, including the first divergent pair.
    let mut missed = run.groups().to_vec();
    missed.remove(0);
    let expected = events(C);
    assert_eq!((missed[0].year, expected[0].year), (500, 375));
    assert_ne!(missed, &expected[..run.groups().len()]);
    assert_eq!(run.groups(), &expected[..run.groups().len()]);
}

// Run these filters in separate fresh processes to measure high-water RSS.
// Both retain one live chain, one intermediate archive and a cold restore.
fn cost(policy: Option<Policy>) {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("cost");
    let mut run = match policy {
        None => Run::new(C),
        Some(p) => Run::adaptive(C, p),
    }
    .unwrap();
    start(&run, &path);
    let begin = Instant::now();
    for _ in 0..3 {
        advance(&mut run, &path, false)
    }
    let bytes = fs::read(&path).unwrap();
    advance(&mut run, &path, false);
    let elapsed = begin.elapsed();
    let start = Instant::now();
    let cold = Run::restore(&bytes).unwrap();
    assert_eq!(cold.read(1250), run.read(1250));
    let latency = start.elapsed();
    verify(&run, &run);
    eprintln!(
        "{policy:?} to release {elapsed:?}, restore and read {latency:?}, {} frames, {} bytes, {:?}",
        run.frames().len(),
        run.encode().unwrap().len(),
        run.ledger()
    );
}
#[test]
fn cost_fixed() {
    cost(None)
}
#[test]
fn cost_adaptive() {
    cost(Some(Policy::default()))
}
