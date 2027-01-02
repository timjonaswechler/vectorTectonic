use std::fs;
use tectonic_core::{
    coupled::{events::*, *},
    drivers::{Case, Comparison, Frozen, Pull},
    history::{self, Detail, Path, Phase, StripHistory},
    initial_world::{InitialWorld, SlabId},
    preflight::Term,
};
const C: Branch = Branch {
    case: Case::Both,
    detached: false,
};

#[test]
fn first_changes_and_interior_exposure() {
    use Change::*;
    let p = |a, b| Phase::new(a, b).unwrap();
    assert_eq!(
        sweep(5).unwrap(),
        [
            (p(5, 12), SiteEntry),
            (p(1, 2), Tangent),
            (p(7, 12), SiteExit),
            (p(100, 159), MaterialEntry),
            (p(140, 159), MaterialExit)
        ]
    );
    assert_eq!(sweep(4), Err(Stop::Limit));
    let h = StripHistory::new(history::Branch::MovingSource);
    let q = Path::Site {
        east_m: 40500,
        north_m: 0,
    };
    let m = Path::Material(h.inverse(0, 40500).unwrap()[0]);
    let read = |path, t| {
        h.sample(
            path,
            t,
            Detail {
                refine_heat: true,
                refine_damage: true,
            },
        )
        .unwrap()
    };
    for (path, mid) in [(q, p(1, 2)), (m, p(120, 159))] {
        assert_eq!(read(path, p(0, 1)).event, None);
        assert_eq!(read(path, mid).event, Some(history::Event::X));
        assert_eq!(read(path, p(1, 1)).event, None);
    }
    for (t, x) in [(p(0, 1), 40500.), (p(1, 2), 41006.25), (p(1, 1), 41512.5)] {
        assert_eq!(read(q, t).east_m, 40500.);
        assert!((read(m, t).east_m - x).abs() <= 0.0005);
    }
    let w = |low, high| Window { low, high };
    for (a, b) in [(w(2, 4), w(3, 5)), (w(2, 4), w(2, 4)), (w(2, 4), w(4, 4))] {
        assert_eq!(first(&[(a, 0), (b, 1)]), Err(Stop::Ambiguous));
    }
    assert_eq!(
        first(&[(w(3, 3), 2), (w(2, 2), 1), (w(2, 2), 0)]),
        Ok(Some((w(2, 2), vec![0, 1])))
    );
    assert_eq!(close(false, 4, |b| Some(!b)), Err(Stop::Cycle));
    assert_eq!(close(0, 2, |x| Some(x + 1)), Err(Stop::Limit));
    assert_eq!(close(0, 4, |x| (*x < 3).then_some(x + 1)), Ok(3));

    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("step");
    let mut run = Run::start(C, &path).unwrap();
    run.advance(&path, Trial::default()).unwrap();
    use tectonic_core::continuation::Phase::{Elastic, Hardening};
    assert_eq!(
        run.groups(),
        [
            Group {
                year: 375,
                changes: vec![(2, Cause::Yield)],
                before: [Elastic; 3],
                after: [Elastic, Elastic, Hardening]
            },
            Group {
                year: 500,
                changes: vec![(0, Cause::Yield), (1, Cause::Yield)],
                before: [Elastic, Elastic, Hardening],
                after: [Hardening; 3]
            },
        ]
    );
    assert!(run.frames().windows(2).all(|s| s[1].year - s[0].year <= 10));
    assert_eq!(run.read(375).unwrap().records[2].signed_plastic, 0.);
    assert!(run.read(385).unwrap().records[2].signed_plastic > 0.);
}

