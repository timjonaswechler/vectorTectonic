//! Earliest certified group. Bounds are inclusive. No epsilon ties.
use super::Stop;
use crate::history::{Branch, Exposure, Path, Phase, StripHistory};
use num_rational::Ratio;
use std::collections::BTreeSet;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Window<T> {
    pub low: T,
    pub high: T,
}

pub fn first<T: Copy + Ord, K: Copy + Ord>(
    pending: &[(Window<T>, K)],
) -> Result<Option<(Window<T>, Vec<K>)>, Stop> {
    if pending.iter().any(|(w, _)| w.low > w.high) {
        return Err(Stop::Invariant);
    }
    let Some(&(w, _)) = pending.iter().min_by_key(|(w, _)| w.low) else {
        return Ok(None);
    };
    let mut group = Vec::new();
    for &(other, k) in pending {
        if other.low > w.high {
            continue;
        }
        if other != w || (!group.is_empty() && w.low != w.high) {
            return Err(Stop::Ambiguous);
        }
        group.push(k);
    }
    group.sort();
    Ok(Some((w, group)))
}

/// Process newly enabled same-date changes until a fixed point. Revisiting
/// a nonterminal state would repeat forever for these deterministic laws.
pub fn close<S: Ord + Clone>(
    mut state: S,
    cap: u64,
    mut next: impl FnMut(&S) -> Option<S>,
) -> Result<S, Stop> {
    let mut seen = BTreeSet::new();
    for _ in 0..cap {
        if !seen.insert(state.clone()) {
            return Err(Stop::Cycle);
        }
        let Some(after) = next(&state) else {
            return Ok(state);
        };
        state = after;
    }
    Err(Stop::Limit)
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Ord, PartialOrd)]
pub enum Change {
    SiteEntry,
    SiteExit,
    MaterialEntry,
    MaterialExit,
    Tangent,
}

/// X has its own symbolic clock, unrelated to the ordered stress stages.
/// The independent tangent probe has clearance (2p-1)^2, so the sole
/// stationary point is a double root with no change of occupancy.
pub fn sweep(cap: u64) -> Result<Vec<(Phase, Change)>, Stop> {
    let h = StripHistory::new(Branch::MovingSource);
    let site = Path::Site {
        east_m: 40500,
        north_m: 0,
    };
    let material = Path::Material(h.inverse(0, 40500).ok_or(Stop::Missing)?[0]);
    let mut cursor = Ratio::from_integer(0u32);
    let mut journal = Vec::new();
    loop {
        let mut pending = Vec::new();
        let mut add = |p: Phase, k| {
            let (n, d) = p.ratio();
            let t = Ratio::new(n, d);
            if t > cursor {
                pending.push((Window { low: t, high: t }, k))
            }
        };
        use Change::*;
        for (path, a, b) in [
            (site, SiteEntry, SiteExit),
            (material, MaterialEntry, MaterialExit),
        ] {
            let Some(Exposure::Positive { start, end, .. }) = h.exposure(path) else {
                return Err(Stop::Missing);
            };
            add(start, a);
            add(end, b);
        }
        let (a, b, c) = (4, -4, 1);
        if b * b == 4 * a * c {
            add(Phase::new((-b) as u32, 2 * a as u32).unwrap(), Tangent)
        }
        let Some((w, group)) = first(&pending)? else {
            return Ok(journal);
        };
        if journal.len() as u64 >= cap {
            return Err(Stop::Limit);
        }
        cursor = w.low;
        for change in group {
            journal.push((
                Phase::new(*cursor.numer(), *cursor.denom()).unwrap(),
                change,
            ));
        }
    }
}
