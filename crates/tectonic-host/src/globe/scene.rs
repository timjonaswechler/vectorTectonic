use std::collections::BTreeSet;

use bevy::{asset::RenderAssetUsages, mesh::PrimitiveTopology, prelude::*};
use tectonic_core::{
    geometry::{Direction, FaceId, PlateMembership},
    initial_world::{
        CoreId, Crust, E, INITIAL_LEVEL_M, Inheritance, InitialWorld, Knowledge, LowerBank,
        Material, W,
    },
};

use super::orbit::scene_point;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub(super) enum Layer {
    Crust,
    Plates,
    Elevation,
    #[default]
    Water,
    Subduction,
    Heat,
    Weakness,
}

impl Layer {
    pub fn has_gradient(self, world: &InitialWorld) -> bool {
        self == Self::Weakness || (self == Self::Heat && world.thermal_field().is_some())
    }

    pub const ALL: [Self; 7] = [
        Self::Water,
        Self::Crust,
        Self::Plates,
        Self::Elevation,
        Self::Subduction,
        Self::Heat,
        Self::Weakness,
    ];

    pub fn label(self) -> &'static str {
        match self {
            Self::Crust => "Crust",
            Self::Plates => "Plates",
            Self::Elevation => "Elevation",
            Self::Water => "Water",
            Self::Subduction => "Subduction",
            Self::Heat => "Heat",
            Self::Weakness => "Weakness",
        }
    }

    pub fn legend(self, world: &InitialWorld) -> &'static [(&'static str, u32)] {
        let local = matches!(world.zones()[0].lower_bank, LowerBank::Local { .. });
        match self {
            Self::Crust => &[
                ("Oceanic", OCEANIC),
                ("Continental", CONTINENTAL),
                ("Crust boundary", CRUST_EDGE),
                ("West core", WEST_CORE),
                ("East core", EAST_CORE),
                ("Other cratons", OTHER_CORE),
            ],
            Self::Plates if local => &[
                ("P · known extent", PLATE_P),
                ("Plate unresolved", UNRESOLVED),
                ("Local contact", PLATE_EDGE),
            ],
            Self::Plates => &[
                ("P · main", PLATE_P),
                ("W · west ocean", PLATE_W),
                ("E · east ocean", PLATE_E),
            ],
            Self::Elevation => &[
                ("Deep floor", DEEP),
                ("0 m datum", DATUM),
                ("Highest ground", HIGHLAND),
            ],
            Self::Water => &[
                ("Deep sea", DEEP),
                ("Shallow sea", SHALLOW),
                ("Dry land", LAND),
                ("Shore", COAST),
            ],
            Self::Subduction if local => &[("Active front · teeth on upper side", FRONT)],
            Self::Subduction => &[
                ("Different carriers", PLATE_EDGE),
                ("Active front · teeth on upper side", FRONT),
            ],
            Self::Heat if world.thermal_field().is_some() => &[
                ("Cool · negative", 0x3271fa),
                ("Reference · 0", 0xbcbcbc),
                ("Warm · positive", 0xfa7132),
            ],
            Self::Weakness => &[("Unknown", UNRESOLVED)],
            Self::Heat => &[("0 K excess", NO_HEAT), ("+20 K excess", WARM)],
        }
    }

    fn color(self, world: &InitialWorld, material: &Material, point: Vertex, wet: bool) -> Vec3 {
        let limits = world.report();
        match self {
            Self::Crust => rgb(match (material.crust, material.core) {
                (Crust::Oceanic, _) => OCEANIC,
                (_, Some(CoreId::West)) => WEST_CORE,
                (_, Some(CoreId::East)) => EAST_CORE,
                (_, Some(CoreId::Additional(_))) => OTHER_CORE,
                _ => CONTINENTAL,
            }),
            Self::Plates => rgb(match material.carrier {
                PlateMembership::Known(W) => PLATE_W,
                PlateMembership::Known(E) => PLATE_E,
                PlateMembership::Known(_) => PLATE_P,
                PlateMembership::Unresolved(_) => UNRESOLVED,
            }),
            Self::Elevation if point.height < 0.0 => rgb(DATUM).lerp(
                rgb(DEEP),
                (point.height / f32::from(limits.deep_floor_m))
                    .clamp(0.0, 1.0)
                    .sqrt(),
            ),
            Self::Elevation => rgb(DATUM).lerp(
                rgb(HIGHLAND),
                (point.height / f32::from(limits.highland_m)).clamp(0.0, 1.0),
            ),
            Self::Water if wet => {
                let fraction =
                    ((SEA_LEVEL - point.height) / -f32::from(limits.deep_floor_m)).clamp(0.0, 1.0);
                rgb(SHALLOW).lerp(rgb(DEEP), fraction.powf(0.34))
            }
            Self::Water => rgb(LAND_EDGE).lerp(
                rgb(LAND),
                (point.height / f32::from(limits.highland_m)).clamp(0.0, 1.0),
            ),
            Self::Subduction => rgb(if material.crust == Crust::Continental {
                CONTINENTAL
            } else {
                OCEANIC
            }),
            Self::Weakness => {
                let p = point.ray.as_dvec3();
                let at = Direction::from_xyz([p.x, -p.z, p.y]).expect("finite surface ray");
                weakness_color(world.weakness(material.id, at).relative)
            }
            Self::Heat if world.thermal_field().is_some() => {
                let field = world.thermal_field().unwrap();
                let p = point.ray.as_dvec3();
                let at = Direction::from_xyz([p.x, -p.z, p.y]).expect("finite surface ray");
                heat_color(field.sample(at))
            }
            Self::Heat => rgb(
                if world
                    .anomalies()
                    .iter()
                    .any(|anomaly| anomaly.footprint == material.face)
                {
                    WARM
                } else {
                    NO_HEAT
                },
            ),
        }
    }
}

