import { bilateral, driveFromTip } from "./bilateral.js";
import { initialThickness, materialState, transfer, recalculate, locateMark } from "./material.js";

const get = (id) => document.getElementById(id);
const fmt = (n, d = 2) =>
  (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toLocaleString("de-DE", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
const signed = (v, d = 2) => (v >= 0.5 * 10 ** -d ? "+" : "") + fmt(v, d);
const loaded = bilateral({ approach: driveFromTip(0, 100).approach });
const relaxed = bilateral({ approach: 0 }).coarse;
let source = "regional2",
  pressed = true;
let comparison = "";
let states = ["A", "B"].map((side) => materialState(loaded[source], side));
const meshName = (key) => get("mesh").querySelector('[value="' + key + '"]').textContent;
for (const state of states)
  for (const m of state.material.marks) {
    get("pick").add(new Option(m.id, m.id));
  }

function fill(change) {
  const a = [33, 63, 91],
    b = change < 0 ? [53, 206, 191] : [254, 145, 58];
  const t = Math.min(1, Math.abs(change) / 16);
  return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",") + ")";
}

function draw(state) {
  const point = ([d, y]) => [350 + state.field.sign * (8 + 0.038 * d), 182 - 0.038 * y];
  const marks = state.material.marks.map((m) => locateMark(state, m));
  const selected = marks.find((m) => m.id === get("pick").value);
  const cells = state.cells
    .map((c, i) => {
      const outline = selected?.cells.includes(i);
      const path = c.corners.map((p) => point(p).join(",")).join("L");
      return `<path d="M${path}Z" fill="${fill(c.thickness - initialThickness)}" stroke="${outline ? "#ffe276" : "#b9d1e5"}" stroke-opacity="${outline ? 1 : 0.45}" stroke-width="${outline ? 2 : 0.7}"/>`;
    })
    .join("");
  const name = state.material.side;
  const pins = marks
    .map((m) => {
      const [x, y] = point(m.address),
        color = selected === m ? "#ffe276" : "white";
      return `<g data-id="${m.id}"><circle cx="${x}" cy="${y}" r="6" stroke="#102333" stroke-width="2" fill="${color}"/><text x="${x + state.field.sign * 25}" y="${y + 5}" fill="${color}">${m.id}</text></g>`;
    })
    .join("");
  if (selected) {
    const c = state.cells[selected.cells[0]];
    get("marker").innerHTML =
      `<b>${selected.id} · Herkunft ${selected.origin}</b> · Verschiebung um ${fmt(1000 * Math.hypot(selected.dx, selected.dy), 1)} mm<br>Mittlere Dickenänderung in Zelle ${selected.cells[0] + 1} · ${signed(c.thickness - initialThickness, 3)}&nbsp;m`;
  }
  return `<text x="${350 + 160 * state.field.sign}" y="19">Kruste ${name}</text>` + cells + pins;
}
function display() {
  const target = get("mesh").value;
  document.querySelector("svg").innerHTML = states.map(draw).join("");
  for (const b of document.querySelectorAll("[data-load]"))
    b.setAttribute("aria-pressed", Boolean(+b.dataset.load) === pressed);
  get("solve").disabled = !pressed || source === target;
  get("source").textContent =
    (pressed ? "Lastrechnung auf „" + meshName(source) + "“" : "Unbelastete Ausgangsform") +
    " · " +
    states[0].cells.length +
    " Zellen je Seite";
  const data = [
    ["Flächenänderung", (s) => signed(s.current - s.reference, 1) + " m²"],
    ["Mittlere Dickenänderung", (s) => signed(s.thickness - initialThickness, 3) + " m"],
    ["Volumen", (s) => fmt(s.volume / 1e9, 4) + " km³"],
    ["Bilanzabweichung", (s) => fmt(Math.abs(s.volume - s.material.volume), 3) + " m³"],
  ];
  document.querySelector("tbody").innerHTML = data
    .map(
      ([title, value]) =>
        `<tr><th>${title}</th>${states.map((s) => "<td>" + value(s) + "</td>").join("")}</tr>`,
    )
    .join("");
  get("compare").textContent =
    pressed && target !== source
      ? "Nur das Netz wurde gewechselt. Die neuen Zellen mitteln über andere Bereiche. Fläche und Volumen beider Stücke bleiben erhalten."
      : comparison;
  const a = states[0];
  get("effect").textContent =
    `Gerade Kanten würden am gebogenen Rand von A ${fmt(a.reference - a.chordArea)} m² der Ausgangsfläche auslassen. Die Bilanz verwendet die Kurve selbst.`;
}

function changeMesh() {
  states = states.map((s) => transfer(s, loaded[get("mesh").value].mesh));
  display();
}
function apply() {
  states = states.map((s) => recalculate(s, pressed ? loaded[source] : relaxed));
  changeMesh();
}
get("mesh").onchange = () => {
  comparison = "";
  changeMesh();
};
get("solve").onclick = () => {
  const before = states[0].thickness,
    old = meshName(source);
  source = get("mesh").value;
  apply();
  comparison = `Die Lastrechnung auf „${meshName(source)}“ ergibt für A eine um ${fmt(1000 * Math.abs(states[0].thickness - before), 1)} mm ${states[0].thickness > before ? "größere" : "kleinere"} mittlere Dicke als auf „${old}“. Das ist der Einfluss der Auflösung.`;
  get("compare").textContent = comparison;
};
for (const b of document.querySelectorAll("[data-load]"))
  b.onclick = () => {
    comparison = "";
    pressed = Boolean(+b.dataset.load);
    apply();
  };
get("pick").onchange = display;
document.querySelector("svg").onclick = (e) => {
  const pin = e.target.closest("[data-id]");
  if (pin) {
    get("pick").value = pin.dataset.id;
    display();
  }
};
display();
