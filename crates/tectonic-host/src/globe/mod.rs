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
    tasks::{AsyncComputeTaskPool, Task, futures::check_ready},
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
        .add_systems(Update, (update_meshes.after(update_orbit), update_lighting))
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

// Scalar colors must match the legend even near the limb of the globe.
fn update_lighting(
    settings: Res<ViewSettings>,
    surfaces: Query<(&GlobeMesh, &MeshMaterial3d<StandardMaterial>)>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    let unlit = matches!(settings.layer, Layer::Heat | Layer::Weakness);
    for (index, handle) in &surfaces {
        if index.0 == 0 && materials.get(handle.id()).is_some_and(|m| m.unlit != unlit) {
            materials.get_mut(handle.id()).unwrap().unlit = unlit;
        }
    }
}

type SceneKey = (u64, ViewSettings, DisplayDetail);

#[derive(Default)]
struct SceneCache {
    shown: Option<SceneKey>,
    requested: Option<SceneKey>,
    pending: Option<(SceneKey, Task<[Mesh; 3]>)>,
}

fn update_meshes(
    session: Res<GlobeSession>,
    settings: Res<ViewSettings>,
    camera: Single<(&Camera, &Transform, &Projection), With<GlobeCamera>>,
    mut cache: Local<SceneCache>,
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
    let view = *settings;
    let field = view.layer.has_gradient(world);
    let mut detail = DisplayDetail::new(transform.translation, size.y, lens.fov);
    if field {
        detail = detail.for_field();
    }
    let request = (session.generation, view, detail);
    let stable = cache.requested.replace(request) == Some(request);
    let ready = cache
        .pending
        .as_mut()
        .and_then(|(_, task)| check_ready(task));
    if let Some(scene) = ready {
        let (key, _) = cache.pending.take().unwrap();
        if key == request {
            install_meshes(scene, &mut meshes, &mut surfaces);
            cache.shown = Some(key);
            return;
        }
    }
    if cache.shown == Some(request) {
        return;
    }
    if field {
        if cache
            .shown
            .is_some_and(|(generation, old, _)| generation == session.generation && old == view)
        {
            // While orbiting, keep the same field on screen. Only refine
            // a settled view, with at most one background build in flight.
            if stable && cache.pending.is_none() {
                let world = session.shared_world();
                let task = AsyncComputeTaskPool::get().spawn(async move {
                    build_scene(&world, view, visible_faces(&world, view.hidden), detail)
                });
                cache.pending = Some((request, task));
            }
            return;
        }
        // A new world, layer or visibility change needs the correct data now.
        detail = DisplayDetail::FIELD_BASE;
    }
    let scene = build_scene(world, view, visible_faces(world, view.hidden), detail);
    install_meshes(scene, &mut meshes, &mut surfaces);
    cache.shown = Some((session.generation, view, detail));
}

fn install_meshes(
    scene: [Mesh; 3],
    meshes: &mut Assets<Mesh>,
    surfaces: &mut Query<(&GlobeMesh, &mut Mesh3d)>,
) {
    let handles = scene.map(|mesh| {
        if mesh.count_vertices() == 0 {
            Handle::default()
        } else {
            meshes.add(mesh)
        }
    });
    for (index, mut mesh) in surfaces {
        mesh.0 = handles[index.0].clone();
    }
}
