use bevy_app::{App, Plugin, Update};
use bevy_camera::Camera;
use bevy_ecs::prelude::*;
use tectonic_core::{Fixture, Probe, Reading};

#[cfg(test)]
mod tests;

#[derive(Resource)]
struct Session(Fixture);

#[derive(Component)]
struct View {
    probes: [Probe; 2],
    readings: Option<[Reading; 2]>,
}

struct TectonicPlugin;

impl Plugin for TectonicPlugin {
    fn build(&self, app: &mut App) {
        app.add_systems(Update, refresh_views);
    }
}

fn refresh_views(session: Res<Session>, mut views: Query<(&Camera, &mut View)>) {
    for (camera, mut view) in &mut views {
        view.readings = camera
            .is_active
            .then(|| view.probes.map(|probe| session.0.read(probe)));
    }
}

fn host(fixture: Fixture) -> App {
    let mut app = App::new();
    app.insert_resource(Session(fixture))
        .add_plugins(TectonicPlugin);
    app
}

fn spawn_view(app: &mut App, probes: [Probe; 2]) -> Entity {
    app.world_mut()
        .spawn((
            Camera::default(),
            View {
                probes,
                readings: None,
            },
        ))
        .id()
}

fn main() {
    let mut app = host(Fixture::sample());
    let camera = spawn_view(&mut app, [Probe::A, Probe::B]);
    app.update();

    let view = app.world().get::<View>(camera).unwrap();
    println!("Test fixture (hand-built)");
    for (probe, reading) in view.probes.into_iter().zip(view.readings.unwrap()) {
        println!(
            "{probe:?}: material {}, {} model years, revision {}",
            reading.material.0, reading.elapsed_years, reading.revision
        );
    }
}
