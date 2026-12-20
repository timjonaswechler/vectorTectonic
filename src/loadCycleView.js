import { createPair, loadPair } from "./loadCycle.js";

const el = (id) => document.getElementById(id);
const fmt = (x) => x.toLocaleString("de-DE", { maximumFractionDigits: 3 });
const metres = (x) => fmt(x) + " m";
const mpa = (x) => fmt(x / 1e6) + " MPa";
const modes = [
  {},
  { youngA: 60e9, youngB: 30e9, yieldA: 8e6, yieldB: 4e6 },
  { yieldA: null, yieldB: null },
];
let fresh, state;

function drawBlocks({ A, B, approach }) {
  // 250 SVG-Einheiten für 10 km Länge, aber 25 je m Verschiebung.
  const scale = 25,
    drive = (approach * scale) / 2;
  const left = 50 + drive,
    right = 550 - drive;
  function block(x, side, body, color) {
    const w = 250 - scale * body.shortening;
    const marks = [0.25, 0.5, 0.75]
      .map(
        (t) =>
          `<path d="M${x + w * t} 34v62" stroke="#0d2636" opacity=".24" stroke-dasharray="3 4"/>`,
      )
      .join("");
    return `<rect x="${x}" y="34" width="${w}" height="62" fill="${color}" stroke="#0d2636" stroke-width="1.5"/>${marks}
      <text x="${x + w / 2}" y="73" font-size="24" font-weight="bold" text-anchor="middle" fill="#0d2636">${side}</text>`;
  }
  el("blocks").innerHTML =
    block(left, "A", A, "#72d5d0") +
    block(right - 250 + scale * B.shortening, "B", B, "#96b9ee") +
    `<path d="M50 34H550V96H50Z M300 24V106" fill="none" stroke="#eef8ff" stroke-dasharray="4 5" opacity=".7"/>
     <path d="M${left} 31v68 M${right} 31v68" stroke="white" stroke-width="4"/>`;
}

// Zwei hypothetische Lastpfade aus unveränderten Zuständen. Die Zeiger-
// position und die Materialgeschichte bleiben vom Zeichnen unabhängig.
function drawChart() {
  const x = (d) => 36 + d * 36;
  const y = (p) => 152 - (p / 1e6) * 7;
  const path = (start) =>
    Array.from({ length: 181 }, (_, i) => {
      const d = i / 20;
      return x(d) + "," + y(loadPair(start, d).pressure);
    }).join(" ");
  let svg = '<g fill="#486373" font-size="13">';
  for (const p of [0, 6, 12, 18]) {
    const h = y(p * 1e6);
    svg += `<path d="M36 ${h}h324" stroke="#d4dfe3"/><text x="27" y="${h + 4}" text-anchor="end">${p}</text>`;
  }
  for (const d of [0, 3, 6, 9])
    svg += `<text x="${x(d)}" y="174" text-anchor="middle">${d} m</text>`;
  svg += `<text x="5" y="12">MPa</text></g>
  <polyline fill="none" stroke="#879cab" stroke-width="3" stroke-dasharray="6 4" points="${path(fresh)}"/>
  <polyline fill="none" stroke="#087467" stroke-width="2.5" points="${path(state)}"/>
  <circle cx="${x(state.approach)}" cy="${y(state.pressure)}" r="6" fill="#ffbc5a" stroke="#1b3746" stroke-width="2"/>`;
  el("chart").innerHTML = svg;
}

function render(message) {
  const { A, B, approach, pressure, elastic, permanent, gap } = state;
  el("drive").value = approach;
  el("distance").value = metres(approach);
  el("pressure").textContent = mpa(pressure);
  el("elastic").textContent = metres(elastic);
  el("plastic").textContent = metres(permanent);
  el("gap").textContent = metres(gap);
  el("parts").innerHTML = [
    ["Elastisch", "elastic"],
    ["Bleibend", "permanent"],
    ["Gesamt", "shortening"],
  ]
    .map(
      ([label, key]) =>
        `<tr><th>${label}</th><td>${metres(A[key])}</td><td>${metres(B[key])}</td></tr>`,
    )
    .join("");
  el("material").textContent =
    `Elastizitätsmodul A / B · ${A.young / 1e9} / ${B.young / 1e9} GPa. ` +
    (A.yieldStress === null
      ? "Beide Seiten bleiben elastisch."
      : `Anfängliche Fließgrenzen A / B · ${mpa(A.yieldStress)} / ${mpa(B.yieldStress)}.`);
  el("message").textContent = message;
  drawBlocks(state);
  drawChart();
}

function move(d, hold = false) {
  const before = state;
  state = loadPair(before, d);
  const { pressure, permanent, gap } = state;
  if (hold)
    render(
      `Die Ränder stehen fest. Der Druck bleibt bei ${mpa(pressure)}. Es entsteht keine weitere Verkürzung.`,
    );
  else if (gap > 1e-9)
    render(
      `Die Fuge ist offen. Die Proben bleiben zusammen um ${metres(permanent)} kürzer. Kontakt entsteht wieder bei ${metres(permanent)} Vorschub.`,
    );
  else if (pressure < 1e-4)
    render(
      permanent > 1e-9
        ? `Die Proben berühren sich gerade noch. Der Druck ist weg. ${metres(permanent)} Verkürzung bleiben erhalten.`
        : "Beide Seiten haben ihre Ausgangslänge und berühren sich druckfrei.",
    );
  else if (permanent > before.permanent + 1e-9)
    render(
      `Die Fließgrenze wurde überschritten. Beim Entlasten federn ${metres(state.elastic)} zurück. ${metres(permanent)} bleiben als Verkürzung erhalten.`,
    );
  else
    render(
      `Bei ${metres(d)} Vorschub trägt eine frische Probe ${mpa(loadPair(fresh, d).pressure)}. Mit der bisherigen Belastung sind es ${mpa(pressure)}.`,
    );
}

function reset(approach) {
  fresh = createPair(modes[el("mode").selectedIndex]);
  state = fresh;
  move(approach);
}
// Eingaben in 0,1 m. Beim Entlasten darf der Regler auch zwischen
// diesen Werten stehen, z. B. bei 0,55 m nach 3,1 m Vorschub.
el("drive").oninput = (event) => move(Math.round(event.target.valueAsNumber * 10) / 10);
el("push").onclick = () => move(3);
el("hold").onclick = () => move(state.approach, true);
el("release").onclick = () => move(Math.min(state.approach, state.permanent));
el("open").onclick = () => move(0);
el("peak").onclick = () => move(9);
el("reset").onclick = () => reset(0);
el("mode").onchange = () => reset(3);
reset(3);
