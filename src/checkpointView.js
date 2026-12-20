import { geoGraticule, geoOrthographic, geoPath } from "d3-geo";
import { sample, lonLat } from "./drawing.js";
import { rotate, unit, cross, angle } from "./sphere.js";
import { bilateral } from "./bilateral.js";
import { materialState, initialThickness } from "./material.js";
import { compact, decode } from "./coarsen.js";
import { globeBalance, projectBalance } from "./sphericalMaterial.js";

const el = (id) => document.getElementById(id);
const fmt = (n, d = 2) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const label = (x, y, s, color = "#fff") => `<text x="${x}" y="${y}" fill="${color}">${s}</text>`;
const dot = ([x, y], color) =>
  `<circle cx="${x}" cy="${y}" r="5" stroke="#0b1c2d" stroke-width="2" fill="${color}"/>`;
const row = (name, a, b) => `<tr><th>${name}</th><td>${a}</td><td>${b}</td></tr>`;
const fine = bilateral().regional2;

function drawMesh(s, offset, caption) {
  const at = ([d, y]) => [offset + s.field.sign * (d - 4000) * 0.038, 184 - y * 0.038];
  const cells = s.cells
    .map((c) => {
      const v = c.thickness - initialThickness;
      const base = [29, 56, 81],
        top = v >= 0 ? [255, 149, 58] : [52, 212, 190];
      const rgb = base.map((k, i) => Math.round(k + (top[i] - k) * Math.min(1, Math.abs(v) / 16)));
      return `<path d="M${c.corners.map((p) => at(p).join(",")).join("L")}Z" fill="rgb(${rgb})" stroke="#c6daea" stroke-opacity=".48" stroke-width=".8"/>`;
    })
    .join("");
  return (
    label(offset, 21, caption + " · " + s.cells.length) +
    cells +
    s.material.marks.map((m) => dot(at(m.address), "white")).join("")
  );
}
let file;
function updateFlat() {
  const side = el("side").value,
    mm = Number(el("limit").value);
  const original = materialState(fine, side);
  const { json, shift, local } = compact(original, { shift: mm / 1000, thickness: mm / 5 });
  const restored = decode(json);
  const projected = projectBalance(restored);
  el("meshes").innerHTML =
    drawMesh(original, 175, "Ausgangsnetz") + drawMesh(restored, 525, "Neu geladen");
  if (file) URL.revokeObjectURL(file);
  file = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  el("download").href = file;
  el("download").download = "kruste-" + side + "-" + mm + "mm.json";
  const removed = original.mesh.nodes.length - restored.mesh.nodes.length;
  el("report").textContent =
    `${removed} von ${original.mesh.nodes.length} Punkten entfernt. Größte gemessene Abweichungen beim Vereinfachen rund ${fmt(shift * 1000, 3)} mm für den Weg und ${fmt(local, 3)} m für die mittlere Dicke.`;
  el("local").innerHTML =
    row("Ausgangsfläche", fmt(restored.reference, 1) + " m²", fmt(projected.reference, 1) + " m²") +
    row("Volumen", fmt(restored.volume / 1e9, 4) + " km³", fmt(projected.volume / 1e9, 4) + " km³") +
    row(
      "Dickenänderung",
      fmt(restored.thickness - initialThickness, 5) + " m",
      fmt(projected.thickness - projected.initialThickness, 5) + " m",
    );
}
const north = unit(0, 0, 1),
  p = unit(1, 1, 1);
const poses = {
  start: undefined,
  date: rotate(north, (3 * Math.PI) / 4),
  pole: rotate(cross(p, north), angle(p, north)),
};
const colors = ["#e39844", "#287c92", "#2ba899"];
const grid = geoGraticule().step([15, 15])();
let from = "whole";
function updateGlobe() {
  const pose = el("pose").value,
    layout = el("layout").value,
    compression = Number(el("move").value) / 100;
  const s = globeBalance({ layout, compression, rotation: poses[pose], from });
  from = layout;
  const { nodes } = s.network.data;
  const view = { start: [-45, -35], date: [-180, -35], pole: [-45, -90] }[pose];
  const projection = geoOrthographic().rotate(view).scale(166).translate([175, 175]).precision(0.1);
  const path = geoPath(projection);
  const xy = (v) => projection(lonLat(v));
  const cells = s.cells
    .map(
      (c, i) =>
        `<path d="${path(
          sample(
            [...c.id].map((k) => nodes[k]),
            24,
          ),
        )}" fill="${colors[i]}" stroke="#e2edf7" stroke-width="1.5"/>`,
    )
    .join("");
  const labels = Object.entries(nodes)
    .map(([id, v]) => {
      const [x, y] = xy(v);
      return (
        dot([x, y], "#fff") +
        label(x + (id === "D" || x < 174 ? -13 : 13), y + (id === "W" ? -7 : id === "D" ? 3 : 12), id)
      );
    })
    .join("");
  const [x, y] = xy(s.mark.point);
  const baseline = path(sample(s.initial, 24));
  el("globe").innerHTML =
    `<circle cx="175" cy="175" r="166" fill="#163652" stroke="#617c91"/><path d="${path(grid)}" fill="none" stroke="#759cb4" opacity=".48"/>` +
    cells +
    `<path d="${baseline}" fill="none" stroke="#fff" stroke-dasharray="4 5"/>` +
    labels +
    dot([x, y], "#ffe056") +
    label(x + 13, y - 6, "P", "#ffe056");
  el("percent").textContent = el("move").value + " %";
  el("control").textContent =
    layout === "split"
      ? "Das orange Eckstück belegt in der flachen Karte 25 %. Auf der Kugel enthält es " +
        fmt((100 * s.cells[0].volume) / s.volume, 4) +
        " % des Materials."
      : layout === "fan"
        ? "Der Innenpunkt D verteilt das Material auf drei Zellen. Die gelbe Marke liegt in UVD."
        : "Die Marke P und das gesamte Volumen liegen in einem Dreieck.";
  el("cells").innerHTML = s.cells
    .map((c) => row(c.id, fmt((100 * c.volume) / s.volume, 4) + " %", fmt(c.thickness / 1000) + " km"))
    .join("");
  el("mark").textContent =
    "P · Herkunft " +
    s.mark.origin +
    (s.mark.cells.length > 1
      ? " · Eine Marke auf der gemeinsamen Kante von MVW und MWN."
      : " · Zelle " + s.mark.cells[0].id);
  el("total").textContent =
    `K hat ${fmt(s.current / 1e12, 4)} Mio. km² Fläche und ${fmt(s.thickness / 1000, 3)} km mittlere Dicke. Das Volumen bleibt bei ${fmt(s.volume / 1e15, 3)} Mio. km³.`;
}
function tab(globe) {
  el("flat").hidden = globe;
  el("round").hidden = !globe;
  el("flatTab").setAttribute("aria-pressed", !globe);
  el("globeTab").setAttribute("aria-pressed", globe);
  if (globe) updateGlobe();
}
el("flatTab").onclick = () => tab(false);
el("globeTab").onclick = () => tab(true);
for (const id of ["side", "limit"]) el(id).onchange = updateFlat;
for (const id of ["layout", "pose", "move"]) el(id).oninput = updateGlobe;
updateFlat();
