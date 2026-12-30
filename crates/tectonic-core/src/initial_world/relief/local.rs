//! One red-green refinement pass over the resting relief. All faces share
//! the split decisions, even when the request lies on a material boundary.

use std::collections::{BTreeMap, BTreeSet};

use crate::geometry::{Direction, FaceId, TOLERANCE};
use crate::initial_world::{
    GroundVertex, InitialWorld,
    chart::{cross, dot},
};

type Triangle = [GroundVertex; 3];

impl InitialWorld {
    /// Resolve a point request on the sphere. Each resting triangle containing
    /// the point is split into four on level ground or bisected across
    /// its longest edge on slopes. Only direct edge neighbors may also change,
    /// to match the subdivisions. Pass None for the exact resting triangulation.
    /// The result is disposable. Moving the request never changes saved supports.
    pub fn local_relief(
        &self,
        request: Option<Direction>,
    ) -> BTreeMap<FaceId, Vec<[GroundVertex; 3]>> {
        let mut mesh: BTreeMap<_, Vec<_>> = self
            .materials()
            .iter()
            .map(|m| (m.face, self.ground_triangles(m.face).collect()))
            .collect();
        let Some(point) = request else { return mesh };
        let mut splits = BTreeSet::new();
        for &t in mesh.values().flatten() {
            if contains(t, point) {
                if t.iter().all(|v| v.height_m == t[0].height_m) {
                    splits.extend(edges(t));
                } else {
                    // A shelf can be long and thin. Splitting its short sides
                    // also forces narrow transitions into adjacent strips.
                    let [a, b, c] = t;
                    let scores = [cosine(a, b), cosine(b, c), cosine(c, a)];
                    let longest = (0..3)
                        .min_by(|&i, &j| scores[i].total_cmp(&scores[j]))
                        .unwrap();
                    splits.insert(edges(t)[longest]);
                }
            }
        }
        for triangles in mesh.values_mut() {
            let mut result = Vec::with_capacity(triangles.len());
            for t in triangles.drain(..) {
                subdivide(t, edges(t).map(|e| splits.contains(&e)), &mut result);
            }
            *triangles = result;
        }
        mesh
    }
}

fn contains([a, b, c]: Triangle, point: Direction) -> bool {
    [(a, b, c), (b, c, a), (c, a, b)]
        .into_iter()
        .all(|(u, v, w)| {
            let n = cross(u.ray, v.ray);
            dot(n, point.xyz()) * dot(n, w.ray).signum() >= -TOLERANCE * dot(n, n).sqrt()
        })
}

// Shared supports use identical rays. Ignore winding for matching.
fn edges([a, b, c]: Triangle) -> [[[u64; 3]; 2]; 3] {
    [[a, b], [b, c], [c, a]].map(|side| {
        let mut pair = side.map(|v| v.ray.map(f64::to_bits));
        pair.sort();
        pair
    })
}

fn cosine(p: GroundVertex, q: GroundVertex) -> f64 {
    dot(p.ray, q.ray) / (dot(p.ray, p.ray) * dot(q.ray, q.ray)).sqrt()
}

fn midpoint(a: GroundVertex, b: GroundVertex) -> GroundVertex {
    // Normalize only at projection time. The same affine parameter must
    // interpolate the support ray and height to retain the slope and shore.
    GroundVertex {
        ray: std::array::from_fn(|i| (a.ray[i] + b.ray[i]) * 0.5),
        height_m: (a.height_m + b.height_m) * 0.5,
    }
}

fn subdivide(mut t: Triangle, mut split: [bool; 3], out: &mut Vec<Triangle>) {
    if !split.contains(&true) {
        out.push(t);
        return;
    }
    // Rotate a partial split to begin at the first marked side after a gap.
    if split.contains(&false) {
        while !split[0] || split[2] {
            t.rotate_left(1);
            split.rotate_left(1);
        }
    }
    let [a, b, c] = t;
    let ab = midpoint(a, b);
    if !split[1] {
        out.extend([[a, ab, c], [ab, b, c]]);
        return;
    }
    let bc = midpoint(b, c);
    out.push([ab, b, bc]);
    if split[2] {
        let ca = midpoint(c, a);
        out.extend([[a, ab, ca], [ca, bc, c], [ab, bc, ca]]);
    } else {
        // Use the shorter spherical diagonal across the remaining quad.
        if cosine(a, bc) >= cosine(ab, c) {
            out.extend([[a, ab, bc], [a, bc, c]]);
        } else {
            out.extend([[a, ab, c], [ab, bc, c]]);
        }
    }
}
