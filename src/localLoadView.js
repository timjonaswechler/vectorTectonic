import { localLoad, deviation, uncertainGauges } from "./localLoad.js";

const get = (id) => document.getElementById(id);
const fmt = (n, d = 2) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
let center = 0,
  net = "regional",
  results;
const locations = document.querySelectorAll("[data-position]");
const networks = document.querySelectorAll("[data-net]");
const pressure = () => Number(get("pressure").value) * 1e6;
const scale = 360 / 8000;
const x = (v) => 52 + scale * v,
  y = (v) => 207 - scale * v;
const text = (x, y, s, color = "#fff") => `<text x="${x}" y="${y}" fill="${color}">${s}</text>`;

// Feste Farbskala für alle Lasten und Netze. 0,2 mm/m entspricht
// der gleichmäßigen Verkürzung bei 6 MPa in dieser Probe.
function fill(xx) {
  const low = [31, 61, 87],
    high = xx < 0 ? [253, 157, 62] : [48, 204, 183];
  const fraction = Math.min(1, Math.abs(xx) / 0.0002);
  return "rgb(" + low.map((v, i) => Math.round(v + (high[i] - v) * fraction)).join(",") + ")";
}

function draw({ nodes, faces, u, strains, gauges }, uncertain) {
  const points = nodes.map(([a, b], i) => [x(a + 600 * u[2 * i]), y(b + 600 * u[2 * i + 1])]);
  const at = (a, b) => points[nodes.findIndex(([s, t]) => s === a && t === b)];
  const cells = faces
    .map(
      (face, i) =>
        `<path d="M${face.map((j) => points[j].join(",")).join("L")}Z" fill="${fill(strains[i].xx)}" stroke="#bfd9ee" stroke-opacity=".5" stroke-width=".8"/>`,
    )
    .join("");
  const labels = gauges
    .map((g, i) => {
      const [a, b] = at(g.x, g.y),
        [c, d] = at(g.x + 1000, g.y);
      const color = uncertain[i] ? "#ffe06b" : "#fff";
      const line = `M${a} ${b}L${c} ${d} M${a} ${b - 4}v8 M${c} ${d - 4}v8`;
      return (
        `<path d="${line}" stroke="#0b1c2d" stroke-width="5"/><path d="${line}" stroke="${color}" stroke-width="2"/>` +
        text(
          (a + c) / 2,
          (b + d) / 2 - 9,
          fmt(1000 * g.shortening, uncertain[i] ? 2 : 1) + (uncertain[i] ? " ?" : ""),
          color,
        )
      );
    })
    .join("");
  const arrows = [];
  if (pressure() > 0) {
    const half = center === null ? 4000 : 1000;
    for (let t = (center ?? 0) - half + 500; t < (center ?? 0) + half; t += 1000) {
      // Endpunkte der belasteten Kilometerstrecke gibt es in jedem Netz.
      const [a, b] = at(0, t - 500),
        [c, d] = at(0, t + 500);
      arrows.push(
        `<path d="M10 ${(b + d) / 2}H${(a + c) / 2 - 4}m-8 -6l8 6 -8 6" fill="none" stroke="#ffda74" stroke-width="3"/>`,
      );
    }
  }
  document.querySelector("svg").innerHTML =
    text(85, 0, "Rand") +
    text(295, 0, "Hinterland") +
    cells +
    '<rect x="52" y="27" width="360" height="360" fill="none" stroke="#d6e8f7" stroke-dasharray="4 5"/>' +
    arrows.join("") +
    labels;
}

function display() {
  const uncertain = uncertainGauges(results);
  draw(results[net], uncertain);
  for (const button of networks) {
    const key = button.dataset.net,
      count = results[key].faces.length;
    button.setAttribute("aria-pressed", key === net);
    button.querySelector("b").textContent = count;
    button.querySelector("i").style.width = (count / results.uniform.faces.length) * 100 + "%";
  }
  const rms = (key) => fmt(1000 * deviation(results[key], results.uniform));
  get("rms").innerHTML =
    `<b>Abweichung vom feinen Netz</b><br>Grob ${rms("coarse")} mm · Regional ${rms("regional")} mm<small>Quadratisches Mittel über alle neun Strecken. Auch das feine Netz ist eine Näherung.</small>`;
  const sample = results[net];
  const shift = (x) => fmt(sample.u[2 * sample.nodes.findIndex(([a, b]) => a === x && b === 0)]);
  const extra = results.regional.faces.length - results.coarse.faces.length;
  get("note").textContent =
    pressure() === 0
      ? "Ohne Last bleiben alle Abstände erhalten. Die Rechnung startet wieder mit dem groben Netz."
      : extra === 0
        ? `Der vordere Rand wandert um ${shift(0)} m, die Mitte um ${shift(4000)} m. Hinten hält die Stütze den Rand fest. Die Verkürzung je Kilometer und die Druckspannung von ${pressure() / 1e6} MPa sind überall gleich.`
        : `Die regionale Rechnung ergänzt ${extra} Dreiecke. Wechsle zwischen „Oben“ und „Unten“ und beobachte, wohin sich die feinen Dreiecke verschieben.`;
  const warning = get("warning");
  warning.hidden = !uncertain.some(Boolean);
  warning.textContent = warning.hidden
    ? ""
    : "? Hier liefern die Netze unterschiedliche Vorzeichen. Ob sich die Strecke wirklich verlängert, bleibt offen.";
}
function solve() {
  for (const b of locations)
    b.setAttribute("aria-pressed", b.dataset.position === String(center ?? "all"));
  results = localLoad({ center, pressure: pressure() });
  display();
}
for (const b of locations)
  b.onclick = () => {
    center = b.dataset.position === "all" ? null : Number(b.dataset.position);
    solve();
  };
for (const b of networks)
  b.onclick = () => {
    net = b.dataset.net;
    display();
  };
get("pressure").onchange = solve;
solve();
