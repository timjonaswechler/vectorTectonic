//! Smooth random Fourier noise in planet-fixed 3D space, restricted to the sphere.
//! A wave number of π makes each mode's spherical mean zero for every phase.
//! The average stays in [-1, 1] with angular slope bounded by π. Neither the
//! wavelength nor amplitude represents a calibrated physical quantity.
use super::{DATE, Date, Direction, ThermalReference, chart::dot};
use serde::{Deserialize, Serialize};
use std::f64::consts::{PI, TAU};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Wave {
    axis: Direction,
    phase: f64,
}

/// Version 1 uses the snapshot's planet-fixed frame and a dimensionless scale.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ThermalField {
    version: u8,
    date: Date,
    reference: ThermalReference,
    wave_number: f64,
    waves: [Wave; 12],
}

impl ThermalField {
    pub(super) fn generate(seed: u16) -> Self {
        // SplitMix64 with a dedicated stream, sampled uniformly in z and azimuth.
        let mut state = 0x4845_4154_5f56_3100 ^ u64::from(seed);
        let mut unit = || {
            state = state.wrapping_add(0x9e3779b97f4a7c15);
            let mut x = state;
            x = (x ^ (x >> 30)).wrapping_mul(0xbf58476d1ce4e5b9);
            x = (x ^ (x >> 27)).wrapping_mul(0x94d049bb133111eb);
            ((x ^ (x >> 31)) >> 11) as f64 / (1_u64 << 53) as f64
        };
        Self {
            version: 1,
            date: DATE,
            reference: ThermalReference::CommonInitialReference,
            wave_number: PI,
            waves: std::array::from_fn(|_| {
                let z = 2. * unit() - 1.;
                let r = (1. - z * z).sqrt();
                let (s, c) = (TAU * unit()).sin_cos();
                Wave {
                    axis: Direction::from_xyz([r * c, r * s, z]).unwrap(),
                    phase: TAU * unit(),
                }
            }),
        }
    }

    pub(super) fn valid(&self) -> bool {
        self.version == 1
            && self.date == DATE
            && self.wave_number == PI
            && self.waves.iter().all(|w| (0.0..TAU).contains(&w.phase))
    }

    #[cfg(test)]
    pub(super) fn cancel_modes(&mut self) {
        for pair in self.waves.chunks_exact_mut(2) {
            pair[0].phase = 0.;
            pair[1] = Wave {
                axis: Direction::from_xyz(pair[0].axis.xyz().map(|x| -x)).unwrap(),
                phase: 0.,
            };
        }
    }

    pub fn date(&self) -> Date {
        self.date
    }
    pub fn reference(&self) -> ThermalReference {
        self.reference
    }

    /// Signed dimensionless deviation from the common reference at the field date.
    pub fn sample(&self, at: Direction) -> f64 {
        self.waves
            .iter()
            .map(|w| (self.wave_number * dot(w.axis.xyz(), at.xyz()) + w.phase).sin())
            .sum::<f64>()
            / self.waves.len() as f64
    }
}

