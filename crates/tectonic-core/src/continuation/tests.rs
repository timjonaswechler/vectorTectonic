use super::*;
use crate::{BranchId, HistoryId};
use Participant::{Compression, Tension};

const REVERSE: [Participant; 2] = [Compression, Tension];

fn run(order: [Participant; 2], steps: usize) -> Continuation {
    let mut session = Continuation::new(HistoryIdentity {
        history: HistoryId(41),
        branch: BranchId(7),
    });
    for _ in 0..steps {
        assert!(session.advance_in(order));
    }
    session
}

#[test]
fn retained_strain_and_intermediate_reads_do_not_move_restart() {
    let direct = run(ORDER, 4);
    let at_1500 = run(ORDER, 3);
    let bytes = at_1500.encode().unwrap();
    for visits in [
        vec![500, 1250, 1500],
        vec![1500, 1250, 500],
        vec![500],
        vec![],
    ] {
        let mut restored = Continuation::restore(&bytes).unwrap();
        assert_eq!(restored, at_1500);
        assert_eq!(restored.identity().branch, BranchId(7));
        assert_eq!(restored.live().year, 1500);
        assert_eq!(restored.live().pending[0].until_year, 2000);
        assert_eq!(restored.live().next_id, 12);
        for year in visits {
            for p in REVERSE {
                assert_eq!(restored.read(year, p), direct.read(year, p));
            }
        }
        assert_eq!(restored.encode().unwrap(), bytes);
        assert!(restored.advance());
        assert_eq!(restored, direct);
        assert!(restored.live().pending.is_empty());
        assert!(!restored.advance());
        assert_eq!(restored.encode().unwrap(), direct.encode().unwrap());
    }
    let released = Continuation::restore(&direct.encode().unwrap()).unwrap();
    for (year, stress, a, marker, dh, ground) in [
        (0, 0, 0, 50000, 0, 240000),
        (500, 1000, 0, 50050, -15000, 237750),
        (1000, 2000, 2000, 50200, -60000, 231000),
        (1250, 1500, 2000, 50175, -52500, 232125),
        (1500, 1000, 2000, 50150, -45000, 233250),
        (2000, 0, 2000, 50100, -30000, 235500),
    ] {
        for (p, sign) in [(Tension, 1), (Compression, -1)] {
            let c = released.read(year, p).unwrap();
            assert_eq!(c.stress_over_e_ppm, sign * stress);
            assert_eq!(c.elastic_ppm, sign * stress);
            assert_eq!(c.accumulated_ppm, a);
            assert_eq!(c.plastic_ppm, sign * a);
            assert_eq!(c.marker_um, (50000 + sign * (marker - 50000)) * 1_000_000);
            assert_eq!(c.thickness_um, 30_000_000_000 + sign * dh * 1000);
            assert_eq!(c.solid_um, (240000 + sign * (ground - 240000)) * 1000);
            assert_eq!(c.water_um, 0);
            let q = 50_000_000_000.0 / (1_000_000 + sign * (stress + a)) as f64;
            assert!((c.reference_at_site_m() - q).abs() < 0.0005);
            assert_eq!(c.portions, released.read(0, p).unwrap().portions);
        }
    }
}

#[test]
fn simultaneous_reversals_and_split_ancestry_are_order_independent() {
    let direct = run(ORDER, 4);
    let reversed = run(REVERSE, 4);
    assert_eq!(direct.encode().unwrap(), reversed.encode().unwrap());
    for step in 0..=4 {
        let mut restored = Continuation::restore(&run(REVERSE, step).encode().unwrap()).unwrap();
        while restored.advance_in(REVERSE) {}
        assert_eq!(restored, direct);
    }
    let states = direct.checkpoints();
    assert_eq!(
        states.iter().map(|s| s.year).collect::<Vec<_>>(),
        [0, 500, 1000, 1500, 2000]
    );
    assert!(states[0].events.is_empty() && states[3].events.is_empty());
    for (index, cause, id) in [
        (1, Cause::Yield, 2),
        (2, Cause::Reversal, 4),
        (4, Cause::Release, 12),
    ] {
        let group = &states[index].events;
        assert_eq!(group.len(), 2);
        for (i, p) in ORDER.into_iter().enumerate() {
            assert_eq!(
                (group[i].id, group[i].participant, group[i].cause),
                (id + i as u32, p, cause)
            );
            assert_eq!(group[i].before, states[index - 1].columns[i].phase);
            assert_eq!(group[i].after, states[index].columns[i].phase);
        }
    }
    for i in 0..2 {
        let split = &states[2].columns[i].supports;
        assert_eq!(split.len(), 2);
        assert_ne!(split[0].id, split[1].id);
        for s in split {
            assert_eq!(s.parents, [i as u32]);
            assert_eq!(s.tracer_g, 40000);
        }
        let merged = &states[3].columns[i].supports;
        assert_eq!(merged.len(), 1);
        assert_eq!(merged[0].parents, [split[0].id, split[1].id]);
        assert_eq!(merged[0].tracer_g, 80000);
    }
    for year in [499, 500, 501, 999, 1000, 1001] {
        let c = direct.read(year, Tension).unwrap();
        let stress = 2 * i64::from(year.min(2000 - year));
        assert_eq!(c.elastic_ppm, stress);
        assert_eq!(
            c.plastic_ppm,
            if year > 1000 {
                2000
            } else {
                2 * (stress - 1000).max(0)
            }
        );
    }
}

