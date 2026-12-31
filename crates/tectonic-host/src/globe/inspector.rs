use std::{collections::BTreeSet, fmt::Display};

use bevy_egui::egui::{self, Frame, Margin, RichText};
use tectonic_core::{
    geometry::{FaceId, Feature, Location, PlateId, PlateMembership, UncertaintyReason},
    initial_world::{
        ContactSectors, CoreId, E, FaceKey, InitialWorld, Knowledge, LowerBank, Origin, P, Reading,
        Sample, Side, SurfaceWater, UnknownReason, W,
    },
};

use super::{
    orbit::Orbit,
    panel::{AMBER, AQUA, CARD, MUTED, PanelState},
    probe_report::{remote_ocean, shelf},
    scene::{Layer, ViewSettings},
    session::{FRONT_PROBES, GlobeSession, Observation, Witness, exact_feature},
};

pub(super) fn show(
    ui: &mut egui::Ui,
    session: &mut GlobeSession,
    orbit: &mut Orbit,
    settings: &mut ViewSettings,
    state: &mut PanelState,
) {
    ui.label(RichText::new("Inspector").size(21.0).strong());
    ui.horizontal(|ui| {
        ui.selectable_value(&mut state.tracked_tab, false, "Fixed location");
        ui.selectable_value(&mut state.tracked_tab, true, "Pinned marker");
    });
    ui.separator();
    let mut exact_observation = None;
    ui.horizontal(|ui| {
        for (label, witness) in [
            ("q₀", Witness::Interior),
            ("Shared edge", Witness::Edge),
            ("Junction", Witness::Vertex),
        ] {
            if ui
                .button(label)
                .on_hover_text("Inspect an exact model C witness")
                .clicked()
            {
                state.query_error = session
                    .select_witness(witness)
                    .err()
                    .map(|error| format!("{error:?}"));
                state.tracked_tab = false;
                state.reset_scroll = true;
            }
        }
        if ui.button("Shelf").clicked()
            && let Some(direction) = shelf(session.world())
        {
            exact_observation = Some(Observation {
                direction,
                uncertainty_m: 0.0,
            });
        }
    });
    if matches!(settings.layer, Layer::Subduction | Layer::Plates) {
        ui.horizontal_wrapped(|ui| {
            if ui.button("Remote ocean").clicked() {
                exact_observation = Some(Observation {
                    direction: remote_ocean(),
                    uncertainty_m: 0.0,
                });
            }
            for zone in session.world().zones() {
                if ui.button(format!("{:?} front", zone.id)).clicked() {
                    exact_observation =
                        zone.probe_directions(session.world().geometry())
                            .map(|points| Observation {
                                direction: points[2],
                                uncertainty_m: 0.0,
                            });
                }
            }
        });
        if !session.world().is_cube_fixture() {
            ui.collapsing("Front extents", |ui| {
                for zone in session.world().zones() {
                    let directions = zone
                        .probe_directions(session.world().geometry())
                        .expect("validated vector front");
                    ui.horizontal_wrapped(|ui| {
                        ui.label(format!("{:?}", zone.id));
                        for (label, direction) in FRONT_PROBES.into_iter().zip(directions) {
                            if ui.small_button(label).clicked() {
                                exact_observation = Some(Observation {
                                    direction,
                                    uncertainty_m: 0.0,
                                });
                            }
                        }
                    });
                }
            });
        }
    }
    let mut marker_to_pin = None;
    ui.horizontal(|ui| {
        if ui.button("Pin m₀").clicked() {
            marker_to_pin = Some(session.world().tracked_marker());
        }
        ui.menu_button("Other markers", |ui| {
            egui::ScrollArea::vertical()
                .max_height(280.0)
                .show(ui, |ui| {
                    for group in session.world().marker_groups().values() {
                        ui.horizontal(|ui| {
                            ui.label(face_name(session.world(), group.face));
                            for marker in group.markers {
                                if ui
                                    .small_button((marker.id.ordinal + 1).to_string())
                                    .clicked()
                                {
                                    marker_to_pin = Some(marker.id);
                                    ui.close();
                                }
                            }
                        });
                    }
                });
        });
        if ui
            .add_enabled(session.pinned.is_some(), egui::Button::new("Unpin"))
            .clicked()
        {
            session.pinned = None;
        }
    });
    if let Some(marker) = marker_to_pin {
        state.query_error = session.pin(marker).err().map(|error| format!("{error:?}"));
        state.tracked_tab = true;
        state.reset_scroll = true;
    }

    ui.horizontal(|ui| {
        let active = if state.tracked_tab {
            session.pinned.as_ref().map(|pin| pin.marker.direction)
        } else {
            session
                .fixed
                .as_ref()
                .map(|fixed| fixed.observation.direction)
        };
        if let Some(direction) = active {
            if ui.button("Center").clicked() {
                orbit.center(direction);
            }
        } else {
            ui.add_enabled(false, egui::Button::new("Center"));
        }

        if let Some(hidden) = settings.hidden {
            if ui
                .button("Restore region")
                .on_hover_text(face_name(session.world(), hidden))
                .clicked()
            {
                settings.hidden = None;
            }
        } else {
            let neighbor = session.neighboring_view();
            let response = ui.add_enabled(
                neighbor.is_some(),
                egui::Button::new("Hide neighboring region"),
            );
            if let Some(face) = neighbor {
                if response
                    .on_hover_text(format!(
                        "Hide {} in the globe",
                        face_name(session.world(), face)
                    ))
                    .clicked()
                {
                    settings.hidden = Some(face);
                }
            }
        }
    });
    if let Some(id) = settings.hidden {
        ui.label(
            RichText::new(format!(
                "Hidden in globe · {}",
                face_name(session.world(), id)
            ))
            .small()
            .color(MUTED),
        );
    }
    if let Some(error) = &state.query_error {
        ui.label(RichText::new(error).color(AMBER));
    }
    ui.separator();

    let mut scroll = egui::ScrollArea::vertical()
        .id_salt(if state.tracked_tab {
            "tracked read"
        } else {
            "location read"
        })
        .auto_shrink([false, false]);
    if std::mem::take(&mut state.reset_scroll) {
        scroll = scroll.vertical_scroll_offset(0.0);
    }
    let candidate = scroll
        .show(ui, |ui| {
            let world = session.world();
            if state.tracked_tab {
                if let Some(pin) = &session.pinned {
                    let marker = pin.marker;
                    let group = &world.marker_groups()[&pin.reading.sectors[0].material.face];
                    let label = if marker.id == world.tracked_marker() {
                        "Marker m₀"
                    } else {
                        "Material marker"
                    };
                    ui.label(RichText::new(label).size(18.0).strong().color(AMBER));
                    value(
                        ui,
                        "Key",
                        format!(
                            "Portion {} · marker {}",
                            marker.id.portion.0, marker.id.ordinal
                        ),
                    );
                    value(
                        ui,
                        "Reference coordinates",
                        format!("u = {:.3}, v = {:.3}", marker.offsets[0], marker.offsets[1]),
                    );
                    value(
                        ui,
                        "Reference triangle",
                        "Counterclockwise viewed from outside",
                    );
                    value(
                        ui,
                        "Side arcs (0–1, 1–2, 2–0)",
                        group
                            .distances_m
                            .map(|length| format!("{length:.2} m"))
                            .join(" / "),
                    );
                    value(
                        ui,
                        "Adjacent groups (across / along)",
                        [group.across, group.along]
                            .map(|key| key.map_or("None".into(), |face| face_name(world, face)))
                            .join(" / "),
                    );
                    ui.add_space(5.0);
                    read(ui, world, &pin.reading, 0.0);
                } else {
                    ui.label(
                        RichText::new("Choose a material marker to follow at t₀.").color(MUTED),
                    );
                }
            } else if let Some(fixed) = &session.fixed {
                return read(ui, world, &fixed.reading, fixed.observation.uncertainty_m);
            } else {
                ui.label(
                    RichText::new("Click the globe or choose an exact observation.").color(MUTED),
                );
            }
            None
        })
        .inner;
    if let Some(observation) = exact_observation
        .or_else(|| candidate.and_then(|feature| exact_feature(session.world(), feature)))
    {
        state.query_error = session
            .select(observation)
            .err()
            .map(|error| format!("{error:?}"));
        state.tracked_tab = false;
        state.reset_scroll = true;
    }
}

