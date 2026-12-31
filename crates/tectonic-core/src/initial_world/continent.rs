//! Geological outlines in a gnomonic chart. Straight chart segments become
//! minor great-circle arcs. Only the resulting polygons prescribe material.
use std::f64::consts::TAU;

use spade::{ConstrainedDelaunayTriangulation, Point2, Triangulation};

use super::{CoreId, GroundVertex, InvalidStart, SeedReport};

pub(super) type Ring = Vec<usize>;
pub(super) type Triangles = Vec<[usize; 3]>;

pub(super) struct Continent {
    pub vertices: Vec<GroundVertex>,
    pub cores: Vec<(CoreId, Ring)>,
    pub rim: Ring,
    pub matrix: Vec<Ring>,
    pub margins: [[usize; 4]; 2],
    pub ground: Triangles,
    pub apron: Triangles,
    pub apron_rim: Ring,
}

pub(super) struct Draw(pub(super) u32);
impl Draw {
    pub(super) fn unit(&mut self) -> f64 {
        self.0 = self.0.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        f64::from(self.0 >> 8) / 16_777_216.0
    }

    pub(super) fn between(&mut self, a: f64, b: f64) -> f64 {
        a + (b - a) * self.unit()
    }
}

// Bounds are dimensionless generation parameters, not measured geology.
#[derive(Clone)]
struct Nucleus {
    id: CoreId,
    x: f64,
    y: f64,
    radius: f64,
}

fn nuclei(draw: &mut Draw) -> Vec<Nucleus> {
    let mut sites = [CoreId::West, CoreId::East]
        .map(|id| {
            let sign = if id == CoreId::West { -1.0 } else { 1.0 };
            Nucleus {
                id,
                x: sign * draw.between(0.27, 0.48),
                y: draw.between(-0.2, 0.2),
                radius: draw.between(0.14, 0.22),
            }
        })
        .to_vec();
    let target = 2 + (4.0 * draw.unit()) as usize;
    // Keep an open corridor between the monitored cores. A rejected site
    // consumes a draw, never a new world seed.
    for _ in 0..48 {
        if sites.len() == target {
            break;
        }
        let x = draw.between(-0.59, 0.59);
        let y = draw.between(-0.58, 0.58);
        let radius = draw.between(0.10, 0.19);
        if y.abs() > radius + 0.08
            && sites
                .iter()
                .all(|other| (x - other.x).hypot(y - other.y) > radius + other.radius + 0.07)
        {
            sites.push(Nucleus {
                id: CoreId::Additional((sites.len() - 1) as u8),
                x,
                y,
                radius,
            });
        }
    }
    sites
}

