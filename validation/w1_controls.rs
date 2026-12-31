// Included inside initial_world::fronts::tests in a disposable copy.
#[test]
fn w1_cyclic() {
    for seed in [0, 2] {
        let long = seed == 0;
        let mut points = vec![
            tilted(-10., 1163. * 1e-9),
            tilted(0., 0.),
            tilted(0.00001, 0.),
            if long {
                tilted(179.999999, 0.)
            } else {
                tilted(30., 0.)
            },
            if long {
                tilted(90., 30.)
            } else {
                tilted(15., 25.)
            },
        ];
        let build = |points| {
            let mut w = fixed(false, false, 6., 18.);
            w.geometry = if long {
                loop_geometry(points, |_, y| tilted(90., if y > 0. { 10. } else { -30. }))
            } else {
                loop_geometry(points, tilted)
            };
            (w.zones, w.slabs) = inherited(&w.geometry, seed).unwrap();
            w.validate_fronts().unwrap();
            w
        };
        let mut a = build(points.clone());
        points.rotate_left(1);
        let mut b = build(points);
        for phase in ["direct", "restored"] {
            if phase == "restored" {
                for w in [&mut a, &mut b] {
                    let bytes =
                        serde_json::to_vec(&(w.geometry.records(), &w.zones, &w.slabs)).unwrap();
                    let (records, zones, slabs): (
                        crate::geometry::SurfaceRecords,
                        Vec<Zone>,
                        Vec<Slab>,
                    ) = serde_json::from_slice(&bytes).unwrap();
                    w.geometry = records.restore().unwrap();
                    w.zones = zones;
                    w.slabs = slabs;
                    w.validate_fronts().unwrap();
                }
            }
            assert_eq!(a.slabs, b.slabs);
            assert_eq!(a.zones.len(), b.zones.len());
            let mut tips = 0;
            let mut lost = 0;
            let mut shifted = 0;
            let mut marked = 0;
            let mut changed = 0;
            for (z, t) in a.zones.iter().zip(&b.zones) {
                assert_eq!(
                    (z.id, z.date, z.upper_plate, z.lower_bank, z.slab),
                    (t.id, t.date, t.upper_plate, t.lower_bank, t.slab)
                );
                for i in [1, 3] {
                    let p = z.probe_directions(&a.geometry).unwrap()[i];
                    let q = t.probe_directions(&b.geometry).unwrap()[i];
                    for (zone, g, at) in [(z, &a.geometry, p), (t, &b.geometry, q)] {
                        assert!(zone.contact_at(g, &g.locate(at, 0.).unwrap(), at).is_some());
                    }
                    let location = b.geometry.locate(p, 0.).unwrap();
                    let contact = t.contact_at(&b.geometry, &location, p).is_some();
                    let error = p.angle(q);
                    assert!(error.is_finite());
                    tips += 1;
                    shifted += usize::from(error > TOLERANCE);
                    lost += usize::from(!contact);
                    println!(
                        "seed={seed} {phase} {:?} tip={i} delta={error:e} location={location:?} contact={contact}",
                        z.id
                    );
                }
                if !long {
                    for s in z.segments.iter().filter(|s| s.traversal.edge == EdgeId(1)) {
                        let p = s.direction(&a.geometry, 0.5).unwrap();
                        let hit = t
                            .contact_at(&b.geometry, &b.geometry.locate(p, 0.).unwrap(), p)
                            .unwrap();
                        let error = s.lower_to_upper.angle(hit.segment.lower_to_upper);
                        assert!(error.is_finite());
                        marked += 1;
                        changed += usize::from(error > TOLERANCE);
                        println!("seed={seed} {phase} {:?} normal delta={error:e}", z.id);
                    }
                }
            }
            assert!(tips > 0 && (long || marked > 0));
            let verdict = if shifted == 0 && lost == 0 && changed == 0 {
                "PASS"
            } else {
                "FAILED"
            };
            println!(
                "W1 contact {verdict} seed={seed} {phase} shifted={shifted}/{tips} lost={lost}/{tips} normals_changed={changed}/{marked}"
            );
        }
    }
}

