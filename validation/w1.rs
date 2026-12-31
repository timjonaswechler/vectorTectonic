// Included beside the W3 helpers only in the integrated validation executable.
use tectonic_core::{
    geometry::{Date, PlateGap, PlateMembership},
    initial_world::{Composition, Inheritance, Knowledge, Origin, P, ReadError, UnknownReason},
};

fn check_start(w: &InitialWorld) {
    assert_eq!(w.profile(), "model-c-vector-v9");
    assert_eq!(w.geometry().date(), DATE);
    assert_eq!(w.thermal_field().unwrap().date(), DATE);
    assert!(w.events().is_empty());
    assert!(w.zones().iter().all(|z| z.date == DATE));
    assert!(w.slabs().iter().all(|s| s.date == DATE));
    for requested in [
        Date {
            elapsed_years: 1,
            ..DATE
        },
        Date {
            revision: 1,
            ..DATE
        },
    ] {
        let error = ReadError::UnavailableDate {
            requested,
            available: DATE,
        };
        assert_eq!(w.locate(requested, w.fixed_direction(), 0.), Err(error));
        assert_eq!(w.follow(requested, w.tracked_marker()), Err(error));
    }
}

fn sites(w: &InitialWorld) -> (Vec<Direction>, f64) {
    let point = |xyz| Direction::from_xyz(xyz).unwrap();
    let mut sites = vec![
        point([0., 0., 1.]),
        point([1., 0., 0.]),
        point([0., 0., -1.]),
    ];
    sites.extend(probe_report::probes(w).into_iter().map(|(_, p)| p));
    for m in w.materials() {
        let p = w.geometry().face(m.face).unwrap().witness;
        assert_eq!(w.locate(DATE, p, 0.).unwrap().sectors[0].material, *m);
        sites.push(p);
    }
    let mut worst = 0_f64;
    for z in w.zones() {
        for s in &z.segments {
            let mid = s.direction(w.geometry(), 0.5).unwrap();
            sites.push(mid);
            let heat = |p| w.locate(DATE, p, 0.).unwrap().relative_heat.unwrap();
            for sign in [-1., 1.] {
                let bank = point(std::array::from_fn(|i| {
                    mid.xyz()[i] + sign * 1e-6 * s.lower_to_upper.xyz()[i]
                }));
                worst = worst.max((heat(bank) - heat(mid)).abs());
                sites.push(bank);
            }
        }
    }
    assert!(worst <= std::f64::consts::PI * 1e-6 + 1e-12);
    (sites, worst)
}

fn verify_site(w: &InitialWorld, p: Direction) -> tectonic_core::initial_world::Reading {
    let r = w.locate(DATE, p, 0.).unwrap();
    assert_eq!((r.identity, r.date), (w.identity(), DATE));
    assert_eq!(r.relative_heat, Some(w.thermal_field().unwrap().sample(p)));
    assert!(!r.sectors.is_empty());
    for side in &r.sectors {
        let m = &side.material;
        assert_eq!(m.origin, Origin::InitialInventory);
        assert_eq!(
            m.formation_year,
            Knowledge::Unknown(UnknownReason::OmittedPrehistory)
        );
        assert_eq!(
            m.prior_strain,
            Knowledge::Unknown(UnknownReason::OmittedPrehistory)
        );
        assert_eq!(m.stored_stress_pa, Knowledge::Assumed(0.));
        assert_eq!(side.last_event, None);
        let ocean = m.crust == Crust::Oceanic;
        let unresolved = PlateMembership::Unresolved(PlateGap::InheritedOceanBoundariesUnrecorded);
        assert_eq!(
            m.carrier,
            if ocean {
                unresolved
            } else {
                PlateMembership::Known(P)
            }
        );
        let x = side.weakness;
        assert_eq!(x.inputs.portion, m.id);
        let (composition, weight) = if ocean {
            (Composition::Mafic, 0.2)
        } else {
            (Composition::Felsic, 0.6)
        };
        assert_eq!(x.inputs.composition, Knowledge::Assumed(composition));
        let (state, damage) = if ocean || m.core.is_some() {
            (Inheritance::Intact, 0.)
        } else {
            (
                Inheritance::Diffuse {
                    increasing_toward: Direction::from_xyz([0., 1., 0.]).unwrap(),
                },
                (1. + p.xyz()[1]) / 2.,
            )
        };
        assert_eq!(x.inputs.inheritance, Knowledge::Assumed(state));
        assert!((x.damage.unwrap() - damage).abs() < 1e-12);
        assert!((x.relative.unwrap() - (weight + damage) / 2.).abs() < 1e-12);
    }
    r
}

#[test]
fn integrated() {
    for seed in seeds() {
        eprintln!("integrated {seed}");
        let w = InitialWorld::create(seed).unwrap();
        let bytes = w.snapshot().unwrap();
        assert_eq!(bytes, std::fs::read(seed.to_string()).unwrap());
        check_start(&w);
        let (points, delta) = sites(&w);
        let expected: Vec<_> = points.iter().map(|&p| verify_site(&w, p)).collect();
        let mut session = GlobeSession::from_world(InitialWorld::resume(&bytes).unwrap());
        let reverse = |world: &InitialWorld| {
            check_start(world);
            for r in expected.iter().rev() {
                assert_eq!(&verify_site(world, r.direction), r);
            }
            assert_eq!(world.snapshot().unwrap(), bytes);
        };
        reverse(session.world());
        let mut uncertain = 0;
        let tip = w.zones()[0].probe_directions(w.geometry()).unwrap()[1];
        for (i, layer) in [
            Layer::Subduction,
            Layer::Heat,
            Layer::Weakness,
            Layer::Plates,
        ]
        .into_iter()
        .enumerate()
        {
            let pose = poses(&w, tip)[i];
            let local = (i == 1 || i == 2).then_some(tip);
            assert_eq!(session.world().local_relief(local), w.local_relief(local));
            let original = scene_at(&w, layer, pose, None);
            let restored = scene_at(session.world(), layer, pose, None);
            for (a, b) in original.iter().zip(&restored) {
                for key in [Mesh::ATTRIBUTE_POSITION, Mesh::ATTRIBUTE_COLOR] {
                    assert_eq!(
                        a.attribute(key).map(|v| v.get_bytes()),
                        b.attribute(key).map(|v| v.get_bytes())
                    );
                }
            }
            uncertain += usize::from(pick(pose, &mut session, &w));
            reverse(session.world());
        }
        let count = points.len();
        println!(
            r#"W3 {{"seed":{seed},"sites":{count},"bank_delta":{delta},"uncertain":{uncertain}}}"#
        );
    }
}
