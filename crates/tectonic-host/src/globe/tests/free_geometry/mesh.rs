use bevy::{math::DVec3, prelude::*};
use tectonic_core::geometry::{
    Direction,
    free_demo::{DemoWorld, REGION},
};

use crate::globe::{
    orbit::scene_point,
    scene::{MeshBuilder, rgb},
};

pub(super) const INTERIOR: u32 = 0x508c7b;
pub(super) const EXTERIOR: u32 = 0x29465f;

pub(super) type Triangle = [DVec3; 3];

pub(super) fn vector(direction: Direction) -> DVec3 {
    DVec3::from_array(direction.xyz())
}

pub(super) fn direction(vector: DVec3) -> Direction {
    Direction::from_xyz(vector.to_array()).expect("nonzero spherical point")
}

pub(super) fn subdivide([a, b, c]: Triangle, depth: u32, push: &mut impl FnMut(Triangle)) {
    if depth == 0 {
        push([a, b, c]);
        return;
    }
    let [ab, bc, ca] = [(a + b), (b + c), (c + a)].map(DVec3::normalize);
    for triangle in [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] {
        subdivide(triangle, depth - 1, push);
    }
}

fn contour(world: &DemoWorld) -> impl Iterator<Item = [Direction; 2]> + '_ {
    let surface = world.surface();
    surface.face(REGION).unwrap().loops[0].iter().map(|usage| {
        let edge = surface.edge(usage.edge).unwrap();
        let vertices = if usage.forward {
            [edge.start, edge.end]
        } else {
            [edge.end, edge.start]
        };
        vertices.map(|id| surface.vertex(id).unwrap().direction)
    })
}

pub(super) fn surface(world: &DemoWorld) -> Mesh {
    let mut surface = MeshBuilder::default();
    let center = vector(world.surface().face(REGION).unwrap().witness);
    let equator = |point: DVec3| (point - center * center.dot(point)).normalize();
    for [a, b] in contour(world) {
        let [a, b] = [a, b].map(vector);
        let [u, v] = [a, b].map(equator);
        // For this star-shaped fixture, rays from the interior witness partition
        // its hemisphere. The exterior continues from the same contour to the
        // equator of that hemisphere and then to the antipode.
        for (triangle, color) in [
            ([center, a, b], INTERIOR),
            ([a, u, v], EXTERIOR),
            ([a, v, b], EXTERIOR),
            ([-center, v, u], EXTERIOR),
        ] {
            let color = rgb(color);
            subdivide(triangle, 5, &mut |triangle| {
                surface.triangle(triangle.map(|point| (scene_point(direction(point)), color)));
            });
        }
    }
    surface.finish()
}
