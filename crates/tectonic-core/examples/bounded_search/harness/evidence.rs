use super::selection::{Patch, Selection};
use serde::Serialize;
use tectonic_core::preflight::contract::Contract;

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
pub enum Cause {
    Balanced,
    TransmittedLoad,
    Release,
}

#[derive(Clone, Debug, Serialize)]
pub struct Reading {
    pub year: u64,
    pub parent: u32,
    pub portion: u32,
    pub centre: [f64; 2],
    pub strain: f64,
    pub error: f64,
    pub cause: Option<Cause>,
    pub solid_m: Option<f64>,
    pub water_m: Option<f64>,
    pub width_m: f64,
}
#[derive(Clone, Debug, Serialize)]
pub struct Share {
    pub reference: Patch,
    // Reference supports contributing to this estimate. A split or a
    // common destination does not authorize averaging across ancestry.
    pub support: Vec<Patch>,
    pub boundary_error_m: f64,
    pub dates: Vec<Reading>,
}
#[derive(Clone, Debug, Serialize)]
pub struct Evidence {
    pub shares: Vec<Share>,
    pub affine_cover: bool,
    pub balanced_throughout: bool,
    pub uniform_section_and_loading: bool,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub enum Finding {
    Quiet,
    Candidate(Patch, u64),
    Gap(String),
    Broken(String),
    Shared(String),
    Advance {
        reason: Box<Finding>,
        context: Box<serde_json::Value>,
    },
}
use Finding::*;

pub fn screen(
    selection: &Selection,
    data: &Evidence,
    d: &Contract,
    excluded: &mut Vec<String>,
) -> Finding {
    // The closed strip uses the same prior as Manifest::freeze.
    let limit = tectonic_core::coupled::control::control()
        .1
        .distortion_limit;
    let mut gap = None;
    let mut candidate = None;
    let mut changed = false;
    let mut eligible_change = false;
    let mut uniform = true;
    let mut quiet_border = true;
    let mut seen = std::collections::BTreeSet::new();
    let mut reference_profile = None;
    for share in &data.shares {
        let key = share.reference;
        let Some(probe) = selection.probes.iter().find(|p| p.reference == key) else {
            return Broken(format!("unknown reference {key:?}"));
        };
        if !seen.insert(key) {
            return Broken(format!("duplicate share {key:?}"));
        }
        if share.dates.len() != 3 {
            gap.get_or_insert(format!("missing dated record {key:?}"));
        }
        let profile: Vec<_> = share.dates.iter().map(|r| (r.strain, r.cause)).collect();
        uniform &= *reference_profile.get_or_insert_with(|| profile.clone()) == profile;
        let attributable = share.support == [key] && share.boundary_error_m == 0.;
        if !attributable {
            let reason = format!("mixed, straddling or uncertain support {key:?}");
            excluded.push(reason.clone());
            // The outside ring is part of the proof of extent too.
            // Neither quiet nor uniform can use an unattributed flank.
            gap.get_or_insert(reason);
        }
        // A missing date prevents qualification, but cannot hide an
        // invariant failure at any of the surviving dates.
        let mut previous: Option<(usize, &Reading)> = None;
        for r in &share.dates {
            let date = r.year as f64;
            let Some(index) = d.dates().iter().position(|t| *t == date) else {
                return Broken(format!("unregistered date {key:?} {r:?}"));
            };
            let context = format!("{key:?} at {date}, previous {previous:?}, observed {r:?}");
            if previous.is_some_and(|(i, before)| {
                i >= index || (i + 1 == index && before.portion != r.parent)
            }) || (index == 0
                && (r.parent != key.origin
                    || r.portion != key.origin
                    || r.centre != [probe.chart_x as f64, key.v as f64]
                    || r.strain != 0.))
                || (index == 1 && r.parent != key.origin)
            {
                return Broken(format!("date or ancestry mismatch {context}"));
            }
            if index == 2
                && r.strain != 0.
                && !previous.is_some_and(|(i, peak)| {
                    i == 1
                        && peak.cause == Some(Cause::TransmittedLoad)
                        && peak.strain.signum() == r.strain.signum()
                        && peak.strain.abs() > r.strain.abs()
                })
            {
                gap.get_or_insert(format!("release without supported prior load {context}"));
            }
            previous = Some((index, r));
            if !r.strain.is_finite()
                || !r.error.is_finite()
                || r.error < 0.
                || !r.centre.into_iter().all(f64::is_finite)
                || !(r.width_m > 0. && r.width_m.is_finite())
            {
                return Broken(format!("invalid measurement {context}"));
            }
            if r.strain.abs() > limit {
                return Broken(format!("distortion exceeds {limit} {context}"));
            }
            if r.strain.abs() + r.error > limit {
                gap.get_or_insert(format!("distortion uncertainty crosses {limit} {context}"));
            }
            if r.error * 4. >= d.strain.minimum
                || r.error < d.strain.reconstruction[0].input + d.strain.reconstruction[1].input
            {
                gap.get_or_insert(format!("unresolved D bound {context}"));
            }
            // Closed strip oracle only. A balanced share has no retained
            // strain here. The other shares unload after the middle date.
            let expected = if r.strain == 0. {
                Cause::Balanced
            } else if date == d.dates()[1] {
                Cause::TransmittedLoad
            } else {
                Cause::Release
            };
            if r.cause != Some(expected)
                || !r
                    .solid_m
                    .is_some_and(|h| (h - (240. - 2250. * r.strain)).abs() < 0.005)
                || r.water_m != Some(0.)
                // One metre in reference coordinates. Agreement inside M
                // alone cannot establish a smaller claimed signal.
                || (r.width_m - (1. + r.strain)).abs() >= r.error.min(0.00005)
            {
                gap.get_or_insert(format!("cause, width or relief unsupported {context}"));
            }
            if r.strain == 0. {
                continue;
            }
            changed = true;
            if key.v.abs() == 3 || probe.chart_x.abs() == 3 {
                quiet_border = false;
            }
            if !probe.eligible {
                excluded.push(format!("comparison only {key:?} at {date}"));
                continue;
            }
            eligible_change = true;
            if r.strain.abs() <= r.error || (r.width_m - 1.).abs() <= r.error {
                gap.get_or_insert(format!("signal within uncertainty {context}"));
            } else if attributable {
                candidate.get_or_insert(Candidate(key, r.year));
            }
        }
    }
    for probe in &selection.probes {
        if !seen.contains(&probe.reference) {
            let reason = format!("lost correspondence {:?}", probe.reference);
            excluded.push(reason.clone());
            gap.get_or_insert(reason);
        }
    }
    if let Some(reason) = gap {
        return Gap(reason);
    }
    if !data.affine_cover {
        return Gap("unsupported between probes".into());
    }
    if !changed && data.balanced_throughout {
        return Quiet;
    }
    if !eligible_change {
        return Gap("no supported intercore signal or continuous quiet proof".into());
    }
    if !(quiet_border || uniform && data.uniform_section_and_loading) {
        return Gap("unbounded extent or unjustified uniformity".into());
    }
    candidate.unwrap_or_else(|| Gap("no attributable support".into()))
}
