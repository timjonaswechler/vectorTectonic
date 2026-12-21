import { meshes } from "./recontact.js";
const { studies, limit } = RECONTACT;
const el = (id) => document.getElementById(id);
const fmt = (x, n = 3) => x.toLocaleString("de-DE", { maximumFractionDigits: n });
const force = (x) => fmt(x / 1e9) + " GN";
const percent = (x) => fmt(x * 100) + " %";
const names = [
  "500 m überall",
  "Nur Fuge feiner",
  "1 km Streifen",
  "2 km Streifen",
  "250 m überall",
];
let selected = 2;

// An den Zellgrenzen ändert sich nur das Flächenmittel. Das darüber
// gezeichnete Netz stammt aus derselben Unterteilung wie die Rechnung.
function drawMap(mesh, memory) {
  let svg = "";
  for (const [side, x0] of [
    ["A", 4],
    ["B", 336],
  ]) {
    const x = (d) => x0 + (side === "A" ? 8000 - d : d) * 0.04;
    const y = (v) => 190 - v * 0.04;
    const h = memory.cellSize;
    const n = 8000 / h;
    svg += `<text x="${x0 + 160}" y="21" text-anchor="middle">${side}</text>`;
    for (const [i, b] of memory[side].entries()) {
      const amount = b * 1e6;
      const palette = ["#294b60", "#5bb4ae", "#edc260", "#e05136"];
      const mix = Math.min(3, (amount * 3) / 250);
      const lo = Math.min(2, Math.floor(mix));
      const rgb = [1, 3, 5].map((k) => {
        const channel = (j) => parseInt(palette[j].slice(k, k + 2), 16);
        return Math.round(channel(lo) + (mix - lo) * (channel(lo + 1) - channel(lo)));
      });
      const d = (i % n) * h;
      const top = (Math.floor(i / n) + 1) * h - 4000;
      svg += `<rect x="${Math.min(x(d), x(d + h))}" y="${y(top)}" width="${h * 0.04}" height="${h * 0.04}" fill="rgb(${rgb})" stroke="#0d2636" stroke-width=".8"><title>${side} · ${fmt(amount, 1)} mm/km</title></rect>`;
    }
    if (el("wire").checked) {
      const pts = mesh.nodes.map(([d, t]) => x(d) + " " + y(t));
      const path = mesh.faces.map((face) => "M" + face.map((i) => pts[i]).join("L") + "Z").join("");
      svg += `<path d="${path}" fill="none" stroke="#bce3ed" opacity=".48" stroke-width=".7" pointer-events="none"/>`;
    }
  }
  el("map").innerHTML = svg;
}

function render() {
  const { rows, matrix } = studies[el("cells").selectedIndex];
  const row = rows[selected];
  const mesh = meshes[selected];
  drawMap(mesh, row.memory);
  el("count").textContent = fmt(mesh.faces.length);
  el("gap").textContent = fmt(row.gap) + " m";
  el("force").textContent = force(row.force);
  el("choices")
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === selected));
  const scale = 100 / Math.max(0.05, ...rows.map((r) => r.difference));
  el("bars").innerHTML = rows
    .map(
      (r, i) =>
        `<div class="bar ${i === selected ? "current" : ""}"><strong>${i === rows.length - 1 ? "Referenz" : percent(r.difference)}</strong>${names[i]}<div class="track"><em style="left:${limit * scale}%"></em><i class="${r.pass ? "good" : ""}" style="width:${r.difference * scale}%"></i></div></div>`,
    )
    .join("");
  const ref = rows.at(-1);
  el("result").classList.toggle("warn", !row.pass);
  el("result").textContent =
    selected === rows.length - 1
      ? "Dieses Netz dient zum Vergleich. Auch seine Rechnung kann noch von der Auflösung abhängen."
      : `Gegenüber ${force(ref.force)} im feinen Netz beträgt die Abweichung ${percent(row.difference)}. Das liegt ${row.pass ? "innerhalb" : "außerhalb"} des 1-%-Ziels. Pro Seite sparen wir ${fmt(meshes.at(-1).faces.length - mesh.faces.length)} Dreiecke.`;
  el("matrix").innerHTML = matrix
    .map(
      (r, i) =>
        `<tr><th>${i ? 250 : 500} m</th>${r.map((c) => `<td>${force(c.force)}</td>`).join("")}</tr>`,
    )
    .join("");
  const [[a, b], [c, d]] = matrix;
  el("effects").textContent =
    `Verfeinern wir nur die erste Belastung, sinkt die Kraft um ${force(a.force - c.force)}. Verfeinern wir nur die zweite Phase, sinkt sie um ${force(a.force - b.force)}. Beide Vergleiche starten mit 500 m in beiden Phasen.`;
  el("model").textContent =
    `Bei durchgehend 250 m Knotenabstand ergeben 1 000 m große Materialzellen ${force(studies[0].rows.at(-1).force)} und 500 m große Zellen ${force(studies[1].rows.at(-1).force)}. Mit der Zellgröße ändern wir die Fläche, über die das Material gemeinsam nachgibt.`;
}
for (const [i, name] of names.entries()) {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => {
    selected = i;
    render();
  };
  el("choices").append(button);
}
el("cells").onchange = el("wire").onchange = render;
render();
