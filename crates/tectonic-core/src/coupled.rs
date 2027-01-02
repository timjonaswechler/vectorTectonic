//! TECH-06 closed comparison, never a world advance. Three independent
//! free bodies share comparison dates: the two signed TECH-05 oracles
//! and one switched strip. The inventory fixture keeps its own date labels.
//! The fixed schema identifies the prescribed inputs in control.rs, SI
//! units, axial frame, triangular load, fixed thermal sample and no feedback.
pub mod adaptive;
pub mod control;
pub mod events;

use crate::{
    BranchId, HistoryId, HistoryIdentity, MaterialId,
    continuation::{Continuation, Participant, Phase},
    drivers::{self, Case},
    geometry::PlateId,
    inventory::{Claim, Destination, History, Span, State},
    preflight::{Loads, Range, Response, Term, contract::Contract, strip::*},
    snapshot,
};
use events::{Window, first};
use serde::{Deserialize, Serialize};
use std::{io::Write, path::Path};
use tempfile::NamedTempFile;

const KIND: &str = "coupled-strip-si-v1";
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Stop {
    Missing,
    Ambiguous,
    Cycle,
    Conflict,
    Limit,
    Complete,
    Invariant,
    Storage,
    Interrupted(Fault),
}
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Fault {
    Solve,
    Remesh,
    Save,
}
#[derive(Clone, Copy, Debug, Default)]
pub struct Trial {
    pub reverse: bool,
    pub competing_exit: bool,
    pub interrupt: Option<Fault>,
}
impl Trial {
    fn check(self, at: Fault) -> Result<(), Stop> {
        if self.interrupt == Some(at) {
            Err(Stop::Interrupted(at))
        } else {
            Ok(())
        }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub struct Branch {
    pub case: Case,
    pub detached: bool,
}
impl Branch {
    /// Only the prescribed transmitted term is switched. The far reaction
    /// balances that term. There are no independent residual loads here.
    pub fn transmission(self) -> Term {
        match self.case {
            Case::Neither | Case::Heat => Term::Disabled,
            _ if self.detached => Term::Absent,
            _ => Term::Known(-12.),
        }
    }
    fn identity(self) -> HistoryIdentity {
        HistoryIdentity {
            history: HistoryId(14),
            branch: BranchId(2 * self.case as u64 + self.detached as u64),
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize)]
pub enum Cause {
    Yield,
    Reversal,
    Release,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Group {
    pub year: u64,
    pub changes: Vec<(usize, Cause)>,
    pub before: [Phase; 3],
    pub after: [Phase; 3],
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Frame {
    pub year: u64,
    /// Tension, compression and the switched comparison, respectively.
    pub records: [Record; 3],
}

struct Body {
    loads: Loads,
    response: Response,
    support: Support,
    sign: i16,
    peak_pa: f64,
}

impl Body {
    fn new(branch: Branch, index: usize, d: &Contract) -> Result<Self, Stop> {
        let (mut loads, mut r, _) = control::control();
        let base = index as u64 * 3;
        r.section.identity = branch.identity();
        r.section.material = MaterialId(base + 1);
        loads.section = r.section;
        let mut support = Support {
            section: r.section,
            carrier: PlateId(index as u64),
            neighbors: [MaterialId(base), MaterialId(base + 2)],
            strength: Strength::Specified,
        };
        let sign = match index {
            0 => 1,
            1 => -1,
            _ => {
                // Matched IMP-13 composition A, intact, 500 or 600 K.
                let hot = matches!(branch.case, Case::Heat | Case::Both);
                let y = if hot { 1.5 } else { 3. };
                r.temperature_k = Term::Known(if hot { 600. } else { 500. });
                r.yield_pa = Range { low: y, high: y };
                support.strength = Strength::Trial {
                    composition: Composition::A,
                    damage: 0.,
                };
                match branch.transmission() {
                    Term::Known(_) => 1,
                    Term::Absent | Term::Disabled => 0,
                    Term::Unknown | Term::Assumed(_) => return Err(Stop::Missing),
                }
            }
        };
        // The connected driver defines the unit pulse. A zero amplitude
        // suppresses both traction and its reaction at every stage.
        let driver = drivers::strip(loads, r, d).map_err(|_| Stop::Missing)?;
        let Term::Known(area) = r.area_m2 else {
            return Err(Stop::Missing);
        };
        let peak_pa = driver.cut.force_n * f64::from(sign) / area;
        Ok(Self {
            loads,
            response: r,
            support,
            sign,
            peak_pa,
        })
    }

    // Re-evaluate the active set on the solved endpoint. All three
    // columns read the same old phase vector. No shared reaction exists.
    fn enabled(&self, phase: Phase, record: &Record) -> Option<(Cause, Phase)> {
        if self.sign == 0 {
            return None;
        }
        let year = record.stage.year;
        match phase {
            Phase::Elastic if record.stress_pa.abs() == record.resistance_pa && year < 1000 => {
                Some((Cause::Yield, Phase::Hardening))
            }
            Phase::Elastic | Phase::Hardening if year == 1000 => {
                Some((Cause::Reversal, Phase::Unloading))
            }
            Phase::Unloading if record.stress_pa == 0. => Some((Cause::Release, Phase::Released)),
            _ => None,
        }
    }

    fn stage(&self, year: u64) -> Stage {
        Stage {
            year,
            per_mille: self.sign * year.min(2000 - year) as i16,
        }
    }
    fn candidates(
        &self,
        from: u64,
        end: u64,
        i: usize,
        phase: Phase,
        out: &mut Vec<(Window<u64>, (usize, Cause))>,
    ) {
        if self.sign == 0 {
            return;
        }
        let mut add = |year, cause| {
            if from < year && year <= end {
                out.push((
                    Window {
                        low: year,
                        high: year,
                    },
                    (i, cause),
                ))
            }
        };
        // All three point resistances give integral onsets on the
        // initial monotone leg. The return leg never reverse-yields.
        let onset = 1000. * self.response.yield_pa.low / self.peak_pa.abs();
        if phase == Phase::Elastic && onset < 1000. {
            add(onset as u64, Cause::Yield)
        }
        match phase {
            Phase::Elastic | Phase::Hardening => add(1000, Cause::Reversal),
            Phase::Unloading => add(2000, Cause::Release),
            Phase::Released => (),
        }
    }

    fn solve_to(&self, d: &Contract, years: &[u64]) -> Result<Vec<Record>, Stop> {
        let stages: Vec<_> = years.iter().map(|&y| self.stage(y)).collect();
        solve(
            self.loads,
            self.response,
            d,
            self.support,
            Law::Hardening,
            &stages,
        )
        .ok_or(Stop::Invariant)
    }

    // Reconstruct from the exact turning points, never from rounded output.
    // For this rate-independent monotone law intermediate collinear stages
    // change neither work nor memory. Compare with a separately refined path.
    fn segment(&self, d: &Contract, from: u64, dates: &[u64]) -> Result<Vec<Record>, Stop> {
        let mut coarse = vec![0];
        if from > 1000 {
            coarse.push(1000)
        }
        if from > 0 {
            coarse.push(from)
        }
        let prefix = coarse.len();
        let mut fine = coarse.clone();
        let mut indices = Vec::new();
        for &year in dates {
            let last = *coarse.last().unwrap();
            let mid = (year + last) / 2;
            if mid == last {
                return Err(Stop::Limit);
            }
            fine.push(mid);
            indices.push(fine.len());
            fine.push(year);
            coarse.push(year);
        }
        let mut records = self.solve_to(d, &coarse)?.split_off(prefix);
        let refined = self.solve_to(d, &fine)?;
        for (r, j) in records.iter_mut().zip(indices) {
            let mut other = refined[j].clone();
            // The interval recovery is additive, unlike endpoint state.
            let sum = refined[j - 1].recovered_increment + other.recovered_increment;
            if (r.recovered_increment - sum).abs() >= 0.00005 {
                return Err(Stop::Invariant);
            }
            other.recovered_increment = r.recovered_increment;
            if *r != other {
                return Err(Stop::Invariant);
            }
        }
        Ok(records)
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Run {
    branch: Branch,
    pair: Continuation,
    stock: History,
    frames: Vec<Frame>,
    groups: Vec<Group>,
    adaptive: Option<(adaptive::Policy, adaptive::Ledger)>,
}

fn claim(id: u64, start: u8, end: u8, destination: Destination) -> Claim {
    Claim {
        source: MaterialId(id),
        span: Span { start, end },
        destination,
    }
}

impl Run {
    pub fn new(branch: Branch) -> Result<Self, Stop> {
        let (_, _, d) = control::control();
        let initial = |i| {
            Body::new(branch, i, &d)?
                .solve_to(&d, &[0])?
                .pop()
                .ok_or(Stop::Invariant)
        };
        let records = [initial(0)?, initial(1)?, initial(2)?];
        Ok(Self {
            branch,
            pair: Continuation::new(branch.identity()),
            stock: History::new(HistoryIdentity::root(HistoryId(15))),
            frames: vec![Frame { year: 0, records }],
            groups: vec![],
            adaptive: None,
        })
    }
    pub fn adaptive(branch: Branch, policy: adaptive::Policy) -> Result<Self, Stop> {
        let caps = control::control().2.caps;
        if policy.cells > caps.cells || policy.retries > caps.retries {
            return Err(Stop::Limit);
        }
        let mut run = Self::new(branch)?;
        let mut ledger = adaptive::Ledger::default();
        policy.check(&mut ledger, &run.frames[0], false)?;
        run.adaptive = Some((policy, ledger));
        Ok(run)
    }

    pub fn ledger(&self) -> Option<&adaptive::Ledger> {
        self.adaptive.as_ref().map(|(_, log)| log)
    }

    pub fn frames(&self) -> &[Frame] {
        &self.frames
    }
    pub fn groups(&self) -> &[Group] {
        &self.groups
    }
    pub fn history(&self) -> &Continuation {
        &self.pair
    }
    pub fn inventory(&self) -> &[State] {
        &self.stock.states
    }
    pub fn branch(&self) -> Branch {
        self.branch
    }

    /// Supported only at saved stages. No inferred interpolation law.
    pub fn read(&self, year: u64) -> Option<&Frame> {
        self.frames
            .binary_search_by_key(&year, |f| f.year)
            .ok()
            .map(|i| &self.frames[i])
    }

    fn stage_stock(&mut self, year: u64, trial: Trial) -> Result<(), Stop> {
        use Destination::*;
        let mut claims = match year {
            500 => vec![claim(0, 0, 60, Surface(0)), claim(0, 60, 100, Surface(1))],
            1000 => vec![
                claim(1, 0, 60, Surface(0)),
                claim(2, 60, 90, Surface(0)),
                claim(2, 90, 100, Deep(0)),
            ],
            _ => return Ok(()),
        };
        if year == 1000 && trial.competing_exit {
            claims.push(claim(2, 90, 100, Surface(0)))
        }
        if trial.reverse {
            claims.reverse()
        }
        self.stock.stage(&claims).map_err(|e| match e {
            crate::inventory::Rejection::Overlap => Stop::Conflict,
            _ => Stop::Invariant,
        })
    }

    fn stage(&mut self, trial: Trial) -> Result<(), Stop> {
        let (_, _, d) = control::control();
        let target = u64::from(
            self.pair
                .live()
                .pending
                .first()
                .ok_or(Stop::Complete)?
                .until_year,
        );
        let mut from = u64::from(self.pair.live().year);
        let mut order = [Participant::Tension, Participant::Compression];
        if trial.reverse {
            order.reverse()
        }
        while from < target {
            // Fixed exposure, support and traction geometry, no relief
            // feedback. Reassemble after every group from its closed parent.
            let body = |i| Body::new(self.branch, i, &d);
            let bodies = [body(0)?, body(1)?, body(2)?];
            let mut step = d.caps.step_years as u64;
            let before = self.groups.last().map_or([Phase::Elastic; 3], |g| g.after);
            let mut pending = Vec::new();
            for (i, b) in bodies.iter().enumerate() {
                let r = b.response;
                let rate = b.peak_pa.abs() / 1000.;
                if rate > 0. {
                    // Maximum tangent compliance on either regime.
                    let strain_rate = rate * (1. / r.modulus_pa + 1. / r.hardening_pa);
                    step = step
                        .min((d.strain.minimum / strain_rate) as u64)
                        .min((d.stress_pa.minimum / rate) as u64);
                }
                if target > r.valid_years.high as u64 || target > d.caps.horizon_years as u64 {
                    return Err(Stop::Missing);
                }
                b.candidates(from, target, i, before[i], &mut pending);
            }
            if step < 2 {
                return Err(Stop::Limit);
            }
            let group = first(&pending)?;
            let end = group.as_ref().map_or(target, |(w, _)| w.low);
            let dates = if let Some((policy, log)) = &mut self.adaptive {
                policy.dates(log, from, end, target, step, before)?
            } else {
                (from..end)
                    .step_by(step as usize)
                    .map(|t| (t + step).min(end))
                    .collect()
            };
            if self.frames.len() + dates.len() - 1 > d.caps.accepted_steps as usize {
                return Err(Stop::Limit);
            }
            let mut columns = [Vec::new(), Vec::new(), Vec::new()];
            for i in [order[0] as usize, order[1] as usize, 2] {
                columns[i] = bodies[i].segment(&d, from, &dates)?;
            }
            for (j, year) in dates.into_iter().enumerate() {
                let frame = Frame {
                    year,
                    records: std::array::from_fn(|i| columns[i][j].clone()),
                };
                if let Some((policy, log)) = &mut self.adaptive {
                    policy.check(log, &frame, trial.reverse)?;
                }
                self.frames.push(frame);
            }
            // Detect a missed or spurious trigger independently of the
            // bracket prediction. On a continuous event the physical fields
            // coincide on both sides, only the active regime changes.
            let records = &self.frames.last().unwrap().records;
            let mut changes = Vec::new();
            let after = events::close(before, d.caps.iterations, |phases| {
                let mut next = *phases;
                for i in [order[0] as usize, order[1] as usize, 2] {
                    if let Some((cause, phase)) = bodies[i].enabled(phases[i], &records[i]) {
                        changes.push((i, cause));
                        next[i] = phase;
                    }
                }
                (next != *phases).then_some(next)
            })?;
            changes.sort();
            if changes != group.map_or_else(Vec::new, |(_, predicted)| predicted) {
                return Err(Stop::Invariant);
            }
            if !changes.is_empty() {
                if self.groups.len() as u64 >= d.caps.event_groups {
                    return Err(Stop::Limit);
                }
                self.groups.push(Group {
                    year: end,
                    changes,
                    before,
                    after,
                });
            }
            from = end;
        }
        trial.check(Fault::Solve)?;
        self.stage_stock(target, trial)?;
        if !self.pair.advance_in(order) {
            return Err(Stop::Invariant);
        }
        for (i, c) in self.pair.live().columns.iter().enumerate() {
            let r = &self.frames.last().unwrap().records[i];
            if self.groups.last().is_none_or(|g| g.after[i] != c.phase)
                || (r.solid_m - c.solid_um as f64 / 1e6).abs() >= 0.005
                || (r.follow_m(50000.) - c.marker_um as f64 / 1e6).abs() >= 0.5
                || (r.signed_plastic - c.plastic_ppm as f64 / 1e6).abs() >= 0.00005
                || c.supports.iter().map(|s| s.tracer_g).sum::<u32>() != 80000
            {
                return Err(Stop::Invariant);
            }
        }
        trial.check(Fault::Remesh)
    }

    pub fn encode(&self) -> Result<Vec<u8>, Stop> {
        if let Some((policy, log)) = &self.adaptive {
            return snapshot::encode(
                adaptive::KIND,
                &(
                    self.branch,
                    self.pair.live().revision,
                    policy,
                    self.pair.checkpoints(),
                    &self.stock,
                    &self.frames[0],
                    self.frames
                        .iter()
                        .map(adaptive::compact)
                        .collect::<Vec<_>>(),
                    &self.groups,
                    log,
                ),
            )
            .map_err(|_| Stop::Storage);
        }
        snapshot::encode(
            KIND,
            &(
                self.branch,
                self.pair.live().revision,
                self.pair.checkpoints(),
                &self.stock,
                &self.frames,
                &self.groups,
            ),
        )
        .map_err(|_| Stop::Storage)
    }

    /// Replay the bounded, versioned prescription and require every saved
    /// record, parent, ID and input cursor to match before returning it.
    pub fn restore(bytes: &[u8]) -> Result<Self, Stop> {
        use serde::de::IgnoredAny as Skip;
        let (mut run, n) =
            match snapshot::decode::<(Branch, u32, Skip, Skip, Skip, Skip)>(KIND, bytes) {
                Ok((branch, n, ..)) => (Self::new(branch)?, n),
                Err(snapshot::SnapshotError::IncompatibleModel) => {
                    let (branch, n, policy, ..): (
                        Branch,
                        u32,
                        adaptive::Policy,
                        Skip,
                        Skip,
                        Skip,
                        Skip,
                        Skip,
                        Skip,
                    ) = snapshot::decode(adaptive::KIND, bytes).map_err(|_| Stop::Storage)?;
                    (Self::adaptive(branch, policy)?, n)
                }
                Err(_) => return Err(Stop::Storage),
            };
        if n > 4 {
            return Err(Stop::Invariant);
        }
        for _ in 0..n {
            run.stage(Trial::default())?
        }
        if run.encode()? != bytes {
            return Err(Stop::Invariant);
        }
        Ok(run)
    }

    fn save(&self, path: &Path, trial: Trial) -> Result<(), Stop> {
        let mut tmp = NamedTempFile::new_in(path.parent().ok_or(Stop::Storage)?)
            .map_err(|_| Stop::Storage)?;
        tmp.write_all(&self.encode()?)
            .and_then(|_| tmp.as_file().sync_all())
            .map_err(|_| Stop::Storage)?;
        trial.check(Fault::Save)?;
        tmp.persist(path).map_err(|_| Stop::Storage)?;
        Ok(())
    }

    /// Single writer, new archive at S0.
    pub fn start(branch: Branch, path: &Path) -> Result<Self, Stop> {
        let run = Self::new(branch)?;
        let mut tmp = NamedTempFile::new_in(path.parent().ok_or(Stop::Storage)?)
            .map_err(|_| Stop::Storage)?;
        tmp.write_all(&run.encode()?)
            .and_then(|_| tmp.as_file().sync_all())
            .map_err(|_| Stop::Storage)?;
        tmp.persist_noclobber(path).map_err(|_| Stop::Storage)?;
        Ok(run)
    }

    pub fn advance(&mut self, path: &Path, trial: Trial) -> Result<(), Stop> {
        if std::fs::read(path).map_err(|_| Stop::Storage)? != self.encode()? {
            return Err(Stop::Storage);
        }
        let mut next = self.clone();
        next.stage(trial)?;
        next.save(path, trial)?;
        *self = next;
        Ok(())
    }
}
