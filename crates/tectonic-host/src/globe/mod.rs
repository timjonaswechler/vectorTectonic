mod inspector;
mod orbit;
mod panel;
mod probe_report;
mod scene;
mod session;

#[cfg(test)]
mod tests;

use bevy::{
    camera::{CameraOutputMode, visibility::RenderLayers},
    light::GlobalAmbientLight,
    prelude::*,
    render::{
        render_resource::BlendState,
        view::{DebandDither, Tonemapping},
    },
    window::{WindowPlugin, WindowResizeConstraints},
};
use bevy_egui::{EguiGlobalSettings, EguiPlugin, EguiPrimaryContextPass, PrimaryEguiContext};
use std::path::Path;

use tectonic_core::initial_world::InitialWorld;

use orbit::{FIELD_OF_VIEW, Orbit};
use panel::PanelState;
pub(super) use probe_report::inspect;
use scene::{ContinentalMesh, DisplayDetail, Layer, ViewSettings, build_scene, visible_faces};
use session::GlobeSession;

#[derive(Component)]
struct GlobeCamera;

#[derive(Component)]
struct KeyLight;

#[derive(Component)]
struct GlobeMesh(usize);

pub(super) fn run(world: InitialWorld, path: Option<&Path>, show_mesh: bool) {
    let mut settings = ViewSettings::default();
    if show_mesh {
        settings.layer = Layer::Crust;
        settings.triangles = ContinentalMesh::Relief;
    }
    let panel = PanelState::new(i64::from(world.report().seed), path);
    let session = GlobeSession::from_world(world);
    let orbit = Orbit::new(session.world().fixed_direction());
    App::new()
        .insert_resource(orbit)
        .insert_resource(ClearColor(Color::srgb_u8(11, 20, 33)))
        .insert_resource(GlobalAmbientLight {
            color: Color::srgb_u8(199, 222, 255),
            brightness: 640.0,
            ..default()
        })
        .add_plugins(DefaultPlugins.set(WindowPlugin {
            primary_window: Some(Window {
                title: "vectorTectonic · Starting world".into(),
                resolution: (1240, 800).into(),
                resize_constraints: WindowResizeConstraints {
                    min_width: 900.0,
                    min_height: 630.0,
                    ..default()
                },
                ..default()
            }),
            ..default()
        }))
        .add_plugins(EguiPlugin::default())
        .add_systems(Startup, setup)
        .add_systems(Update, update_orbit)
        .insert_resource(session)
        .insert_resource(panel)
        .insert_resource(settings)
        .add_systems(Update, update_meshes.after(update_orbit))
        .add_systems(EguiPrimaryContextPass, panel::show)
        .run();
}

fn setup(
    mut commands: Commands,
    orbit: Res<Orbit>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    mut egui: ResMut<EguiGlobalSettings>,
) {
    egui.auto_create_primary_context = false;
    commands.spawn((
        GlobeCamera,
        Camera3d::default(),
        Projection::Perspective(PerspectiveProjection {
            fov: FIELD_OF_VIEW,
            near: 0.08,
            ..default()
        }),
        Tonemapping::None,
        DebandDither::Disabled,
        orbit.transform(),
    ));
    commands.spawn((
        PrimaryEguiContext,
        Camera2d,
        RenderLayers::none(),
        Camera {
            order: 1,
            output_mode: CameraOutputMode::Write {
                blend_state: Some(BlendState::ALPHA_BLENDING),
                clear_color: ClearColorConfig::None,
            },
            clear_color: ClearColorConfig::Custom(Color::NONE),
            ..default()
        },
    ));
    commands.spawn((
        KeyLight,
        DirectionalLight {
            color: Color::srgb_u8(255, 244, 224),
            illuminance: 4700.0,
            ..default()
        },
    ));
    let [r, g, b] = scene::rgb(scene::TRIANGLE_EDGE).to_array();
    let wire_color = Color::linear_rgb(r, g, b);
    for (index, (unlit, base_color)) in [
        (false, Color::WHITE),
        (true, Color::WHITE),
        (true, wire_color),
    ]
    .into_iter()
    .enumerate()
    {
        commands.spawn((
            GlobeMesh(index),
            Mesh3d::default(),
            MeshMaterial3d(materials.add(StandardMaterial {
                unlit,
                base_color,
                perceptual_roughness: 0.88,
                reflectance: 0.1,
                ..default()
            })),
        ));
    }
}

fn update_orbit(
    orbit: Res<Orbit>,
    mut camera: Single<&mut Transform, With<GlobeCamera>>,
    mut light: Single<&mut Transform, (With<KeyLight>, Without<GlobeCamera>)>,
) {
    if !orbit.is_changed() {
        return;
    }
    let camera_transform = orbit.transform();
    **camera = camera_transform;
    let offset = camera_transform.rotation * Vec3::new(-1.7, 2.2, 2.6);
    **light = Transform::from_translation(offset).looking_at(Vec3::ZERO, Vec3::Y);
}

fn update_meshes(
    session: Res<GlobeSession>,
    settings: Res<ViewSettings>,
    camera: Single<(&Camera, &Transform, &Projection), With<GlobeCamera>>,
    mut previous: Local<Option<(u64, ViewSettings, DisplayDetail)>>,
    mut meshes: ResMut<Assets<Mesh>>,
    mut surfaces: Query<(&GlobeMesh, &mut Mesh3d)>,
) {
    let world = session.world();
    let (camera, transform, projection) = *camera;
    let (Some(size), Projection::Perspective(lens)) = (camera.physical_viewport_size(), projection)
    else {
        return;
    };
    if size.min_element() == 0 {
        return;
    }
    let detail = DisplayDetail::new(transform.translation, size.y, lens.fov);
    let request = (session.generation, *settings, detail);
    if *previous == Some(request) {
        return;
    }
    let handles = build_scene(
        world,
        *settings,
        visible_faces(world, settings.hidden),
        detail,
    )
    .map(|mesh| {
        if mesh.count_vertices() == 0 {
            Handle::default()
        } else {
            meshes.add(mesh)
        }
    });
    for (index, mut mesh) in &mut surfaces {
        mesh.0 = handles[index.0].clone();
    }
    *previous = Some(request);
}