#[test]
fn missing_interval_reports_gap_without_interpolating() {
    let mut history = run(ORDER, 3);
    history.0.intervals.pop();
    let mut restored = Continuation::restore(&history.encode().unwrap()).unwrap();
    assert_eq!(
        restored.read(1250, Tension),
        Err(Gap {
            previous_year: 1000,
            next_year: Some(1500)
        })
    );
    assert_eq!(
        restored.read(1501, Tension),
        Err(Gap {
            previous_year: 1500,
            next_year: None
        })
    );
    assert_eq!(restored.read(1000, Tension).unwrap().solid_um, 231000000);
    assert_eq!(restored.read(1500, Tension).unwrap().solid_um, 233250000);
    assert!(restored.advance());
    assert!(restored.read(1250, Tension).is_err());
    assert_eq!(restored.live(), run(ORDER, 4).live());
}

#[test]
fn broken_dependencies_never_replace_live_session() {
    let mut live = run(ORDER, 1);
    let original = live.clone();
    let valid = run(ORDER, 3);
    let bytes = valid.encode().unwrap();
    assert!(live.replace(&bytes[..bytes.len() - 1]).is_err());
    assert!(
        live.replace(&snapshot::encode("tech05-full-v2", &valid.0).unwrap())
            .is_err()
    );
    let corruptions: &[fn(&mut Archive)] = &[
        |a| {
            a.states.remove(2);
        },
        |a| {
            a.states.pop();
        },
        |a| a.states[3].parent = Some(0),
        |a| a.states[3].pending.clear(),
        |a| a.states[3].next_id = 0,
        |a| a.states[3].columns[0].accumulated_ppm = 0,
        |a| a.states[2].events.reverse(),
        |a| a.states[2].columns[0].supports[0].parents.clear(),
        |a| {
            let s = &mut a.states[2].columns[0].supports;
            s[0].tracer_g = 39000;
            s[1].tracer_g = 41000;
        },
        |a| a.intervals[2].rates_ppm.reverse(),
        |a| a.model.rules.clear(),
        |a| a.cursor = u32::MAX,
    ];
    for corrupt in corruptions {
        let mut bad = valid.clone();
        corrupt(&mut bad.0);
        assert!(live.replace(&bad.encode().unwrap()).is_err());
        assert_eq!(live, original);
    }
    live.replace(&bytes).unwrap();
    assert_eq!(live, valid);
}

#[test]
fn interrupted_publication_preserves_last_complete_restart() -> io::Result<()> {
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("history.vts");
    let mut session = run(ORDER, 3);
    session.save(&path)?;
    let saved = std::fs::read(&path)?;
    session.advance();
    let result = session.publish(&path, |staged| {
        assert_eq!(std::fs::read(staged)?, session.encode().unwrap());
        Err(io::Error::from(io::ErrorKind::Interrupted))
    });
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::Interrupted);
    assert_eq!(std::fs::read(&path)?, saved);
    let mut resumed = Continuation::restore(&std::fs::read(&path)?).unwrap();
    assert!(resumed.advance());
    assert_eq!(resumed, session);
    resumed.save(&path)?;
    assert_eq!(std::fs::read(&path)?, session.encode().unwrap());
    Ok(())
}
