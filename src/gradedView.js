import { islands, gradedContact, minGap } from "./meshExperiment.js";
import { bilateral, loadThreshold, solveContact } from "./bilateral.js";
import { materialState, transfer, locateMark, initialThickness } from "./material.js";

const el = (id) => document.getElementById(id);
const fmt = (n, d = 0) =>
  (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toLocaleString("de-DE", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const path = (nodes, ids) => "M" + ids.map((i) => nodes[i].join(",")).join("L") + "Z";
let scene;
function drawMap() {
  const { nodes, faces, rings } = scene;
  const contour = rings.map((ids) => path(nodes, ids)).join("");
  const mesh = el("show").checked ? faces.map((f) => path(nodes, f)).join("") : "";
  el("map").setAttribute("viewBox", el("zoom").checked ? "7200 2750 6400 3360" : "0 0 16000 8400");
  el("map").innerHTML = `<g transform="translate(0 8400) scale(1 -1)">
   <path d="${contour}" fill="#28444c"/>
   <path d="${mesh}" stroke="#bad3de" stroke-opacity=".53" stroke-width=".76" vector-effect="non-scaling-stroke" fill="none"/>
   <path d="${contour}" stroke="#76ffda" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" fill="none"/>
   </g>`;
}
function updateMap() {
  scene = islands([0.6, 0.5, 0.4, 0.32, 0.27, 0.23, 0.18][+el("band").value]);
  const { nodes, faces, rings } = scene;
  let area = 0;
  for (const ring of rings)
    for (const [i, id] of ring.entries()) {
      const [x, y] = nodes[ring.at(i - 1)],
        [u, v] = nodes[id];
      area += (x * v - y * u) / 2;
    }
  el("metrics").innerHTML = [
    ["Dreiecke", fmt(faces.length)],
    ["Randkanten", fmt(rings.flat().length)],
    ["Landfläche", fmt(area / 1e6, 3) + " km²"],
  ]
    .map(([label, v]) => `<span>${label}<b>${v}</b></span>`)
    .join("");
  drawMap();
}

function plot(sample, x, title) {
  const at = (d, y, sign) => [x + sign * d * 0.021, 124 - y * 0.021];
  let svg = `<text x="${x}" y="20" text-anchor="middle" fill="#fff" font-size="17">${title}</text>`;
  for (const [side, sign] of [
    ["A", -1],
    ["B", 1],
  ]) {
    const points = sample.mesh.nodes.map(([d, y]) => at(d, y, sign));
    svg += sample.mesh.faces
      .map((f, i) => {
        const t = Math.max(0, Math.min(1, sample[side].stress[i] / 14e6));
        const rgb = [31 + 223 * t, 63 + 66 * t, 90 - 45 * t].map(Math.round);
        return `<path d="${path(points, f)}" fill="rgb(${rgb})" stroke="#bfd3df" stroke-opacity=".55" stroke-width=".7"/>`;
      })
      .join("");
  }
  for (const p of sample.rim)
    if (p.force > loadThreshold)
      svg += `<path d="M${at(0, p.lo, 1)}L${at(0, p.hi, 1)}" stroke="#ffdf53" stroke-width="5"/>`;
  return svg;
}

function updateLoad() {
  const options = {
    center: el("shape").value === "flat" ? null : 0,
    approach: Number(el("drive").value),
  };
  const { coarse, regional2: old } = bilateral(options);
  const next = solveContact(gradedContact(coarse, Number(el("spacing").value)), options);
  el("pair").innerHTML = plot(old, 178, "Bisher") + plot(next, 542, "Abgestuft");
  const samples = [old, next];
  let rows = "";
  function row(name, values, unit = "", digits = 0) {
    rows +=
      "<tr><th>" +
      name +
      "</th>" +
      values.map((x) => "<td>" + fmt(x, digits) + unit + "</td>").join("") +
      "</tr>";
  }
  row(
    "Dreiecke je Seite",
    samples.map((s) => s.mesh.faces.length),
  );
  row(
    "Kraft je 1 m Tiefe",
    samples.map((s) => s.force / 1e9),
    " GN",
    3,
  );
  row(
    "Kontaktbreite",
    samples.map((s) => s.width),
    " m",
  );
  row(
    "Überlappung",
    samples.map((s) => Math.max(0, -minGap(s) * 1000)),
    " mm",
    3,
  );
  let error = 0;
  for (const side of ["A", "B"]) {
    const initial = materialState(old, side),
      fresh = materialState(next, side),
      moved = transfer(initial, next.mesh);
    row(
      "Dickenänderung " + side,
      [initial, fresh].map((s) => s.thickness - initialThickness),
      " m",
      3,
    );
    for (const mark of initial.material.marks) {
      const a = locateMark(initial, mark),
        b = locateMark(moved, mark);
      error = Math.max(error, Math.hypot(a.dx - b.dx, a.dy - b.dy));
    }
  }
  el("results").innerHTML = rows;
  el("diagnostic").textContent =
    options.approach === 0
      ? "Ohne Vorschub fallen Druck und Verdickung auf null. Die geometrische Verfeinerung am Rand bleibt bestehen."
      : options.center === null
        ? `Bei gerader Kante erwarten wir ${fmt((7.5 * options.approach) / 3, 2)} MPa auf 8 km Breite. Das ergibt ${fmt((60 * options.approach) / 3)} GN je Meter Tiefe.`
        : "Die Knoten halten Abstand oder berühren sich. Dazwischen kann das gekrümmte Profil in die Gegenseite ragen. Die Tabelle zeigt die größte Überlappung bei gleicher Randkoordinate.";
  el("remap").textContent =
    "Gegenprobe ohne neue Lastrechnung · Beim Übertragen des bisherigen Felds auf das neue Netz bleibt das Materialvolumen erhalten. Größte Ortsabweichung der sechs Marken " +
    fmt(error * 1000, 3) +
    " mm.";
}
function tab(load) {
  el("geo").hidden = load;
  el("load").hidden = !load;
  el("geoTab").setAttribute("aria-pressed", !load);
  el("loadTab").setAttribute("aria-pressed", load);
  if (load) updateLoad();
}
el("geoTab").onclick = () => tab(false);
el("loadTab").onclick = () => tab(true);
for (const id of ["drive", "shape", "spacing"]) el(id).onchange = updateLoad;
el("band").oninput = updateMap;
for (const id of ["zoom", "show"]) el(id).onchange = drawMap;
updateMap();