// Smooth diverging transfer in linear RGB. Preserve the sign around neutral.
pub(super) fn heat_color(value: f64) -> Vec3 {
    let t = (3.0 * value).tanh() as f32;
    Vec3::new(0.5 + 0.47 * t, 0.5 - 0.34 * t * t, 0.5 - 0.47 * t)
}

pub(super) fn weakness_color(value: Option<f64>) -> Vec3 {
    // Fixed scale across worlds. Separate the common 0.3–0.8 readings by
    // hue as well as brightness, without inventing material thresholds.
    const STOPS: [u32; 5] = [0x161e55, 0x305bc4, 0x14c6b1, 0xffad39, 0xe22553];
    let Some(value) = value else {
        return rgb(UNRESOLVED);
    };
    let t = value.clamp(0., 1.) as f32 * 4.;
    let i = (t as usize).min(3);
    rgb(STOPS[i]).lerp(rgb(STOPS[i + 1]), t - i as f32)
}

const OCEANIC: u32 = 0x264757;
const CONTINENTAL: u32 = 0x508777;
const OTHER_CORE: u32 = 0xc3bb84;
const WEST_CORE: u32 = 0xf0c685;
const EAST_CORE: u32 = 0xd88760;
pub(super) const TRIANGLE_EDGE: u32 = 0x142932;
const UNRESOLVED: u32 = 0x344452;
const PLATE_P: u32 = 0x588f8a;
const PLATE_W: u32 = 0x4f699a;
const PLATE_E: u32 = 0xa26778;
const DEEP: u32 = 0x18344e;
const SHALLOW: u32 = 0x368a9f;
const DATUM: u32 = 0x78b5a3;
const HIGHLAND: u32 = 0xe7d294;
const LAND_EDGE: u32 = 0xa2b488;
const LAND: u32 = 0x6da184;
const COAST: u32 = 0x89c4bb;
const CRUST_EDGE: u32 = 0x9dbdb0;
const PLATE_EDGE: u32 = 0xa1ced5;
const FRONT: u32 = 0xffc583;
const NO_HEAT: u32 = 0x344c62;
const WARM: u32 = 0xf7a06e;
const GRID: u32 = 0x456071;
const SEA_LEVEL: f32 = INITIAL_LEVEL_M as f32;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub(super) enum ContinentalMesh {
    #[default]
    Off,
    Relief,
    Display,
}

#[derive(Resource, Clone, Copy, PartialEq, Eq)]
pub(super) struct ViewSettings {
    pub layer: Layer,
    pub grid: bool,
    pub triangles: ContinentalMesh,
    pub hidden: Option<FaceId>,
}

