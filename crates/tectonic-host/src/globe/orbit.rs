use bevy::{math::DVec3, prelude::*};
use tectonic_core::geometry::Direction;

use super::session::Observation;

pub(super) const FIELD_OF_VIEW: f32 = 0.68;
const DEFAULT_DISTANCE: f32 = 3.8;
const MAX_PITCH: f32 = 87.0_f32.to_radians();
const PICK_HALF_WIDTH_PX: f32 = 2.0;

#[derive(Resource)]
pub(super) struct Orbit {
    yaw: f32,
    pitch: f32,
    distance: f32,
}

impl Orbit {
    pub fn new(home: Direction) -> Self {
        let mut orbit = Self {
            yaw: 0.0,
            pitch: 0.0,
            distance: DEFAULT_DISTANCE,
        };
        orbit.center(home);
        orbit
    }

    pub fn center(&mut self, direction: Direction) {
        let point = scene_point(direction);
        self.yaw = (-point.z).atan2(point.x);
        self.pitch = point.y.asin().clamp(-MAX_PITCH, MAX_PITCH);
    }

    pub fn rotate(&mut self, delta: Vec2) {
        self.yaw = (self.yaw - delta.x * 0.006).rem_euclid(std::f32::consts::TAU);
        self.pitch = (self.pitch + delta.y * 0.006).clamp(-MAX_PITCH, MAX_PITCH);
    }

    pub fn zoom(&mut self, steps: f32) {
        self.distance = (self.distance * (-0.14 * steps).exp()).clamp(1.55, 9.0);
    }

    pub fn transform(&self) -> Transform {
        let (sin_yaw, cos_yaw) = self.yaw.sin_cos();
        let (sin_pitch, cos_pitch) = self.pitch.sin_cos();
        let eye = Vec3::new(cos_pitch * cos_yaw, sin_pitch, -cos_pitch * sin_yaw);
        Transform::from_translation(eye * self.distance).looking_at(Vec3::ZERO, Vec3::Y)
    }
}

/// A right-handed display frame with north up. All core calls use the inverse.
pub(super) fn scene_point(direction: Direction) -> Vec3 {
    let [x, y, z] = direction.xyz();
    Vec3::new(x as f32, z as f32, -y as f32)
}

pub(super) fn pick(
    camera: &Camera,
    transform: &GlobalTransform,
    cursor: Vec2,
    physical_pixels_per_logical: f32,
    radius_m: f64,
) -> Option<Observation> {
    let ray = |pos| {
        camera
            .viewport_to_world(transform, pos)
            .ok()
            .map(|ray| ray.direction.as_dvec3().normalize())
    };
    let center = ray(cursor)?;
    let half_width = PICK_HALF_WIDTH_PX / physical_pixels_per_logical;
    let mut cone_angle: f64 = 0.0;
    for offset in [
        Vec2::ONE,
        -Vec2::ONE,
        Vec2::new(1.0, -1.0),
        Vec2::new(-1.0, 1.0),
    ] {
        cone_angle = cone_angle.max(angle(center, ray(cursor + offset * half_width)?));
    }
    sphere_observation(
        transform.translation().as_dvec3(),
        center,
        cone_angle,
        radius_m,
    )
}

pub(super) fn sphere_observation(
    eye: DVec3,
    ray: DVec3,
    cone_angle: f64,
    radius_m: f64,
) -> Option<Observation> {
    let toward = -eye.dot(ray);
    let impact_sq = eye.cross(ray).length_squared();
    if toward <= 0.0 || impact_sq >= 1.0 {
        return None;
    }
    let surface = (eye + (toward - (1.0 - impact_sq).sqrt()) * ray).normalize();
    let direction = Direction::from_xyz([surface.x, -surface.z, surface.y])?;
    let distance = eye.length();
    // Bound the surface motion for rays in the pixel cone. Incidence gets more
    // oblique toward the limb. Include a small margin for the f32 camera rays.
    let cone_angle = cone_angle + 4e-6;
    let widest = angle(-eye / distance, ray) + cone_angle;
    let angular_error = if widest < (1.0 / distance).asin() {
        let min_cos_incidence = (1.0 - (distance * widest.sin()).powi(2)).sqrt();
        distance * cone_angle / min_cos_incidence
    } else {
        // A cone crossing the limb can reach any point in this conservative cap.
        (1.0 / distance).acos() + angle(eye / distance, surface)
    };
    Some(Observation {
        direction,
        uncertainty_m: angular_error.min(std::f64::consts::PI) * radius_m,
    })
}

fn angle(a: DVec3, b: DVec3) -> f64 {
    a.cross(b).length().atan2(a.dot(b))
}