use super::{Crust, InvalidStart};
impl super::InitialWorld {
    pub(super) fn validate_heat(&self) -> Result<(), InvalidStart> {
        if matches!(self.profile, super::PROFILE | super::THERMAL_PROFILE) {
            return if self.anomalies.is_empty()
                && self
                    .thermal
                    .as_ref()
                    .is_some_and(super::ThermalField::valid)
            {
                Ok(())
            } else {
                Err(InvalidStart::InvalidAnomalies)
            };
        }
        let [west, east] = self.anomalies.as_slice() else {
            return Err(InvalidStart::InvalidAnomalies);
        };
        if self.thermal.is_some() {
            return Err(InvalidStart::InvalidAnomalies);
        }
        if west.id == east.id
            || west.footprint == east.footprint
            || self.anomalies.iter().any(|anomaly| {
                anomaly.date != DATE
                    || !self
                        .material(anomaly.footprint)
                        .is_some_and(|material| material.crust == Crust::Continental)
                    || !anomaly.excess_k.is_finite()
                    || anomaly.excess_k <= 0.0
            })
        {
            return Err(InvalidStart::InvalidAnomalies);
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::{
        FaceId,
        calculation::{CutPoint, ErrorInterval},
    };
    use crate::initial_world::{CalculatedWorld, InitialWorld, PROFILE};
    use crate::snapshot;
    use serde_json::json;

    #[test]
    fn replay_rejects_mixed_missing_and_incompatible_thermal_records() {
        let bytes = InitialWorld::create(0).unwrap().snapshot().unwrap();
        let data: serde_json::Value = snapshot::decode(PROFILE, &bytes).unwrap();
        for (path, bad) in [
            ("/thermal", json!(null)),
            ("/thermal/version", json!(2)),
            ("/thermal/date/revision", json!(1)),
            ("/thermal/reference", json!("Unknown")),
            ("/thermal/wave_number", json!(0)),
            ("/thermal/waves/0/phase", json!(7)),
            ("/thermal/waves/0/axis", json!([0, 0, 0])),
            (
                "/anomalies",
                json!(InitialWorld::cube_fixture(0).unwrap().anomalies()),
            ),
        ] {
            let mut r = data.clone();
            *r.pointer_mut(path).unwrap() = bad;
            assert!(
                InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).is_err(),
                "{path}"
            );
        }
        let mut r = data;
        r.as_object_mut().unwrap().remove("thermal").unwrap();
        assert!(InitialWorld::resume(&snapshot::encode(PROFILE, &r).unwrap()).is_err());
    }

    #[test]
    fn field_and_inventory_vary_independently() {
        let mut w = InitialWorld::create(64).unwrap();
        let field = w.thermal.clone().unwrap();
        let points: Vec<_> = (0..360).map(|i| equator(f64::from(i))).collect();
        let check = |w: &InitialWorld| {
            for &at in &points {
                assert_eq!(
                    w.locate(DATE, at, 0.).unwrap().relative_heat,
                    Some(field.sample(at))
                );
            }
        };
        check(&w);
        let i = w
            .materials
            .iter()
            .position(|m| m.potential_weakness)
            .unwrap();
        w.materials[i].potential_weakness = false;
        check(&w);
        w.materials[i].potential_weakness = true;
        let n = w.zones.len();
        w.zones.truncate(1);
        w.slabs.truncate(1);
        assert_ne!(w.zones.len(), n);
        w.validate_fronts().unwrap();
        check(&w);
        let baseline = InitialWorld::resume(&w.snapshot().unwrap()).unwrap();
        w.thermal = Some(ThermalField::generate(42));
        let changed = InitialWorld::resume(&w.snapshot().unwrap()).unwrap();
        assert_ne!(changed.thermal, baseline.thermal);
        assert_eq!(changed.zones, baseline.zones);
        assert_eq!(changed.slabs, baseline.slabs);
        assert_eq!(changed.materials, baseline.materials);

        // Opposite modes at phase zero cancel identically.
        let zero = w.thermal.as_mut().unwrap();
        zero.cancel_modes();
        let copy = InitialWorld::resume(&w.snapshot().unwrap()).unwrap();
        for at in points {
            assert!(
                copy.locate(DATE, at, 0.)
                    .unwrap()
                    .relative_heat
                    .unwrap()
                    .abs()
                    < 1e-12
            );
        }
    }

    fn equator(lon: f64) -> Direction {
        let (s, c) = lon.to_radians().sin_cos();
        Direction::from_xyz([c, s, 0.]).unwrap()
    }

    // Independent synthetic kelvin comparison from INITIAL_HEAT.md. The index
    // names a cap, never a face. No overlap policy is assumed.
    fn caps(centers: &[Direction], at: Direction) -> Result<(Option<usize>, f64), &'static str> {
        let mut result = (None, 0.);
        for (id, &center) in centers.iter().enumerate() {
            let d = at.angle(center) / 6_f64.to_radians();
            if d < 1. {
                if result.0.is_some() {
                    return Err("unresolved overlap");
                }
                result = (Some(id), 20. * (1. - d * d).powi(2));
            }
        }
        Ok(result)
    }

