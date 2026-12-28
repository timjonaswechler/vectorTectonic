use super::*;

const PROBES: [Probe; 2] = [Probe::A, Probe::B];

fn readings(app: &App, camera: Entity) -> Option<[Reading; 2]> {
    app.world().get::<View>(camera).unwrap().readings
}

#[test]
fn rebuilding_the_view_preserves_the_headless_answers() {
    let fixture = Fixture::sample();
    let expected = PROBES.map(|probe| fixture.read(probe));
    let mut app = host(fixture);
    let original = spawn_view(&mut app, PROBES);
    app.update();
    assert_eq!(readings(&app, original), Some(expected));

    app.world_mut().despawn(original);
    app.update();
    let session = app.world().resource::<Session>();
    assert_eq!(PROBES.map(|probe| session.0.read(probe)), expected);

    let rebuilt = spawn_view(&mut app, PROBES);
    assert_ne!(rebuilt, original);
    app.update();
    assert_eq!(readings(&app, rebuilt), Some(expected));
}

#[test]
fn switching_cameras_and_reversing_reads_preserve_the_headless_answers() {
    let fixture = Fixture::sample();
    let [a, b] = PROBES.map(|probe| fixture.read(probe));
    let mut app = host(fixture);
    let first = spawn_view(&mut app, PROBES);
    let second = spawn_view(&mut app, PROBES);
    app.world_mut().get_mut::<Camera>(second).unwrap().is_active = false;
    app.update();
    assert_eq!(readings(&app, first), Some([a, b]));
    assert_eq!(readings(&app, second), None);

    app.world_mut().get_mut::<Camera>(first).unwrap().is_active = false;
    app.world_mut().get_mut::<Camera>(second).unwrap().is_active = true;
    app.update();
    assert_eq!(readings(&app, first), None);
    assert_eq!(readings(&app, second), Some([a, b]));

    app.world_mut()
        .get_mut::<View>(second)
        .unwrap()
        .probes
        .reverse();
    app.update();
    assert_eq!(readings(&app, second), Some([b, a]));
}
