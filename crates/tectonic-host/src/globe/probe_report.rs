use tectonic_core::{
    geometry::Direction,
    initial_world::{Crust, InitialWorld},
};

use super::session::{FRONT_PROBES, Witness};

pub(super) fn remote_ocean() -> Direction {
    Direction::from_xyz([-1.0, 0.0, 0.0]).unwrap()
}

pub(super) fn probes(world: &InitialWorld) -> Vec<(String, Direction)> {
    let mut points = vec![
        ("q₀".into(), Witness::Interior.direction(world)),
        ("Remote ocean".into(), remote_ocean()),
        ("Shared edge".into(), Witness::Edge.direction(world)),
        ("Junction".into(), Witness::Vertex.direction(world)),
    ];
    if let Some(at) = shelf(world) {
        points.push(("Shelf".into(), at));
    }
    for zone in world.zones() {
        let directions = zone.segments[0]
            .probe_directions(world.geometry())
            .expect("validated vector front");
        for (name, direction) in FRONT_PROBES.into_iter().zip(directions) {
            points.push((format!("{:?} front {name}", zone.id), direction));
        }
    }
    points
}

pub(super) fn shelf(world: &InitialWorld) -> Option<Direction> {
    let geometry = world.geometry();
    let coast = world.materials().iter().filter(|region| {
        region.crust == Crust::Continental
            && geometry.face(region.face).unwrap().loops.len() == 1
            && geometry
                .edge_neighbors(region.face)
                .unwrap()
                .into_iter()
                .any(|id| world.material(id).unwrap().crust == Crust::Oceanic)
    });
    coast
        .flat_map(|region| world.ground_triangles(region.face))
        .find_map(|[high, low1, low2]| {
            let low = (low1.height_m + low2.height_m) / 2.0;
            if !(low < -60.0 && -60.0 < high.height_m) {
                return None;
            }
            let fraction = (high.height_m + 60.0) / (high.height_m - low);
            Direction::from_xyz(std::array::from_fn(|i| {
                (1.0 - fraction) * high.ray[i] + fraction * (low1.ray[i] + low2.ray[i]) / 2.0
            }))
        })
}

pub(crate) fn inspect(world: &InitialWorld, reverse: bool) {
    let date = world.geometry().date();
    let identity = world.identity();
    println!(
        "{} · history {} · branch {} · {} m radius · {date:?} · events {:?}",
        world.profile(),
        identity.history.0,
        identity.branch.0,
        world.geometry().radius_m(),
        world.events(),
    );
    let mut points = probes(world);
    let print_marker = || {
        let marker = world.tracked_marker();
        println!("m₀: {:?}", world.follow(date, marker).unwrap());
    };
    if reverse {
        points.reverse();
        print_marker();
    }
    for (name, at) in points {
        println!("{name}: {:?}", world.locate(date, at, 0.0).unwrap());
    }
    if !reverse {
        print_marker();
    }
}
