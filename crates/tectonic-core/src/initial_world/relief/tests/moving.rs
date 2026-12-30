use super::*;
use crate::geometry::FaceId;

type Mesh = BTreeMap<FaceId, Vec<Triangle>>;

fn sample(t: Triangle, weights: [f64; 3]) -> Direction {
    Direction::from_xyz(std::array::from_fn(|i| {
        (0..3).map(|j| t[j].ray[i] * weights[j]).sum()
    }))
    .unwrap()
}

fn area(t: Triangle) -> f64 {
    let [a, b, c] = t.map(|v| Direction::from_xyz(v.ray).unwrap().xyz());
    let det = dot(a, cross(b, c));
    assert!(det > 0.);
    2. * det.atan2(1. + dot(a, b) + dot(b, c) + dot(c, a)) * RADIUS_M.powi(2)
}

fn min_angle(t: Triangle) -> f64 {
    let [a, b, c] = t.map(|v| v.ray);
    [(a, b, c), (b, c, a), (c, a, b)]
        .map(|(u, v, w)| {
            let (p, q) = (cross(u, v), cross(u, w));
            let n = cross(p, q);
            dot(n, n).sqrt().atan2(dot(p, q)).to_degrees()
        })
        .into_iter()
        .fold(180., f64::min)
}

// Classify children by their interior points, independent of output order.
fn children(mesh: &Mesh, face: FaceId, [a, b, c]: Triangle) -> usize {
    mesh[&face]
        .iter()
        .filter(|&&t| {
            let p = sample(t, [1. / 3.; 3]).xyz();
            [(a, b), (b, c), (c, a)]
                .into_iter()
                .all(|(u, v)| dot(p, cross(u.ray, v.ray)) > 0.)
        })
        .count()
}

fn measure(world: &InitialWorld, mesh: &Mesh) -> (f64, f64) {
    let all: Vec<_> = mesh.values().flatten().copied().collect();
    assert!(sides(&all).is_empty(), "unmatched directed edge");
    let mut angles = Vec::new();
    let mut residual = 0_f64;
    let mut error = 0_f64;
    let mut shore = 0;
    for m in world.materials() {
        let triangles = &mesh[&m.face];
        let size: f64 = triangles.iter().copied().map(area).sum();
        residual = residual.max((size - m.area_m2).abs());
        for &t in triangles {
            if m.crust == Crust::Continental {
                angles.push(min_angle(t));
            }
            let mut probe = |weights, height: f64| {
                let read = world.locate(DATE, sample(t, weights), 0.).unwrap();
                let sector = read.sectors.iter().find(|s| s.material.id == m.id).unwrap();
                assert_eq!(sector.material, *m);
                error = error.max((sector.ground_m - height).abs());
            };
            probe([1. / 3.; 3], t.iter().map(|v| v.height_m).sum::<f64>() / 3.);
            // Intersections on child sides must still land on the saved shore.
            for i in 0..3 {
                let j = (i + 1) % 3;
                let (u, v) = (t[i].height_m, t[j].height_m);
                if u * v < 0. {
                    let mut w = [0.; 3];
                    w[j] = u / (u - v);
                    w[i] = 1. - w[j];
                    probe(w, 0.);
                    shore += 1;
                }
            }
        }
    }
    assert!(shore > 0 && residual < AREA_BOUND_M2 && error < HEIGHT_BOUND_M);
    angles.sort_by(f64::total_cmp);
    let p10 = angles[angles.len() / 10];
    eprintln!(
        "continental {} min/p10 {:.4}/{p10:.4}° thin {} matched {} max area {residual:.5} m² max height {error:.3e} m",
        angles.len(),
        angles[0],
        angles.iter().filter(|&&x| x < 10.).count(),
        all.len() * 3 / 2
    );
    (angles[0], p10)
}