impl Default for ViewSettings {
    fn default() -> Self {
        Self {
            layer: Layer::default(),
            grid: false,
            triangles: ContinentalMesh::Off,
            hidden: None,
        }
    }
}

pub(super) fn visible_faces(
    world: &InitialWorld,
    hide: Option<FaceId>,
) -> impl DoubleEndedIterator<Item = FaceId> + '_ {
    world
        .materials()
        .iter()
        .map(|material| material.face)
        .filter(move |face| Some(*face) != hide)
}

/// All meshes are replaceable projections of the initial state. The visible
/// region list deliberately never enters the selection adapter.
pub(super) fn build_scene(
    world: &InitialWorld,
    settings: ViewSettings,
    regions: impl IntoIterator<Item = FaceId>,
    detail: DisplayDetail,
) -> [Mesh; 3] {
    let ViewSettings {
        layer,
        grid,
        triangles,
        ..
    } = settings;
    let mut detail = detail;
    detail.gradient = layer.has_gradient(world);
    let mut wire = Vec::new();
    let geometry = world.geometry();
    // Narrow damage profiles can cross several colors inside one facet.
    // Use the same split predicate on both sides of every material seam.
    let mut belts = Vec::new();
    if layer == Layer::Weakness {
        for material in world.materials() {
            let at = geometry.face(material.face).unwrap().witness;
            if let Knowledge::Known(state) | Knowledge::Assumed(state) =
                world.weakness(material.id, at).inputs.inheritance
                && let Inheritance::CollisionBelt {
                    normal,
                    healed: false,
                } = state
            {
                belts.push(scene_point(normal));
            }
        }
    }
    let mut surface = MeshBuilder::default();
    let mut lines = MeshBuilder::default();
    let mut edges = BTreeSet::new();
    for face in regions {
        let material = world.material(face).expect("a view has an inventory face");
        let overlay = if layer == Layer::Crust && material.crust == Crust::Continental {
            triangles
        } else {
            ContinentalMesh::Off
        };
        for triangle in world.ground_triangles(face) {
            let triangle = triangle.map(|point| {
                let [x, y, z] = point.ray;
                Vertex {
                    ray: Vec3::new(x as f32, z as f32, -y as f32),
                    height: point.height_m as f32,
                }
            });
            if overlay == ContinentalMesh::Relief {
                let [a, b, c] = triangle.map(|p| p.ray);
                for (u, v) in [(a, b), (b, c), (c, a)] {
                    lines.arc(u, v, 0.0022, TRIANGLE_EDGE, 1.0006);
                }
            }
            let mut draw = |triangle, wet| {
                detail.tessellate(triangle, &belts, &mut |triangle| {
                    let vertices = triangle.map(|point| {
                        (
                            point.ray.normalize(),
                            layer.color(world, material, point, wet),
                        )
                    });
                    if overlay == ContinentalMesh::Display {
                        // Trace the exact rendered facets. A small lift prevents depth fighting.
                        let [a, b, c] = vertices.map(|(p, _)| (p * 1.0001).to_array());
                        wire.extend([a, b, b, c, c, a]);
                    }
                    surface.triangle(vertices);
                });
            };
            if layer == Layer::Water {
                for wet in [false, true] {
                    let (vertices, count) = clip_at_sea_level(triangle, wet);
                    for i in 1..count.saturating_sub(1) {
                        draw([vertices[0], vertices[i], vertices[i + 1]], wet);
                    }
                }
                let [a, b, c] = triangle;
                let crossing: Vec<_> = [(a, b), (b, c), (c, a)]
                    .into_iter()
                    .filter(|(u, v)| (u.height < SEA_LEVEL) != (v.height < SEA_LEVEL))
                    .map(|(u, v)| sea_level_intersection(u, v).ray)
                    .collect();
                if let [a, b] = *crossing {
                    lines.arc(a, b, 0.0026, COAST, 1.001);
                }
            } else {
                draw(triangle, false);
            }
        }
        edges.extend(
            geometry
                .face(face)
                .unwrap()
                .loops
                .iter()
                .flatten()
                .map(|side| side.edge),
        );
    }

    for &edge_id in &edges {
        let edge = geometry.edge(edge_id).unwrap();
        let endpoints =
            [edge.start, edge.end].map(|id| scene_point(geometry.vertex(id).unwrap().direction));
        let [left, right] = geometry.incidence(edge_id).unwrap();
        let plate_contact = geometry
            .face(left.face)
            .unwrap()
            .carrier
            .same_plate(geometry.face(right.face).unwrap().carrier)
            == Some(false);
        if plate_contact && matches!(layer, Layer::Plates | Layer::Subduction) {
            lines.arc(endpoints[0], endpoints[1], 0.0040, PLATE_EDGE, 1.001);
        } else if layer == Layer::Crust
            && world.material(left.face).unwrap().crust != world.material(right.face).unwrap().crust
        {
            lines.arc(endpoints[0], endpoints[1], 0.0030, CRUST_EDGE, 1.001);
        } else if grid && layer == Layer::Crust {
            lines.arc(endpoints[0], endpoints[1], 0.0028, GRID, 1.0012);
        }
    }

    if matches!(layer, Layer::Plates | Layer::Subduction) {
        for segment in world
            .zones()
            .iter()
            .filter(|zone| {
                layer == Layer::Subduction || matches!(zone.lower_bank, LowerBank::Local { .. })
            })
            .flat_map(|zone| &zone.segments)
        {
            let edge_id = segment.traversal.edge;
            if !edges.contains(&edge_id) {
                continue;
            }
            let [a, b] = [0.0, 1.0]
                .map(|fraction| scene_point(segment.direction(geometry, fraction).unwrap()));
            // The core can resolve arcs whose endpoints coincide in scene coordinates.
            let chord = b - a;
            let Some(tangent) = chord.try_normalize() else {
                continue;
            };
            if layer == Layer::Plates {
                lines.arc(a, b, 0.0040, PLATE_EDGE, 1.001);
                continue;
            }
            lines.arc(a, b, 0.0065, FRONT, 1.002);
            const TOOTH_HALF_LENGTH: f32 = 0.013;
            if chord.length() < 2.0 * TOOTH_HALF_LENGTH {
                continue;
            }
            let Some(center) = (a + b).try_normalize() else {
                continue;
            };
            let upper = scene_point(segment.lower_to_upper);
            lines.triangle([
                (
                    (center - TOOTH_HALF_LENGTH * tangent).normalize() * 1.002,
                    rgb(FRONT),
                ),
                (
                    (center + TOOTH_HALF_LENGTH * tangent).normalize() * 1.002,
                    rgb(FRONT),
                ),
                ((center + 0.022 * upper).normalize() * 1.002, rgb(FRONT)),
            ]);
        }
    }
    let wire = Mesh::new(PrimitiveTopology::LineList, RenderAssetUsages::default())
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, wire);
    [surface.finish(), lines.finish(), wire]
}

