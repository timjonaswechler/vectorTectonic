import { freshLocal, localStepOn } from "./localCycle.js";
import { meshes } from "./recontact.js";
import { loadThreshold } from "./bilateral.js";
const el = (id) => document.getElementById(id);
const fmt = (v, d = 3) => v.toLocaleString("de-DE", { maximumFractionDigits: d });
const metres = (v) => fmt(Math.max(0, v)) + " m";
const force = (v) => fmt(Math.max(0, v) / 1e9) + " GN";
const colors = [
  "#26455b",
  "#406780",
  "#477f92",
  "#579e9d",
  "#8abe94",
  "#ddc668",
  "#f89950",
  "#e85937",
  "#b63036",
];
let state, original, reference;
let selected = { side: "A", id: 32 };
el("bar").innerHTML = colors.map((c) => `<i style="background:${c}"></i>`).join("");

function drawMap() {
  const stress = el("field").selectedIndex === 1;
  const breaks = stress ? [-1, -0.1, 0.1, 1, 2, 4, 8, 12] : [0.001, 5, 10, 25, 50, 100, 150, 200];
  el("low").textContent = stress ? "< −1" : "0";
  el("high").textContent = stress ? "≥ 12 MPa" : "≥ 200 mm/km";
  let svg = "";
  for (const [side, x0] of [
    ["A", 6],
    ["B", 276],
  ]) {
    const strain = state.memory[side];
    svg += `<text x="${x0 + 128}" y="18" text-anchor="middle">${side} · ${strain.filter((b) => b > 0).length} / 64 bleibend gestaucht</text>`;
    for (let id = 0; id < 64; id++) {
      const d = id % 8,
        y = Math.floor(id / 8);
      const x = x0 + (side === "A" ? 7 - d : d) * 32;
      const v = stress ? state[side].pressure[id] / 1e6 : strain[id] * 1e6;
      const color = colors[breaks.filter((b) => v >= b).length];
      const active = selected.id === id && selected.side === side;
      svg += `<rect x="${x + 1}" y="${29 + 32 * (7 - y)}" width="30" height="30" rx="2" fill="${color}" stroke="${active ? "white" : "none"}" stroke-width="2.5" data-id="${id}" data-side="${side}"><title>${side} · ${fmt(v)} ${stress ? "MPa" : "mm/km"}</title></rect>`;
    }
    if (el("showMesh").checked) {
      // Das Rechennetz und die Materialzellen teilen sich die Ausgangskarte.
      const points = state.mesh.nodes.map(([d, y]) => [
        x0 + (side === "A" ? 8000 - d : d) * 0.032,
        156 - y * 0.032,
      ]);
      const path = state.mesh.faces
        .map((face) => "M" + face.map((i) => points[i].join(" ")).join("L") + "Z")
        .join("");
      svg += `<path d="${path}" fill="none" stroke="#081d32" stroke-width="0.7" opacity=".55" pointer-events="none"/>`;
    }
  }
  el("map").innerHTML = svg;
  const { side, id } = selected;
  const y = Math.floor(id / 8) - 4;
  el("probe").textContent =
    `${side} · ${id % 8}–${(id % 8) + 1} km vom Rand · y = ${y} bis ${y + 1} km · ${fmt(state.memory[side][id] * 1e6, 1)} mm/km bleibend · ${fmt(state[side].pressure[id] / 1e6)} MPa`;
}

function drawProfile() {
  // Fester Maßstab je Geometrie, auch beim Zurückfahren. Gleiche
  // y-Adressen wie auf der Karte, x in m statt km.
  const scale = Math.abs(original.center) === 2000 ? 17 : 29;
  const x = (v) => 177 + scale * v;
  const y = (p) => 156 - p.y * 0.032;
  const edge = (side, p) => {
    const point = state[side].points[(p[side.toLowerCase()] / 2) % state.mesh.nodes.length];
    return x(point.x + point.dx);
  };
  let svg = '<text x="135" y="18" text-anchor="middle">Fuge im Detail</text>';
  for (const [side, end, color] of [
    ["A", 4, "#45818a"],
    ["B", 265, "#476887"],
  ]) {
    const path = state.rim.map((p) => edge(side, p) + "," + y(p)).join(" ");
    svg += `<polygon points="${end},284 ${path} ${end},28" fill="${color}"/><polyline points="${path}" fill="none" stroke="#bfdde4" stroke-width="1.5"/>`;
  }
  for (const p of state.rim)
    if (p.force > loadThreshold)
      svg += `<circle cx="${edge("A", p)}" cy="${y(p)}" r="4" fill="#ffcf63" stroke="#152736"><title>${force(p.force)}</title></circle>`;
  svg += `<path d="M12 269h${scale}m0 -4v8M12 265v8" stroke="white" stroke-width="2"/><text x="12" y="259">1 m</text>`;
  el("profile").innerHTML = svg;
}
function move(d) {
  const first = !state;
  const mesh = meshes[el("resolution").selectedIndex];
  state = localStepOn(mesh, state?.memory ?? original, d);
  if (first) reference.set(d, state.force);
  if (!reference.has(d)) reference.set(d, localStepOn(mesh, original, d).force);
  const virgin = reference.get(d);
  el("drive").value = d;
  el("target").value = el("driveNow").textContent = metres(d);
  el("gap").textContent = metres(Math.min(...state.rim.map((p) => p.gap)));
  el("force").textContent = force(state.force);
  el("fresh").textContent = force(virgin);
  const marked = state.memory.A.concat(state.memory.B).filter((b) => b > 0).length;
  el("message").textContent =
    state.force <= loadThreshold && virgin > loadThreshold
      ? `Die Fuge ist noch offen. Bei gleichem Vorschub überträgt die frische Probe bereits ${force(virgin)}.`
      : state.force <= loadThreshold
        ? marked
          ? `Die Fuge trägt keine Kraft. In ${marked} Zellen bleibt eine Stauchung zurück.`
          : "Beide Proben sind unverformt und druckfrei."
        : Math.abs(virgin - state.force) > loadThreshold
          ? `Beim gleichen Vorschub überträgt die frische Probe ${force(virgin)}, die vorbelastete Probe ${force(state.force)}.`
          : marked
            ? `In ${marked} von 128 Zellen bleibt ein Teil der Stauchung erhalten. Fahre auf 0 m zurück, um die Spur ohne äußere Last zu sehen.`
            : "Die Verformung ist derzeit rein elastisch.";
  drawMap();
  drawProfile();
}
function reset(d) {
  original = freshLocal(
    [0, 2000, -2000, null][el("shape").selectedIndex],
    el("law").selectedIndex === 1,
  );
  state = null;
  reference = new Map();
  selected = { side: "A", id: 8 * Math.floor(((original.center ?? 0) + 4000) / 1000) };
  move(d);
}
el("drive").oninput = (e) => (el("target").value = metres(e.target.valueAsNumber));
el("drive").onchange = (e) => move(e.target.valueAsNumber);
el("unload").onclick = () => move(0);
for (const button of document.querySelectorAll("[data-d]"))
  button.onclick = () => move(Number(button.dataset.d));
el("reset").onclick = () => reset(0);
el("map").onclick = (e) => {
  const cell = e.target.closest("rect");
  if (!cell) return;
  selected = { side: cell.dataset.side, id: Number(cell.dataset.id) };
  drawMap();
};
el("field").onchange = el("showMesh").onchange = drawMap;
el("resolution").onchange = el("shape").onchange = el("law").onchange = () => reset(3);
reset(3);