#[test]
fn w1_controls() {
    use crate::initial_world::{Composition, EventId, Inheritance, InitialWorld, Knowledge};
    // An extra vertex must not shorten a section by reusing the first edge's fractions.
    let extent = |split| {
        let g = support(split, false);
        let endpoints = [0.21, 0.73].map(|f| g.minor_arc_point(EdgeId(0), f).unwrap());
        endpoints[0].angle(endpoints[1])
    };
    let (a, b) = (extent(false), extent(true));
    assert!((a - 15.6_f64.to_radians()).abs() <= TOLERANCE);
    assert!((b - 6.24_f64.to_radians()).abs() <= TOLERANCE);
    assert!((a - b).abs() > TOLERANCE);
    let mut broken = fixed(true, false, 6., 18.);
    broken.validate_fronts().unwrap();
    broken.zones[0].segments[1].right = MaterialId(99);
    assert!(broken.validate_fronts().is_err());

    let w = InitialWorld::create(64).unwrap();
    let remote = Direction::from_xyz([-1., 0., 0.]).unwrap();
    let mut redraw = w.locate(DATE, remote, 0.).unwrap();
    let valid = |r: &crate::initial_world::Reading| {
        r.fronts.is_empty()
            && r.sectors.len() == 1
            && r.sectors[0].material.carrier == crate::initial_world::UNRESOLVED_OCEAN
            && r.sectors[0].last_event.is_none()
    };
    assert!(valid(&redraw));
    redraw.sectors[0].material.carrier = PlateMembership::Known(P);
    assert!(!valid(&redraw));
    redraw = w.locate(DATE, remote, 0.).unwrap();
    redraw.sectors[0].last_event = Some(EventId(1));
    assert!(!valid(&redraw));

    let mut other = InitialWorld::resume(&w.snapshot().unwrap()).unwrap();
    other.zones.truncate(1);
    other.slabs.truncate(1);
    other.validate_fronts().unwrap();
    assert_ne!(other.zones.len(), w.zones.len());
    let points = w.marker_groups()[&FaceId(1001)]
        .markers
        .map(|m| m.direction);
    let heat = |world: &InitialWorld| {
        points.map(|p| world.locate(DATE, p, 0.).unwrap().relative_heat.unwrap())
    };
    let actual = heat(&w);
    let admissible = |before: [f64; 3], after: [f64; 3]| {
        before == after && (before[0] - before[1]).abs() > 1e-12
    };
    assert!(admissible(actual, heat(&other)));
    assert!(!admissible([1.; 3], [1.; 3]));
    assert!(!admissible(
        actual,
        actual.map(|h| h / w.zones.len() as f64)
    ));

    // Vary only the stored thermal field, then only the portion properties.
    let compare = |world: &InitialWorld| {
        assert_eq!(world.zones(), w.zones());
        assert_eq!(world.slabs(), w.slabs());
        assert_eq!(world.materials(), w.materials());
        for z in w.zones() {
            for p in z.probe_directions(w.geometry()).unwrap() {
                assert_eq!(
                    world.locate(DATE, p, 0.).unwrap().fronts,
                    w.locate(DATE, p, 0.).unwrap().fronts
                );
            }
        }
        points.map(|p| {
            world.locate(DATE, p, 0.).unwrap().sectors[0]
                .weakness
                .relative
                .unwrap()
        })
    };
    let replay = |world: &InitialWorld| InitialWorld::resume(&world.snapshot().unwrap()).unwrap();
    let mut cold = replay(&w);
    cold.thermal.as_mut().unwrap().cancel_modes();
    let cold = replay(&cold);
    assert!(heat(&cold).iter().all(|h| h.abs() < 1e-12));
    assert_ne!(actual, heat(&cold));
    let independent = |a: [f64; 3], b: [f64; 3]| a == b && (a[0] - a[1]).abs() > 1e-12;
    assert!(independent(compare(&w), compare(&cold)));
    assert!(!independent(actual, heat(&cold)));
    let mut changed = replay(&w);
    let id = w.material(FaceId(1001)).unwrap().id;
    let props = changed
        .properties
        .as_mut()
        .unwrap()
        .iter_mut()
        .find(|m| m.portion == id)
        .unwrap();
    props.composition = Knowledge::Known(Composition::Mafic);
    props.inheritance = Knowledge::Assumed(Inheritance::Diffuse {
        increasing_toward: Direction::from_xyz([0., 0., 1.]).unwrap(),
    });
    let changed = replay(&changed);
    assert_eq!(heat(&changed), actual);
    assert_ne!(compare(&changed), compare(&w));
    for (x, p) in compare(&changed).into_iter().zip(points) {
        assert!((x - (0.35 + p.xyz()[2] / 4.)).abs() < 1e-12);
    }
}
