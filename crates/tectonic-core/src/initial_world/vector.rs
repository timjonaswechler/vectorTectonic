//! Seeded geological contours and a piecewise-linear relief field over them.

use std::{
    collections::{BTreeMap, BTreeSet},
    ops::Range,
};

use serde::{Deserialize, Serialize};

use crate::{
    HistoryId, HistoryIdentity, MaterialId,
    geometry::{
        Direction, Edge, EdgeId, EdgeUse, Face, FaceId, PlateMembership, Subdivision, TOLERANCE,
        Vertex, VertexId,
    },
    snapshot::SnapshotError,
};

use super::{
    CoreId, Crust, DATE, FrontSegment, GroundVertex, InitialWorld, InvalidStart, LowerBank, Marker,
    MarkerGroup, MarkerId, P, RADIUS_M, SeedReport, Slab, SlabId, Terrain, UNRESOLVED_OCEAN,
    UpperSide, Zone, ZoneId,
    chart::{cross, distance, dot},
    continent::{Continent, triangulate},
    fronts::{Anomaly, AnomalyId, ThermalReference},
    inherited_material,
    water::{INITIAL_LEVEL_M, WaterMap},
};

const MARGINS: [FaceId; 2] = [FaceId(1001), FaceId(1002)];
const INTERIOR: FaceId = FaceId(1000);
pub(super) const APRON: FaceId = FaceId(1020);
pub(super) const EXTERIOR: FaceId = FaceId(1030);

struct Region {
    face: Face,
    crust: Crust,
    core: Option<CoreId>,
    weakness: bool,
}