#[test]
fn reversal_exit_rollback_and_retry() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("parent");
    let mut run = Run::start(C, &path).unwrap();
    run.advance(&path, Trial::default()).unwrap();
    let parent = run.clone();
    let bytes = fs::read(&path).unwrap();
    let masses: Vec<_> = run.inventory()[1]
        .surface_cells()
        .map(|p| p.grams())
        .collect();
    assert_eq!(masses, [48000, 32000]);
    for reverse in [true, false] {
        for interrupt in [
            None,
            Some(Fault::Solve),
            Some(Fault::Remesh),
            Some(Fault::Save),
        ] {
            let trial = Trial {
                reverse,
                competing_exit: interrupt.is_none(),
                interrupt,
            };
            assert_eq!(
                run.advance(&path, trial),
                Err(interrupt.map_or(Stop::Conflict, Stop::Interrupted))
            );
            assert_eq!(run, parent);
            assert_eq!(fs::read(&path).unwrap(), bytes);
            assert_eq!(fs::read_dir(dir.path()).unwrap().count(), 1);
        }
    }
    let clean_path = dir.path().join("clean");
    fs::write(&clean_path, &bytes).unwrap();
    let mut clean = Run::restore(&bytes).unwrap();
    for year in [1000, 1500, 2000] {
        clean.advance(&clean_path, Trial::default()).unwrap();
        run.advance(
            &path,
            Trial {
                reverse: true,
                ..Trial::default()
            },
        )
        .unwrap();
        assert_eq!(run, clean);
        assert_eq!(fs::read(&path).unwrap(), fs::read(&clean_path).unwrap());
        assert_eq!(run.history().live().year, year);
    }
    let end = &run.inventory()[2];
    assert_eq!(end.surface_grams(), 72000);
    assert!(end.at(90).unwrap().deep);
    assert_eq!(end.at(90).unwrap().grams(), 8000);
    use tectonic_core::continuation::Phase::{Hardening, Released, Unloading};
    assert_eq!(run.groups()[2].before, [Hardening; 3]);
    assert_eq!(run.groups()[2].after, [Unloading; 3]);
    assert_eq!(run.groups()[3].before, [Unloading; 3]);
    assert_eq!(run.groups()[3].after, [Released; 3]);
    let peak = &run.history().checkpoints()[2];
    assert_eq!(peak.events.len(), 2);
    assert!(peak.columns.iter().all(|c| c.supports.len() == 2));
    assert_eq!(
        run.groups()[2].changes,
        [
            (0, Cause::Reversal),
            (1, Cause::Reversal),
            (2, Cause::Reversal)
        ]
    );
    for (i, high, low) in [(0, 231., 235.5), (1, 249., 244.5)] {
        let r = &run.read(1000).unwrap().records[i];
        assert_eq!(r.solid_m, high);
        assert_eq!(r.plastic_work_j, 1800.);
        let release = &run.read(2000).unwrap().records[i];
        assert_eq!(release.plastic_work_j, r.plastic_work_j);
        assert_eq!(release.solid_m, low);
    }
    assert_eq!(run.advance(&path, Trial::default()), Err(Stop::Complete));
}

#[test]
fn branches_cut_twins_and_restart() {
    let dir = tempfile::tempdir().unwrap();
    let world = InitialWorld::create(64).unwrap();
    let original = world.snapshot().unwrap();
    for case in [Case::Neither, Case::Subduction, Case::Heat, Case::Both] {
        for detached in [false, true] {
            let branch = Branch { case, detached };
            let path = dir.path().join(format!("{branch:?}"));
            let mut run = Run::start(branch, &path).unwrap();
            let slab = matches!(case, Case::Subduction | Case::Both);
            let heat = matches!(case, Case::Heat | Case::Both);
            let loaded = slab && !detached;
            assert_eq!(
                branch.transmission(),
                if !slab {
                    Term::Disabled
                } else if detached {
                    Term::Absent
                } else {
                    Term::Known(-12.)
                }
            );
            for _ in 0..3 {
                run.advance(&path, Trial::default()).unwrap()
            }
            let bytes = fs::read(&path).unwrap();
            let mut resumed = Run::restore(&bytes).unwrap();
            assert_eq!(resumed, run);
            assert_eq!(resumed.read(500).unwrap().records[0].solid_m, 237.75);
            assert_eq!(resumed.read(1250).unwrap().records[0].solid_m, 232.125);
            assert_eq!(resumed.read(1500).unwrap().records[0].solid_m, 233.25);
            let copy = path.with_extension("resume");
            fs::write(&copy, &bytes).unwrap();
            resumed.advance(&copy, Trial::default()).unwrap();
            run.advance(&path, Trial::default()).unwrap();
            assert_eq!(resumed, run);
            assert_eq!(fs::read(&path).unwrap(), fs::read(&copy).unwrap());
            for frame in run.frames() {
                let t = frame.year as f64;
                let r = &frame.records[2];
                let stress = if loaded { 0.004 * t.min(2000. - t) } else { 0. };
                let y = if heat { 1.5 } else { 3. };
                let plastic = if loaded {
                    (0.004 * t.min(1000.) - y).max(0.) / 1000.
                } else {
                    0.
                };
                let strain = stress / 2000. + plastic;
                assert_eq!(r.temperature_k, if heat { 600. } else { 500. });
                assert!(((r.stress_pa - stress) / 2000.).abs() < 0.00005);
                assert!((r.signed_plastic - plastic).abs() < 0.00005);
                assert!((r.reference_at_m(50000.) - 50000. / (1. + strain)).abs() < 0.5);
                assert!((r.follow_m(50000.) - 50000. * (1. + strain)).abs() < 0.5);
                assert!((r.solid_m - (240. - 2250. * strain)).abs() < 0.005);
                assert_eq!(r.water_m, 0.);
                if !loaded {
                    assert_eq!((r.force_n, r.solid_m, r.plastic_work_j), (0., 240., 0.))
                }
            }
            let view = Frozen::new(
                &world,
                Comparison {
                    case,
                    cut: detached.then_some(SlabId::Inherited(0)),
                    cap: None,
                    material: None,
                },
            )
            .unwrap();
            assert_eq!(
                view.paths()[0].direct,
                if !slab {
                    Pull::Disabled
                } else if detached {
                    Pull::Absent
                } else {
                    Pull::Eligible
                }
            );
            assert!(view.inventory().missing.contains(&"traction"));
            assert!(
                view.inventory()
                    .missing
                    .contains(&"world approvals and justified D registration")
            );
        }
    }
    assert_eq!(world.snapshot().unwrap(), original);
}
