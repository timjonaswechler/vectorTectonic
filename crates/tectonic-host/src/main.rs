use std::{ffi::OsString, path::PathBuf, process::ExitCode};

use bevy::{
    app::{App, Plugin, Update},
    camera::Camera,
    ecs::prelude::*,
};
use tectonic_core::{Fixture, Probe, Reading, initial_world::InitialWorld};

#[cfg(test)]
mod tests;

mod globe;
mod snapshot_file;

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

fn run_headless(world: &InitialWorld) {
    let date = world.geometry().date();
    let fixed = world.locate(date, world.fixed_direction(), 0.0).unwrap();
    let tracked = world.follow(date, world.tracked_marker()).unwrap();
    println!(
        "{} · seed {}, {} model years, revision {}, {} regions",
        world.profile(),
        world.report().seed,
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
            sample
                .material
                .carrier
                .known()
                .map_or_else(|| "unresolved".into(), |id| id.0.to_string()),
            sample.material.crust,
            sample.ground_m
        );
    }
}

const USAGE: &str = "Usage: tectonic-host [--globe [--mesh] | --headless [--inspect | --inspect-reverse]] [SEED [--save FILE] | --load FILE]";

enum Source {
    Seed(i64, Option<PathBuf>),
    Snapshot(PathBuf),
}

fn parse_source(args: &[OsString]) -> Result<Source, String> {
    if let [flag, path] = args
        && flag == "--load"
    {
        return Ok(Source::Snapshot(path.into()));
    }
    let seed = |arg: &OsString| -> Result<i64, String> {
        arg.to_str()
            .and_then(|value| value.parse::<i64>().ok())
            .ok_or_else(|| "Enter a whole-number seed from 0 to 65,535.".into())
    };
    match args {
        [] => Ok(Source::Seed(0, None)),
        [arg] => Ok(Source::Seed(seed(arg)?, None)),
        [flag, path] if flag == "--save" => Ok(Source::Seed(0, Some(path.into()))),
        [arg, flag, path] if flag == "--save" => Ok(Source::Seed(seed(arg)?, Some(path.into()))),
        _ => Err(USAGE.into()),
    }
}

fn open(source: Source) -> Result<(InitialWorld, Option<PathBuf>), String> {
    match source {
        Source::Seed(seed, output) => {
            let world = InitialWorld::create(seed)
                .map_err(|error| format!("Could not open seed {seed}: {:?}", error.reason))?;
            if let Some(path) = &output {
                snapshot_file::write(path, &world)
                    .map_err(|error| format!("Could not save {}: {error}", path.display()))?;
            }
            Ok((world, output))
        }
        Source::Snapshot(path) => {
            let world = snapshot_file::read(&path)
                .map_err(|error| format!("Could not load {}: {error}", path.display()))?;
            Ok((world, Some(path)))
        }
    }
}

fn main() -> ExitCode {
    let args: Vec<_> = std::env::args_os().skip(1).collect();
    let Some((mode, args)) = args.split_first() else {
        run_fixture();
        return ExitCode::SUCCESS;
    };
    if mode != "--headless" && mode != "--globe" {
        eprintln!("{USAGE}");
        return ExitCode::from(2);
    }
    let inspect = args
        .first()
        .and_then(|option| option.to_str())
        .filter(|option| {
            mode == "--headless" && matches!(*option, "--inspect" | "--inspect-reverse")
        });
    let show_mesh = mode == "--globe" && args.first().is_some_and(|arg| arg == "--mesh");
    let args = if inspect.is_some() || show_mesh {
        &args[1..]
    } else {
        args
    };
    let (world, path) = match parse_source(args).and_then(open) {
        Ok(session) => session,
        Err(error) => {
            eprintln!("{error}");
            return ExitCode::from(2);
        }
    };
    if let Some(inspect) = inspect {
        globe::inspect(&world, inspect == "--inspect-reverse");
    } else if mode == "--headless" {
        run_headless(&world);
    } else {
        globe::run(world, path.as_deref(), show_mesh);
    }
    ExitCode::SUCCESS
}