pub(super) fn weakness_description(side: &Sample) -> String {
    use tectonic_core::initial_world::{Composition, Inheritance};
    fn source<T>(input: Knowledge<T>, name: impl FnOnce(T) -> &'static str) -> String {
        match input {
            Knowledge::Known(x) => format!("known {}", name(x)),
            Knowledge::Assumed(x) => format!("assumed {}", name(x)),
            Knowledge::Unknown(_) => "unknown".into(),
        }
    }
    let w = side.weakness;
    let composition = source(w.inputs.composition, |c| match c {
        Composition::Mafic => "mafic",
        Composition::Felsic => "felsic",
    });
    let history = source(w.inputs.inheritance, |h| match h {
        Inheritance::Intact => "intact",
        Inheritance::Diffuse { .. } => "diffuse damage",
        Inheritance::CollisionBelt { healed: false, .. } => "old collision belt",
        Inheritance::CollisionBelt { healed: true, .. } => "healed collision belt",
    });
    let number = |x: Option<f64>| x.map_or_else(|| "unknown".to_owned(), |v| format!("{v:.5}"));
    format!(
        "{} (dimensionless) · composition {composition} · {history} · damage {}",
        number(w.relative),
        number(w.damage)
    )
}

pub(super) fn heat_description(heat: f64) -> String {
    let label = if heat > 0. {
        "Warm"
    } else if heat < 0. {
        "Cool"
    } else {
        "Neutral"
    };
    format!("{label} · {heat:+.5} relative to common initial reference (dimensionless)")
}

