import { advance } from "./contact.js";
import { headland } from "./contactExamples.js";
import { contactDrive, compress, length, width } from "./compression.js";

const get = (id) => document.getElementById(id);
const fmt = (n, d = 2) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const drive = contactDrive(advance(headland(), 2), 100);
get("source").textContent =
  `Am Vorsprung aus E1 kommen sich die Ränder in 100 Jahren um ${fmt(drive.approach)} m näher. Wir geben diesen Weg an den Außenkanten zweier Proben vor. Die Dreiecke zeigen die berechnete Verformung.`;
function draw(A, B, approach) {
  const scale = 280 / length;
  const zoom = 1000;
  const x = (v) => 340 + v * scale,
    y = (v) => 120 - v * scale;
  const label = (x, y, s, color = "#fff") => `<text x="${x}" y="${y}" fill="${color}">${s}</text>`;
  function block({ points, faces }, side, name, color) {
    const coords = points.map((p) => x(p.x + p.dx * zoom) + "," + y(p.y + p.dy * zoom));
    const triangles = faces.map((f) => "M" + f.map((i) => coords[i]).join("L") + "Z").join("");
    const start = x(side < 0 ? -length : 0);
    const center = start + 140;
    const edge = x(side * length),
      end = x(side * (length - (approach / 2) * zoom));
    const sign = Math.sign(end - edge);
    const arrow = sign
      ? `<path d="M${edge} 120 H${end} m${-sign * 9} -7 l${sign * 9} 7 l${-sign * 9} 7" fill="none" stroke="#fff" stroke-width="3"/>`
      : "";
    return `<path d="${triangles}" fill="${color}" fill-opacity=".29" stroke="${color}" stroke-width="1.1"/>
    <rect x="${start}" y="${y(width / 2)}" width="280" height="${scale * width}" stroke="#e1e9f4" stroke-dasharray="5 5" fill="none"/>
    ${arrow}${label(center, 4, name, color)}`;
  }
  const left = A.points.filter((p) => p.x === 0);
  const right = B.points.filter((p) => p.x === 0);
  const low = Math.max(left[0].y + left[0].dy * zoom, right[0].y + right[0].dy * zoom);
  const high = Math.min(left.at(-1).y + left.at(-1).dy * zoom, right.at(-1).y + right.at(-1).dy * zoom);
  const line = x(left[0].dx * zoom);
  const contact =
    approach > 0 ? `<path d="M${line} ${y(low)} V${y(high)}" stroke="#fff" stroke-width="4"/>` : "";
  document.querySelector("svg").innerHTML =
    block(A, -1, "Probe A", "#4ae3ca") +
    block(B, 1, "Probe B", "#ffc077") +
    contact +
    label(
      340,
      250,
      approach > 0
        ? "Unter Druck"
        : approach === 0
          ? "Berührung ohne Druck"
          : "Spalt " + fmt(-approach) + " m",
    );
  get("scale").textContent = `Verschiebungen ${fmt(zoom, 0)}-fach vergrößert`;
}
function update() {
  const approach = Number(get("drive").value),
    slide = get("slip").checked ? 2 : 0;
  const youngA = Number(get("a").value) * 1e9,
    youngB = Number(get("b").value) * 1e9;
  const { A, B, pressure } = compress({
    approach,
    slide,
    youngA,
    youngB,
    rows: Number(get("mesh").value),
  });
  draw(A, B, approach);
  get("value").textContent = fmt(approach, 1) + " m";
  get("da").textContent = fmt(A.shortening) + " m";
  get("db").textContent = fmt(B.shortening) + " m";
  get("pressure").textContent = fmt(pressure / 1e6) + " MPa";
  const softer = youngA < youngB ? "A" : "B";
  let note =
    approach < 0
      ? "Zwischen den Proben liegt ein Spalt. Keine Seite zieht die andere mit."
      : approach === 0
        ? "Die Kanten berühren sich gerade. Beide Proben haben ihre ursprüngliche Form."
        : (youngA === youngB
            ? "Beide Proben geben gleich weit nach."
            : `Probe ${softer} ist weicher und gibt stärker nach.`) +
          " Solange du die Außenkanten hier hältst, bleibt der Druck bestehen.";
  if (slide) note += " Seitliches Gleiten ist reibungsfrei und ändert den Druck nicht.";
  get("explain").textContent = note;
}
function move(value) {
  get("drive").value = value;
  update();
}
get("load").onclick = () => {
  get("slip").checked = false;
  move(drive.approach);
};
get("release").onclick = () => move(0);
get("openGap").onclick = () => move(-2);
get("swap").onclick = () => {
  [get("a").value, get("b").value] = [get("b").value, get("a").value];
  update();
};
document.querySelector("main").addEventListener("input", update);
move(drive.approach);