    #[test]
    fn crossing_displaced_and_overlapping_caps() {
        let pqr = [-2., -16., 1.].map(equator);
        let mut w = InitialWorld::create(0).unwrap();
        let face = FaceId(1001);
        let i = w.materials.iter().position(|m| m.face == face).unwrap();
        let original = w.materials.clone();
        let first = w.zones[0].segments[0];
        let contact = first.direction(w.geometry(), 0.5).unwrap();
        let front = w.locate(DATE, contact, 0.).unwrap();
        assert_eq!(front.fronts.len(), 1);
        assert_eq!(caps(&[contact], contact), Ok((Some(0), 20.)));
        for weak in [true, false] {
            w.materials[i].potential_weakness = weak;
            let restored = InitialWorld::resume(&w.snapshot().unwrap()).unwrap();
            assert_eq!(restored.materials, w.materials);
            assert_eq!(restored.zones, w.zones);
            assert_eq!(restored.slabs, w.slabs);
            assert_eq!(restored.locate(DATE, contact, 0.).unwrap(), front);
            for (longitudes, expected) in [
                (vec![], [0., 0., 0.]),
                (vec![-2.], [20., 0., 11.25]),
                (vec![-16.], [0., 20., 0.]),
                (vec![-2., -16.], [20., 20., 11.25]),
            ] {
                let centers: Vec<_> = longitudes.into_iter().map(equator).collect();
                let saved = serde_json::to_vec(&centers).unwrap();
                let replay: Vec<Direction> = serde_json::from_slice(&saved).unwrap();
                for (at, k) in pqr.into_iter().zip(expected).rev() {
                    let actual = caps(&centers, at).unwrap();
                    assert_eq!(caps(&replay, at), Ok(actual));
                    assert!((actual.1 - k).abs() <= 1e-10);
                    assert_eq!(actual.0.is_some(), k > 0.);
                }
            }
        }
        assert_eq!(w.materials, original);
        let crossing = [pqr[0]];
        let (id, k) = caps(&crossing, equator(0.)).unwrap();
        assert_eq!(id, Some(0));
        assert!((k - 1280. / 81.).abs() < 1e-10);
        assert!(caps(&crossing, equator(4.)).unwrap().1.abs() < 1e-10);
        assert!((caps(&[equator(178.)], equator(-179.)).unwrap().1 - 11.25).abs() < 1e-10);
        for overlapping in [[pqr[0], pqr[2]], [pqr[2], pqr[0]]] {
            assert_eq!(caps(&overlapping, pqr[0]), Err("unresolved overlap"));
        }

        // Cut the actual margin through a cap center and compare both incident
        // material sectors at the cut endpoint before and after coarsening.
        let edges = &w.geometry().face(face).unwrap().loops[0];
        let cut = [0, 2].map(|i| CutPoint {
            edge: edges[i].edge,
            fraction: 0.5,
        });
        let [a, b] = cut.map(|p| w.geometry().minor_arc_point(p.edge, p.fraction).unwrap());
        let mid = Direction::from_xyz(std::array::from_fn(|i| a.xyz()[i] + b.xyz()[i])).unwrap();
        let mut calc = CalculatedWorld::new(&w).unwrap();
        let check = |calc: &CalculatedWorld<'_>| {
            for at in [mid, a] {
                let r = calc.locate(DATE, at, 0.).unwrap().reading;
                assert_eq!(r, w.locate(DATE, at, 0.).unwrap());
                assert_eq!(r.sectors.len(), if at == a { 2 } else { 1 });
                assert_eq!(caps(&[at], r.direction), Ok((Some(0), 20.)));
            }
        };
        check(&calc);
        calc.split(face, cut).unwrap();
        assert_eq!(calc.locate(DATE, mid, 0.).unwrap().cells.len(), 2);
        check(&calc);
        calc.coarsen(
            face,
            ErrorInterval {
                lower: 0.,
                upper: 0.,
            },
            0.,
        )
        .unwrap();
        check(&calc);
    }
    fn strip() -> crate::geometry::Subdivision {
        use crate::{
            MaterialId,
            geometry::{
                Edge, EdgeId, EdgeUse, Face, PlateMembership, Subdivision, Vertex, VertexId,
            },
            initial_world::{P, RADIUS_M, UNRESOLVED_OCEAN},
        };
        let vertices = [
            (-24., -10.),
            (0., -10.),
            (24., -10.),
            (24., 10.),
            (0., 10.),
            (-24., 10.),
        ]
        .into_iter()
        .enumerate()
        .map(|(i, (lon, lat))| {
            let [x, y, _] = equator(lon).xyz();
            Vertex {
                id: VertexId(i as u64),
                direction: Direction::from_xyz([x, y, f64::to_radians(lat).tan()]).unwrap(),
            }
        })
        .collect();
        let edges = (0..=6)
            .map(|i| {
                let (a, b) = if i == 6 { (1, 4) } else { (i, (i + 1) % 6) };
                Edge {
                    id: EdgeId(i),
                    start: VertexId(a),
                    end: VertexId(b),
                    via: vec![],
                }
            })
            .collect();
        let face = |id, lon, ring: Vec<(u64, bool)>| Face {
            id: FaceId(id),
            material: MaterialId(id),
            witness: equator(lon),
            carrier: if id == 3 {
                UNRESOLVED_OCEAN
            } else {
                PlateMembership::Known(P)
            },
            loops: vec![
                ring.into_iter()
                    .map(|(i, forward)| EdgeUse {
                        edge: EdgeId(i),
                        forward,
                    })
                    .collect(),
            ],
        };
        Subdivision::new(
            DATE,
            RADIUS_M,
            vertices,
            edges,
            vec![
                face(1, -12., vec![(0, true), (6, true), (4, true), (5, true)]),
                face(2, 12., vec![(1, true), (2, true), (3, true), (6, false)]),
                face(3, 180., (0..6).rev().map(|i| (i, false)).collect()),
            ],
        )
        .unwrap()
    }

    #[test]
    fn equatorial_cut_preserves_cap_readings_on_a_and_b() {
        use crate::geometry::{
            EdgeId, Location, SurfaceRecords,
            calculation::{CalculationMesh, Limits},
        };
        let g = strip();
        let bytes = serde_json::to_vec(&g.records()).unwrap();
        let restored = serde_json::from_slice::<SurfaceRecords>(&bytes)
            .unwrap()
            .restore()
            .unwrap();
        for geometry in [&g, &restored] {
            let mut mesh = CalculationMesh::new(
                geometry,
                Limits {
                    area_m2: super::super::AREA_BOUND_M2,
                    stock_kg: 0.0005,
                    share: 0.00000625,
                },
                vec![],
                vec![],
            )
            .unwrap();
            let check = |m: &CalculationMesh<'_>| {
                for (lon, face) in [(1., 2), (-16., 1), (-2., 1)] {
                    let at = equator(lon);
                    let loc = m.locate(at, 0.).unwrap();
                    assert_eq!(loc.geology, Location::Face(FaceId(face)));
                    for cell in loc.cells {
                        assert_eq!(
                            m.cell(cell).unwrap().material,
                            geometry.face(FaceId(face)).unwrap().material
                        );
                    }
                    let k = caps(&[equator(-2.)], at).unwrap().1;
                    assert!(
                        (k - if face == 2 {
                            11.25
                        } else if lon == -2. {
                            20.
                        } else {
                            0.
                        })
                        .abs()
                            < 1e-10
                    );
                }
                let seam = equator(0.);
                assert_eq!(
                    m.locate(seam, 0.).unwrap().geology,
                    Location::Edge(EdgeId(6))
                );
                for side in geometry.incidence(EdgeId(6)).unwrap() {
                    assert!(matches!(side.face, FaceId(1) | FaceId(2)));
                    let (id, k) = caps(&[equator(-2.)], seam).unwrap();
                    assert_eq!(id, Some(0));
                    assert!((k - 1280. / 81.).abs() < 1e-10);
                }
            };
            check(&mesh);
            mesh.split(
                FaceId(1),
                [5, 6].map(|i| CutPoint {
                    edge: EdgeId(i),
                    fraction: 0.5,
                }),
            )
            .unwrap();
            assert_eq!(mesh.locate(equator(-2.), 0.).unwrap().cells.len(), 2);
            check(&mesh);
            mesh.coarsen(
                FaceId(1),
                ErrorInterval {
                    lower: 0.,
                    upper: 0.,
                },
                0.,
                &[],
            )
            .unwrap();
            check(&mesh);
        }
    }
}
