//! Seeded geological contours and a piecewise-linear relief field over them.

use std::{collections::BTreeMap, f64::consts::TAU, ops::Range};

use crate::{
    MaterialId,
    geometry::{
        Direction, Edge, EdgeId, EdgeUse, Face, FaceId, Subdivision, TOLERANCE, Vertex, VertexId,
    },
};

use super::{
    CoreId, Crust, DATE, E, FrontSegment, GroundVertex, InitialWorld, InvalidStart, Marker,
    MarkerGroup, MarkerId, P, RADIUS_M, SeedReport, Slab, SlabId, Terrain, UpperSide, W, Zone,
    ZoneId,
    chart::{cross, distance, dot},
    fronts::{Anomaly, AnomalyId, ThermalReference},
    inherited_material,
    water::{INITIAL_LEVEL_M, WaterMap},
};

const SECTORS: usize = 12;
const CENTER: usize = 0;
const INNER: usize = 1;
const CRUST_RIM: usize = INNER + SECTORS;
const PLATE_RIM: usize = CRUST_RIM + SECTORS;
const BACK: usize = PLATE_RIM + SECTORS;

const INTERIOR: FaceId = FaceId(1000);
const APRON: FaceId = FaceId(1020);
const WEST_OCEAN: FaceId = FaceId(1030);
const EAST_OCEAN: FaceId = FaceId(1040);

fn coastal_portion(sector: usize) -> FaceId {
    FaceId(1001 + sector as u64)
}

struct Region {
    face: Face,
    crust: Crust,
    core: Option<CoreId>,
    weakness: bool,
}

