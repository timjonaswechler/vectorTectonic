import { migrationChange } from "./migration.js";
const runs = MIGRATION_STUDY;
const el = (id) => document.getElementById(id);
const fmt = (x, d = 1) => x.toLocaleString("de-DE", { maximumFractionDigits: d });
const signed = (x, d = 1) =>
  Math.abs(x) < 0.5 * 10 ** -d ? "0" : (x > 0 ? "+" : "−") + fmt(Math.abs(x), d);
const cm = (x) =>
  Math.abs(x) < 1e-9 ? "0 cm" : Math.abs(x) < 0.001 ? "< 1 mm" : signed(x * 100) + " cm";

function plot(center, first, last) {
  const x = (y) => 358 + y * 0.071,
    height = (p) => 154 - p * 0.00001;
  let svg = '<text x="0" y="19">MPa</text>';
  for (const p of [0, 5, 10]) {
    const y = height(p * 1e6);
    svg += `<text x="44" y="${y + 5}" text-anchor="end">${p}</text><path d="M74 ${y}H642" stroke="#415568"/>`;
  }
  for (const y of [-4, -2, 0, 2, 4])
    svg += `<text x="${x(1000 * y)}" y="181" text-anchor="middle">${signed(y)}</text>`;
  svg += `<path d="M${x(center)} 12V154" stroke="#e9f4ff" stroke-dasharray="4 4"/>`;
  for (const [step, color, row] of [
    [last, "#59dfd1", 18],
    [first, "#ffc071", 36],
  ]) {
    if (!step.zone) continue;
    let path = `M${x(step.zone.from)} 154`;
    for (const [, hi, p] of step.profile) path += `V${height(p)}H${x(hi)}`;
    svg += `<path d="${path}V154" fill="${color}" fill-opacity=".16" stroke="${color}" stroke-width="2"/>`;
    const pos = x(step.zone.centroid);
    svg += `<path d="M${pos} ${row}V154" stroke="${color}" opacity=".72"/><path d="M${pos} ${row - 6}l6 6 -6 6 -6 -6Z" fill="${color}"/>`;
  }
  el("plot").innerHTML = svg;
  el("start").textContent = "━ " + fmt(first.approach) + " m Vorschub";
  el("end").textContent = "━ " + fmt(last.approach) + " m Vorschub";
}

// 40 Prozentpunkte je Meter ergeben ±1,25 m um die Nulllinie.
function bar(v, side) {
  return `<td>${cm(v)}<div class="track ${side}"><i style="left:${50 + 40 * Math.min(0, v)}%;width:${40 * Math.abs(v)}%"></i></div></td>`;
}

function render() {
  const center = Number(el("center").value),
    youngB = Number(el("young").value) * 1e9;
  const [i, j] = [
    [0, 3],
    [1, 3],
    [2, 3],
    [1, 2],
  ][el("drive").selectedIndex];
  const series = runs.filter((r) => r.center === center && r.youngB === youngB);
  const index = el("net").selectedIndex;
  const current = series.find((r) => r.spacing === [62.5, 125][index]);
  const other = series.find((r) => r !== current);
  const first = current.steps[i],
    last = current.steps[j];
  const { zone, marks } = migrationChange(first, last);
  const control = migrationChange(other.steps[i], other.steps[j]);
  const tip = marks[1];
  plot(center, first, last);
  const movement = !zone
    ? "Bei der ersten Berührung gibt es noch keinen Kraftschwerpunkt."
    : Math.abs(zone.centroid) < 1e-9
      ? "Der Kraftschwerpunkt bleibt in der Mitte."
      : `Der Kraftschwerpunkt wandert ${fmt(Math.abs(zone.centroid))} m nach ${zone.centroid < 0 ? "links" : "rechts"}.`;
  el("summary").textContent =
    movement + ` An der Spitze bewegt sich A um ${cm(tip.a)} und B um ${cm(tip.b)}.`;
  el("changes").textContent = zone
    ? `Das linke Ende verschiebt sich um ${signed(zone.from, 2)} m, das rechte um ${signed(zone.to, 2)} m. ${zone.middle === 0 ? "Die Mitte bleibt am selben Ort." : "Die Mitte zwischen beiden wandert um " + signed(zone.middle, 2) + " m."}`
    : `Bei ${fmt(last.approach)} m Vorschub reicht die Druckzone von ${signed(last.zone.from, 2)} bis ${signed(last.zone.to, 2)} m. Der Kraftschwerpunkt liegt bei ${signed(last.zone.centroid)} m.`;
  const state = (m) => (m.loaded ? "Druck" : "frei");
  el("marks").innerHTML = marks
    .map(
      ({ a, b, relative }, k) =>
        `<tr><th>${["1 km links", "Spitze", "1 km rechts"][k]}<small>${state(first.marks[k])} → ${state(last.marks[k])}</small></th>${bar(a, "a")}${bar(b, "b")}<td>${cm(relative)}</td></tr>`,
    )
    .join("");
  el("check").textContent =
    `Netzvergleich mit ${fmt(other.spacing)} m Randabstand · ${zone ? "Unterschied der Schwerpunktwanderung " + fmt(Math.abs(zone.centroid - control.zone.centroid), 2) + " m · " : ""}Unterschied beim Relativweg an der Spitze ${fmt(Math.abs(tip.relative - control.marks[1].relative) * 1000, 2)} mm.`;
}
for (const input of document.querySelectorAll("select")) input.onchange = render;
render();
