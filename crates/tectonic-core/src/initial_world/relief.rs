//! Rebuild a level patch in the continent's gnomonic chart. Great-circle
//! constraints are straight here. Quality targets in this chart are heuristic,
//! so the regression check measures angles again on the sphere.

use spade::{
    AngleLimit, ConstrainedDelaunayTriangulation, Point2, RefinementParameters, Triangulation,
};
use std::collections::{BTreeMap, BTreeSet, HashSet};

use super::GroundVertex;

fn boundary(triangles: &[[usize; 3]]) -> BTreeSet<[usize; 2]> {
    let mut edges = BTreeSet::new();
    for &[a, b, c] in triangles {
        for [u, v] in [[a, b], [b, c], [c, a]] {
            if !edges.remove(&[v, u]) {
                edges.insert([u, v]);
            }
        }
    }
    edges
}

pub(super) fn refine(
    vertices: &[GroundVertex],
    source: &[[usize; 3]],
) -> Option<Vec<[GroundVertex; 3]>> {
    // Every non-level triangle may contain a shore or meet a slope crease.
    // Preserve all three of its edges, even the diagonal within a shelf strip.
    let (flat, slopes): (Vec<_>, Vec<_>) = source.iter().copied().partition(|t| {
        t.iter()
            .all(|&i| vertices[i].height_m == vertices[t[0]].height_m)
    });
    let height_m = vertices[flat.first()?[0]].height_m;
    let ids: BTreeSet<_> = flat.iter().flatten().copied().collect();
    let mut local = BTreeMap::new();
    let mut points = Vec::new();
    for i in ids {
        let v = vertices[i];
        let [w, x, y] = v.ray;
        // Other saved charts or multiple terraces retain their original mesh.
        if w != 1. || v.height_m != height_m {
            return None;
        }
        local.insert(i, points.len());
        points.push(Point2::new(x, y));
    }
    let constraints: Vec<_> = boundary(&flat)
        .into_iter()
        .map(|edge| edge.map(|i| local[&i]))
        .collect();
    let mut conflict = false;
    let mut mesh = ConstrainedDelaunayTriangulation::<_>::try_bulk_load_cdt(
        points,
        constraints.clone(),
        |_| conflict = true,
    )
    .ok()?;
    if conflict || mesh.num_vertices() != local.len() {
        return None;
    }
    // Insert circumcenters around short contour segments and in broad gaps.
    // A ~0.15 chart-unit equilateral triangle has area ~0.01. No boundary
    // splitting: adjacent materials and shelf slopes retain identical sides.
    let result = mesh.refine(
        RefinementParameters::new()
            .exclude_outer_faces(true)
            .keep_constraint_edges()
            .with_angle_limit(AngleLimit::from_deg(22.))
            .with_max_allowed_area(0.01)
            .with_max_additional_vertices(2 * local.len()),
    );
    let excluded: HashSet<_> = result.excluded_faces.into_iter().collect();
    let refined: Vec<_> = mesh
        .inner_faces()
        .filter(|f| !excluded.contains(&f.fix()))
        .map(|f| f.vertices().map(|v| v.index()))
        .collect();
    if boundary(&refined) != constraints.into_iter().collect() {
        return None;
    }
    // The field is constant across the entire constrained patch, so this
    // samples it exactly, including where a new edge crosses an old diagonal.
    let mut triangles: Vec<_> = refined
        .into_iter()
        .map(|t| {
            t.map(|i| {
                let p = mesh
                    .vertex(spade::handles::FixedVertexHandle::from_index(i))
                    .position();
                GroundVertex {
                    ray: [1., p.x, p.y],
                    height_m,
                }
            })
        })
        .collect();
    triangles.extend(slopes.into_iter().map(|t| t.map(|i| vertices[i])));
    Some(triangles)
}

#[cfg(test)]
mod tests {
    mod moving;
    use super::*;
    use crate::geometry::Direction;
    use crate::initial_world::{
        AREA_BOUND_M2, Crust, DATE, HEIGHT_BOUND_M, InitialWorld, RADIUS_M, Terrain,
        chart::{cross, dot},
    };

    type Triangle = [GroundVertex; 3];
    fn key(v: GroundVertex) -> [u64; 4] {
        let [x, y, z] = v.ray;
        [x, y, z, v.height_m].map(f64::to_bits)
    }
    fn sides(mesh: &[Triangle]) -> BTreeSet<[[u64; 4]; 2]> {
        let mut directed = BTreeSet::new();
        for t in mesh {
            let [a, b, c] = t.map(key);
            for edge in [[a, b], [b, c], [c, a]] {
                assert!(directed.insert(edge));
            }
        }
        directed
            .iter()
            .copied()
            .filter(|&[a, b]| !directed.contains(&[b, a]))
            .collect()
    }
    fn level(t: &Triangle) -> bool {
        t.iter().all(|v| v.height_m == t[0].height_m)
    }

