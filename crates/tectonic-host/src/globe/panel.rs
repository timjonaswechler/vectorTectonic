use std::path::Path;

use bevy::{camera::Viewport, prelude::*, window::PrimaryWindow};
use bevy_egui::{EguiContexts, egui};
use egui::{Color32, Frame, Layout, Margin, RichText, Stroke};

use super::{
    GlobeCamera, inspector,
    orbit::{FIELD_OF_VIEW, Orbit, pick, scene_point},
    scene::{ContinentalMesh, Layer, ViewSettings, weakness_color},
    session::GlobeSession,
};
use tectonic_core::geometry::Direction;

pub(super) const PANEL: Color32 = Color32::from_rgb(18, 30, 45);
pub(super) const CARD: Color32 = Color32::from_rgb(24, 40, 57);
pub(super) const RULE: Color32 = Color32::from_rgb(49, 68, 87);
pub(super) const TEXT: Color32 = Color32::from_rgb(228, 238, 241);
pub(super) const MUTED: Color32 = Color32::from_rgb(153, 177, 193);
pub(super) const AQUA: Color32 = Color32::from_rgb(115, 218, 198);
pub(super) const AMBER: Color32 = Color32::from_rgb(255, 200, 125);
const ERROR: Color32 = Color32::from_rgb(255, 153, 149);

#[derive(Resource)]
pub(super) struct PanelState {
    seed_input: String,
    seed_error: Option<String>,
    snapshot_path: String,
    snapshot_status: Option<Result<&'static str, String>>,
    pub query_error: Option<String>,
    pub tracked_tab: bool,
    pub reset_scroll: bool,
    last_drag: egui::Vec2,
    styled: bool,
}

impl PanelState {
    pub fn new(seed: i64, path: Option<&Path>) -> Self {
        Self {
            seed_input: seed.to_string(),
            seed_error: None,
            snapshot_path: path.map_or_else(
                || "world.vts".into(),
                |path| path.to_string_lossy().into_owned(),
            ),
            snapshot_status: None,
            query_error: None,
            tracked_tab: false,
            reset_scroll: false,
            last_drag: egui::Vec2::ZERO,
            styled: false,
        }
    }
}

pub(super) fn show(
    mut contexts: EguiContexts,
    mut camera: Single<(&mut Camera, &mut Projection, &GlobalTransform), With<GlobeCamera>>,
    window: Single<&Window, With<PrimaryWindow>>,
    mut session: ResMut<GlobeSession>,
    mut orbit: ResMut<Orbit>,
    mut settings: ResMut<ViewSettings>,
    mut state: ResMut<PanelState>,
) -> Result {
    let ctx = contexts.ctx_mut()?;
    if !state.styled {
        style(ctx);
        state.styled = true;
    }

    let mut root = egui::Ui::new(
        ctx.clone(),
        "globe workspace".into(),
        egui::UiBuilder::new()
            .layer_id(egui::LayerId::background())
            .max_rect(ctx.viewport_rect()),
    );
    egui::Panel::top("world header")
        .frame(panel_frame())
        .show(&mut root, |ui| {
            header(ui, &mut session, &mut orbit, &mut settings, &mut state);
        });
    egui::Panel::bottom("layer legend")
        .frame(panel_frame())
        .show(&mut root, |ui| {
            legend(ui, &settings, &session, state.tracked_tab)
        });
    egui::Panel::right("inspector")
        .exact_size(348.0)
        .resizable(false)
        .frame(panel_frame())
        .show(&mut root, |ui| {
            inspector::show(ui, &mut session, &mut orbit, &mut settings, &mut state);
        });

    egui::CentralPanel::no_frame().show(&mut root, |ui| {
        let (camera, projection, transform) = &mut *camera;
        let Some(stable) = viewport(ui, &window, camera, projection) else {
            return;
        };
        let cursor = orbit_input(ui, &mut orbit, &mut state.last_drag);
        let to_logical = ctx.pixels_per_point() / window.scale_factor();
        if stable && let Some(pos) = cursor {
            if let Some(observation) = pick(
                camera,
                transform,
                Vec2::new(pos.x, pos.y) * to_logical,
                window.scale_factor(),
                session.world().geometry().radius_m(),
            ) {
                state.query_error = session
                    .select(observation)
                    .err()
                    .map(|error| format!("{error:?}"));
            } else {
                session.fixed = None;
                state.query_error = None;
            }
            state.tracked_tab = false;
            state.reset_scroll = true;
        }
        if stable {
            markers(ui, &session, camera, transform, to_logical);
        }
    });
    Ok(())
}

