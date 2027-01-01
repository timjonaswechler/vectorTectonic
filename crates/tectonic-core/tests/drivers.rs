use tectonic_core::{
    MaterialId,
    drivers::*,
    geometry::{Direction, EdgeId, FaceId, PlateMembership},
    initial_world::{
        Composition, DATE, Inheritance, InitialWorld, Knowledge, LowerBank, SlabId, ZoneId,
    },
    preflight::Term,
};

const CASES: [Case; 4] = [Case::Neither, Case::Subduction, Case::Heat, Case::Both];
const DEEP: SlabId = SlabId::Inherited(0);

fn branch(case: Case) -> Comparison {
    Comparison {
        case,
        cut: None,
        cap: None,
        material: None,
    }
}

#[test]
fn signed_banks_are_local_and_one_slab_is_counted_once() {
    let w = InitialWorld::create(64).unwrap();
    let bytes = w.snapshot().unwrap();
    let restored = InitialWorld::resume(&bytes).unwrap();
    let original = Frozen::new(&w, branch(Case::Both)).unwrap();
    let twin = Frozen::new(&restored, branch(Case::Both)).unwrap();
    assert_eq!(original.paths(), twin.paths());
    assert_eq!(original.paths().len(), 3);
    let first = original.paths()[0].legs[0].contact;
    assert_eq!(first.segment.traversal.edge, EdgeId(87));
    assert_eq!(first.zone, ZoneId::Inherited(0));
    assert_eq!(first.slab, DEEP);
    assert_eq!(first.segment.upper(), MaterialId(20005));
    assert_eq!(first.segment.lower(), MaterialId(20006));
    for slab in w.slabs() {
        assert_eq!(
            original
                .paths()
                .iter()
                .filter(|p| p.slab.id == slab.id)
                .count(),
            1
        );
    }
    // A single, continuous contributor shared across both incident materials.
    let center = original.paths()[0].legs[0].r;
    let crossing = Frozen::new(
        &restored,
        Comparison {
            cap: Cap::new(center, 6f64.to_radians()),
            ..branch(Case::Both)
        },
    )
    .unwrap();
    let seam = crossing.at(center, 0.).unwrap();
    assert_eq!(seam.weakness.len(), 2);
    assert_eq!(seam.heat, Term::Assumed(1.));
    assert_eq!(crossing.paths(), original.paths());
    let remote = Direction::from_xyz([-1., 0., 0.]).unwrap();
    let ocean = twin.at(remote, 0.).unwrap();
    assert!(ocean.observed.fronts.is_empty());
    assert_eq!(ocean.observed.sectors.len(), 1);
    assert!(ocean.observed.sectors[0].material.carrier.known().is_none());
    assert!((ocean.observed.relative_heat.unwrap() - 0.032322).abs() < 1e-6);
    assert_eq!(twin.inland_increment_n(), Term::Unknown);
    assert!(twin.inventory().missing.contains(&"traction"));
    for (path, zone) in original.paths().iter().zip(w.zones()).rev() {
        assert_eq!(path.legs.len(), zone.segments.len());
        assert_eq!(path.slab.lower_bank, LowerBank::Local { zone: zone.id });
        let [before, start, _, end, after] = zone.probe_directions(w.geometry()).unwrap();
        for p in [before, after] {
            assert!(twin.at(p, 0.).unwrap().observed.fronts.is_empty());
        }
        for p in [start, end] {
            assert_eq!(twin.at(p, 0.).unwrap().observed.fronts.len(), 1);
        }
        for leg in path.legs.iter().rev() {
            let seg = leg.contact.segment;
            let rev = seg.reversed();
            assert_eq!(
                (seg.upper(), seg.lower(), seg.lower_to_upper),
                (rev.upper(), rev.lower(), rev.lower_to_upper)
            );
            let hit = original.at(leg.r, 0.).unwrap();
            assert_eq!(hit.observed.fronts, [leg.contact]);
            assert_eq!(twin.at(remote, 0.).unwrap(), ocean);
            assert_eq!(twin.at(leg.r, 0.).unwrap(), hit);
            assert_eq!(twin.at(leg.r, 1.), Err(Gap::AmbiguousContact));
            let end = seg.direction(w.geometry(), 1.).unwrap();
            assert_eq!(twin.at(end, 0.).unwrap().observed.fronts.len(), 1);
            let [x, y, z] = leg.r.xyz();
            let [a, b, c] = seg.lower_to_upper.xyz();
            assert!((x * a + y * b + z * c).abs() < 2e-12);
            let dot =
                |u: [f64; 3], v: [f64; 3]| u.into_iter().zip(v).map(|(a, b)| a * b).sum::<f64>();
            assert!(dot(leg.s.xyz(), [y * c - z * b, z * a - x * c, x * b - y * a]) > 1. - 2e-12);
            let [u, v] = [0., 1.].map(|f| rev.direction(w.geometry(), f).unwrap().xyz());
            let chord = (0..3).map(|i| (u[i] - v[i]).powi(2)).sum::<f64>().sqrt();
            assert!(
                (leg.length_m / w.geometry().radius_m() - 2. * (chord / 2.).asin()).abs() < 2e-12
            );
            for (sign, id) in [(1., seg.upper()), (-1., seg.lower())] {
                let p = Direction::from_xyz(std::array::from_fn(|i| {
                    leg.r.xyz()[i] + sign * 1e-6 * seg.lower_to_upper.xyz()[i]
                }))
                .unwrap();
                let bank = twin.at(p, 0.).unwrap().observed;
                assert!(bank.fronts.is_empty());
                assert_eq!(bank.sectors[0].material.id, id);
                assert!(matches!(
                    bank.sectors[0].material.carrier,
                    PlateMembership::Unresolved(_)
                ));
            }
        }
    }
    assert_eq!(w.snapshot().unwrap(), bytes);
}

