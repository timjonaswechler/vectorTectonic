//! Frozen driver comparisons. The strip has prescribed SI inputs. A v9
//! observation is valid only at DATE in the planet-fixed frame. No strip
//! quantity, duration or error bound is transferable to the planet.
use crate::{
    geometry::{Direction, Location},
    initial_world::{
        DATE, FrontContact, InitialWorld, MarkerId, MaterialProperties, PROFILE, ReadError,
        Reading, Slab, SlabId, Weakness, ZoneId,
    },
    preflight::{self, Cut, Loads, Response, Term, Transfer, contract::Contract},
};

/// A single prescribed interface. +x points inland and +z is the moment
/// axis. The other bank is outside the upper strip's free body. The edge
/// control replaces the distributed load in the balance, never adds to it.
#[derive(Debug)]
pub struct Strip<'a> {
    pub source: Loads,
    pub response: Response,
    pub registration: &'a Contract,
    pub cut: Cut,
    pub applied: Pair,
}

/// Only one representation can enter a balance. The original prescribed
/// traction in Strip::source remains available to audit the edge equivalent.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Pair {
    Distributed {
        upper_pa: [f64; 3],
        lower_pa: [f64; 3],
    },
    Edge {
        upper_n: [f64; 3],
        lower_n: [f64; 3],
    },
}

