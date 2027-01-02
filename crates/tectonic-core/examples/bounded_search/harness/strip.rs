//! One closed homogeneous strip, sampled in a local chart around m.
//! The seed identifies a controlled start only. No generator advances.
use super::{evidence::*, selection::Selection, verify::MODES};
use tectonic_core::{
    coupled::{Branch, Run, Stop, Trial, adaptive::Policy},
    drivers::Case,
    preflight::contract::Contract,
};

fn failure(stop: Stop) -> Finding {
    match stop {
        Stop::Limit | Stop::Ambiguous => Finding::Gap(format!("{stop:?}")),
        Stop::Missing | Stop::Storage => Finding::Shared(format!("{stop:?}")),
        _ => Finding::Broken(format!("{stop:?}")),
    }
}

// A completed run alone cannot distinguish a restart from a fresh run.
// Record actions at their execution sites, independently of the requested label.
#[derive(Debug, Default, PartialEq)]
struct Trace {
    policy: Option<Policy>,
    restored: Vec<u32>,
    reads: Vec<u64>,
    reversed: Vec<bool>,
}

#[derive(Debug)]
pub struct Execution {
    run: Run,
    trace: Trace,
}

fn policy(mode: &str) -> Option<Policy> {
    let (half_time, half_space, rotate) = match mode {
        "half time" => (true, false, false),
        "half space" => (false, true, false),
        "rotate" => (false, false, true),
        "joint" => (true, true, false),
        _ => return None,
    };
    Some(Policy {
        half_time,
        half_space,
        rotate,
        ..Policy::default()
    })
}

impl Execution {
    fn validate(&self, mode: &str) -> Result<(), String> {
        if mode != "direct" && !MODES.contains(&mode) {
            return Err(format!("unknown mode {mode}"));
        }
        let expected = Trace {
            policy: MODES[..4].contains(&mode).then(|| Policy {
                half_time: matches!(mode, "half time" | "joint"),
                half_space: matches!(mode, "half space" | "joint"),
                rotate: mode == "rotate",
                ..Policy::default()
            }),
            restored: match mode {
                "S0" | "S0 + read" => vec![0],
                "mid" | "mid + read" => vec![1000],
                _ => vec![],
            },
            reads: if mode.ends_with("+ read") {
                vec![1250]
            } else {
                vec![]
            },
            reversed: vec![mode != "direct"; 4],
        };
        if self.trace != expected
            || self.run.ledger().is_some() != expected.policy.is_some()
            || self.run.history().live().year != 2000
        {
            return Err(format!(
                "{mode} expected {expected:?}, executed {:?}",
                self.trace
            ));
        }
        Ok(())
    }
}

pub fn evolve(mode: &str) -> Result<Execution, Finding> {
    execute(mode, false)
}

pub fn execute(mode: &str, competing_exit: bool) -> Result<Execution, Finding> {
    let dir = tempfile::tempdir().map_err(|e| Finding::Shared(e.to_string()))?;
    let path = dir.path().join("strip");
    let branch = Branch {
        case: Case::Both,
        detached: false,
    };
    let mut trace = Trace::default();
    let mut run = if let Some(applied) = policy(mode) {
        let run = Run::adaptive(branch, applied).map_err(failure)?;
        // Run equality includes the private controller policy. Check it
        // before any frame can be credited to that policy.
        if run != Run::adaptive(branch, applied).map_err(failure)? {
            return Err(Finding::Broken(format!(
                "{mode} controller initialization mismatch"
            )));
        }
        trace.policy = Some(applied);
        run
    } else {
        Run::new(branch).map_err(failure)?
    };
    std::fs::write(&path, run.encode().map_err(failure)?)
        .map_err(|e| Finding::Shared(e.to_string()))?;
    for stage in 0..4 {
        if (stage == 0 && mode.starts_with("S0")) || (stage == 2 && mode.starts_with("mid")) {
            run = Run::restore(&std::fs::read(&path).map_err(|e| Finding::Shared(e.to_string()))?)
                .map_err(failure)?;
            trace.restored.push(run.history().live().year);
        }
        if stage == 3 && mode.ends_with("+ read") {
            let frame = run
                .read(1250)
                .ok_or_else(|| Finding::Gap("missing middle read".into()))?;
            trace.reads.push(frame.year);
            for n in [2, 64] {
                let view: Vec<_> = (0..=n)
                    .map(|i| frame.records[2].follow_m(100000. * i as f64 / n as f64))
                    .collect();
                std::hint::black_box(view);
            }
        }
        let trial = Trial {
            reverse: mode != "direct",
            competing_exit,
            ..Trial::default()
        };
        if let Err(stop) = run.advance(&path, trial) {
            // Advance is atomic. Only the parent and earlier brackets are
            // available after rollback, never an accepted right endpoint.
            let parent = run.history().live();
            let target = parent.pending.first().map(|p| p.until_year);
            let frames = run.frames();
            let context = serde_json::json!({
                "mode":mode, "policy":trace.policy, "branch":run.branch(),
                "attempted_years":[parent.year,target], "last_accepted":parent,
                "accepted_frames":&frames[frames.len().saturating_sub(2)..],
                "events":run.groups(), "inventory":run.inventory().last(),
                "ledger":run.ledger(), "trial":format!("{trial:?}"),
                "conflict":(stop==Stop::Conflict && trial.competing_exit && target==Some(1000))
                    .then_some("material 2 reference [90,100] claimed by Deep(0) and Surface(0)"),
                "successor":null,
            });
            return Err(Finding::Advance {
                reason: Box::new(failure(stop)),
                context: Box::new(context),
            });
        }
        trace.reversed.push(trial.reverse);
    }
    let result = Execution { run, trace };
    result.validate(mode).map_err(Finding::Broken)?;
    Ok(result)
}