#[derive(Clone, Copy)]
struct Vertex {
    ray: Vec3,
    height: f32,
}

impl Vertex {
    fn lerp(self, other: Self, fraction: f32) -> Self {
        Self {
            ray: self.ray.lerp(other.ray, fraction),
            height: self.height.lerp(other.height, fraction),
        }
    }
}

/// The orbit looks at the origin. Bucket the eye so small drags reuse meshes.
/// Each bucket includes an allowance for the full range of camera positions.
#[derive(Clone, Copy, PartialEq)]
pub(super) struct DisplayDetail {
    axis: Vec3,
    distance: f32,
    focal_px: f32,
    gradient: bool,
}

impl DisplayDetail {
    const FIELD_SAGITTA: f32 = 0.0004;
    // The full sphere at field interpolation resolution, independent of the camera.
    pub const FIELD_BASE: Self = Self {
        axis: Vec3::X,
        distance: 1.55,
        focal_px: 0.,
        gradient: true,
    };

    pub fn for_field(self) -> Self {
        // For every edge short enough to pass the gradient check, bound
        // nearest by 1 + sagitta. If even this edge passes, every orbit
        // orientation gives exactly the same mesh.
        let depth = (self.distance - 1. - Self::FIELD_SAGITTA - 0.1).max(0.55);
        if self.focal_px * (self.distance + 0.055) * Self::FIELD_SAGITTA <= 0.49 * depth * depth {
            Self::FIELD_BASE
        } else {
            Self {
                gradient: true,
                ..self
            }
        }
    }