fn read(
    ui: &mut egui::Ui,
    world: &InitialWorld,
    reading: &Reading,
    uncertainty_m: f64,
) -> Option<Feature> {
    let title = match &reading.location {
        Location::Face(face) => format!("Interior · {}", face_name(world, *face)),
        Location::Edge(edge) => format!("Shared edge #{}", edge.0),
        Location::Vertex(vertex) => format!("Junction #{}", vertex.0),
        Location::Uncertain { .. } => "Uncertain location".into(),
    };
    ui.label(RichText::new(title).size(18.0).strong().color(AQUA));
    let [x, y, z] = reading.direction.xyz();
    value(
        ui,
        "Planet-fixed latitude / longitude",
        format!(
            "{:+.5}° / {:+.5}°",
            z.asin().to_degrees(),
            y.atan2(x).to_degrees()
        ),
    );
    value(
        ui,
        "Position",
        if uncertainty_m == 0.0 {
            "Exact model witness".into()
        } else {
            format!("±{uncertainty_m:.1} m surface pick bound")
        },
    );
    value(
        ui,
        "Sea level",
        format!(
            "{:+.1} m relative to the reference sphere",
            reading.water_level_m
        ),
    );
    if let Some(heat) = reading.relative_heat {
        value(ui, "Relative heat", heat_description(heat));
    }
    if let Location::Uncertain {
        candidates, reason, ..
    } = &reading.location
    {
        ui.label(
            RichText::new(match reason {
                UncertaintyReason::PositionUncertainty => {
                    "The pick spans more than one geological feature."
                }
                UncertaintyReason::NumericalResolution => {
                    "The core could not certify a feature at this direction."
                }
            })
            .color(AMBER),
        );
        let mut selected = None;
        egui::CollapsingHeader::new(format!("Exact observations nearby ({})", candidates.len()))
            .default_open(true)
            .show(ui, |ui| {
                for feature in candidates {
                    let label = match feature {
                        Feature::Face(id) => format!("Face center · {}", face_name(world, *id)),
                        Feature::Edge(id) => format!("Edge midpoint · #{}", id.0),
                        Feature::Vertex(id) => format!("Vertex · #{}", id.0),
                    };
                    if ui.button(label).clicked() {
                        selected = Some(*feature);
                    }
                }
            });
        return selected;
    }
    match reading.location {
        Location::Edge(_) => {
            ui.label(
                RichText::new("Sides along the stored start to end direction")
                    .small()
                    .color(MUTED),
            );
        }
        Location::Vertex(_) => {
            ui.label(
                RichText::new("Sectors counterclockwise from outside the sphere")
                    .small()
                    .color(MUTED),
            );
        }
        _ => {}
    }
    for (index, side) in reading.sectors.iter().enumerate() {
        let label = match reading.location {
            Location::Edge(_) => ["Left", "Right"][index].into(),
            Location::Vertex(_) => format!("Sector {}", index + 1),
            _ => "Material portion".into(),
        };
        ui.push_id(
            side.edge_use.map(|edge| (edge.edge.0, edge.forward)),
            |ui| {
                sample_card(ui, world, side, &label);
            },
        );
    }
    for contact in &reading.fronts {
        let id = contact.zone;
        let segment = contact.segment;
        Frame::new()
            .fill(CARD)
            .inner_margin(Margin::same(10))
            .corner_radius(6)
            .show(ui, |ui| {
                ui.label(
                    RichText::new(format!("{id:?} front · edge #{}", segment.traversal.edge.0))
                        .strong()
                        .color(AMBER),
                );
                value(
                    ui,
                    "Closed arc interval",
                    format!(
                        "{:.0}%–{:.0}%",
                        segment.interval[0] * 100.0,
                        segment.interval[1] * 100.0
                    ),
                );
                value(
                    ui,
                    "Upper side",
                    format!("{:?} in the front traversal", segment.upper_side),
                );
                value(
                    ui,
                    "Upper",
                    format!(
                        "Plate {} · portion {}",
                        plate(contact.upper_plate),
                        segment.upper().0
                    ),
                );
                value(
                    ui,
                    "Lower",
                    match contact.lower_bank {
                        LowerBank::Global(id) => {
                            format!("Plate {} · portion {}", plate(id), segment.lower().0)
                        }
                        LowerBank::Local { zone } => format!(
                            "{zone:?} bank · portion {} · global plate unresolved",
                            segment.lower().0
                        ),
                    },
                );
                let [x, y, z] = segment.lower_to_upper.xyz();
                value(
                    ui,
                    "Lower to upper (unit tangent)",
                    format!("[{x:+.5}, {y:+.5}, {z:+.5}]"),
                );
                value(
                    ui,
                    "Slab",
                    format!(
                        "{:?} · attached to lower bank · depth and dip unknown",
                        contact.slab
                    ),
                );
            });
    }
    None
}

