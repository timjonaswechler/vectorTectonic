import { geoGraticule, geoOrthographic, geoPath } from "d3-geo";
import { angle, cross, rotate, unit } from "./sphere.js";
import { lonLat, sample } from "./drawing.js";
import { octant } from "./example.js";

const el = (id) => document.getElementById(id);
const buttons = document.querySelectorAll("[data-pose]");
const svg = document.querySelector("svg");
const grid = geoGraticule().step([15, 15])();
const projection = geoOrthographic().scale(187).translate([200, 200]).precision(0.18);
const path = geoPath(projection);
const format = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const degrees = (r) => format.format((r * 180) / Math.PI) + "°";
const base = octant();
const pole = base.data.nodes.Z;
const p = base.data.marks[0].point;
const poses = {
  start: rotate(pole, 0),
  date: rotate(pole, (3 * Math.PI) / 4),
  pole: rotate(cross(p, pole), angle(p, pole)),
};
let pose = "start",
  model = base;
let view, probe;

function focus() {
  const [lon, lat] = lonLat(model.data.marks[0].point);
  view = [pose === "pole" ? 45 : lon, lat];
  draw();
}

function draw() {
  const { nodes, faces, material, marks } = model.data;
  const [mark] = marks;
  const count = el("fine").checked ? 128 : 8;
  projection.rotate([-view[0], -view[1]]);
  const plate = sample(
    faces.A.map((k) => nodes[k]),
    count,
  );
  const [from, to] = el("edge").value;
  const chosen = model.edges.filter(({ source: s }) => s.from === from && s.to === to);
  const layers = {
    plate,
    rim: plate,
    crust: sample(material[0].points, count),
    grid,
    date: {
      type: "LineString",
      coordinates: [
        [180, -90],
        [180, -45],
        [180, 0],
        [180, 45],
        [180, 90],
      ],
    },
    selected: {
      type: "MultiLineString",
      coordinates: chosen.map(({ a, b }) => [lonLat(nodes[a]), lonLat(nodes[b])]),
    },
  };
  for (const [id, shape] of Object.entries(layers)) el(id).setAttribute("d", path(shape) ?? "");
  el("points").replaceChildren();
  for (const [id, v] of Object.entries({ ...nodes, P: mark.point })) {
    const ll = lonLat(v);
    if (!path({ type: "Point", coordinates: ll })) continue;
    const [x, y] = projection(ll);
    const dot = document.createElementNS(svg.namespaceURI, "circle");
    dot.setAttribute("cx", x);
    dot.setAttribute("cy", y);
    dot.setAttribute("r", id === "P" ? 6 : 5);
    dot.setAttribute("fill", id === "M" ? "#ff8766" : "white");
    dot.setAttribute("stroke", "#102336");
    dot.setAttribute("stroke-width", 2);
    const label = document.createElementNS(svg.namespaceURI, "text");
    label.setAttribute("x", x > 350 ? x - 24 : x + 10);
    label.setAttribute("y", y < 40 ? y + 22 : y - 8);
    label.textContent = id;
    el("points").append(dot, label);
  }
  for (const f of ["A", "B"])
    el(f.toLowerCase()).textContent =
      format.format((model.solidAngles[f] * 100) / (4 * Math.PI)) + " %";
  el("owner").textContent = mark.material + " auf " + mark.plate;
  el("latitude").textContent = format.format(lonLat(mark.point)[1]) + "° N";
  el("parts").textContent = chosen.length;
  el("length").textContent = degrees(chosen.reduce((sum, e) => sum + angle(nodes[e.a], nodes[e.b]), 0));
  el("split").textContent = nodes.M ? "M entfernen" : "Bei M teilen";
  el("edge").disabled = !!nodes.M;
  el("rings").replaceChildren();
  for (const [id, ring] of Object.entries(faces)) {
    const line = document.createElement("div");
    line.textContent = id + "  " + [...ring, ring[0]].join(" → ");
    el("rings").append(line);
  }
  el("note").textContent = nodes.M
    ? "Beide Platten verwenden denselben Punkt M. Entferne M, um einen anderen Bogen zu wählen."
    : "Teile den roten Bogen. A und B müssen den neuen Punkt M in umgekehrter Reihenfolge durchlaufen.";
  for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.pose === pose);
  if (probe) {
    const ll = lonLat(probe);
    const [x, y] = projection(ll);
    const visible = path({ type: "Point", coordinates: ll });
    el("probe").setAttribute("cx", x);
    el("probe").setAttribute("cy", y);
    el("probe").setAttribute("visibility", visible ? "visible" : "hidden");
    const { plates, crust } = model.inspect(probe);
    const where = plates.length > 1 ? "Grenze " + plates.join(" / ") : "Platte " + plates[0];
    const what = crust.map((k) => "Kruste " + k.id + " · Herkunft " + k.origin).join(", ");
    el("query").textContent =
      "Fester Ort · " +
      where +
      " · " +
      (what || "keine Krustenart hinterlegt") +
      (visible ? "" : " · Rückseite");
  }
}
for (const button of buttons)
  button.onclick = () => {
    const next = button.dataset.pose;
    // Nur die Differenz anwenden, damit auch bereits geteilte Kanten mitdrehen.
    model = model.rotated(poses[next].clone().multiply(poses[pose].clone().invert()));
    pose = next;
    focus();
  };
el("split").onclick = () => {
  const [a, b] = el("edge").value;
  model = model.data.nodes.M ? model.remove("M") : model.insert(a, b, "M");
  draw();
};
el("edge").onchange = draw;
el("fine").onchange = draw;
el("focus").onclick = focus;
let drag;
svg.onpointerdown = (e) => {
  svg.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, view };
};
svg.onpointermove = (e) => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
  drag.moved = true;
  const scale = 150 / svg.getBoundingClientRect().width;
  view = [
    drag.view[0] - (e.clientX - drag.x) * scale,
    Math.max(-90, Math.min(90, drag.view[1] + (e.clientY - drag.y) * scale)),
  ];
  draw();
};
svg.onpointerup = (e) => {
  if (!drag || drag.moved) return;
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if (Math.hypot(x - 200, y - 200) > 187) return;
  // Ein angeklickter Ort bleibt im Weltbezug fest, die Marke P bewegt sich mit K.
  const [lon, lat] = projection.invert([x, y]).map((d) => (d * Math.PI) / 180);
  probe = unit(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
  draw();
};
svg.onlostpointercapture = () => {
  drag = null;
};
focus();
