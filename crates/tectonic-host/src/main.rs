use bevy::{
    app::{App, Plugin, Update},
    camera::Camera,
    ecs::prelude::*,
};
use tectonic_core::{Fixture, Probe, Reading};

#[cfg(test)]
mod tests;

mod globe;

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

fn run_fixture() {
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

fn run_seeded_headless(seed: i64) -> Result<(), tectonic_core::initial_world::CreationError> {
    use tectonic_core::initial_world::InitialWorld;

    let world = InitialWorld::create(seed)?;
    let date = world.geometry().date();
    let fixed = world.locate(date, world.fixed_direction(), 0.0).unwrap();
    let tracked = world.follow(date, world.tracked_marker()).unwrap();
    println!(
        "{} · seed {seed}, {} model years, revision {}, {} regions",
        world.profile(),
        date.elapsed_years,
        date.revision,
        world.materials().len()
    );
    for (name, reading) in [("q₀", fixed), ("m₀", tracked.reading)] {
        let sample = &reading.sectors[0];
        println!(
            "{name}: region {}, material {}, plate {}, {:?} ground {:.1} m",
            sample.material.face.0,
            sample.material.id.0,
            sample.material.carrier.0,
            sample.material.crust,
            sample.ground_m
        );
    }
    Ok(())
}

fn main() -> std::process::ExitCode {
    use std::process::ExitCode;

    let args: Vec<_> = std::env::args().skip(1).collect();
    let (mode, seed) = match args.as_slice() {
        [] => {
            run_fixture();
            return ExitCode::SUCCESS;
        }
        [mode] if matches!(mode.as_str(), "--globe" | "--headless") => (mode.as_str(), Ok(0)),
        [mode, seed] if matches!(mode.as_str(), "--globe" | "--headless") => {
            (mode.as_str(), seed.parse::<i64>())
        }
        _ => {
            eprintln!("Usage: tectonic-host [--globe [SEED] | --headless [SEED]]");
            return ExitCode::from(2);
        }
    };
    let Ok(seed) = seed else {
        eprintln!("Enter a whole-number seed from 0 to 65,535.");
        return ExitCode::from(2);
    };
    let result = if mode == "--headless" {
        run_seeded_headless(seed)
    } else {
        globe::run(seed)
    };
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("Could not open seed {seed}: {:?}", error.reason);
            ExitCode::from(2)
        }
    }
}