fn viewport(
    ui: &egui::Ui,
    window: &Window,
    camera: &mut Camera,
    projection: &mut Projection,
) -> Option<bool> {
    let pixels_per_point = ui.ctx().pixels_per_point();
    let position = |pos: egui::Pos2| {
        (Vec2::new(pos.x, pos.y) * pixels_per_point)
            .round()
            .as_uvec2()
    };
    let rect = ui.max_rect();
    let minimum = position(rect.min);
    let maximum = position(rect.max).min(window.resolution.physical_size());
    let size = maximum.saturating_sub(minimum);
    if size.x < 2 || size.y < 2 {
        return None;
    }
    let stable = camera.viewport.as_ref().is_some_and(|viewport| {
        viewport.physical_position == minimum && viewport.physical_size == size
    });
    if !stable {
        camera.viewport = Some(Viewport {
            physical_position: minimum,
            physical_size: size,
            ..default()
        });
        if let Projection::Perspective(perspective) = projection {
            let short_axis = (size.x as f32 / size.y as f32).min(1.0);
            perspective.fov = 2.0 * ((FIELD_OF_VIEW * 0.5).tan() / short_axis).atan();
        }
    }
    Some(stable)
}

fn orbit_input(
    ui: &mut egui::Ui,
    orbit: &mut Orbit,
    last_drag: &mut egui::Vec2,
) -> Option<egui::Pos2> {
    let response = ui.allocate_rect(ui.max_rect(), egui::Sense::click_and_drag());
    if let Some(total) = response.total_drag_delta() {
        let delta = total - *last_drag;
        if delta != egui::Vec2::ZERO {
            orbit.rotate(Vec2::new(delta.x, delta.y));
        }
        *last_drag = total;
    } else {
        *last_drag = egui::Vec2::ZERO;
    }
    if response.hovered() {
        ui.ctx().set_cursor_icon(if response.dragged() {
            egui::CursorIcon::Grabbing
        } else {
            egui::CursorIcon::Crosshair
        });
        let delta = ui.input(|input| input.smooth_scroll_delta.y);
        if delta != 0.0 {
            orbit.zoom((delta / 55.0).clamp(-4.0, 4.0));
        }
    }
    response
        .clicked_by(egui::PointerButton::Primary)
        .then(|| response.interact_pointer_pos())
        .flatten()
}

fn header(
    ui: &mut egui::Ui,
    session: &mut GlobeSession,
    orbit: &mut Orbit,
    settings: &mut ViewSettings,
    state: &mut PanelState,
) {
    ui.horizontal(|ui| {
        ui.vertical(|ui| {
            ui.label(
                RichText::new("vectorTectonic")
                    .size(25.0)
                    .strong()
                    .color(TEXT),
            );
            let date = session.world().geometry().date();
            ui.label(
                RichText::new(format!(
                    "Paused S0   /   Seed {}   /   t = {} model years   /   Revision {}",
                    session.world().report().seed,
                    date.elapsed_years,
                    date.revision
                ))
                .color(MUTED),
            );
        });
        ui.with_layout(Layout::right_to_left(egui::Align::Center), |ui| {
            let generate = ui
                .add(egui::Button::new("Generate").fill(Color32::from_rgb(38, 89, 84)))
                .clicked();
            let input = ui.add(
                egui::TextEdit::singleline(&mut state.seed_input)
                    .desired_width(80.0)
                    .hint_text("0–65,535")
                    .id_salt("seed entry"),
            );
            ui.label("Seed");
            if input.changed() {
                state.seed_error = None;
            }
            if generate
                || (input.lost_focus() && ui.input(|input| input.key_pressed(egui::Key::Enter)))
            {
                generate_seed(session, orbit, settings, state);
            }
            if let Some(error) = &state.seed_error {
                ui.label(RichText::new(error).color(ERROR));
            }
        });
    });
    ui.horizontal(|ui| {
        ui.label("Snapshot file");
        let input = ui.add(
            egui::TextEdit::singleline(&mut state.snapshot_path)
                .desired_width(260.0)
                .hint_text("Path to a .vts file"),
        );
        if input.changed() {
            state.snapshot_status = None;
        }
        let path = Path::new(&state.snapshot_path);
        if ui.button("Save").clicked() {
            state.snapshot_status = Some(
                crate::snapshot_file::write(path, session.world())
                    .map(|()| "Snapshot saved")
                    .map_err(|error| error.to_string()),
            );
        }
        if ui.button("Load").clicked() {
            state.snapshot_status = Some(match session.load(path) {
                Ok(()) => {
                    reset_inspector(session, orbit, settings, state);
                    Ok("Snapshot loaded")
                }
                Err(error) => Err(error.to_string()),
            });
        }
        match &state.snapshot_status {
            Some(Ok(message)) => {
                ui.label(RichText::new(*message).color(AQUA));
            }
            Some(Err(message)) => {
                ui.label(RichText::new(message).color(ERROR));
            }
            None => {}
        }
    });
    ui.add_space(11.0);
    ui.horizontal(|ui| {
        for layer in Layer::ALL {
            if ui
                .add(egui::Button::selectable(
                    settings.layer == layer,
                    layer.label(),
                ))
                .clicked()
            {
                settings.layer = layer;
            }
        }
        ui.separator();
        if settings.layer == Layer::Crust {
            ui.checkbox(&mut settings.grid, "Material edges");
            egui::ComboBox::from_id_salt("continental triangles")
                .selected_text(match settings.triangles {
                    ContinentalMesh::Off => "Mesh · Off",
                    ContinentalMesh::Relief => "Mesh · Relief",
                    ContinentalMesh::Display => "Mesh · Display",
                })
                .show_ui(ui, |ui| {
                    ui.selectable_value(&mut settings.triangles, ContinentalMesh::Off, "Off");
                    ui.selectable_value(&mut settings.triangles, ContinentalMesh::Relief, "Relief")
                        .on_hover_text("Triangles used to interpolate continental ground height.");
                    ui.selectable_value(
                        &mut settings.triangles,
                        ContinentalMesh::Display,
                        "Display",
                    )
                    .on_hover_text(
                        "Fine triangles used to draw continental crust. Zoom in to inspect.",
                    );
                });
        }
        ui.with_layout(Layout::right_to_left(egui::Align::Center), |ui| {
            if ui.button("Reset view").clicked() {
                *orbit = Orbit::new(session.world().fixed_direction());
            }
            if ui.button("+").on_hover_text("Zoom in").clicked() {
                orbit.zoom(1.0);
            }
            if ui.button("−").on_hover_text("Zoom out").clicked() {
                orbit.zoom(-1.0);
            }
        });
    });
}

