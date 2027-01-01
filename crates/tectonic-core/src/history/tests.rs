use super::*;
use std::collections::BTreeSet;

fn marker(h: &StripHistory, x: i32) -> Marker {
    let [m]: [Marker; 1] = h.inverse(0, x).unwrap().try_into().unwrap();
    m
}

fn check_position(actual: f64, expected: f64) {
    assert!(
        (actual - expected).abs() <= 0.0005,
        "{actual} vs {expected}"
    );
    let distance = direction(actual, 0.)
        .unwrap()
        .angle(direction(expected, 0.).unwrap())
        * RADIUS;
    assert!(distance <= 0.0005, "{distance} m");
}

// Materialize drawing points for a region, then discard the entire view.
fn draw(surface: &Subdivision, region: FaceId, steps: usize) -> Vec<Direction> {
    surface.face(region).unwrap().loops[0]
        .iter()
        .flat_map(|u| {
            (0..steps).map(move |i| {
                let f = i as f64 / steps as f64;
                surface
                    .minor_arc_point(u.edge, if u.forward { f } else { 1. - f })
                    .unwrap()
            })
        })
        .collect()
}

#[test]
fn fixed_site_and_material_on_both_maps() {
    for (branch, widths, extensions, final_face, final_x) in [
        (
            Branch::Distributed,
            [42000, 21000, 42000],
            [0.05; 3],
            L,
            43050.,
        ),
        (
            Branch::Local,
            [40000, 25000, 40000],
            [0., 0.25, 0.],
            M,
            41250.,
        ),
    ] {
        let h = StripHistory::new(branch);
        let before = h.clone();
        let m = marker(&h, 41000);
        assert_eq!((m.face(), m.fraction()), (M, 0.05));
        for (t, x, location) in [
            (0, 41000., Location::Face(M)),
            (1, 42025., Location::Edge(EdgeId(3))),
            (2, final_x, Location::Face(final_face)),
        ] {
            let surface = h.surface(t).unwrap();
            assert_eq!(h.locate(t, direction(41000., 0.).unwrap()), Some(location));
            let reading = h.follow(t, m).unwrap();
            check_position(reading.east_m, x);
            assert_eq!(
                surface.locate(direction(x, 0.).unwrap(), 0.),
                Ok(Location::Face(M))
            );
            assert_eq!(surface.edge_neighbors(M), Some(BTreeSet::from([L, R, N])));
            assert_eq!(
                surface.face(M).unwrap().carrier,
                PlateMembership::Known(PlateId(0))
            );
        }
        for (i, x) in [20000, 50000, 80000].into_iter().enumerate() {
            let at = h.follow(2, marker(&h, x)).unwrap();
            assert_eq!((at.width_m, at.extension), (widths[i], extensions[i]));
            if i == 1 {
                check_position(at.east_m, 52500.);
            }
        }
        for (x, end) in [(0, 0.), (100000, 105000.)] {
            check_position(h.follow(2, marker(&h, x)).unwrap().east_m, end);
        }
        let occupant = h.inverse(2, 41000).unwrap()[0];
        if final_face == L {
            assert_eq!(occupant.fraction(), 41. / 42.);
            check_position(h.follow(0, occupant).unwrap().east_m, 40000. * 41. / 42.);
            assert_eq!(h.follow(2, occupant).unwrap().relief, None);
        } else {
            check_position(h.follow(2, marker(&h, 80000)).unwrap().east_m, 85000.);
        }
        assert_eq!(h, before);
    }
}