impl Continent {
    pub fn generate(report: SeedReport) -> Result<Self, InvalidStart> {
        let mut draw = Draw(u32::from(report.seed) ^ 0x7d13_4c69);
        let sites = nuclei(&mut draw);
        let turn = draw.between(-1.2, 1.2);
        let (s, c) = turn.sin_cos();
        let high = f64::from(report.highland_m);
        let mut vertices = Vec::new();
        let mut push = |x: f64, y: f64, height_m| {
            let index = vertices.len();
            vertices.push(GroundVertex {
                ray: [1., c * x - s * y, s * x + c * y],
                height_m,
            });
            index
        };
        let mut cores = Vec::new();
        for site in &sites {
            let count = 8 + (6.0 * draw.unit()) as usize;
            let angle = draw.unit() * TAU;
            let (sin, cos) = angle.sin_cos();
            let aspect = draw.between(0.52, 0.93);
            let mut ring = Vec::new();
            for i in 0..count {
                let t = (i as f64 + draw.between(-0.19, 0.19)) * TAU / count as f64;
                let r = site.radius * draw.between(0.72, 1.0);
                let (x, y) = (r * t.cos(), aspect * r * t.sin());
                ring.push(push(
                    site.x + cos * x - sin * y,
                    site.y + sin * x + cos * y,
                    high,
                ));
            }
            cores.push((site.id, ring));
        }

        // Join padded core extents across the intervening crust. Sampling
        // each side separately admits bays hidden behind a headland. A
        // support line never divides the crust into material strips.
        let left = sites.iter().map(|n| n.x - n.radius).fold(0., f64::min) - 0.21;
        let right = sites.iter().map(|n| n.x + n.radius).fold(0., f64::max) + 0.21;
        let stations = 17 + (draw.unit() * 9.) as usize;
        let mut top = Vec::new();
        let mut bottom = Vec::new();
        let mut inner_top = Vec::new();
        let mut inner_bottom = Vec::new();
        for i in 0..=stations {
            let end = i == 0 || i == stations;
            let u = (i as f64 + if end { 0. } else { draw.between(-0.18, 0.18) }) / stations as f64;
            let x = left + u * (right - left);
            let inset = if i == 0 {
                0.025
            } else if i == stations {
                -0.025
            } else {
                0.
            };
            for (sign, outer, inner) in [
                (1., &mut top, &mut inner_top),
                (-1., &mut bottom, &mut inner_bottom),
            ] {
                let base = 0.10 + 0.14 * (4. * u * (1. - u)).sqrt();
                let extent = sites
                    .iter()
                    .map(|site| {
                        let r = site.radius + 0.19;
                        let h = r * r - (site.x - x).powi(2);
                        if h > 0. { sign * site.y + h.sqrt() } else { 0. }
                    })
                    .fold(base, f64::max);
                let y = extent + draw.between(0.0, 0.084);
                outer.push(push(x, sign * y, -120.));
                inner.push(push(
                    x + inset,
                    sign * (y - draw.between(0.035, 0.07)),
                    high,
                ));
            }
        }
        let rim: Ring = bottom.iter().chain(top.iter().rev()).copied().collect();
        let inner: Ring = inner_bottom
            .iter()
            .chain(inner_top.iter().rev())
            .copied()
            .collect();
        let n = stations;
        let margins = [
            [inner_top[0], top[0], bottom[0], inner_bottom[0]],
            [inner_bottom[n], bottom[n], top[n], inner_top[n]],
        ];
        let outer = [
            vec![inner_top[0], inner_bottom[0]],
            bottom,
            vec![inner_bottom[n], inner_top[n]],
            top.into_iter().rev().collect(),
        ]
        .concat();
        let mut matrix = vec![outer];
        for (_, core) in &cores {
            matrix.push(core.iter().rev().copied().collect());
        }
        let apron_rim: Ring = (0..12)
            .map(|i| {
                let a = TAU * i as f64 / 12. + draw.between(-0.11, 0.11) - turn;
                let r = draw.between(1.85, 2.37);
                push(r * a.cos(), r * a.sin(), f64::from(report.deep_floor_m))
            })
            .collect();

        let mut ground = triangulate(&vertices, &inner, matrix[1..].iter())?;
        // Anchor the observation in the intervening interior, away from the shelf.
        let score = |tri: &[usize; 3]| {
            let rays = tri.map(|i| vertices[i].ray);
            (1..=2)
                .map(|j| rays.iter().map(|p| p[j]).sum::<f64>().powi(2))
                .sum::<f64>()
        };
        let anchor = ground
            .iter()
            .enumerate()
            .min_by(|(_, a), (_, b)| score(a).total_cmp(&score(b)))
            .ok_or(InvalidStart::ContinentalOutline)?
            .0;
        ground.swap(0, anchor);
        for i in 0..rim.len() {
            let j = (i + 1) % rim.len();
            if i != n && j != 0 {
                let [a, b, c, d] = [inner[i], rim[i], rim[j], inner[j]];
                // At a tapered tip the four points can form a concave
                // quadrilateral. Only an internal diagonal tiles it once.
                let positive = |triangle: [usize; 3]| {
                    let [p, q, r] = triangle.map(|index| vertices[index].ray);
                    super::chart::dot(p, super::chart::cross(q, r)) > 1e-10
                };
                let pair = [[[a, b, c], [a, c, d]], [[a, b, d], [b, c, d]]]
                    .into_iter()
                    .find(|pair| pair.iter().copied().all(positive))
                    .ok_or(InvalidStart::ContinentalOutline)?;
                ground.extend(pair);
            }
        }
        let apron = triangulate(&vertices, &apron_rim, [&rim])?;
        Ok(Self {
            vertices,
            cores,
            rim,
            matrix,
            margins,
            ground,
            apron,
            apron_rim,
        })
    }
}

/// Tessellate an already defined surface, respecting holes. The constraints
/// prevent a triangle from straddling a contour, so its centroid selects it.
pub(super) fn triangulate<'a>(
    vertices: &[GroundVertex],
    outer: &'a Ring,
    holes: impl IntoIterator<Item = &'a Ring>,
) -> Result<Triangles, InvalidStart> {
    let loops: Vec<_> = std::iter::once(outer).chain(holes).collect();
    let mut ids = Vec::new();
    let mut constraints = Vec::new();
    for ring in &loops {
        let first = ids.len();
        ids.extend_from_slice(ring);
        constraints.extend((0..ring.len()).map(|i| [first + i, first + (i + 1) % ring.len()]));
    }
    let points = ids
        .iter()
        .map(|&i| {
            let [_, x, y] = vertices[i].ray;
            Point2::new(x, y)
        })
        .collect();
    let mesh = ConstrainedDelaunayTriangulation::<Point2<f64>>::bulk_load_cdt(points, constraints)
        .map_err(|_| InvalidStart::ContinentalOutline)?;
    let mut triangles = Vec::new();
    for face in mesh.inner_faces() {
        let center = face.center();
        let inside = |ring: &Ring| {
            let mut hit = false;
            for (&i, &j) in ring.iter().zip(ring.iter().cycle().skip(1)) {
                let [_, x, y] = vertices[i].ray;
                let [_, u, v] = vertices[j].ray;
                if (y > center.y) != (v > center.y)
                    && center.x < x + (u - x) * (center.y - y) / (v - y)
                {
                    hit = !hit;
                }
            }
            hit
        };
        if inside(outer) && !loops[1..].iter().any(|hole| inside(hole)) {
            triangles.push(face.vertices().map(|v| ids[v.index()]));
        }
    }
    if triangles.len() != ids.len() + 2 * (loops.len() - 1) - 2 {
        return Err(InvalidStart::ContinentalOutline);
    }
    Ok(triangles)
}