/// Keep even a diagnostic cut out of the exchange if any input gate fails.
pub fn strip(
    loads: Loads,
    response: Response,
    registration: &Contract,
) -> Result<Strip<'_>, Vec<&'static str>> {
    let report = preflight::synthetic(loads, response, registration);
    if !report.issues.is_empty() {
        return Err(report.issues);
    }
    let (Some(cut), Term::Known(t)) = (report.cut, loads.traction_pa) else {
        return Err(vec!["missing strip traction or cut"]);
    };
    Ok(Strip {
        source: loads,
        response,
        registration,
        cut,
        applied: match loads.transfer {
            Transfer::Uniform => Pair::Distributed {
                upper_pa: [t, 0., 0.],
                lower_pa: [-t, 0., 0.],
            },
            Transfer::Edge { force_n, .. } => Pair::Edge {
                upper_n: [force_n, 0., 0.],
                lower_n: [-force_n, 0., 0.],
            },
        },
    })
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub enum Case {
    Neither,
    Subduction,
    Heat,
    Both,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cap {
    center: Direction,
    radius_rad: f64,
}

impl Cap {
    pub fn new(center: Direction, radius_rad: f64) -> Option<Self> {
        (radius_rad > 0. && radius_rad <= std::f64::consts::PI)
            .then_some(Self { center, radius_rad })
    }

    /// Unit peak. The separate equatorial fixture scales this by 20 K.
    pub fn sample(self, at: Direction) -> f64 {
        (1. - (self.center.angle(at) / self.radius_rad).powi(2))
            .max(0.)
            .powi(2)
    }
}

/// A comparison branch is identified by its parent history (in the reading)
/// and these interventions. It does not publish a new history or revision.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Comparison {
    pub case: Case,
    pub cut: Option<SlabId>,
    pub cap: Option<Cap>,
    pub material: Option<MaterialProperties>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Gap {
    UnsupportedProfile,
    UnknownSource,
    AmbiguousContact,
    Read(ReadError),
}

/// Exactly one lower-bank term per slab, regardless of legs or samples.
/// Eligible has neither a magnitude nor a horizontal sign. Absent is an
/// explicit intervention. A failed lookup never constructs that state.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Pull {
    Disabled,
    Eligible,
    Absent,
}

impl Pull {
    /// Cartesian force in the planet frame. A connected v9 slab has
    /// no supported magnitude or direction. Neither zero case erases
    /// pressure, flow, stress or any other independently supported term.
    pub fn direct_n(self) -> Option<[f64; 3]> {
        self.transmit(None)
    }

    fn transmit(self, connected_n: Option<[f64; 3]>) -> Option<[f64; 3]> {
        match self {
            Self::Eligible => connected_n,
            Self::Disabled | Self::Absent => Some([0.; 3]),
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub struct Path {
    pub slab: Slab,
    pub zone: ZoneId,
    pub direct: Pull,
    /// Unknown coupling and reactions prevent inference from the direct term.
    pub interface_pa: Term,
    pub legs: Vec<Leg>,
}

/// Closed marked interval in contact.segment. The outward radial and
/// lower-to-upper normal together with s = r × n give the midpoint frame.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Leg {
    pub contact: FrontContact,
    pub length_m: f64,
    pub r: Direction,
    pub s: Direction,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Exposure {
    pub branch: Comparison,
    pub marker: Option<MarkerId>,
    /// Original sectors, provenance and stored stress are preserved.
    pub observed: Reading,
    /// One dimensionless anomaly across all incident sectors. Disabled
    /// means zero anomaly in the comparison. No kelvin conversion exists.
    pub heat: Term,
    /// Effective W, composition and damage in observed sector order.
    pub weakness: Vec<Weakness>,
}

/// Read-only v9 exchange. All bounds and missing physical inputs listed
/// by IMP-11 remain missing. No velocities or response are prescribed.
pub struct Frozen<'a> {
    world: &'a InitialWorld,
    branch: Comparison,
    inventory: preflight::BlockedWorld<'a>,
    paths: Vec<Path>,
}

impl<'a> Frozen<'a> {
    pub fn new(world: &'a InitialWorld, branch: Comparison) -> Result<Self, Gap> {
        if world.profile() != PROFILE {
            return Err(Gap::UnsupportedProfile);
        }
        let inventory = preflight::inspect(world).map_err(Gap::Read)?;
        if branch
            .cut
            .is_some_and(|id| !inventory.slabs.iter().any(|s| s.id == id))
            || branch
                .material
                .is_some_and(|m| world.material_by_id(m.portion).is_none())
        {
            return Err(Gap::UnknownSource);
        }
        let enabled = matches!(branch.case, Case::Subduction | Case::Both);
        let mut paths = Vec::new();
        for zone in inventory.zones {
            let slab = *inventory
                .slabs
                .iter()
                .find(|s| {
                    Some(s.id) == zone.slab && s.lower_bank == zone.lower_bank && s.date == DATE
                })
                .ok_or(Gap::AmbiguousContact)?;
            if zone.date != DATE || paths.iter().any(|p: &Path| p.slab.id == slab.id) {
                return Err(Gap::AmbiguousContact);
            }
            let mut legs = Vec::new();
            for &segment in &zone.segments {
                let [_, start, r, end, _] = segment
                    .probe_directions(world.geometry())
                    .ok_or(Gap::AmbiguousContact)?;
                let contact = FrontContact {
                    zone: zone.id,
                    segment,
                    upper_plate: zone.upper_plate,
                    lower_bank: zone.lower_bank,
                    slab: slab.id,
                };
                let mid = world.locate(DATE, r, 0.).map_err(Gap::Read)?;
                let [left, right] = mid
                    .oriented_edge(segment.traversal)
                    .ok_or(Gap::AmbiguousContact)?;
                if mid.fronts != [contact]
                    || (left.material.id, right.material.id) != (segment.left, segment.right)
                {
                    return Err(Gap::AmbiguousContact);
                }
                let [x, y, z] = r.xyz();
                let [a, b, c] = segment.lower_to_upper.xyz();
                let s = Direction::from_xyz([y * c - z * b, z * a - x * c, x * b - y * a])
                    .ok_or(Gap::AmbiguousContact)?;
                legs.push(Leg {
                    contact,
                    length_m: start.angle(end) * world.geometry().radius_m(),
                    r,
                    s,
                });
            }
            paths.push(Path {
                slab,
                zone: zone.id,
                legs,
                direct: if !enabled {
                    Pull::Disabled
                } else if branch.cut == Some(slab.id) {
                    Pull::Absent
                } else {
                    Pull::Eligible
                },
                interface_pa: if enabled {
                    Term::Unknown
                } else {
                    Term::Disabled
                },
            });
        }
        Ok(Self {
            world,
            branch,
            inventory,
            paths,
        })
    }

    pub fn inventory(&self) -> &preflight::BlockedWorld<'a> {
        &self.inventory
    }
    pub fn paths(&self) -> &[Path] {
        &self.paths
    }
    pub fn branch(&self) -> Comparison {
        self.branch
    }

    /// Balanced, zero initial stress is a comparison assumption only.
    pub fn initial_stress_pa(&self) -> Term {
        Term::Assumed(0.)
    }

    pub fn inland_increment_n(&self) -> Term {
        match self.branch.case {
            Case::Neither | Case::Heat => Term::Disabled,
            Case::Subduction | Case::Both => Term::Unknown,
        }
    }

    pub fn follow(&self, marker: MarkerId) -> Result<Exposure, Gap> {
        let observed = self.world.follow(DATE, marker).map_err(Gap::Read)?.reading;
        self.exposure(observed, Some(marker))
    }

    pub fn at(&self, at: Direction, uncertainty_m: f64) -> Result<Exposure, Gap> {
        let observed = self
            .world
            .locate(DATE, at, uncertainty_m)
            .map_err(Gap::Read)?;
        self.exposure(observed, None)
    }

    fn exposure(&self, observed: Reading, marker: Option<MarkerId>) -> Result<Exposure, Gap> {
        if matches!(observed.location, Location::Uncertain { .. }) || observed.fronts.len() > 1 {
            return Err(Gap::AmbiguousContact);
        }
        let heat = match self.branch.case {
            Case::Neither | Case::Subduction => Term::Disabled,
            _ => match self.branch.cap {
                Some(cap) => Term::Assumed(cap.sample(observed.direction)),
                None => observed.relative_heat.map_or(Term::Unknown, Term::Known),
            },
        };
        let weakness = observed
            .sectors
            .iter()
            .map(|s| {
                self.branch
                    .material
                    .filter(|m| m.portion == s.material.id)
                    .map_or(s.weakness, |m| m.sample(observed.direction))
            })
            .collect();
        Ok(Exposure {
            branch: self.branch,
            marker,
            observed,
            heat,
            weakness,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_direct_force_disappears_at_the_cut() {
        // Symbolic lower-bank free body, separate from the v9 inventory.
        let p = [4., -3., -12.];
        let independent = [-1., 5., 2.];
        let resultant = |link: Pull| -> [f64; 3] {
            let force = link.transmit(Some(p)).unwrap();
            std::array::from_fn(|i| force[i] + independent[i])
        };
        assert_eq!(resultant(Pull::Eligible), [3., 2., -10.]);
        assert_eq!(resultant(Pull::Absent), independent);
        assert_eq!(resultant(Pull::Disabled), independent);
    }
}