#[test]
fn four_controls_and_cut_twins_preserve_the_other_sources() {
    let w = InitialWorld::create(64).unwrap();
    let markers = w.marker_groups()[&FaceId(1000)].markers;
    let [m0, m1, m2] = markers;
    let [a, _, b] = w.marker_groups()[&FaceId(1000)].distances_m;
    let radius = a.min(b) / (2. * w.geometry().radius_m());
    let base = Frozen::new(&w, branch(Case::Both)).unwrap();
    let properties = w.weakness(m0.id.portion, m0.direction).inputs;
    for case in CASES {
        let cmp = branch(case);
        let on = matches!(case, Case::Both | Case::Subduction);
        let hot = matches!(case, Case::Both | Case::Heat);
        let run = Frozen::new(&w, cmp).unwrap();
        let cut = Frozen::new(
            &w,
            Comparison {
                cut: Some(DEEP),
                ..cmp
            },
        )
        .unwrap();
        assert_eq!(run.inventory().slabs, cut.inventory().slabs);
        assert_eq!(run.inventory().zones, cut.inventory().zones);
        assert_eq!(run.initial_stress_pa(), Term::Assumed(0.));
        assert_eq!(cut.initial_stress_pa(), run.initial_stress_pa());
        assert_eq!(
            run.inland_increment_n(),
            if on { Term::Unknown } else { Term::Disabled }
        );
        assert_eq!(cut.inland_increment_n(), run.inland_increment_n());
        for (p, q) in run.paths().iter().zip(cut.paths()) {
            assert_eq!(p.direct, if on { Pull::Eligible } else { Pull::Disabled });
            assert_eq!(
                p.interface_pa,
                if on { Term::Unknown } else { Term::Disabled }
            );
            let mut expected = p.clone();
            if p.slab.id == DEEP && on {
                expected.direct = Pull::Absent;
            }
            assert_eq!(q, &expected);
            assert_eq!(p.direct.direct_n(), if on { None } else { Some([0.; 3]) });
            assert_eq!(
                q.direct.direct_n(),
                if on && p.slab.id != DEEP {
                    None
                } else {
                    Some([0.; 3])
                }
            );
        }
        if on {
            assert_eq!(base.paths(), run.paths());
        }
        for (i, m) in [m0, m1, m2].into_iter().enumerate() {
            let e = run.follow(m.id).unwrap();
            let twin = cut.follow(m.id).unwrap();
            assert_eq!(twin.observed, e.observed);
            assert_eq!((twin.heat, twin.weakness), (e.heat, e.weakness.clone()));
            assert_eq!(e.observed.date, DATE);
            assert_eq!(
                e.heat,
                if hot {
                    Term::Known(e.observed.relative_heat.unwrap())
                } else {
                    Term::Disabled
                }
            );
            assert!(
                (e.observed.relative_heat.unwrap() - [-0.066994, -0.022011, -0.028632][i]).abs()
                    < 1e-6
            );
            let weak = e.weakness[0].relative.unwrap();
            assert!((weak - [0.583447, 0.586014, 0.559359][i]).abs() < 1e-6);
            for (j, center) in [m0, m1].into_iter().enumerate() {
                let shifted = Frozen::new(
                    &w,
                    Comparison {
                        cap: Some(Cap::new(center.direction, radius).unwrap()),
                        ..cmp
                    },
                )
                .unwrap();
                let reading = shifted.follow(m.id).unwrap();
                assert_eq!(shifted.paths(), run.paths());
                assert_eq!(reading.weakness, e.weakness);
                assert_eq!(
                    reading.heat,
                    if hot {
                        Term::Assumed(if i == j { 1. } else { 0. })
                    } else {
                        Term::Disabled
                    }
                );
            }
            for (material, expected) in [
                (
                    tectonic_core::initial_world::MaterialProperties {
                        inheritance: Knowledge::Assumed(Inheritance::Intact),
                        ..properties
                    },
                    0.3,
                ),
                (
                    tectonic_core::initial_world::MaterialProperties {
                        composition: Knowledge::Assumed(Composition::Mafic),
                        ..properties
                    },
                    weak - 0.2,
                ),
            ] {
                let changed = Frozen::new(
                    &w,
                    Comparison {
                        material: Some(material),
                        ..cmp
                    },
                )
                .unwrap();
                let reading = changed.follow(m.id).unwrap();
                assert_eq!(changed.paths(), run.paths());
                assert_eq!(changed.inland_increment_n(), run.inland_increment_n());
                assert_eq!(reading.heat, e.heat);
                assert!((reading.weakness[0].relative.unwrap() - expected).abs() < 1e-12);
            }
        }
    }
    assert!(matches!(
        Frozen::new(
            &w,
            Comparison {
                cut: Some(SlabId::West),
                ..branch(Case::Both)
            }
        ),
        Err(Gap::UnknownSource)
    ));
}

#[test]
fn cap_crosses_the_equator_fixture_without_a_second_contributor() {
    let at = |d: f64| Direction::from_lon_lat(d.to_radians(), 0.).unwrap();
    for (center, values) in [
        (-2., [20., 0., 11.25, 1280. / 81.]),
        (-16., [0., 20., 0., 0.]),
    ] {
        let cap = Cap::new(at(center), 6f64.to_radians()).unwrap();
        for (lon, k) in [-2., -16., 1., 0.].into_iter().zip(values) {
            assert!((20. * cap.sample(at(lon)) - k).abs() < 1e-10);
        }
    }
}