fn generate_seed(
    session: &mut GlobeSession,
    orbit: &mut Orbit,
    settings: &mut ViewSettings,
    state: &mut PanelState,
) {
    let Ok(seed) = state.seed_input.trim().parse::<i64>() else {
        state.seed_error = Some("Enter a whole number from 0 to 65,535.".into());
        return;
    };
    if let Err(error) = session.replace(seed) {
        state.seed_error = Some(match error.reason {
            tectonic_core::initial_world::InvalidStart::SeedOutOfRange => {
                "Seed must be 0–65,535.".into()
            }
            reason => format!("{reason:?}"),
        });
        return;
    }
    reset_inspector(session, orbit, settings, state);
    state.snapshot_status = None;
}

fn reset_inspector(
    session: &GlobeSession,
    orbit: &mut Orbit,
    settings: &mut ViewSettings,
    state: &mut PanelState,
) {
    *orbit = Orbit::new(session.world().fixed_direction());
    settings.hidden = None;
    state.seed_input = session.world().report().seed.to_string();
    state.seed_error = None;
    state.query_error = None;
    state.tracked_tab = false;
    state.reset_scroll = true;
    state.last_drag = egui::Vec2::ZERO;
}

fn weakness_scale(ui: &mut egui::Ui, session: &GlobeSession, tracked: bool) {
    ui.label("Stronger");
    let (rect, _) = ui.allocate_exact_size(egui::vec2(260., 34.), egui::Sense::hover());
    let bar = egui::Rect::from_min_size(rect.min + egui::vec2(12., 3.), egui::vec2(236., 10.));
    let paint = ui.painter();
    let mut ramp = egui::Mesh::default();
    for i in 0..=64 {
        let value = i as f64 / 64.;
        let [r, g, b] = weakness_color(Some(value)).to_array();
        let color = Color32::from(egui::Rgba::from_rgb(r, g, b));
        let x = bar.left() + bar.width() * value as f32;
        ramp.colored_vertex(egui::pos2(x, bar.top()), color);
        ramp.colored_vertex(egui::pos2(x, bar.bottom()), color);
        if i > 0 {
            let j = 2 * i;
            ramp.add_triangle(j - 2, j - 1, j);
            ramp.add_triangle(j, j - 1, j + 1);
        }
    }
    paint.add(ramp);
    for (i, label) in ["0", "0.25", "0.5", "0.75", "1"].iter().enumerate() {
        paint.text(
            egui::pos2(bar.left() + bar.width() * (i as f32 / 4.), rect.bottom()),
            egui::Align2::CENTER_BOTTOM,
            label,
            egui::FontId::proportional(12.),
            TEXT,
        );
    }
    ui.label("Weaker");
    let reading = if tracked {
        session.pinned.as_ref().map(|pin| &pin.reading)
    } else {
        session.fixed.as_ref().map(|fixed| &fixed.reading)
    };
    if let Some(reading) = reading {
        // A shared edge can have a different reading on each side.
        for value in reading.sectors.iter().filter_map(|s| s.weakness.relative) {
            let x = bar.left() + bar.width() * value as f32;
            for stroke in [Stroke::new(4., PANEL), Stroke::new(2., Color32::WHITE)] {
                ui.painter().vline(x, bar.y_range().expand(2.), stroke);
            }
            ui.monospace(format!("{value:.3}"));
        }
    }
    ui.separator();
}