#[test]
fn backward_after_eviction_height_water_and_inverse_gaps() {
    use HeightEvent::*;
    for branch in [Branch::Distributed, Branch::Flat, Branch::RaisedWater] {
        let h = StripHistory::new(branch);
        let before = h.clone();
        let m = marker(&h, 41000);
        let mut view = draw(&h.surface(2).unwrap(), L, 4);
        for t in (0..=2).rev() {
            let r = h.follow(t, m).unwrap().relief.unwrap();
            let flat = branch == Branch::Flat;
            let solid = if flat { 100 } else { [100, 130, 100][t] };
            assert_eq!(r.solid_m, solid);
            assert_eq!(
                r.changes,
                if flat { vec![] } else { [H1, H2][..t].to_vec() }
            );
            assert_eq!(
                r.solid_m - r.water_m,
                if branch == Branch::RaisedWater && t == 2 {
                    90
                } else {
                    solid
                }
            );
            if t == 2 {
                view.clear();
            }
            if t == 1 {
                assert!(view.is_empty());
                let surface = h.surface(1).unwrap();
                for region in [M, L] {
                    view = draw(&surface, region, 8);
                    assert_eq!(view.len(), 32);
                    let edge = EdgeId(3);
                    assert!(surface.face(region).unwrap().loops[0].contains(&EdgeUse {
                        edge,
                        forward: region == L
                    }));
                    assert_eq!(surface.incidence(edge).unwrap().map(|u| u.face), [L, M]);
                    assert_eq!(
                        h.locate(1, direction(41000., 0.).unwrap()),
                        Some(Location::Edge(edge))
                    );
                }
                for (x, f) in [(40999., L), (41001., M)] {
                    assert_eq!(
                        h.locate(1, direction(x, 0.).unwrap()),
                        Some(Location::Face(f))
                    );
                }
                let fan = surface
                    .fan(VertexId(5))
                    .unwrap()
                    .iter()
                    .map(|s| s.face)
                    .collect::<Vec<_>>();
                assert_eq!(fan.len(), 3);
                assert!([L, M, N, L, M].windows(3).any(|w| w == fan));
                let candidates = h.inverse(1, 41000).unwrap();
                assert_eq!(
                    candidates
                        .iter()
                        .map(|m| (m.face(), m.fraction()))
                        .collect::<Vec<_>>(),
                    [(L, 1.), (M, 0.)]
                );
                for side in candidates {
                    assert_eq!(h.follow(1, side).unwrap().relief, None);
                }
            }
        }
        assert!(h.inverse(3, 41000).is_none());
        assert!(h.follow(3, m).is_none());
        assert!(h.locate(3, direction(41000., 0.).unwrap()).is_none());
        assert!(h.inverse(0, -1).is_none());
        assert_eq!(h, before);
    }
    let mut folded = StripHistory::new(Branch::Local);
    folded.observations[2].knots.swap(1, 2);
    assert!(folded.inverse(2, 41000).is_none());
}

fn site(east_m: i32) -> Path {
    Path::Site { east_m, north_m: 0 }
}
fn phase(n: u32, d: u32) -> Phase {
    Phase::new(n, d).unwrap()
}

#[test]
fn moving_x_exact_intersections_and_independent_resolutions() {
    let h = StripHistory::new(Branch::MovingSource);
    let before = h.clone();
    assert!(h.surface(2).is_none());
    assert!(Phase::new(5, 4).is_none());
    assert!(Phase::new(0, 0).is_none());
    assert!(
        StripHistory::new(Branch::Distributed)
            .exposure(site(40500))
            .is_none()
    );
    let p = site(40500);
    let material = Path::Material(marker(&h, 40500));
    for steps in [4, 8] {
        for region in [L, M] {
            assert_eq!(draw(&h.surface(1).unwrap(), region, steps).len(), 4 * steps);
        }
        for (refine_heat, refine_damage) in [
            (false, false),
            (true, false),
            (true, true),
            (false, true),
            (false, false),
        ] {
            let detail = Detail {
                refine_heat,
                refine_damage,
            };
            let read = |path, n, d| h.sample(path, phase(n, d), detail).unwrap();
            for (path, a, b, d) in [(p, 5, 7, 12), (material, 100, 140, 159)] {
                assert_eq!(
                    h.exposure(path),
                    Some(Exposure::Positive {
                        start: phase(a, d),
                        end: phase(b, d),
                        includes_start: false
                    })
                );
                assert_eq!(read(path, a, d).event, None);
                assert_eq!(read(path, b, d).event, None);
                assert_eq!(read(path, a + b, 2 * d).event, Some(Event::X));
            }
            assert_eq!(read(p, 1, 4).event, None);
            assert_eq!(read(p, 1, 4).location, Location::Face(M));
            assert_eq!(read(p, 3, 4).location, Location::Face(L));
            let peak = read(p, 1, 2);
            assert_eq!(peak.location, Location::Edge(EdgeId(3)));
            assert_eq!(peak.event, Some(Event::X));
            assert_eq!(
                peak.banks,
                [
                    Bank {
                        face: L,
                        heat: 1.,
                        damage: Some(0.)
                    },
                    Bank {
                        face: M,
                        heat: 1.,
                        damage: Some(0.)
                    }
                ]
            );
            assert_eq!(read(site(40625), 1, 2).banks[0].heat, 0.5);
            let away = read(material, 1, 2);
            check_position(away.east_m, 41006.25);
            assert_eq!(
                away.banks,
                [Bank {
                    face: M,
                    heat: 0.,
                    damage: Some(0.025)
                }]
            );
            check_position(read(material, 1, 1).east_m, 41512.5);
            assert_eq!(read(p, 1, 1).event, None);
            assert_eq!(read(site(42000), 1, 1).event, None);
            for miss in [
                site(43000),
                Path::Material(marker(&h, 43000)),
                Path::Site {
                    east_m: 40500,
                    north_m: 1001,
                },
            ] {
                assert_eq!(h.exposure(miss), Some(Exposure::Miss));
                assert_eq!(read(miss, 1, 2).event, None);
            }
        }
    }
    assert_eq!(h.exposure(site(38750)), Some(Exposure::Touch(phase(0, 1))));
    assert_eq!(h.exposure(site(42250)), Some(Exposure::Miss));
    assert_eq!(
        h.exposure(site(39000)),
        Some(Exposure::Positive {
            start: phase(0, 1),
            end: phase(1, 12),
            includes_start: true
        })
    );
    assert_eq!(h, before);
}