fn sample_card(ui: &mut egui::Ui, world: &InitialWorld, side: &Sample, label: &str) {
    let material = side.material;
    Frame::new()
        .fill(CARD)
        .inner_margin(Margin::same(10))
        .corner_radius(6)
        .show(ui, |ui| {
            ui.set_min_width(ui.available_width());
            ui.label(
                RichText::new(format!("{label} · {}", face_name(world, material.face))).strong(),
            );
            ui.label(format!(
                "Portion {}  /  {:?}",
                material.id.0, material.crust
            ));
            match material.carrier {
                PlateMembership::Known(id) => value(ui, "Plate", plate(id)),
                PlateMembership::Unresolved(_) => value(
                    ui,
                    "Plate for whole portion",
                    "Unresolved · inherited ocean boundaries unrecorded",
                ),
            }
            if let Some(core) = material.core {
                value(
                    ui,
                    "Craton",
                    match core {
                        CoreId::West => "West".to_owned(),
                        CoreId::East => "East".to_owned(),
                        CoreId::Additional(n) => format!("#{}", u16::from(n) + 2),
                    },
                );
            }
            value(ui, "Relative weakness", weakness_description(side));
            if material.potential_weakness {
                ui.label(RichText::new("Provisional flag · strength unknown").color(AMBER));
            }
            value(ui, "Solid", format!("{:+.2} m", side.ground_m));
            value(ui, "Water", water(side.water));
            if let Some(k) = side.excess_k {
                value(
                    ui,
                    "Heat",
                    format!("{k:+} K above common initial reference"),
                );
            }
            if let Some(anomaly) = side.anomaly {
                value(ui, "Anomaly", format!("{:?}", anomaly.id));
            }
            egui::CollapsingHeader::new("Neighbors and provenance").show(ui, |ui| {
                value(ui, "Edge neighbors", neighbors(world, &side.edge_neighbors));
                value(
                    ui,
                    "Vertex-only contacts",
                    neighbors(world, &side.vertex_only_neighbors),
                );
                if let Some(edge_use) = side.edge_use {
                    value(
                        ui,
                        "Directed use",
                        format!(
                            "Edge #{} {}",
                            edge_use.edge.0,
                            if edge_use.forward {
                                "forward"
                            } else {
                                "reverse"
                            }
                        ),
                    );
                }
                value(
                    ui,
                    "Origin",
                    match material.origin {
                        Origin::InitialInventory => "Initial inventory",
                    },
                );
                value(
                    ui,
                    "Formation date",
                    knowledge(material.formation_year, " model years"),
                );
                value(
                    ui,
                    "Prior strain",
                    knowledge(material.prior_strain, " (dimensionless)"),
                );
                value(ui, "Strength", knowledge(material.strength_pa, " Pa"));
                value(
                    ui,
                    "Stored stress",
                    knowledge(material.stored_stress_pa, " Pa"),
                );
                value(ui, "Portion area", format!("{:.0} m²", material.area_m2));
                value(
                    ui,
                    "Cover",
                    if material.cover.is_empty() {
                        "None".into()
                    } else {
                        format!("{:?}", material.cover)
                    },
                );
                value(
                    ui,
                    "Last event",
                    side.last_event
                        .map_or("None · initial state at t₀".into(), |event| {
                            format!("Event #{}", event.0)
                        }),
                );
            });
        });
}