pub(super) fn generate(report: SeedReport) -> Result<InitialWorld, InvalidStart> {
    let rays = contour_rays(report);
    let direction = |index: usize| direction_from_ray(rays[index]);
    let mut edges = BTreeMap::new();
    let mut supports = BTreeMap::new();
    let mut regions = Vec::new();
    let mut region =
        |id, carrier, crust, core, weakness, rims: Vec<Vec<usize>>, triangles: Vec<[usize; 3]>| {
            let loops = rims
                .iter()
                .map(|rim| {
                    rim.iter()
                        .copied()
                        .zip(rim.iter().copied().cycle().skip(1))
                        .map(|(a, b)| {
                            let key = [a.min(b), a.max(b)];
                            let next_id = EdgeId(edges.len() as u64);
                            let edge = edges.entry(key).or_insert(next_id);
                            EdgeUse {
                                edge: *edge,
                                forward: a < b,
                            }
                        })
                        .collect()
                })
                .collect();

            let witness = direction_from_ray(blend(triangles[0].map(|i| rays[i]), [1.0 / 3.0; 3]));
            regions.push(Region {
                face: Face {
                    id,
                    material: MaterialId(20_000 + regions.len() as u64),
                    carrier,
                    witness,
                    loops,
                },
                crust,
                core,
                weakness,
            });
            supports.insert(id, triangles);
        };

    let next = |sector: usize| (sector + 1) % SECTORS;
    let ring = |base: usize| (base..base + SECTORS).collect::<Vec<_>>();
    let wedge = |inner: usize, outer: usize, i: usize| {
        [inner + i, outer + i, outer + next(i), inner + next(i)]
    };
    let triangles = |[a, b, c, d]: [usize; 4]| [[a, b, c], [a, c, d]];

    region(
        INTERIOR,
        P,
        Crust::Continental,
        None,
        false,
        vec![ring(INNER)],
        (0..SECTORS)
            .map(|i| [CENTER, INNER + i, INNER + next(i)])
            .collect(),
    );
    for i in 0..SECTORS {
        let core = match i {
            5 | 6 => Some(CoreId::West),
            4 if report.core_extension[0] => Some(CoreId::West),
            0 | 11 => Some(CoreId::East),
            10 if report.core_extension[1] => Some(CoreId::East),
            _ => None,
        };
        let weak_sector = 7 + usize::from(report.seed & (1 << 7) != 0);
        let rim = wedge(INNER, CRUST_RIM, i);
        region(
            coastal_portion(i),
            P,
            Crust::Continental,
            core,
            report.seed & (1 << 6) != 0 && i == weak_sector,
            vec![rim.to_vec()],
            triangles(rim).to_vec(),
        );
    }
    let mut hole = ring(CRUST_RIM);
    hole.reverse();
    region(
        APRON,
        P,
        Crust::Oceanic,
        None,
        false,
        vec![ring(PLATE_RIM), hole],
        (0..SECTORS)
            .flat_map(|i| triangles(wedge(CRUST_RIM, PLATE_RIM, i)))
            .collect(),
    );

    // The two exterior carriers meet along arcs through the far-side point, with
    // both front-bearing contacts on the rim of the main carrier.
    for (id, carrier, start) in [(WEST_OCEAN, W, 3), (EAST_OCEAN, E, 9)] {
        let half: Vec<_> = (start..=start + SECTORS / 2)
            .map(|i| PLATE_RIM + i % SECTORS)
            .collect();
        let rim = half.iter().rev().copied().chain([BACK]).collect();
        region(
            id,
            carrier,
            Crust::Oceanic,
            None,
            false,
            vec![rim],
            half.windows(2)
                .map(|pair| [pair[1], pair[0], BACK])
                .collect(),
        );
    }

    let geometry = Subdivision::new(
        DATE,
        RADIUS_M,
        (INNER..=BACK)
            .map(|i| Vertex {
                id: VertexId(i as u64),
                direction: direction(i),
            })
            .collect(),
        edges
            .iter()
            .map(|(&[a, b], &id)| Edge {
                id,
                start: VertexId(a as u64),
                end: VertexId(b as u64),
                via: Vec::new(),
            })
            .collect(),
        regions.iter().map(|region| region.face.clone()).collect(),
    )
    .map_err(InvalidStart::Geometry)?;

    let support = VectorTerrain::new(relief_vertices(report, rays), supports);
    let materials = regions
        .iter()
        .map(|region| {
            let mut material = inherited_material(&region.face, None);
            material.crust = region.crust;
            material.core = region.core;
            material.potential_weakness = region.weakness;
            material.area_m2 = support.area(region.face.id);
            material
        })
        .collect();
    let markers = regions
        .iter()
        .filter(|region| region.crust == Crust::Continental)
        .map(|region| {
            let face = region.face.id;
            let (across, along) = if face == INTERIOR {
                (Some(coastal_portion(6)), Some(coastal_portion(0)))
            } else {
                let sector = (face.0 - coastal_portion(0).0) as usize;
                (Some(INTERIOR), Some(coastal_portion(next(sector))))
            };
            (face, support.marker_group(&region.face, across, along))
        })
        .collect();

    let layout = [
        (
            ZoneId::West,
            SlabId::West,
            W,
            6 + usize::from(report.seed & (1 << 8) != 0),
        ),
        (
            ZoneId::East,
            SlabId::East,
            E,
            1 + usize::from(report.seed & (1 << 9) != 0),
        ),
    ];
    let zones = layout.map(|(id, slab, lower_plate, i)| {
        let edge = edges[&[PLATE_RIM + i, PLATE_RIM + i + 1]];
        let [left, right] = geometry
            .incidence(edge)
            .unwrap()
            .map(|side| geometry.face(side.face).unwrap());
        let contact = geometry.edge(edge).unwrap();
        let [a, b] =
            [contact.start, contact.end].map(|id| geometry.vertex(id).unwrap().direction.xyz());
        let normal = cross(a, b);
        let upper_side = if left.carrier == P {
            UpperSide::Left
        } else {
            UpperSide::Right
        };
        let toward_upper = if upper_side == UpperSide::Left {
            normal
        } else {
            normal.map(|v| -v)
        };
        let segment = FrontSegment {
            traversal: EdgeUse {
                edge,
                forward: true,
            },
            interval: [0.21, 0.73],
            left: left.material,
            right: right.material,
            upper_side,
            lower_to_upper: direction_from_ray(toward_upper),
        };
        Zone {
            id,
            date: DATE,
            upper_plate: P,
            lower_plate,
            segments: vec![segment],
            slab: Some(slab),
        }
    });
    let slabs = layout.map(|(_, id, lower_plate, _)| Slab {
        id,
        lower_plate,
        date: DATE,
    });
    let anomalies = [
        (AnomalyId::West, 5 + ((report.seed >> 10) & 3)),
        (AnomalyId::East, (report.seed >> 12) & 3),
    ]
    .map(|(id, sector)| Anomaly {
        id,
        footprint: coastal_portion(usize::from(sector)),
        date: DATE,
        reference: ThermalReference::CommonInitialReference,
        excess_k: 20.0,
    });
    let water = support.water_map(INITIAL_LEVEL_M);
    Ok(InitialWorld {
        report,
        geometry,
        materials,
        markers,
        zones,
        slabs,
        anomalies,
        water,
        terrain: Terrain::Vector(support),
        observation_face: INTERIOR,
    })
}

fn contour_rays(report: SeedReport) -> Vec<[f64; 3]> {
    let mut state = u32::from(report.seed);
    let mut draw = || {
        // Fixed-width recurrence; high bits provide a repeatable sample in [0,1).
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        f64::from(state >> 8) / 16_777_216.0
    };
    let mut rays = vec![[1.0, 0.0, 0.0]];
    let axes: Vec<_> = (0..SECTORS)
        .map(|i| TAU * i as f64 / SECTORS as f64 + (draw() - 0.5) * 0.27)
        .collect();
    for (minimum, variation) in [(0.28, 0.15), (0.59, 0.49), (1.85, 0.52)] {
        for &angle in &axes {
            let radius = minimum + variation * draw();
            let (z, y) = angle.sin_cos();
            rays.push([1.0, radius * y, radius * z]);
        }
    }
    rays.push([-1.0, 0.0, 0.0]);
    rays
}

