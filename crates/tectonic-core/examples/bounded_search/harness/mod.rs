//! IMP-16 controlled protocol. This module has no world pass state.
//! Run from the workspace with the command stored in the frozen manifest.
pub mod evidence;
pub mod selection;
pub mod strip;
pub mod verify;
use evidence::{Evidence, Finding, screen};
use selection::{Selection, Start, select};
use serde::Serialize;
use tectonic_core::{
    coupled::control,
    preflight::{self, contract::Contract},
};
use verify::{Audit, MODES, ROWS};

#[derive(Serialize)]
pub struct Manifest {
    schema: &'static str,
    seeds: Vec<u8>,
    model: &'static str,
    inputs: &'static str,
    build: String,
    clock_and_validity: String,
    dates: [f64; 3],
    d: Contract,
    selection: &'static str,
    stops: &'static str,
    matrix: [(&'static str, &'static [&'static str]); 10],
    checks: [&'static str; 10],
    rerun: &'static str,
    world_gaps: &'static str,
}
impl Manifest {
    pub fn freeze() -> Self {
        let (loads, r, d) = control::control();
        let checked = preflight::synthetic(loads, r, &d);
        assert!(checked.issues.is_empty(), "{:?}", checked.issues);
        Self {
            schema: "controlled-search-v3",
            seeds: (0..=255).collect(),
            model: "C switches, connected IMP-14/15 strip only",
            inputs: "chart-v1 certified affine 1 m squares, origin 100+seed. Prescribed triangular load, switched column 2. Synthetic fixture only.",
            build: format!(
                "tectonic-core {} rust 1.100.0 strip-si-v1, adaptive-strip-si-v1, lock CRC32 {:08x}",
                env!("CARGO_PKG_VERSION"),
                crc32fast::hash(include_bytes!("../../../../../Cargo.lock"))
            ),
            clock_and_validity: format!(
                "{:?} s/year, {:?} years, distortion {}",
                r.seconds_per_year, r.valid_years, r.distortion_limit
            ),
            dates: d.dates(),
            d,
            selection: "lexicographic core pairs, connected central open band, cross-track -3..3 m, x -3..3 m. Exact half-metre edges, local u=x-left centre, v=y. One-sided affine extension. Chart origin at 50 km.",
            stops: "once ascending. Continue quiet or local gap, stop at first verified control, invariant failure, shared gap or exhaustion",
            matrix: ROWS,
            checks: MODES,
            rerun: "cargo run --locked -p tectonic-core --example bounded_search",
            world_gaps: "VAL-01 unresolved: no world D, physical clock, calibrated transfer, reactions, heat, response or vertical support. Remote inherited ocean carrier unresolved.",
        }
    }
}

#[derive(Serialize)]
pub struct Attempt {
    pub seed: u8,
    start: Start,
    selection: Option<Selection>,
    exclusions: Vec<String>,
    evidence: Option<Evidence>,
    verification: Option<Audit>,
    pub finding: Finding,
}
#[derive(Debug, PartialEq, Serialize)]
pub enum Stop {
    VerifiedControl,
    Invariant,
    SharedPrerequisite,
    Exhausted,
}
#[derive(Serialize)]
pub struct Report {
    manifest: Manifest,
    pub attempts: Vec<Attempt>,
    pub stop: Stop,
    val_01: &'static str,
}
impl Report {
    pub fn verified_control(&self) -> bool {
        self.stop == Stop::VerifiedControl
    }
}

/// A run must authenticate its own projection before a matrix receipt
/// can qualify it. Only the integration tests supply a mock source.
pub trait Source {
    fn check(&self, selection: &Selection, data: &Evidence, d: &Contract) -> Result<(), String>;
}

pub fn search<T: Source>(
    manifest: Manifest,
    initial: impl Fn(u8) -> Start,
    mut observe: impl FnMut(u8, &Selection, &Contract) -> Result<(Evidence, T), Finding>,
    mut verify: impl FnMut(u8, &Selection, &T) -> Audit,
) -> Report {
    let mut attempts = Vec::new();
    let mut stop = Stop::Exhausted;
    for &seed in &manifest.seeds {
        let start = initial(seed);
        let mut exclusions = Vec::new();
        let selection = select(&start, &mut exclusions);
        let mut evidence = None;
        let mut verification = None;
        let mut finding = Finding::Gap("no supported corridor".into());
        if let Some(s) = &selection {
            match observe(seed, s, &manifest.d) {
                Err(reason) => finding = reason,
                Ok((data, source)) => {
                    finding = screen(s, &data, &manifest.d, &mut exclusions);
                    if !matches!(finding, Finding::Broken(_))
                        && let Err(discrepancy) = source.check(s, &data, &manifest.d)
                    {
                        finding = Finding::Broken(discrepancy);
                    }
                    evidence = Some(data);
                    if matches!(finding, Finding::Candidate(..)) {
                        let audit = verify(seed, s, &source);
                        if let Err(reason) = audit.check() {
                            finding = reason;
                        }
                        verification = Some(audit);
                    }
                }
            }
        }
        let outcome = match &finding {
            Finding::Advance { reason, .. } => reason.as_ref(),
            other => other,
        };
        stop = match outcome {
            Finding::Candidate(..) if verification.as_ref().is_some_and(|a| a.check().is_ok()) => {
                Stop::VerifiedControl
            }
            Finding::Candidate(..) => {
                finding = Finding::Broken("unverified candidate supplied as error".into());
                Stop::Invariant
            }
            Finding::Broken(_) => Stop::Invariant,
            Finding::Shared(_) => Stop::SharedPrerequisite,
            _ => Stop::Exhausted,
        };
        attempts.push(Attempt {
            seed,
            start,
            selection,
            exclusions,
            evidence,
            verification,
            finding,
        });
        if stop != Stop::Exhausted {
            break;
        }
    }
    Report {
        manifest,
        attempts,
        stop,
        val_01: "Unresolved. Controlled inputs cannot establish an autonomous witness.",
    }
}

pub fn controlled() -> Report {
    search(
        Manifest::freeze(),
        selection::chart,
        |_, selection, d| {
            let run = strip::evolve("direct")?;
            Ok((strip::sample(&run, selection, d)?, run))
        },
        |_, _, base: &strip::Execution| {
            let mut audit = verify::controls();
            if audit.failure.is_none() {
                for mode in MODES {
                    match strip::evolve(mode).and_then(|next| strip::compare(base, &next, mode)) {
                        Ok(()) => audit.modes.push(mode.into()),
                        Err(reason) => {
                            audit.failure = Some(reason);
                            break;
                        }
                    }
                }
            }
            audit
        },
    )
}