fn value(ui: &mut egui::Ui, label: &str, value: impl Display) {
    ui.horizontal_wrapped(|ui| {
        ui.label(RichText::new(label).color(MUTED));
        ui.label(value.to_string());
    });
}

fn knowledge<T: Display>(value: Knowledge<T>, unit: &str) -> String {
    match value {
        Knowledge::Known(value) => format!("{value}{unit}"),
        Knowledge::Assumed(value) => format!("{value}{unit} · assumed"),
        Knowledge::Unknown(reason) => match reason {
            UnknownReason::OmittedPrehistory => "Unknown · prehistory omitted",
            UnknownReason::UnspecifiedByProfile => "Unknown · unspecified in model C",
        }
        .into(),
    }
}

fn water(value: SurfaceWater) -> String {
    match value {
        SurfaceWater::Dry => "Dry".into(),
        SurfaceWater::Sea { depth_m } => format!("Connected sea · {depth_m:.2} m deep"),
        SurfaceWater::IsolatedLow => "Isolated low · supply unknown".into(),
        SurfaceWater::Contact(sectors) => format!("Level contact · {}", water_sectors(sectors)),
        SurfaceWater::Unresolved {
            sectors,
            height_bound_m,
        } => {
            format!(
                "Unresolved within {height_bound_m} m · {}",
                water_sectors(sectors)
            )
        }
    }
}

fn water_sectors(sectors: ContactSectors) -> String {
    [
        (sectors.dry, "dry"),
        (sectors.exterior_sea, "connected sea"),
        (sectors.isolated_low, "isolated low"),
    ]
    .into_iter()
    .filter_map(|(present, label)| present.then_some(label))
    .collect::<Vec<_>>()
    .join(" / ")
}

fn neighbors(world: &InitialWorld, set: &BTreeSet<FaceId>) -> String {
    if set.is_empty() {
        "None".into()
    } else {
        set.iter()
            .map(|id| face_name(world, *id))
            .collect::<Vec<_>>()
            .join(", ")
    }
}

fn face_name(world: &InitialWorld, id: FaceId) -> String {
    world.material(id).map_or_else(
        || format!("Face #{}", id.0),
        |material| {
            material.chart.map_or_else(
                || format!("Region #{}", id.0),
                |key| format!("{} · #{}", chart_name(key), id.0),
            )
        },
    )
}

fn chart_name(key: FaceKey) -> String {
    let side = match key.side {
        Side::PlusX => return format!("F({},{})", key.i, key.j),
        Side::MinusX => "−X",
        Side::MinusY => "−Y",
        Side::PlusY => "+Y",
        Side::MinusZ => "−Z",
        Side::PlusZ => "+Z",
    };
    format!("{side}({},{})", key.i, key.j)
}

fn plate(id: PlateId) -> String {
    match id {
        P => "P".into(),
        W => "W".into(),
        E => "E".into(),
        _ => format!("#{}", id.0),
    }
}