pub(super) fn generate(report: SeedReport) -> Result<InitialWorld, InvalidStart> {
    let Continent {
        mut vertices,
        cores,
        rim,
        matrix,
        margins,
        ground,
        apron,
        apron_rim,
    } = Continent::generate(report)?;
    let back = vertices.len();
    vertices.push(GroundVertex {
        ray: [-1., 0., 0.],
        height_m: f64::from(report.deep_floor_m),
    });
    let direction = |index: usize| direction_from_ray(vertices[index].ray);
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

            let witness =
                direction_from_ray(blend(triangles[0].map(|i| vertices[i].ray), [1.0 / 3.0; 3]));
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

    let weak = usize::from(report.seed & (1 << 7) != 0);
    for (i, [a, b, c, d]) in margins.into_iter().enumerate() {
        region(
            MARGINS[i],
            PlateMembership::Known(P),
            Crust::Continental,
            None,
            report.seed & (1 << 6) != 0 && i == weak,
            vec![vec![a, b, c, d]],
            vec![[a, b, c], [a, c, d]],
        );
    }
    region(
        INTERIOR,
        PlateMembership::Known(P),
        Crust::Continental,
        None,
        false,
        matrix,
        ground,
    );
    for (index, (core, ring)) in cores.into_iter().enumerate() {
        let triangles = triangulate(&vertices, &ring, [])?;
        region(
            FaceId(1003 + index as u64),
            PlateMembership::Known(P),
            Crust::Continental,
            Some(core),
            false,
            vec![ring],
            triangles,
        );
    }
    region(
        APRON,
        UNRESOLVED_OCEAN,
        Crust::Oceanic,
        None,
        false,
        vec![apron_rim.clone(), rim.into_iter().rev().collect()],
        apron,
    );

    // The apron rim separates material supports only. The far-side point
    // triangulates the relief and has no geological vertex or seam.
    let exterior = apron_rim
        .iter()
        .copied()
        .zip(apron_rim.iter().copied().cycle().skip(1))
        .map(|(a, b)| [b, a, back])
        .collect();
    region(
        EXTERIOR,
        UNRESOLVED_OCEAN,
        Crust::Oceanic,
        None,
        false,
        vec![apron_rim.iter().rev().copied().collect()],
        exterior,
    );

    regions.sort_by_key(|r| r.face.id);
    // Relief-only samples on the inland slope have no geological identity.
    let boundary_vertices: BTreeSet<_> = edges.keys().flatten().copied().collect();
    let geometry = Subdivision::new(
        DATE,
        RADIUS_M,
        boundary_vertices
            .into_iter()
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

    let mut support = VectorTerrain::new(vertices, supports, back);
    let materials: Vec<_> = regions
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
    support.build_relief(&materials);
    let markers = regions
        .iter()
        .filter(|region| region.crust == Crust::Continental)
        .map(|region| {
            let face = region.face.id;
            let mut adjacent = geometry
                .edge_neighbors(face)
                .unwrap()
                .into_iter()
                .filter(|&id| id != APRON);
            let (across, along) = if face == INTERIOR {
                (Some(FaceId(1003)), Some(FaceId(1004)))
            } else {
                (adjacent.next(), adjacent.next())
            };
            (face, support.marker_group(&region.face, across, along))
        })
        .collect();

    let layout = [
        (
            ZoneId::West,
            SlabId::West,
            6 + usize::from(report.seed & (1 << 8) != 0),
        ),
        (
            ZoneId::East,
            SlabId::East,
            1 + usize::from(report.seed & (1 << 9) != 0),
        ),
    ];
    let zones = layout.map(|(id, slab, i)| {
        let edge = edges[&[apron_rim[i], apron_rim[i + 1]]];
        let [left, right] = geometry
            .incidence(edge)
            .unwrap()
            .map(|side| geometry.face(side.face).unwrap());
        let contact = geometry.edge(edge).unwrap();
        let [a, b] =
            [contact.start, contact.end].map(|id| geometry.vertex(id).unwrap().direction.xyz());
        let normal = cross(a, b);
        let upper_side = if left.id == APRON {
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
            lower_bank: LowerBank::Local { zone: id },
            segments: vec![segment],
            slab: Some(slab),
        }
    });
    let slabs = layout.map(|(zone, id, _)| Slab {
        id,
        lower_bank: LowerBank::Local { zone },
        date: DATE,
    });
    let anomalies = std::array::from_fn(|i| Anomaly {
        id: [AnomalyId::West, AnomalyId::East][i],
        footprint: MARGINS[i],
        date: DATE,
        reference: ThermalReference::CommonInitialReference,
        excess_k: 20.0,
    });
    let water = support.water_map(INITIAL_LEVEL_M);
    Ok(InitialWorld {
        profile: super::PROFILE,
        identity: HistoryIdentity::root(HistoryId(
            super::INHERITED_HISTORY_BASE + u64::from(report.seed),
        )),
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

fn direction_from_ray(ray: [f64; 3]) -> Direction {
    Direction::from_xyz(ray).expect("a finite, nonzero support ray")
}

fn blend(points: [[f64; 3]; 3], weights: [f64; 3]) -> [f64; 3] {
    std::array::from_fn(|axis| points.iter().zip(weights).map(|(p, w)| p[axis] * w).sum())
}

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct ReliefRecords {
    vertices: Vec<GroundVertex>,
    supports: BTreeMap<FaceId, Vec<[usize; 3]>>,
    exterior: usize,
}

impl ReliefRecords {
    pub(super) fn restore(self, surface: &Subdivision) -> Result<VectorTerrain, SnapshotError> {
        let invalid = SnapshotError::InvalidRecord;
        let mut points = Vec::new();
        let mut indices = BTreeMap::new();
        for (index, vertex) in self.vertices.iter().enumerate() {
            if !vertex.height_m.is_finite()
                || !(1e-12..=1e12).contains(&dot(vertex.ray, vertex.ray))
            {
                return Err(invalid("relief sample"));
            }
            let point = direction_from_ray(vertex.ray).xyz();
            if indices.insert(point.map(f64::to_bits), index).is_some() {
                return Err(invalid("duplicate relief direction"));
            }
            points.push(point);
        }
        let index = |point: Direction| indices.get(&point.xyz().map(f64::to_bits)).copied();
        let mut used = BTreeSet::new();
        if self.supports.len() != surface.counts().2 {
            return Err(invalid("relief coverage of geological faces"));
        }
        for (&id, triangles) in &self.supports {
            let face = surface.face(id).ok_or_else(|| invalid("relief face"))?;
            let mut directed = BTreeSet::new();
            for &[a, b, c] in triangles {
                if [a, b, c].into_iter().any(|i| i >= points.len())
                    || dot(points[a], cross(points[b], points[c])) <= TOLERANCE
                    || [(a, b), (b, c), (c, a)]
                        .into_iter()
                        .any(|edge| !directed.insert(edge))
                {
                    return Err(invalid("relief triangle"));
                }
                used.extend([a, b, c]);
            }
            // Interior sides cancel in pairs. The remaining oriented sides
            // must match the independent geological contour, including holes.
            let boundary: BTreeSet<_> = directed
                .iter()
                .copied()
                .filter(|&(a, b)| !directed.contains(&(b, a)))
                .collect();
            let mut contour = BTreeSet::new();
            for usage in face.loops.iter().flatten() {
                let edge = surface.edge(usage.edge).unwrap();
                let start = surface.vertex(edge.start).unwrap().direction;
                let end = surface.vertex(edge.end).unwrap().direction;
                let mut a = index(start).ok_or_else(|| invalid("relief contour vertex"))?;
                for next in edge.via.iter().copied().chain([end]) {
                    let b = index(next).ok_or_else(|| invalid("relief contour vertex"))?;
                    contour.insert(if usage.forward { (a, b) } else { (b, a) });
                    a = b;
                }
            }
            if boundary != contour {
                return Err(invalid("relief contour mismatch"));
            }
        }
        if !used.contains(&self.exterior) || used.len() != points.len() {
            return Err(invalid("relief sample ownership or exterior water source"));
        }
        Ok(VectorTerrain::new(
            self.vertices,
            self.supports,
            self.exterior,
        ))
    }
}

pub(super) struct VectorTerrain {
    vertices: Vec<GroundVertex>,
    triangles: Vec<[usize; 3]>,
    faces: BTreeMap<FaceId, Range<usize>>,
    refined: BTreeMap<FaceId, Vec<[GroundVertex; 3]>>,
    exterior: usize,
}

impl VectorTerrain {
    fn new(
        vertices: Vec<GroundVertex>,
        supports: BTreeMap<FaceId, Vec<[usize; 3]>>,
        exterior: usize,
    ) -> Self {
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
            refined: BTreeMap::new(),
            exterior,
        }
    }

    pub(super) fn records(&self) -> ReliefRecords {
        ReliefRecords {
            vertices: self.vertices.clone(),
            supports: self
                .faces
                .iter()
                .map(|(&face, range)| (face, self.triangles[range.clone()].to_vec()))
                .collect(),
            exterior: self.exterior,
        }
    }

    // Keep source indices stable for water components, marker coordinates and saves.
    pub(super) fn build_relief(&mut self, materials: &[super::Material]) {
        for material in materials.iter().filter(|m| m.crust == Crust::Continental) {
            let face = material.face;
            let source = &self.triangles[self.faces[&face].clone()];
            if let Some(mesh) = super::relief::refine(&self.vertices, source) {
                self.refined.insert(face, mesh);
            }
        }
    }

    pub(super) fn relief(&self, face: FaceId) -> impl Iterator<Item = [GroundVertex; 3]> + '_ {
        let mesh = self.refined.get(&face);
        mesh.into_iter()
            .flatten()
            .copied()
            .chain(
                self.triangles(face)
                    .take(if mesh.is_some() { 0 } else { usize::MAX }),
            )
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
            self.exterior,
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

    pub(super) fn area(&self, face: FaceId) -> f64 {
        self.triangles(face)
            .map(|points| {
                let [a, b, c] = points.map(|p| direction_from_ray(p.ray).xyz());
                2.0 * dot(a, cross(b, c)).atan2(1.0 + dot(a, b) + dot(b, c) + dot(c, a))
                    * RADIUS_M.powi(2)
            })
            .sum()
    }

    pub(super) fn reference_position(&self, face: FaceId, [u, v]: [f64; 2]) -> (Direction, f64) {
        let support = self.triangles(face).next().unwrap();
        let weights = [1.0 - u - v, u, v];
        (
            direction_from_ray(blend(support.map(|p| p.ray), weights)),
            support
                .into_iter()
                .zip(weights)
                .map(|(p, w)| p.height_m * w)
                .sum(),
        )
    }

    fn marker_group(
        &self,
        face: &Face,
        across: Option<FaceId>,
        along: Option<FaceId>,
    ) -> MarkerGroup {
        let markers = [[0.25, 0.25], [0.50, 0.25], [0.25, 0.50]].map(|offsets| {
            let (direction, ground_m) = self.reference_position(face.id, offsets);
            Marker {
                id: MarkerId {
                    portion: face.material,
                    ordinal: 0,
                },
                carrier: P,
                offsets,
                direction,
                ground_m,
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