    pub fn new(eye: Vec3, height: u32, vertical_fov: f32) -> Self {
        let eye = (eye * 16.).round() / 16.;
        Self {
            gradient: false,
            axis: eye.normalize(),
            distance: eye.length(),
            focal_px: height as f32 * 0.5 / (vertical_fov * 0.5).tan(),
        }
    }

    fn split(self, a: Vec3, b: Vec3, belts: &[Vec3]) -> bool {
        // The spherical arc lies within sagitta of the chord. Radial projection
        // moves a point by at most focal * distance * sagitta / min_depth².
        // Eye rounding moves the eye by < .055 and the unit axis by < .04
        // over the orbit's distance range [1.55, 9].
        let sagitta = 1. - (a + b).length() * 0.5;
        let nearest = self.axis.dot(a).max(self.axis.dot(b)) + sagitta;
        let depth = (self.distance - nearest - 0.1).max(0.55);
        // Keep interpolation accurate even on the far hemisphere.
        (self.gradient && sagitta > Self::FIELD_SAGITTA)
            || self.focal_px * (self.distance + 0.055) * sagitta > 0.49 * depth * depth
            // At the field resolution the half chord is below 0.029.
            // Cover the profile's 0.2 half-width plus this margin.
            || belts.iter().any(|n| n.dot((a+b)*0.5).abs() <= 0.23 && n.dot(a-b).abs() > 0.008)
    }

    // Only the two endpoints decide whether to split an edge. Adjacent faces
    // therefore produce identical sequences even with different third vertices.
    fn tessellate(self, mut t: [Vertex; 3], belts: &[Vec3], emit: &mut impl FnMut([Vertex; 3])) {
        let [a, b, c] = t.map(|p| p.ray.normalize());
        let mut split = [
            self.split(a, b, belts),
            self.split(b, c, belts),
            self.split(c, a, belts),
        ];
        if !split.contains(&true) {
            emit(t);
            return;
        }
        if split.contains(&false) {
            while !split[0] || split[2] {
                t.rotate_left(1);
                split.rotate_left(1);
            }
        }
        let [a, b, c] = t;
        // Interpolate on the support plane before normalizing for display.
        let mid = |a: Vertex, b: Vertex| Vertex {
            ray: (a.ray + b.ray) * 0.5,
            height: (a.height + b.height) * 0.5,
        };
        let ab = mid(a, b);
        let mut draw = |child| self.tessellate(child, belts, emit);
        if !split[1] {
            draw([a, ab, c]);
            draw([ab, b, c]);
            return;
        }
        let bc = mid(b, c);
        draw([ab, b, bc]);
        if split[2] {
            let ca = mid(c, a);
            draw([a, ab, ca]);
            draw([ca, bc, c]);
            draw([ab, bc, ca]);
        } else if a.ray.normalize().dot(bc.ray.normalize())
            >= ab.ray.normalize().dot(c.ray.normalize())
        {
            draw([a, ab, bc]);
            draw([a, bc, c]);
        } else {
            draw([a, ab, c]);
            draw([ab, bc, c]);
        }
    }
}

fn sea_level_intersection(from: Vertex, to: Vertex) -> Vertex {
    // Always interpolate uphill, including on the opposite incident side.
    let (from, to) = if from.height < to.height {
        (from, to)
    } else {
        (to, from)
    };
    if to.height == SEA_LEVEL {
        return to;
    }
    let mut crossing = from.lerp(to, (SEA_LEVEL - from.height) / (to.height - from.height));
    crossing.height = SEA_LEVEL;
    crossing
}

fn clip_at_sea_level([a, b, c]: [Vertex; 3], wet: bool) -> ([Vertex; 4], usize) {
    // S0 validation guarantees that all strictly submerged pieces join the sea.
    let inside = |point: Vertex| (point.height < SEA_LEVEL) == wet;
    let mut result = [a; 4];
    let mut count = 0;
    for (from, to) in [(a, b), (b, c), (c, a)] {
        if inside(from) {
            result[count] = from;
            count += 1;
        }
        if inside(from) != inside(to)
            && (wet || (from.height != SEA_LEVEL && to.height != SEA_LEVEL))
        {
            result[count] = sea_level_intersection(from, to);
            count += 1;
        }
    }
    (result, count)
}