pub fn sample(
    source: &Execution,
    selection: &Selection,
    d: &Contract,
) -> Result<Evidence, Finding> {
    let run = &source.run;
    let mut shares = Vec::new();
    for probe in &selection.probes {
        let key = probe.reference;
        let mut dates = Vec::new();
        for year in d.dates().map(|t| t as u64) {
            let r = &run
                .read(year)
                .ok_or_else(|| Finding::Gap(format!("missing {year}")))?
                .records[2];
            let x = probe.chart_x as f64 + 50000.;
            dates.push(Reading {
                year,
                parent: key.origin,
                portion: key.origin,
                centre: [r.follow_m(x) - 50000., key.v as f64 * (1. + r.transverse)],
                strain: r.elastic + r.signed_plastic,
                error: d.strain.reconstruction.iter().map(|e| e.input).sum(),
                cause: Some(if r.force_n != 0. {
                    Cause::TransmittedLoad
                } else if r.signed_plastic != 0. {
                    Cause::Release
                } else {
                    Cause::Balanced
                }),
                solid_m: Some(r.solid_m),
                water_m: Some(r.water_m),
                width_m: r.follow_m(x + 0.5) - r.follow_m(x - 0.5),
            });
        }
        shares.push(Share {
            reference: key,
            support: vec![key],
            boundary_error_m: 0.,
            dates,
        });
    }
    Ok(Evidence {
        shares,
        affine_cover: true,
        balanced_throughout: run.frames().iter().all(|f| f.records[2].force_n == 0.),
        uniform_section_and_loading: true,
    })
}

pub fn compare(base: &Execution, other: &Execution, mode: &str) -> Result<(), Finding> {
    base.validate("direct").map_err(Finding::Broken)?;
    other.validate(mode).map_err(Finding::Broken)?;
    let (base, other) = (&base.run, &other.run);
    if base.groups() != other.groups() {
        return Err(Finding::Broken(format!(
            "{mode} events {:?} vs {:?}",
            base.groups(),
            other.groups()
        )));
    }
    for frame in base.frames() {
        let Some(twin) = other.read(frame.year) else {
            if MODES[..4].contains(&mode) && ![0, 1000, 2000].contains(&frame.year) {
                continue;
            }
            return Err(Finding::Gap(format!("{mode} missing {}", frame.year)));
        };
        for (a, b) in frame.records.iter().zip(&twin.records) {
            let mut expected = a.clone();
            if MODES[..4].contains(&mode) {
                expected.recovered_increment = b.recovered_increment;
            }
            if &expected != b {
                return Err(Finding::Broken(format!(
                    "{mode} at {} expected {expected:?}, observed {b:?}",
                    frame.year
                )));
            }
        }
    }
    if base.history() != other.history()
        || base.inventory() != other.inventory()
        || (!MODES[..4].contains(&mode) && base != other)
    {
        return Err(Finding::Broken(format!("{mode} continuation differs")));
    }
    Ok(())
}

// Compare stored observations directly with the corresponding physical
// records. No second call to sample and no M tolerance for copied fields.
impl super::Source for Execution {
    fn check(&self, selection: &Selection, data: &Evidence, d: &Contract) -> Result<(), String> {
        self.validate("direct")?;
        let source = &self.run;
        // The connected reference uses one homogeneous affine section.
        // Check the summary against all accepted intervals, not just dates.
        let loaded = source.frames().iter().find(|f| f.records[2].force_n != 0.);
        if data.balanced_throughout != loaded.is_none()
            || !data.affine_cover
            || !data.uniform_section_and_loading
        {
            return Err(format!(
                "source summary mismatch: affine homogeneous strip, first load {:?}, reported balance {}, affine {}, uniform {}",
                loaded.map(|f| (f.year, f.records[2].force_n)),
                data.balanced_throughout,
                data.affine_cover,
                data.uniform_section_and_loading
            ));
        }
        if source.branch()
            != (Branch {
                case: Case::Both,
                detached: false,
            })
        {
            return Err(format!("wrong source branch {:?}", source.branch()));
        }
        let [a, b] = d.strain.reconstruction;
        for share in &data.shares {
            let key = share.reference;
            let probe = selection
                .probes
                .iter()
                .find(|p| p.reference == key)
                .ok_or_else(|| format!("unknown source patch {key:?}"))?;
            let x = 50000. + f64::from(probe.chart_x);
            for r in &share.dates {
                let frame = source
                    .read(r.year)
                    .ok_or_else(|| format!("missing source {key:?} at {}", r.year))?;
                let src = &frame.records[2];
                let strain = src.elastic + src.signed_plastic;
                let scale = 1. + strain;
                let centre = [scale * x - 50000., f64::from(key.v) * (1. + src.transverse)];
                let width = scale * (x + 0.5) - scale * (x - 0.5);
                let cause = match r.year {
                    0 => Cause::Balanced,
                    1000 => Cause::TransmittedLoad,
                    2000 => Cause::Release,
                    _ => return Err(format!("unexpected source date {}", r.year)),
                };
                if r.parent != key.origin
                    || r.portion != key.origin
                    || r.centre != centre
                    || r.width_m != width
                    || r.strain != strain
                    || r.error != a.input + b.input
                    || r.solid_m != Some(src.solid_m)
                    || r.water_m != Some(src.water_m)
                    || r.cause != Some(cause)
                    || src.stage.year != r.year
                {
                    return Err(format!(
                        "source mismatch {key:?} at {}: source {src:?}, observed {r:?}",
                        r.year
                    ));
                }
            }
        }
        Ok(())
    }
}