fn legend(ui: &mut egui::Ui, settings: &ViewSettings, session: &GlobeSession, tracked: bool) {
    let layer = settings.layer;
    ui.horizontal_wrapped(|ui| {
        ui.label(RichText::new(layer.label()).strong());
        if layer == Layer::Crust {
            let count = session
                .world()
                .materials()
                .iter()
                .filter_map(|m| m.core)
                .collect::<std::collections::BTreeSet<_>>()
                .len();
            ui.label(format!("{count} cratons"));
            match settings.triangles {
                ContinentalMesh::Off => {}
                ContinentalMesh::Relief => {
                    ui.label("Continental relief triangles");
                }
                ContinentalMesh::Display => {
                    ui.label("Display triangles · zoom in");
                }
            }
        }
        ui.separator();
        if layer == Layer::Weakness {
            weakness_scale(ui, session, tracked);
        }
        for &(label, hex) in layer.legend(session.world()) {
            let fill = Color32::from_rgb((hex >> 16) as u8, (hex >> 8) as u8, hex as u8);
            let (square, _) = ui.allocate_exact_size(egui::vec2(11.0, 11.0), egui::Sense::hover());
            ui.painter().rect_filled(square, 3.0, fill);
            ui.label(label);
            ui.add_space(6.0);
        }
        if matches!(layer, Layer::Water | Layer::Elevation) {
            let report = session.world().report();
            ui.label(
                RichText::new(format!(
                    "Solid {:+} to {:+} m · sea level 0 m",
                    report.deep_floor_m, report.highland_m
                ))
                .color(MUTED),
            );
        }
    });
    ui.add_space(5.0);
    ui.label(
        RichText::new("Drag to rotate   ·   Scroll to zoom   ·   Click to inspect").color(MUTED),
    );
}

fn markers(
    ui: &egui::Ui,
    session: &GlobeSession,
    camera: &Camera,
    transform: &GlobalTransform,
    to_logical: f32,
) {
    let project = |direction| project_marker(direction, camera, transform, to_logical);
    if let Some(fixed) = &session.fixed
        && let Some(at) = project(fixed.observation.direction)
    {
        ui.painter().circle_stroke(at, 8.0, Stroke::new(4.0, PANEL));
        ui.painter().circle_stroke(at, 8.0, Stroke::new(1.8, AQUA));
    }
    if let Some(pinned) = &session.pinned
        && let Some(at) = project(pinned.marker.direction)
    {
        let polygon = [
            egui::vec2(0.0, -5.0),
            egui::vec2(5.0, 0.0),
            egui::vec2(0.0, 5.0),
            egui::vec2(-5.0, 0.0),
        ];
        ui.painter().add(egui::Shape::convex_polygon(
            polygon.map(|offset| at + offset).to_vec(),
            AMBER,
            Stroke::new(1.1, PANEL),
        ));
    }
}

fn project_marker(
    direction: Direction,
    camera: &Camera,
    transform: &GlobalTransform,
    to_logical: f32,
) -> Option<egui::Pos2> {
    let point = scene_point(direction);
    // Visibility on the near side of a perspective sphere.
    let visible = transform.translation().dot(point) > 1.0;
    let pixel = camera.world_to_viewport(transform, point).ok()? / to_logical;
    visible.then_some(egui::pos2(pixel.x, pixel.y))
}

fn panel_frame() -> Frame {
    Frame::new()
        .fill(PANEL)
        .inner_margin(Margin::symmetric(17, 12))
}

fn style(ctx: &egui::Context) {
    let mut style = egui::Style::default();
    let mut visuals = egui::Visuals::dark();
    visuals.override_text_color = Some(TEXT);
    visuals.panel_fill = PANEL;
    visuals.extreme_bg_color = Color32::from_rgb(11, 20, 32);
    visuals.selection.bg_fill = Color32::from_rgb(42, 91, 87);
    visuals.widgets.inactive.weak_bg_fill = CARD;
    visuals.widgets.inactive.bg_fill = CARD;
    visuals.widgets.hovered.weak_bg_fill = RULE;
    visuals.widgets.active.bg_fill = RULE;
    style.visuals = visuals;
    for kind in [egui::TextStyle::Body, egui::TextStyle::Button] {
        style.text_styles.get_mut(&kind).unwrap().size = 13.5;
    }
    style.spacing.item_spacing = egui::vec2(8.0, 7.0);
    style.spacing.button_padding = egui::vec2(10.0, 5.0);
    ctx.set_theme(egui::ThemePreference::Dark);
    ctx.set_style_of(egui::Theme::Dark, style);
}