#[derive(Default)]
pub(super) struct MeshBuilder {
    positions: Vec<[f32; 3]>,
    normals: Vec<[f32; 3]>,
    colors: Vec<[f32; 4]>,
}

impl MeshBuilder {
    pub fn triangle(&mut self, mut vertices: [(Vec3, Vec3); 3]) {
        let [a, b, c] = vertices.map(|(point, _)| point);
        if (b - a).cross(c - a).dot(a) < 0.0 {
            vertices.swap(1, 2);
        }
        for (point, color) in vertices {
            self.positions.push(point.to_array());
            self.normals.push(point.normalize().to_array());
            self.colors.push(color.extend(1.0).to_array());
        }
    }

    pub fn arc(&mut self, start: Vec3, end: Vec3, width: f32, hex: u32, radius: f32) {
        let start = start.normalize();
        let end = end.normalize();
        let cross = start.cross(end);
        let Some(normal) = cross.try_normalize() else {
            return;
        };
        let angle = cross.length().atan2(start.dot(end));
        // This step limits the unit-sphere sagitta to 0.000313. The
        // strip widths add less than 0.00005, within the existing
        // radial clearance above the unit surface.
        const MAX_STEP_RAD: f32 = 0.05;
        let sections = (angle / MAX_STEP_RAD).ceil() as u32;
        let tangent = normal.cross(start);
        let offset = normal * (width * 0.5);
        let color = rgb(hex);
        let sides = |point: Vec3| {
            [point - offset, point + offset].map(|vertex| (vertex.normalize() * radius, color))
        };
        let interior = (1..sections).map(|i| {
            let (sin, cos) = (angle * i as f32 / sections as f32).sin_cos();
            start * cos + tangent * sin
        });
        let mut last = sides(start);
        for point in interior.chain([end]) {
            let next = sides(point);
            self.triangle([last[0], next[0], next[1]]);
            self.triangle([last[0], next[1], last[1]]);
            last = next;
        }
    }

    pub fn finish(self) -> Mesh {
        Mesh::new(
            PrimitiveTopology::TriangleList,
            RenderAssetUsages::default(),
        )
        .with_inserted_attribute(Mesh::ATTRIBUTE_POSITION, self.positions)
        .with_inserted_attribute(Mesh::ATTRIBUTE_NORMAL, self.normals)
        .with_inserted_attribute(Mesh::ATTRIBUTE_COLOR, self.colors)
    }
}

pub(super) fn rgb(hex: u32) -> Vec3 {
    let color = Color::srgb_u8((hex >> 16) as u8, (hex >> 8) as u8, hex as u8).to_linear();
    Vec3::new(color.red, color.green, color.blue)
}

#[test]
fn narrow_weakness_band_preserves_color_between_samples() {
    use tectonic_core::{
        MaterialId,
        initial_world::{Composition, MaterialProperties},
    };
    let axis = Direction::from_xyz([0., 0., 1.]).unwrap();
    let properties = MaterialProperties {
        portion: MaterialId(1),
        composition: Knowledge::Assumed(Composition::Mafic),
        inheritance: Knowledge::Assumed(Inheritance::CollisionBelt {
            normal: axis,
            healed: false,
        }),
    };
    let color = |p: Vec3| {
        let d = Direction::from_xyz([p.x as f64, -p.z as f64, p.y as f64]).unwrap();
        weakness_color(properties.sample(d).relative)
    };
    let detail = DisplayDetail::FIELD_BASE;
    let mut worst = 0_f32;
    for i in 0..21 {
        let y = i as f32 * 0.01;
        let tri = [(y, 0.), (y + 0.045, 0.), (y + 0.024, 0.02)].map(|(h, z)| Vertex {
            ray: Vec3::new(1., h, z).normalize(),
            height: 0.,
        });
        detail.tessellate(tri, &[scene_point(axis)], &mut |[a, b, c]| {
            let interpolated = (color(a.ray) + color(b.ray) + color(c.ray)) / 3.;
            let expected = color(a.ray + b.ray + c.ray);
            worst = worst.max((interpolated - expected).abs().max_element());
        });
    }
    assert!(worst <= 0.025, "centroid channel error {worst}");
}
