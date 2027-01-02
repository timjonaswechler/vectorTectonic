//! Full checkpoints for two isolated TECH-05 columns. All local IDs live in
//! the archive's history and branch. No random stream or adaptive solver.
//! v1 fixes the axial frame (origin at the left end), free sides, balanced
//! loads, upward positive datum, model years and exact integer arithmetic.
//! The two transverse strains are each minus half the axial component.

pub mod frozen;

use crate::{
    HistoryIdentity, MaterialId,
    snapshot::{self, SnapshotError},
};
use serde::{Deserialize, Serialize};
use std::{
    io::{self, Write},
    path::Path,
};
use tempfile::NamedTempFile;

const KIND: &str = "tech05-full-v1";

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Model {
    build: String,
    rules: String,
    reference_edges_m: [i64; 4],
    marker_m: i64,
    thickness_m: i64,
    ground_m: i64,
    water_m: i64,
    density_percent: i64,
    yield_ppm: i64,
    hardening_percent: i64,
    step_years: u32,
}

impl Model {
    fn prescribed() -> Self {
        Self {
            build: env!("CARGO_PKG_VERSION").into(),
            rules: "free-axial-airy-v1/linear-ppm-model-year/i64-um/participant-order".into(),
            reference_edges_m: [0, 40000, 60000, 100000],
            marker_m: 50000,
            thickness_m: 30000,
            ground_m: 240,
            water_m: 0,
            density_percent: 85,
            yield_ppm: 1000,
            hardening_percent: 50,
            step_years: 500,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Participant {
    Tension,
    Compression,
}

const ORDER: [Participant; 2] = [Participant::Tension, Participant::Compression];

#[derive(Ord, PartialOrd, Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Phase {
    Elastic,
    Hardening,
    Unloading,
    Released,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Column {
    pub participant: Participant,
    pub carrier: u32,
    /// Left neighbor, tagged portion, right neighbor in reference order.
    pub portions: [MaterialId; 3],
    pub phase: Phase,
    pub stress_over_e_ppm: i64,
    pub elastic_ppm: i64,
    pub plastic_ppm: i64,
    pub accumulated_ppm: i64,
    pub marker_um: i64,
    pub thickness_um: i64,
    pub solid_um: i64,
    pub water_um: i64,
    pub supports: Vec<Support>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Support {
    pub id: u32,
    pub parents: Vec<u32>,
    pub tracer_g: u32,
}

impl Column {
    fn initial(model: &Model, participant: Participant) -> Self {
        let carrier = participant as u32;
        let first = u64::from(carrier) * 3;
        Self {
            participant,
            carrier,
            portions: [
                MaterialId(first),
                MaterialId(first + 1),
                MaterialId(first + 2),
            ],
            phase: Phase::Elastic,
            stress_over_e_ppm: 0,
            elastic_ppm: 0,
            plastic_ppm: 0,
            accumulated_ppm: 0,
            marker_um: model.marker_m * 1_000_000,
            thickness_um: model.thickness_m * 1_000_000,
            solid_um: model.ground_m * 1_000_000,
            water_um: model.water_m * 1_000_000,
            supports: vec![Support {
                id: carrier,
                parents: vec![],
                tracer_g: 80000,
            }],
        }
    }

    /// The fixed site q is at the marker's original position.
    pub fn reference_at_site_m(&self) -> f64 {
        50_000.0 / (1.0 + (self.elastic_ppm + self.plastic_ppm) as f64 / 1e6)
    }

    fn loaded(&self, model: &Model, delta_ppm: i64) -> Self {
        let mut next = self.clone();
        let stress = self.stress_over_e_ppm + delta_ppm;
        next.stress_over_e_ppm = stress;
        next.elastic_ppm = stress;
        if self.phase == Phase::Hardening {
            next.accumulated_ppm = (stress.abs() - model.yield_ppm) * 100 / model.hardening_percent;
            next.plastic_ppm = stress.signum() * next.accumulated_ppm;
        }
        let strain = next.elastic_ppm + next.plastic_ppm;
        next.marker_um = model.marker_m * (1_000_000 + strain);
        let dh = -model.thickness_m * strain / 2;
        next.thickness_um = model.thickness_m * 1_000_000 + dh;
        next.solid_um = model.ground_m * 1_000_000 + dh * (100 - model.density_percent) / 100;
        next
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Cause {
    Yield,
    Reversal,
    Release,
}

/// One smooth input for the independent pair. Rates are signed σ/E per year.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Input {
    pub until_year: u32,
    pub rates_ppm: [i64; 2],
    pub changes: Vec<Cause>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Event {
    pub id: u32,
    pub participant: Participant,
    pub cause: Cause,
    pub before: Phase,
    pub after: Phase,
}

/// Events in this revision form one simultaneous group. The smooth endpoint
/// and closed state share physical values. Only phase and mesh can jump.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Checkpoint {
    pub revision: u32,
    #[serde(deserialize_with = "snapshot::present_option")]
    pub parent: Option<u32>,
    pub year: u32,
    pub columns: [Column; 2],
    pub events: Vec<Event>,
    pub next_id: u32,
    pub pending: Vec<Input>,
}

impl Checkpoint {
    fn initial(model: &Model) -> Self {
        let pending = [
            vec![Cause::Yield],
            vec![Cause::Reversal],
            vec![],
            vec![Cause::Release],
        ]
        .into_iter()
        .enumerate()
        .map(|(i, changes)| Input {
            until_year: (i as u32 + 1) * model.step_years,
            rates_ppm: if i < 2 { [2, -2] } else { [-2, 2] },
            changes,
        })
        .collect();
        Self {
            revision: 0,
            parent: None,
            year: 0,
            columns: ORDER.map(|p| Column::initial(model, p)),
            events: vec![],
            next_id: 2,
            pending,
        }
    }

    fn smooth(
        &self,
        model: &Model,
        year: u32,
        rates: [i64; 2],
        order: [Participant; 2],
    ) -> [Column; 2] {
        let mut result = self.columns.clone();
        for participant in order {
            let i = participant as usize;
            result[i] = self.columns[i].loaded(model, rates[i] * i64::from(year - self.year));
        }
        result
    }

    fn successor(&self, model: &Model, order: [Participant; 2]) -> Option<Self> {
        let (input, rest) = self.pending.split_first()?;
        let mut columns = self.smooth(model, input.until_year, input.rates_ppm, order);
        let mut events = Vec::new();
        for p in order {
            let column = &mut columns[p as usize];
            for &cause in &input.changes {
                let before = column.phase;
                column.phase = match cause {
                    Cause::Yield => Phase::Hardening,
                    Cause::Reversal => Phase::Unloading,
                    Cause::Release => Phase::Released,
                };
                events.push(Event {
                    id: 0,
                    participant: p,
                    cause,
                    before,
                    after: column.phase,
                });
            }
        }
        // Allocate only after both participants have resolved their own inputs.
        events.sort_by_key(|event| event.participant as usize);
        let mut next_id = self.next_id;
        for event in &mut events {
            event.id = next_id;
            next_id += 1;
        }
        // A numerical split at peak, coarsened at the next comparison.
        // Each uniform column keeps its single marker and full material memory.
        for column in &mut columns {
            if input.changes.contains(&Cause::Reversal) || column.supports.len() == 2 {
                let count = if column.supports.len() == 1 { 2 } else { 1 };
                let total: u32 = column.supports.iter().map(|s| s.tracer_g).sum();
                column.supports = (0..count)
                    .map(|_| {
                        let id = next_id;
                        next_id += 1;
                        Support {
                            id,
                            parents: column.supports.iter().map(|s| s.id).collect(),
                            tracer_g: total / count,
                        }
                    })
                    .collect();
            }
        }
        Some(Self {
            revision: self.revision + 1,
            parent: Some(self.revision),
            year: input.until_year,
            columns,
            events,
            next_id,
            pending: rest.to_vec(),
        })
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Interval {
    from_revision: u32,
    to_revision: u32,
    rates_ppm: [i64; 2],
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Archive {
    identity: HistoryIdentity,
    model: Model,
    cursor: u32,
    states: Vec<Checkpoint>,
    /// Optional evidence for interior reads. Endpoints are self-contained.
    intervals: Vec<Interval>,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Gap {
    pub previous_year: u32,
    pub next_year: Option<u32>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Continuation(Archive);

impl Continuation {
    pub fn new(identity: HistoryIdentity) -> Self {
        let model = Model::prescribed();
        Self(Archive {
            identity,
            states: vec![Checkpoint::initial(&model)],
            model,
            cursor: 0,
            intervals: vec![],
        })
    }

    pub fn identity(&self) -> HistoryIdentity {
        self.0.identity
    }
    pub fn checkpoints(&self) -> &[Checkpoint] {
        &self.0.states
    }
    pub fn live(&self) -> &Checkpoint {
        &self.0.states[self.0.cursor as usize]
    }

    /// Advance one committed comparison date, or return false at release.
    pub fn advance(&mut self) -> bool {
        self.advance_in(ORDER)
    }

    pub(crate) fn advance_in(&mut self, order: [Participant; 2]) -> bool {
        let Some(next) = self.live().successor(&self.0.model, order) else {
            return false;
        };
        self.0.intervals.push(Interval {
            from_revision: self.0.cursor,
            to_revision: next.revision,
            rates_ppm: self.live().pending[0].rates_ppm,
        });
        self.0.cursor = next.revision;
        self.0.states.push(next);
        true
    }

    pub fn read(&self, year: u32, participant: Participant) -> Result<Column, Gap> {
        let index = self.0.states.partition_point(|s| s.year <= year) - 1;
        let base = &self.0.states[index];
        if base.year == year {
            return Ok(base.columns[participant as usize].clone());
        }
        let law = self
            .0
            .intervals
            .iter()
            .find(|i| i.from_revision == base.revision)
            .ok_or(Gap {
                previous_year: base.year,
                next_year: self.0.states.get(index + 1).map(|s| s.year),
            })?;
        Ok(base.smooth(&self.0.model, year, law.rates_ppm, ORDER)[participant as usize].clone())
    }

    pub fn encode(&self) -> Result<Vec<u8>, SnapshotError> {
        snapshot::encode(KIND, &self.0)
    }

    pub fn restore(bytes: &[u8]) -> Result<Self, SnapshotError> {
        let saved: Archive = snapshot::decode(KIND, bytes)?;
        if saved.model != Model::prescribed() {
            return Err(SnapshotError::IncompatibleModel);
        }
        // Validate each dependency against its already checked parent. Retain
        // the decoded states, including the allocator and pending inputs.
        if saved.states.first() != Some(&Checkpoint::initial(&saved.model))
            || saved.states.len().checked_sub(1) != Some(saved.cursor as usize)
        {
            return Err(SnapshotError::InvalidRecord("base or cursor"));
        }
        for pair in saved.states.windows(2) {
            if pair[0].successor(&saved.model, ORDER).as_ref() != Some(&pair[1]) {
                return Err(SnapshotError::InvalidRecord("checkpoint dependency"));
            }
        }
        let mut previous = None;
        for law in &saved.intervals {
            if law.from_revision >= saved.cursor
                || law.to_revision != law.from_revision + 1
                || previous.is_some_and(|p| p >= law.from_revision)
                || saved.states[law.from_revision as usize].pending[0].rates_ppm != law.rates_ppm
            {
                return Err(SnapshotError::InvalidRecord("interval"));
            }
            previous = Some(law.from_revision);
        }
        Ok(Self(saved))
    }

    pub fn replace(&mut self, bytes: &[u8]) -> Result<(), SnapshotError> {
        *self = Self::restore(bytes)?;
        Ok(())
    }

    /// Single writer. Publish the entire envelope in one same-directory rename.
    pub fn save(&self, path: &Path) -> io::Result<()> {
        self.publish(path, |_| Ok(()))
    }

    fn publish(
        &self,
        path: &Path,
        before_rename: impl FnOnce(&Path) -> io::Result<()>,
    ) -> io::Result<()> {
        let bytes = self.encode().map_err(io::Error::other)?;
        let mut file = NamedTempFile::new_in(path.parent().unwrap_or(Path::new(".")))?;
        file.write_all(&bytes)?;
        file.as_file().sync_all()?;
        before_rename(file.path())?;
        file.persist(path)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests;