#[test]
fn exact_incidence_around_moving_meridians() {
    let h = StripHistory::new(Branch::MovingSource);
    let read = |x, y, n| {
        h.sample(
            Path::Site {
                east_m: x,
                north_m: y,
            },
            phase(n, 4_000_000_000),
            Detail::default(),
        )
        .unwrap()
    };
    let half = 2_000_000_000;
    for (x, west, east, edge) in [(40500, L, M, 3), (60750, M, R, 5)] {
        for y in [0, 500] {
            let before = read(x, y, half - 1);
            let on = read(x, y, half);
            let after = read(x, y, half + 1);
            assert_eq!(before.location, Location::Face(east));
            assert_eq!(on.location, Location::Edge(EdgeId(edge)));
            assert_eq!(after.location, Location::Face(west));
            for (s, faces) in [
                (&before, vec![east]),
                (&on, vec![west, east]),
                (&after, vec![west]),
            ] {
                assert_eq!(s.banks.iter().map(|b| b.face).collect::<Vec<_>>(), faces);
                assert_eq!(s.event, (west == L).then_some(Event::X));
            }
            if west == L && y == 0 {
                assert!(before.banks[0].damage.unwrap() > 0.);
                assert_eq!(after.banks[0].damage, Some(0.));
            }
        }
    }
    let junction = read(40500, 10000, half);
    assert_eq!(junction.location, Location::Vertex(VertexId(5)));
    assert_eq!(junction.banks.len(), 3);
    assert_eq!(read(40500, 10001, half).location, Location::Face(N));
}

#[test]
fn equivalent_material_coordinates_keep_distinct_faces() {
    let h = StripHistory::new(Branch::Distributed);
    let m = marker(&h, 41000);
    for (t, x) in [41000, 42025, 43050].into_iter().enumerate() {
        assert_eq!(h.inverse(t, x).unwrap(), [m]);
    }
    assert_ne!(m, marker(&h, 41001));
    assert_ne!(m, marker(&h, 2000));
    let mr = h.inverse(1, 61500).unwrap();
    assert_eq!(mr, h.inverse(0, 60000).unwrap());
    assert_eq!(
        mr.iter()
            .map(|m| (m.face(), m.fraction()))
            .collect::<Vec<_>>(),
        [(M, 1.), (R, 0.)]
    );
    assert_ne!(mr[0], mr[1]);
}

