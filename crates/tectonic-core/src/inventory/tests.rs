use super::*;
use crate::HistoryId;
use std::fs;

const A: MaterialId = MaterialId(0);
const B: MaterialId = MaterialId(1);
const C: MaterialId = MaterialId(2);
const J: MaterialId = MaterialId(3);
const D: MaterialId = MaterialId(4);

fn claim(source: MaterialId, start: u8, end: u8, destination: Destination) -> Claim {
    Claim {
        source,
        span: Span { start, end },
        destination,
    }
}

fn split(path: &Path) -> Inventory {
    let mut run = Inventory::start(HistoryIdentity::root(HistoryId(7)), path).unwrap();
    run.advance(&[
        claim(A, 0, 60, Destination::Surface(0)),
        claim(A, 60, 100, Destination::Surface(1)),
    ])
    .unwrap();
    run
}

fn join_and_exit() -> Vec<Claim> {
    vec![
        claim(B, 0, 60, Destination::Surface(0)),
        claim(C, 60, 90, Destination::Surface(0)),
        claim(C, 90, 100, Destination::Deep(0)),
    ]
}

#[test]
fn dated_split_join_and_exit_retain_original_coordinates() {
    let dir = tempfile::tempdir().unwrap();
    let mut run = split(&dir.path().join("inventory"));
    let earlier = run.states().to_vec();
    run.advance(&join_and_exit()).unwrap();
    assert_eq!(&run.states()[..2], earlier);
    let [base, split, end] = run.states() else {
        panic!("expected three dates")
    };
    for (year, state) in [(0, base), (1, split), (2, end)] {
        assert_eq!(
            state.date,
            Date {
                elapsed_years: year,
                revision: year
            }
        );
        assert_eq!(state.event, (year != 0).then_some(EventId(year)));
    }
    let records = |s: &State| {
        s.patches
            .iter()
            .map(|p| {
                (
                    p.material,
                    p.source,
                    p.span.start,
                    p.span.end,
                    p.grams(),
                    p.deep,
                )
            })
            .collect::<Vec<_>>()
    };
    assert_eq!(records(base), [(A, None, 0, 100, 80_000, false)]);
    assert_eq!(
        records(split),
        [
            (B, Some(A), 0, 60, 48_000, false),
            (C, Some(A), 60, 100, 32_000, false),
        ]
    );
    assert_eq!(
        records(end),
        [
            (J, Some(B), 0, 60, 48_000, false),
            (J, Some(C), 60, 90, 24_000, false),
            (D, Some(C), 90, 100, 8_000, true),
        ]
    );
    assert_eq!(base.surface_grams(), 80_000);
    assert_eq!(end.surface_grams(), 72_000);
    for r in 0..=100 {
        let marker = end.at(r).unwrap();
        assert_eq!(marker.material, if r < 90 { J } else { D });
        assert_eq!(marker.source, Some(split.at(r).unwrap().material));
        assert_eq!(
            split.at(r).unwrap().source,
            Some(base.at(r).unwrap().material)
        );
        assert_eq!(
            end.surface_cells().filter(|p| p.span.contains(r)).count(),
            usize::from(r < 90)
        );
    }
    assert_eq!(split.at(60).unwrap().material, C);
    assert_eq!(end.at(95).unwrap().material, D);
    assert!(end.at(101).is_none());
}

#[test]
fn conflicting_claims_in_either_order_and_balanced_duplicates_fail() {
    let dir = tempfile::tempdir().unwrap();
    let mut run = split(&dir.path().join("inventory"));
    let parent = run.live.clone();
    let saved = fs::read(&run.path).unwrap();
    let mut conflict = join_and_exit();
    conflict.push(claim(C, 90, 100, Destination::Surface(0)));
    for _ in 0..2 {
        assert!(matches!(run.advance(&conflict), Err(Rejection::Overlap)));
        assert_eq!(run.live, parent);
        assert_eq!(fs::read(&run.path).unwrap(), saved);
        conflict.reverse();
    }
    // Same 80 kg and 72/8 totals, but [80,90) twice and [90,100] missing.
    let mut bad = join_and_exit();
    bad[2].span = Span { start: 80, end: 90 };
    assert!(matches!(run.advance(&bad), Err(Rejection::Overlap)));
    bad.pop();
    assert!(matches!(run.advance(&bad), Err(Rejection::Gap)));
    let mut swapped = join_and_exit();
    swapped[1].source = B;
    assert!(matches!(run.advance(&swapped), Err(Rejection::WrongSource)));
    assert_eq!(run.live, parent);
    assert_eq!(fs::read(&run.path).unwrap(), saved);
}

#[test]
fn abort_after_staged_checkpoint_preserves_parent_and_retry_matches_clean() {
    let dir = tempfile::tempdir().unwrap();
    let mut run = split(&dir.path().join("inventory"));
    let parent = run.live.clone();
    let saved = fs::read(&run.path).unwrap();
    assert_eq!(saved, serde_json::to_vec(&parent).unwrap());
    let mut clean = split(&dir.path().join("clean"));
    clean.advance(&join_and_exit()).unwrap();

    let mut staged = None;
    let result = run.try_advance(&join_and_exit(), |trial, file| {
        assert_eq!(trial, &clean.live);
        let cells = |h: &History| {
            h.states
                .last()
                .unwrap()
                .surface_cells()
                .map(|p| (p.span.start, p.span.end))
                .collect::<Vec<_>>()
        };
        assert_eq!(cells(&parent), [(0, 60), (60, 100)]);
        assert_eq!(cells(trial), [(0, 60), (60, 90)]);
        assert_eq!(trial.next_material, parent.next_material + 2);
        assert!(trial.pending_years.is_empty());
        assert_eq!(fs::read(file)?, fs::read(&clean.path)?);
        assert_ne!(fs::read(file)?, saved);
        staged = Some(file.to_owned());
        Err(io::Error::other("injected abort"))
    });
    assert!(matches!(result, Err(Rejection::Checkpoint(_))));
    assert!(!staged.unwrap().exists());
    assert_eq!(run.live, parent);
    assert_eq!(fs::read(&run.path).unwrap(), saved);

    let mut retry = join_and_exit();
    retry.reverse();
    run.advance(&retry).unwrap();
    assert_eq!(run.live, clean.live);
    assert_eq!(fs::read(&run.path).unwrap(), fs::read(&clean.path).unwrap());
}
