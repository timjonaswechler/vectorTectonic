//! Dimensionless S0 comparison at common temperature and loading.
//! The weights are profile assumptions, with no stress or failure units.
use super::{
    Crust, Direction, InitialWorld, Knowledge, Material, MaterialId, UnknownReason, chart::dot,
};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub enum Composition {
    Mafic,
    Felsic,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub enum Inheritance {
    Intact,
    Diffuse {
        increasing_toward: Direction,
    },
    /// A synthetic join confined to its host portion. Width in direction cosine.
    CollisionBelt {
        normal: Direction,
        healed: bool,
    },
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MaterialProperties {
    pub portion: MaterialId,
    pub composition: Knowledge<Composition>,
    pub inheritance: Knowledge<Inheritance>,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Weakness {
    pub inputs: MaterialProperties,
    pub damage: Option<f64>,
    pub relative: Option<f64>,
}

fn available<T>(value: Knowledge<T>) -> Option<T> {
    match value {
        Knowledge::Assumed(x) | Knowledge::Known(x) => Some(x),
        Knowledge::Unknown(_) => None,
    }
}

impl MaterialProperties {
    pub(super) fn assume(m: &Material) -> Self {
        let ocean = m.crust == Crust::Oceanic;
        Self {
            portion: m.id,
            composition: Knowledge::Assumed(if ocean {
                Composition::Mafic
            } else {
                Composition::Felsic
            }),
            inheritance: Knowledge::Assumed(if ocean || m.core.is_some() {
                Inheritance::Intact
            } else {
                Inheritance::Diffuse {
                    increasing_toward: Direction::from_xyz([0., 1., 0.]).unwrap(),
                }
            }),
        }
    }

    pub fn sample(self, at: Direction) -> Weakness {
        let damage = available(self.inheritance).map(|state| match state {
            Inheritance::Intact | Inheritance::CollisionBelt { healed: true, .. } => 0.,
            Inheritance::Diffuse { increasing_toward } => {
                (1. + dot(increasing_toward.xyz(), at.xyz()).clamp(-1., 1.)) / 2.
            }
            Inheritance::CollisionBelt {
                normal,
                healed: false,
            } => (1. - (dot(normal.xyz(), at.xyz()) / 0.2).powi(2))
                .max(0.)
                .powi(2),
        });
        let composition = available(self.composition).map(|c| match c {
            Composition::Mafic => 0.2,
            Composition::Felsic => 0.6,
        });
        Weakness {
            inputs: self,
            damage,
            relative: composition.zip(damage).map(|(c, d)| (c + d) / 2.),
        }
    }
}

impl InitialWorld {
    /// Evaluate one material side. The caller supplies its incident portion,
    /// so coincident display vertices can preserve a jump across a contact.
    pub fn weakness(&self, portion: MaterialId, at: Direction) -> Weakness {
        self.properties
            .iter()
            .flatten()
            .find(|r| r.portion == portion)
            .copied()
            .unwrap_or(MaterialProperties {
                portion,
                composition: Knowledge::Unknown(UnknownReason::UnspecifiedByProfile),
                inheritance: Knowledge::Unknown(UnknownReason::UnspecifiedByProfile),
            })
            .sample(at)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        initial_world::{DATE, FaceId, PROFILE},
        snapshot,
    };

    #[test]
    fn unloaded_composition_damage_and_healed_join() {
        let mut world = InitialWorld::create(0).unwrap();
        world.thermal.as_mut().unwrap().cancel_modes();
        let baseline = InitialWorld::resume(&world.snapshot().unwrap()).unwrap();
        let face = FaceId(1000);
        let id = world.material(face).unwrap().id;
        let x = Direction::from_xyz([1., 0., 0.]).unwrap();
        let normal = Direction::from_xyz([0., 1., 0.]).unwrap();
        let check = |w: &InitialWorld, at, expected: f64| {
            let reading = w.locate(DATE, at, 0.).unwrap();
            assert!(reading.relative_heat.unwrap().abs() < 1e-12);
            assert_eq!(reading.sectors.len(), 1);
            let side = &reading.sectors[0];
            assert_eq!(side.material.id, id);
            assert!((side.weakness.relative.unwrap() - expected).abs() < 1e-12);
            assert_eq!(side.material.stored_stress_pa, Knowledge::Assumed(0.));
            assert_eq!(side.last_event, None);
            assert!(w.events().is_empty());
            assert_eq!(w.marker_groups(), baseline.marker_groups());
            assert_eq!(w.materials(), baseline.materials());
            assert_eq!(w.zones(), baseline.zones());
            assert_eq!(w.slabs(), baseline.slabs());
            assert_eq!(w.thermal_field(), baseline.thermal_field());
            assert_eq!(
                serde_json::to_value(w.geometry().records()).unwrap(),
                serde_json::to_value(baseline.geometry().records()).unwrap()
            );
        };
        let markers = world.marker_groups()[&face].markers;
        for m in &markers[..2] {
            check(&world, m.direction, 0.55 + m.direction.xyz()[1] / 4.);
        }
        let index = world
            .properties
            .as_ref()
            .unwrap()
            .iter()
            .position(|p| p.portion == id)
            .unwrap();
        for (c, state, expected) in [
            (Composition::Mafic, Inheritance::Intact, 0.1),
            (Composition::Felsic, Inheritance::Intact, 0.3),
            (
                Composition::Felsic,
                Inheritance::CollisionBelt {
                    normal,
                    healed: false,
                },
                0.8,
            ),
            (
                Composition::Felsic,
                Inheritance::CollisionBelt {
                    normal,
                    healed: true,
                },
                0.3,
            ),
        ] {
            let inputs = MaterialProperties {
                portion: id,
                composition: Knowledge::Assumed(c),
                inheritance: Knowledge::Assumed(state),
            };
            world.properties.as_mut().unwrap()[index] = inputs;
            let copy = InitialWorld::resume(&world.snapshot().unwrap()).unwrap();
            check(&copy, x, expected);
            for m in &markers[..2] {
                let d = if expected == 0.8 {
                    (1. - (m.direction.xyz()[1] / 0.2).powi(2)).powi(2)
                } else {
                    0.
                };
                check(
                    &copy,
                    m.direction,
                    if c == Composition::Mafic {
                        0.1
                    } else {
                        0.3 + d / 2.
                    },
                );
            }
            assert_eq!(
                MaterialProperties {
                    composition: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
                    ..inputs
                }
                .sample(x)
                .relative,
                None
            );
            assert_eq!(
                MaterialProperties {
                    inheritance: Knowledge::Unknown(UnknownReason::OmittedPrehistory),
                    ..inputs
                }
                .sample(x)
                .relative,
                None
            );
        }
    }

    #[test]
    fn property_coverage_is_required_and_seed_and_flag_are_not_inputs() {
        let w = InitialWorld::create(0).unwrap();
        let bytes = w.snapshot().unwrap();
        let data: serde_json::Value = snapshot::decode(PROFILE, &bytes).unwrap();
        for bad in [serde_json::Value::Null, serde_json::json!([]), {
            let mut rows = data["properties"].clone();
            rows[1] = rows[0].clone();
            rows
        }] {
            let mut copy = data.clone();
            copy["properties"] = bad;
            assert!(InitialWorld::resume(&snapshot::encode(PROFILE, &copy).unwrap()).is_err());
        }
        let mut changed = data;
        changed["report"]["seed"] = 64.into();
        changed["materials"][0]["potential_weakness"] = true.into();
        let other = InitialWorld::resume(&snapshot::encode(PROFILE, &changed).unwrap()).unwrap();
        for m in w.materials() {
            let at = w.geometry().face(m.face).unwrap().witness;
            assert_eq!(w.weakness(m.id, at), other.weakness(m.id, at));
        }
    }
}
