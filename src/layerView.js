import { contactModel, solveLayers, pressureLayer, thicknessLayer } from "./layers.js";
import { initialMesh, size, subdivideAll } from "./specimen.js";
import { locateMark } from "./material.js";

const el = (id) => document.getElementById(id);
const fmt = (n, digits = 1) =>
  (Math.abs(n) < 0.5 * 10 ** -digits ? 0 : n).toLocaleString("de-DE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const sides = ["A", "B"];
const coarse = initialMesh();
const meshes = { coarse, fine: subdivideAll(coarse) };
let model,
  solution,
  area,
  bins,
  runs = 0;

// Die Karte zeigt Referenzorte. Im Zwischenraum liegt das Druckdiagramm,
// der Abstand der Karten ist keine physische Lücke.
const yOf = (y) => 172 - (y * 280) / size;
const point = (side, [d, y]) => [
  side === "A" ? 280 - (d * 280) / size : 400 + (d * 280) / size,
  yOf(y),
];
const path = (side, corners) => "M" + corners.map((p) => point(side, p).join(",")).join("L") + "Z";
const palette = [
  [-3, 0x29, 0x55, 0x7b],
  [0, 0x18, 0x34, 0x49],
  [6, 0x1c, 0x8b, 0x91],
  [15, 0x9b, 0xf3, 0xbc],
];
function color(value) {
  const x = Math.min(15, Math.max(-3, value));
  const i = palette.findIndex((p, i) => i && p[0] >= x);
  const a = palette[i - 1],
    b = palette[i];
  const t = (x - a[0]) / (b[0] - a[0]);
  return "rgb(" + [1, 2, 3].map((k) => Math.round(a[k] + t * (b[k] - a[k]))).join(",") + ")";
}

function surface(side) {
  const layer = area[side],
    piece = model[side];
  const start = side === "A" ? 0 : 400;
  let svg = `<text x="${start + 140}" y="21" text-anchor="middle">${piece.origin} · ${piece.young / 1e9} GPa</text>
    <rect x="${start}" y="32" width="280" height="280" fill="#183449"/>`;
  if (el("thick").checked)
    for (const cell of layer.cells) {
      const fill = color(cell.thickness - piece.thickness);
      svg += `<path d="${path(side, cell.corners)}" fill="${fill}" stroke="${fill}" stroke-width=".6"/>`;
    }
  if (el("grid").checked) {
    const { mesh } = solution.sample;
    const lines = mesh.faces
      .map((face) =>
        path(
          side,
          face.map((i) => mesh.nodes[i]),
        ),
      )
      .join("");
    svg += `<path d="${lines}" fill="none" stroke="#dcf8ff" stroke-opacity=".33" stroke-width=".7"/>`;
  }
  return svg;
}

function markers(side, id) {
  const left = side === "A";
  return area[side].material.marks
    .map((mark) => {
      const [x, y] = point(side, mark.address),
        active = mark.id === id;
      return `<circle cx="${x}" cy="${y}" r="${active ? 5 : 3.5}" fill="${active ? "white" : "#a1c0d0"}" stroke="#0a2335" stroke-width="2"/>
      <text x="${x + (left ? -10 : 10)}" y="${y - 8}" text-anchor="${left ? "end" : "start"}" stroke="#122539" stroke-width="3" paint-order="stroke">${mark.id}</text>`;
    })
    .join("");
}

function pressureChart() {
  let svg =
    '<text x="340" y="21" text-anchor="middle">Fuge</text><path d="M340 32V312" stroke="#7993a9"/>';
  for (const b of bins) {
    const width = (110 * Math.max(0, b.pressure)) / 15e6;
    svg += `<rect x="${340 - width / 2}" y="${yOf(b.hi)}" width="${width}" height="${yOf(b.lo) - yOf(b.hi) - 0.6}" fill="#ffb36b">
      <title>${fmt(b.lo, 0)} bis ${fmt(b.hi, 0)} m · ${fmt(b.pressure / 1e6, 3)} MPa</title></rect>`;
  }
  return svg;
}

function draw() {
  const { sample } = solution;
  const id = el("mark").value;
  const side = sides.find((s) => area[s].material.marks.some((m) => m.id === id));
  const layer = area[side];
  const selected = locateMark(
    layer,
    layer.material.marks.find((m) => m.id === id),
  );
  // Alle sechs Messpunkte liegen auf beiden Auswertungsnetzen im Zellinneren.
  const cell = layer.cells[selected.cells[0]];
  const delta = cell.thickness - model[side].thickness;
  const highlight = `<path d="${path(side, cell.corners)}" fill="none" stroke="white" stroke-width="1.7"/>`;
  el("map").innerHTML =
    sides.map(surface).join("") +
    highlight +
    sides.map((s) => markers(s, id)).join("") +
    (el("pressure").checked ? pressureChart() : "");
  el("scale").hidden = !el("thick").checked;
  el("bar").hidden = !el("pressure").checked;
  const force = bins.reduce((sum, b) => sum + b.force, 0);
  el("force").textContent = fmt(force / 1e9, 3) + " GN";
  el("width").textContent = fmt(sample.width) + " m";
  el("point").innerHTML = `${id} · Verschiebung in x<b>${fmt(selected.dx * 1000, 2)} mm</b>`;
  el("cell").innerHTML = `Dickenänderung um ${id}<b>${fmt(delta, 2)} m</b>`;
  const peak = Math.max(...bins.map((b) => b.pressure));
  el("note").textContent =
    `Bei ${bins.length} Abschnitten beträgt der höchste mittlere Druck ${fmt(peak / 1e6, 3)} MPa. Die Kontaktbreite messen wir am Rechennetz. ${selected.origin} behält ${fmt(layer.volume / 1e9, 3)} km³ Material.`;
  el("run").textContent = "Rechnung " + runs;
  el("info").textContent =
    `Nur Lastfall und Rechennetz lösen eine neue Rechnung aus. Aktuell ${sample.mesh.faces.length} Dreiecke pro Seite und ${sample.rim.length} Randpunkte. Negatives x bedeutet Bewegung nach links.`;
}

function calculate() {
  const load = el("load").value;
  model = contactModel(load === "straight" ? null : 0);
  solution = solveLayers(model, { method: el("method").value, approach: load === "off" ? 0 : 3 });
  runs++;
  if (!el("mark").options.length)
    for (const side of sides)
      for (const mark of model[side].marks) el("mark").add(new Option(mark.id, mark.id));
  area = thicknessLayer(solution, meshes[el("area").value]);
  bins = pressureLayer(solution, Number(el("bins").value));
  draw();
}
el("physics").onchange = calculate;
el("layers").onchange = ({ target }) => {
  if (target.id === "area") area = thicknessLayer(solution, meshes[target.value]);
  if (target.id === "bins") bins = pressureLayer(solution, Number(target.value));
  draw();
};
el("overlays").onchange = draw;
calculate();