    #[test]
    fn adaptive_continental_relief_preserves_the_saved_field() {
        let mut gain = 0;
        for (seed, baseline, shelf) in [(2056, 10, 12), (0, 8, 18), (64, 4, 12), (1028, 4, 21)] {
            let world = InitialWorld::create(seed).unwrap();
            let repeat = InitialWorld::create(seed).unwrap();
            let replay = InitialWorld::resume(&world.snapshot().unwrap()).unwrap();
            let Terrain::Vector(field) = &world.terrain else {
                unreachable!()
            };
            let mut thin = [0, 0];
            let mut inserted = BTreeSet::new();
            let mut local_areas = Vec::new();
            for material in world
                .materials()
                .iter()
                .filter(|m| m.crust == Crust::Continental)
            {
                let face = material.face;
                let source: Vec<_> = field.triangles(face).collect();
                let mesh: Vec<_> = world.ground_triangles(face).collect();
                for other in [&repeat, &replay] {
                    assert_eq!(other.ground_triangles(face).collect::<Vec<_>>(), mesh);
                }
                // Positive winding plus identical oriented boundary (holes
                // included) implies the same coverage multiplicity everywhere.
                assert_eq!(sides(&mesh), sides(&source));
                assert!(
                    mesh.iter()
                        .filter(|t| !level(t))
                        .eq(source.iter().filter(|t| !level(t)))
                );
                let original: BTreeSet<_> = source.iter().flatten().copied().map(key).collect();
                let mut area = 0.;
                for t in mesh {
                    let [a, b, c] = t.map(|v| Direction::from_xyz(v.ray).unwrap().xyz());
                    let det = dot(a, cross(b, c));
                    assert!(det > 0.);
                    let size =
                        2. * det.atan2(1. + dot(a, b) + dot(b, c) + dot(c, a)) * RADIUS_M.powi(2);
                    area += size;
                    let narrow = [(a, b, c), (b, c, a), (c, a, b)]
                        .into_iter()
                        .any(|(u, v, w)| {
                            let (p, q) = (cross(u, v), cross(u, w));
                            let n = cross(p, q);
                            dot(n, n).sqrt().atan2(dot(p, q)).to_degrees() < 10.
                        });
                    thin[usize::from(!level(&t))] += usize::from(narrow);
                    if t.iter().any(|&v| !original.contains(&key(v))) {
                        local_areas.push(size);
                        inserted.extend(t.map(key).into_iter().filter(|v| !original.contains(v)));
                    }
                    // Compare the interpolated ground, a point just inside each
                    // side (including both banks), and the actual zero contour.
                    let probe = |weights: [f64; 3]| {
                        let at = Direction::from_xyz(std::array::from_fn(|i| {
                            (0..3).map(|j| t[j].ray[i] * weights[j]).sum()
                        }))
                        .unwrap();
                        let expected: f64 = (0..3).map(|j| t[j].height_m * weights[j]).sum();
                        let reading = world.locate(DATE, at, 0.).unwrap();
                        assert_eq!(reading, replay.locate(DATE, at, 0.).unwrap());
                        assert_eq!(reading.sectors.len(), 1);
                        assert_eq!(reading.sectors[0].material.id, material.id);
                        assert!((reading.sectors[0].ground_m - expected).abs() < HEIGHT_BOUND_M);
                    };
                    probe([1. / 3.; 3]);
                    for i in 0..3 {
                        let mut weights = [0.4995; 3];
                        weights[i] = 0.001;
                        probe(weights);
                        let [a, b, c] = [i, (i + 1) % 3, (i + 2) % 3];
                        if t[b].height_m == t[c].height_m && t[a].height_m * t[b].height_m < 0. {
                            let f = t[a].height_m / (t[a].height_m - t[b].height_m);
                            let mut w = [f / 2.; 3];
                            w[a] = 1. - f;
                            probe(w);
                        }
                    }
                }
                assert!((area - material.area_m2).abs() < AREA_BOUND_M2);
            }
            local_areas.sort_by(f64::total_cmp);
            assert!(inserted.len() > 1 && local_areas.last().unwrap() > &(2. * local_areas[0]));
            eprintln!(
                "{seed}: {} inserted, thin flat/shelf {thin:?}",
                inserted.len()
            );
            assert!(thin[0] <= baseline);
            assert_eq!(thin[1], shelf);
            gain += baseline - thin[0];
        }
        assert!(gain > 0);
    }
}

mod local;
