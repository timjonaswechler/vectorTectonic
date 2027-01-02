//! Prescribed, single-origin tracer experiment from MATERIAL_HISTORY.md.
//! Geometry is only the original area coordinate r. No spherical placement
//! or physical time law is inferred. Checkpoints are for publication tests,
//! separate from starting archives and without a continuation reader.

use crate::{HistoryIdentity, MaterialId, geometry::Date, initial_world::EventId};
use serde::Serialize;
use std::{
    collections::{BTreeMap, VecDeque},
    io::{self, Write},
    path::{Path, PathBuf},
};
use tempfile::NamedTempFile;

/// Hundredths of r, left closed and right open except at the origin's end.
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize)]
pub struct Span {
    pub start: u8,
    pub end: u8,
}

impl Span {
    fn contains(self, r: u8) -> bool {
        self.start <= r && (r < self.end || (r == 100 && self.end == 100))
    }
}

/// Equal destination keys in one event join into one successor.
#[derive(Clone, Copy, Debug, Eq, Ord, PartialEq, PartialOrd, Serialize)]
pub enum Destination {
    Surface(u8),
    Deep(u8),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Claim {
    pub source: MaterialId,
    pub span: Span,
    pub destination: Destination,
}

/// One uninterrupted contribution. The preceding date and source identify
/// its parent, with r unchanged even across a join.
#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct Patch {
    pub material: MaterialId,
    pub source: Option<MaterialId>,
    pub span: Span,
    pub deep: bool,
}

impl Patch {
    pub fn grams(&self) -> u32 {
        // Uniform 80 kg per unit of original reference area.
        800 * u32::from(self.span.end - self.span.start)
    }
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub struct State {
    pub date: Date,
    pub event: Option<EventId>,
    pub patches: Vec<Patch>,
}

impl State {
    pub fn at(&self, r: u8) -> Option<&Patch> {
        self.patches.iter().find(|p| p.span.contains(r))
    }

    /// The one-dimensional surface mesh is disposable. Each cell retains
    /// its own original coordinates even when adjacent cells join.
    pub fn surface_cells(&self) -> impl Iterator<Item = &Patch> {
        self.patches.iter().filter(|p| !p.deep)
    }

    pub fn surface_grams(&self) -> u32 {
        self.surface_cells().map(Patch::grams).sum()
    }
}

#[derive(Debug)]
pub enum Rejection {
    ScheduleComplete,
    InvalidSpan,
    Overlap,
    Gap,
    WrongSource,
    PrematureExit,
    Checkpoint(io::Error),
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize)]
pub(crate) struct History {
    identity: HistoryIdentity,
    pub(crate) states: Vec<State>,
    next_material: u64,
    pending_years: VecDeque<u64>,
}

impl History {
    pub(crate) fn new(identity: HistoryIdentity) -> Self {
        Self {
            identity,
            states: vec![State {
                date: Date {
                    elapsed_years: 0,
                    revision: 0,
                },
                event: None,
                patches: vec![Patch {
                    material: MaterialId(0),
                    source: None,
                    span: Span { start: 0, end: 100 },
                    deep: false,
                }],
            }],
            next_material: 1,
            pending_years: [1, 2].into(),
        }
    }

    pub(crate) fn stage(&mut self, claims: &[Claim]) -> Result<(), Rejection> {
        let elapsed_years = self
            .pending_years
            .pop_front()
            .ok_or(Rejection::ScheduleComplete)?;
        let parent = self.states.last().unwrap();
        let mut ordered = claims.to_vec();
        ordered.sort_by_key(|c| c.span.start);
        let mut cursor = 0;
        let mut ids = BTreeMap::new();
        let mut patches = Vec::new();
        for Claim {
            source,
            span,
            destination,
        } in ordered
        {
            if span.start >= span.end || span.end > 100 {
                return Err(Rejection::InvalidSpan);
            }
            // Exact coverage in origin space catches equal gaps and duplicates.
            if span.start < cursor {
                return Err(Rejection::Overlap);
            }
            if span.start > cursor {
                return Err(Rejection::Gap);
            }
            let prior = parent.at(span.start).ok_or(Rejection::WrongSource)?;
            if prior.deep || prior.material != source || span.end > prior.span.end {
                return Err(Rejection::WrongSource);
            }
            if matches!(destination, Destination::Deep(_)) && !self.pending_years.is_empty() {
                return Err(Rejection::PrematureExit);
            }
            let material = *ids.entry(destination).or_insert_with(|| {
                let id = MaterialId(self.next_material);
                self.next_material += 1;
                id
            });
            patches.push(Patch {
                material,
                source: Some(source),
                span,
                deep: matches!(destination, Destination::Deep(_)),
            });
            cursor = span.end;
        }
        if cursor != 100 {
            return Err(Rejection::Gap);
        }
        let revision = parent.date.revision + 1;
        self.states.push(State {
            date: Date {
                elapsed_years,
                revision,
            },
            event: Some(EventId(revision)),
            patches,
        });
        Ok(())
    }

    fn checkpoint(&self, path: &Path) -> io::Result<NamedTempFile> {
        let mut file = NamedTempFile::new_in(path.parent().unwrap())?;
        serde_json::to_writer(&mut file, self)?;
        file.flush()?;
        file.as_file().sync_all()?;
        Ok(file)
    }
}

/// One writer owns the checkpoint path for the lifetime of the experiment.
pub struct Inventory {
    live: History,
    path: PathBuf,
}

impl Inventory {
    /// Save s0 without overwriting an existing file. The prescribed inputs
    /// are two effective dates, one and two model years after s0.
    pub fn start(identity: HistoryIdentity, path: &Path) -> io::Result<Self> {
        let path = std::path::absolute(path)?;
        if path.file_name().is_none() {
            return Err(io::Error::other("expected checkpoint file name"));
        }
        let live = History::new(identity);
        live.checkpoint(&path)?.persist_noclobber(&path)?;
        Ok(Self { live, path })
    }

    pub fn states(&self) -> &[State] {
        &self.live.states
    }

    /// Replace the complete surface partition. Exits are terminal in this
    /// experiment and belong to the last transition.
    pub fn advance(&mut self, claims: &[Claim]) -> Result<(), Rejection> {
        self.try_advance(claims, |_, _| Ok(()))
    }

    fn try_advance(
        &mut self,
        claims: &[Claim],
        before_publish: impl FnOnce(&History, &Path) -> io::Result<()>,
    ) -> Result<(), Rejection> {
        let mut trial = self.live.clone();
        trial.stage(claims)?;
        let file = trial
            .checkpoint(&self.path)
            .map_err(Rejection::Checkpoint)?;
        before_publish(&trial, file.path()).map_err(Rejection::Checkpoint)?;
        // Last fallible operation. Dropping an unpublished file removes it.
        file.persist(&self.path)
            .map_err(|e| Rejection::Checkpoint(e.error))?;
        self.live = trial;
        Ok(())
    }
}

#[cfg(test)]
mod tests;