fn relief_vertices(report: SeedReport, rays: Vec<[f64; 3]>) -> Vec<GroundVertex> {
    rays.into_iter()
        .enumerate()
        .map(|(i, ray)| {
            let height_m = if i < CRUST_RIM {
                f64::from(report.highland_m)
            } else if i < PLATE_RIM {
                -120.0
            } else {
                f64::from(report.deep_floor_m)
            };
            GroundVertex { ray, height_m }
        })
        .collect()
}

fn direction_from_ray(ray: [f64; 3]) -> Direction {
    Direction::from_xyz(ray).expect("a finite, nonzero support ray")
}

fn blend(points: [[f64; 3]; 3], weights: [f64; 3]) -> [f64; 3] {
    std::array::from_fn(|axis| points.iter().zip(weights).map(|(p, w)| p[axis] * w).sum())
}

pub(super) struct VectorTerrain {
    vertices: Vec<GroundVertex>,
    triangles: Vec<[usize; 3]>,
    faces: BTreeMap<FaceId, Range<usize>>,
}

impl VectorTerrain {
    fn new(vertices: Vec<GroundVertex>, supports: BTreeMap<FaceId, Vec<[usize; 3]>>) -> Self {
        let mut triangles = Vec::new();
        let faces = supports
            .into_iter()
            .map(|(face, support)| {
                let first = triangles.len();
                triangles.extend(support);
                (face, first..triangles.len())
            })
            .collect();
        Self {
            vertices,
            triangles,
            faces,
        }
    }

    pub(super) fn triangles(&self, face: FaceId) -> impl Iterator<Item = [GroundVertex; 3]> + '_ {
        self.faces[&face].clone().map(|i| self.triangle(i))
    }

    fn triangle(&self, index: usize) -> [GroundVertex; 3] {
        self.triangles[index].map(|vertex| self.vertices[vertex])
    }

    pub(super) fn water_map(&self, level: f64) -> WaterMap {
        WaterMap::from_triangles(
            &self.triangles,
            |vertex| self.vertices[vertex].height_m,
            BACK,
            level,
        )
    }

    pub(super) fn has_dry_ground(&self, face: FaceId, water: &WaterMap) -> bool {
        self.faces[&face].clone().any(|i| water.is_dry(i))
    }

    pub(super) fn incident_triangles(
        &self,
        face: FaceId,
        direction: Direction,
    ) -> impl Iterator<Item = (usize, f64)> + '_ {
        let ray = direction.xyz();
        self.faces[&face].clone().filter_map(move |index| {
            let points = self.triangle(index);
            let [a, b, c] = points.map(|p| p.ray);
            let normals = [cross(b, c), cross(c, a), cross(a, b)];
            let parts = normals.map(|normal| dot(ray, normal));
            // An exact geological read can include both sides within the angular
            // comparison band. Test each support edge in angular units too, so a
            // narrow triangle still supplies ground on its incident side.
            let sum: f64 = parts.into_iter().sum();
            if sum <= 0.0
                || parts
                    .into_iter()
                    .zip(normals)
                    .any(|(part, normal)| part < -2.0 * TOLERANCE * dot(normal, normal).sqrt())
            {
                return None;
            }
            let weights = parts.map(|part| part.max(0.0));
            let total: f64 = weights.into_iter().sum();
            let height = weights
                .into_iter()
                .zip(points)
                .map(|(w, p)| w / total * p.height_m)
                .sum();
            Some((index, height))
        })
    }

    fn area(&self, face: FaceId) -> f64 {
        self.triangles(face)
            .map(|points| {
                let [a, b, c] = points.map(|p| direction_from_ray(p.ray).xyz());
                2.0 * dot(a, cross(b, c)).atan2(1.0 + dot(a, b) + dot(b, c) + dot(c, a))
                    * RADIUS_M.powi(2)
            })
            .sum()
    }

    fn marker_group(
        &self,
        face: &Face,
        across: Option<FaceId>,
        along: Option<FaceId>,
    ) -> MarkerGroup {
        let support = self.triangles(face.id).next().unwrap();
        let markers = [[0.25, 0.25], [0.50, 0.25], [0.25, 0.50]].map(|offsets| {
            let [u, v] = offsets;
            let weights = [1.0 - u - v, u, v];
            Marker {
                id: MarkerId {
                    portion: face.material,
                    ordinal: 0,
                },
                carrier: face.carrier,
                offsets,
                direction: direction_from_ray(blend(support.map(|p| p.ray), weights)),
                ground_m: support
                    .into_iter()
                    .zip(weights)
                    .map(|(p, w)| p.height_m * w)
                    .sum(),
            }
        });
        let markers = std::array::from_fn(|i| Marker {
            id: MarkerId {
                ordinal: i as u8,
                ..markers[i].id
            },
            ..markers[i]
        });
        MarkerGroup {
            face: face.id,
            distances_m: std::array::from_fn(|i| {
                distance(markers[i].direction, markers[(i + 1) % 3].direction)
            }),
            markers,
            across,
            along,
        }
    }
}