#[test]
fn endpoint_parallels_preserve_interiors_and_vertex_fans() {
    let h = StripHistory::new(Branch::MovingSource);
    let read = |east_m, north_m, u| {
        h.sample(Path::Site { east_m, north_m }, u, Detail::default())
            .unwrap()
    };
    let mid = strip([0., 40500., 60750., 101250.], 0);
    for y in [-10000, 10000] {
        for (i, x) in [0, 40500, 60750, 101250].into_iter().enumerate() {
            let vertex = VertexId(i as u64 + if y > 0 { 4 } else { 0 });
            let center = read(x, y, phase(1, 2));
            assert_eq!(center.location, Location::Vertex(vertex));
            assert_eq!(
                center.banks.iter().map(|b| b.face).collect::<Vec<_>>(),
                mid.fan(vertex)
                    .unwrap()
                    .iter()
                    .map(|s| s.face)
                    .collect::<Vec<_>>()
            );
            let west = [N, L, M, R][i];
            let east = [L, M, R, N][i];
            for (dx, face) in [(-1, west), (1, east)] {
                assert_eq!(read(x + dx, y, phase(1, 2)).location, Location::Face(face));
            }
            assert_eq!(
                read(x, y + y.signum(), phase(1, 2)).location,
                Location::Face(N)
            );
            for d in [1000, 4_000_000_000] {
                for (n, face) in [(d / 2 - 1, east), (d / 2 + 1, west)] {
                    let s = read(x, y, phase(n, d));
                    if i == 0 {
                        assert_eq!(s, center);
                    } else {
                        assert_eq!(s.location, Location::Face(face));
                        assert_eq!(s.banks.len(), 1);
                        assert_eq!(s.banks[0].face, face);
                    }
                }
            }
        }
        for (t, knots) in [[0, 40000, 60000, 100000], [0, 41000, 61500, 102500]]
            .into_iter()
            .enumerate()
        {
            for x in knots {
                for dx in [-1, 0, 1] {
                    let p = direction((x + dx).into(), y.into()).unwrap();
                    assert_eq!(
                        h.locate(t, p),
                        Some(read(x + dx, y, phase(t as u32, 1)).location)
                    );
                }
            }
            let surface = h.surface(t).unwrap();
            let arc = if y > 0 { EdgeId(8) } else { EdgeId(2) };
            assert_eq!(
                h.locate(t, surface.minor_arc_point(arc, 0.5).unwrap()),
                Some(Location::Edge(arc))
            );
        }
    }
}

#[test]
fn dated_incidence_distinguishes_nearby_sides_from_constructed_contacts() {
    let h = StripHistory::new(Branch::Distributed);
    let surface = h.surface(1).unwrap();
    let locate = |x, y| h.locate(1, direction(x, y).unwrap()).unwrap();
    let delta = 0.00001;
    for (i, x) in [0., 41000., 61500., 102500.].into_iter().enumerate() {
        let edge = EdgeId([1, 3, 5, 6][i]);
        for y in [0., -7345.25, 5000., -10000. + delta, 10000. - delta] {
            assert_eq!(locate(x, y), Location::Edge(edge));
            assert_eq!(locate(x - delta, y), Location::Face([N, L, M, R][i]));
            assert_eq!(locate(x + delta, y), Location::Face([L, M, R, N][i]));
        }
        for sign in [-1., 1.] {
            assert_eq!(
                locate(x, sign * 10000.),
                Location::Vertex(VertexId(i as u64 + if sign > 0. { 4 } else { 0 }))
            );
            assert_eq!(locate(x, sign * (10000. + delta)), Location::Face(N));
            assert_eq!(
                locate(x - delta, sign * 10000.),
                Location::Face([N, L, M, R][i])
            );
            assert_eq!(
                locate(x + delta, sign * 10000.),
                Location::Face([L, M, R, N][i])
            );
        }
    }
    for id in 0..10 {
        let edge = EdgeId(id);
        for f in [0.0000000001, 0.25, 0.5, 0.75, 0.9999999999] {
            let p = surface.minor_arc_point(edge, f).unwrap();
            assert_eq!(h.locate(1, p), Some(Location::Edge(edge)));
            if [1, 3, 5, 6].contains(&id) {
                continue;
            }
            let [x, y, z] = p.xyz();
            let east = y.atan2(x) * RADIUS;
            let north = z.atan2(x.hypot(y)) * RADIUS;
            let inside = surface
                .incidence(edge)
                .unwrap()
                .into_iter()
                .find(|u| u.face != N)
                .unwrap()
                .face;
            assert_eq!(
                locate(east, north + delta * north.signum()),
                Location::Face(N)
            );
            assert_eq!(
                locate(east, north - delta * north.signum()),
                Location::Face(inside)
            );
        }
    }
    // With no retained source, a rounded point on the bowed side does
    // not certify which side it occupies.
    let p = surface.minor_arc_point(EdgeId(8), 0.5).unwrap();
    let plain = Direction::from_xyz(p.xyz()).unwrap();
    let Some(Location::Uncertain { candidates, .. }) = h.locate(1, plain) else {
        panic!("missing ambiguity")
    };
    use crate::geometry::Feature;
    for f in [Feature::Edge(EdgeId(8)), Feature::Face(M), Feature::Face(N)] {
        assert!(candidates.contains(&f));
    }
}