#[test]
fn moving_request_preserves_relief_and_closes_every_edge() {
    let matrix = FaceId(1000);
    let west = FaceId(1003);
    let east = FaceId(1004);
    for (seed, count, i, j, k, thin) in [
        (2056, 324, 31, 0, 187, [4, 12]),
        (0, 352, 97, 1, 225, [0, 18]),
        (64, 274, 4, 0, 151, [1, 12]),
        (1028, 352, 102, 0, 228, [1, 21]),
    ] {
        let world = InitialWorld::create(seed).unwrap();
        let bytes = world.snapshot().unwrap();
        let replay = InitialWorld::resume(&bytes).unwrap();
        let rest: Mesh = world
            .materials()
            .iter()
            .map(|m| (m.face, world.ground_triangles(m.face).collect()))
            .collect();
        let continent: Vec<_> = world
            .materials()
            .iter()
            .filter(|m| m.crust == Crust::Continental)
            .flat_map(|m| &rest[&m.face])
            .collect();
        assert_eq!(continent.len(), count);
        let mut observed = [0, 0];
        for &t in continent {
            if min_angle(t) < 10. {
                observed[usize::from(!level(&t))] += 1;
            }
        }
        assert_eq!(observed, thin);
        let (a, b, shelf) = (rest[&matrix][i], rest[&west][j], rest[&matrix][k]);
        assert!(shelf.iter().any(|v| v.height_m < 0.) && shelf.iter().any(|v| v.height_m > 0.));
        let shared: Vec<_> = a.into_iter().filter(|v| b.contains(v)).collect();
        assert_eq!(shared.len(), 2);
        let edge = sample([shared[0], shared[1], shared[0]], [0.5, 0.5, 0.]);
        assert_eq!(world.locate(DATE, edge, 0.).unwrap().sectors.len(), 2);
        let center = |t| Some(sample(t, [1. / 3.; 3]));
        eprint!("{seed} rest ");
        let (minimum, p10) = measure(&world, &rest);
        for _ in 0..2 {
            for (name, request, active, expected) in [
                ("matrix", center(a), vec![a], [4, 2, 1]),
                ("interface", Some(edge), vec![a, b], [4, 4, 1]),
                ("west", center(b), vec![b], [2, 4, 1]),
                ("shelf", center(shelf), vec![shelf], [1, 1, 2]),
                ("removed", None, vec![], [1, 1, 1]),
            ] {
                let mesh = world.local_relief(request);
                assert_eq!(mesh, replay.local_relief(request));
                if request.is_none() {
                    assert_eq!(mesh, rest);
                }
                assert_eq!(mesh[&east], rest[&east]);
                let counts = [
                    children(&mesh, matrix, a),
                    children(&mesh, west, b),
                    children(&mesh, matrix, shelf),
                ];
                assert_eq!(counts, expected);
                for (&face, triangles) in &rest {
                    for t in triangles {
                        if !active
                            .iter()
                            .any(|u| t.iter().filter(|v| u.contains(v)).count() >= 2)
                        {
                            assert!(mesh[&face].contains(t));
                        }
                    }
                }
                eprint!(
                    "{seed} {name} local {counts:?} quiet {} ",
                    mesh[&east].len()
                );
                let (min, low) = measure(&world, &mesh);
                assert!(low >= 0.9 * p10);
                if name != "shelf" {
                    assert!(min >= minimum - 1e-9);
                }
            }
        }
        // Replace the coarse bank only. Its area still agrees, but its long
        // side no longer cancels the two segments on the other bank.
        let fine = world.local_relief(center(a));
        let mut broken = fine.clone();
        broken.insert(west, rest[&west].clone());
        let total = |m: &Mesh| m.values().flatten().copied().map(area).sum::<f64>();
        assert!((total(&fine) - total(&broken)).abs() < AREA_BOUND_M2);
        assert_eq!(
            sides(&broken.values().flatten().copied().collect::<Vec<_>>()).len(),
            3
        );
        assert_eq!(world.snapshot().unwrap(), bytes);
        assert_eq!(world.marker_groups(), replay.marker_groups());
        for group in world.marker_groups().values() {
            for marker in group.markers {
                assert_eq!(
                    world.follow(DATE, marker.id).unwrap(),
                    replay.follow(DATE, marker.id).unwrap()
                );
            }
        }
    }
}
