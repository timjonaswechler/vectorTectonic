import { adaptiveContact } from "./adaptiveContact.js";

const el = (id) => document.getElementById(id);
const fmt = (n, d = 0) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const mint = "#60ebcb",
  amber = "#ff9d59";
const X = (y) => 70 + (y + 4000) * 0.075;
const label = (x, y, text, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
const dot = (x, y, fill, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
let run, tolerance;

function draw(index) {
  const { sample, intervals } = run.steps[index];
  const { nodes, faces } = sample.mesh;
  const previous = run.steps[index - 1]?.sample.mesh.nodes.length ?? nodes.length;
  let svg =
    '<defs><clipPath id="strip"><rect x="70" y="8" width="600" height="186"/></clipPath></defs>';
  svg += label(35, 59, "A") + label(35, 107, "Fuge") + label(35, 154, "B");
  svg += '<g clip-path="url(#strip)">';
  for (const sign of [-1, 1]) {
    const pts = nodes.map(([d, y]) => [X(y), 101 + sign * d * 0.075]);
    const path = faces.map((f) => "M" + f.map((i) => pts[i].join(",")).join("L") + "Z").join("");
    svg += `<path d="${path}" fill="${sign === 1 ? "#193853" : "#234247"}" stroke="#92acbf" stroke-width=".85"/>`;
  }
  for (const i of intervals) {
    const color = i.gap < -tolerance ? amber : i.gap < 0 ? mint : "#b3c5d5";
    svg += `<path d="M${X(i.a.y)} 101H${X(i.b.y)}" stroke="${color}" stroke-width="4"/>`;
  }
  for (const [i, [d, y]] of nodes.entries()) {
    if (i >= previous) {
      svg += dot(X(y), 101 + d * 0.075, mint, 2.4);
      if (d) svg += dot(X(y), 101 - d * 0.075, mint, 2.4);
    } else if (!d) svg += dot(X(y), 101, "#f3f5fa", 1.9);
  }
  svg += "</g>";
  // Gleiche Höhe für alle Durchgänge. Auch Minima außerhalb der
  // Segmentmitte werden als eigene Stützstelle gezeichnet.
  const Y = (mm) => 305 - mm * 4.8;
  svg += label(70, 219, "Überlappung in mm", "start");
  for (const mm of [0, 8, 16]) {
    svg +=
      label(54, Y(mm) + 5, mm, "end") +
      `<path d="M70 ${Y(mm)}H670" stroke="#577287" stroke-width="1"/>`;
  }
  if (index) svg += profile(run.steps[0].intervals, true);
  svg += profile(intervals, false);
  function profile(parts, ghost) {
    let curves = "";
    for (const i of parts) {
      if (i.gap >= 0) continue;
      const points = [];
      for (let j = 0; j <= 32; j++) points.push(j / 32);
      points.push(i.t);
      const coords = points
        .sort((a, b) => a - b)
        .map((t) => {
          const gap = (1 - t) * i.a.gap + t * i.b.gap - t * (1 - t) * i.sag;
          return [X(i.a.y + t * (i.b.y - i.a.y)), Y(Math.max(0, -1000 * gap))];
        });
      const color = ghost ? "#acbfce" : i.gap < -tolerance ? amber : mint;
      curves += `<path d="M${coords.join("L")}" stroke="${color}" stroke-opacity="${ghost ? 0.6 : 1}" stroke-width="${ghost ? 1 : 1.6}" fill="${color}" fill-opacity="${ghost ? 0.1 : 0.26}"/>`;
    }
    return curves;
  }
  svg += `<path d="M70 ${Y(1000 * tolerance)}H670" stroke="#ffedac" stroke-width="1.3" stroke-dasharray="5 4"/>`;
  for (const km of [-4, -2, 0, 2, 4])
    svg += label(X(km * 1000), 332, km + " km", km === 4 ? "end" : km === -4 ? "start" : "middle");
  el("mesh").innerHTML = svg;
}

const name = (i) => (i ? "Runde " + i : "Start");
function show(index) {
  const { steps } = run,
    step = steps[index],
    first = steps[0];
  for (const [i, button] of [...el("steps").children].entries())
    button.setAttribute("aria-pressed", i === index);
  draw(index);
  const extra = step.split.filter((i) => !step.violations.includes(i)).length;
  const count = step.split.length - extra;
  el("action").textContent = step.split.length
    ? `Orange markiert zu große Überlappungen. Im nächsten Durchgang werden ${count} betroffene Abschnitte geteilt.` +
      (extra
        ? ` Für einen gleichmäßigeren Übergang teilen wir außerdem ${extra} Nachbarabschnitte.`
        : "")
    : step.violations.length
      ? `In ${step.violations.length} Abschnitten bleibt die Überlappung zu groß. Dort ist der kleinste erlaubte Punktabstand erreicht.`
      : "Alle Abschnitte liegen innerhalb der Toleranz. Weitere Punkte sind hier nicht nötig.";
  el("current").textContent = name(index);
  el("current").hidden = index === 0;
  const row = (title, get) =>
    "<tr><th>" +
    title +
    "</th><td>" +
    get(first) +
    "</td>" +
    (index ? "<td>" + get(step) + "</td>" : "") +
    "</tr>";
  el("results").innerHTML =
    row("Größte Überlappung", (s) => fmt(s.overlap * 1000, 3) + " mm") +
    row("Randpunkte je Seite", (s) => s.sample.rim.length) +
    row("Dreiecke je Seite", (s) => s.sample.mesh.faces.length) +
    row("Kraft je 1 m Tiefe", (s) => fmt(s.sample.force / 1e9, 3) + " GN") +
    row("Kontaktbreite", (s) => fmt(s.sample.width, s.sample.width % 1 ? 1 : 0) + " m");
}
function update() {
  tolerance = Number(el("tolerance").value) / 1000;
  run = adaptiveContact({
    center: el("shape").value === "flat" ? null : 0,
    approach: Number(el("drive").value),
    tolerance,
  });
  const last = run.steps.length - 1,
    limit = run.status === "limit";
  el("summary").classList.toggle("limit", limit);
  const result = limit
    ? "Toleranz verfehlt"
    : last
      ? "Toleranz erreicht"
      : "Schon beim Start innerhalb der Toleranz";
  el("summary").textContent =
    "Endergebnis · " +
    result +
    " · " +
    (last ? last + (last === 1 ? " Runde" : " Runden") + " · " : "") +
    fmt(run.steps[last].overlap * 1000, 3) +
    " mm maximale Überlappung";
  el("steps").replaceChildren(
    ...run.steps.map((_, i) => {
      const button = document.createElement("button");
      button.textContent = name(i);
      button.onclick = () => show(i);
      return button;
    }),
  );
  show(last);
}
for (const id of ["drive", "shape", "tolerance"]) el(id).onchange = update;
update();
