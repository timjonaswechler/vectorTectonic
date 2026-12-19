import { advance, positionAt, R } from "./contact.js";
import { disk, headland } from "./contactExamples.js";
import { angle, greatArc, smallCircle, unit } from "./sphere.js";

const el = (id) => document.getElementById(id);
const years = (t) => Math.round(t * 1e6).toLocaleString("de-DE") + " J.";
const scenarios = {
  fast: { pieces: () => [disk("A", -10, 5, 20), disk("B", 10, 5, -20)], span: 1, scale: 17, bar: 5 },
  large: {
    pieces: () => [disk("A", -137.5, 100, 20), disk("B", 137.5, 100, -10)],
    span: 3,
    scale: 1.13,
    bar: 50,
  },
  tip: { pieces: () => headland(+el("parts").value), span: 2, scale: 1.48, bar: 50 },
  graze: {
    pieces: () => [disk("A", -10, 5, 20), disk("B", 10, 5, -20, 10)],
    span: 1,
    scale: 11,
    bar: 5,
    latitude: 5,
  },
  miss: {
    pieces: () => [disk("A", -10, 5, 20), disk("B", 10, 5, -20, 10.001)],
    span: 1,
    scale: 11,
    bar: 5,
    latitude: 5,
  },
};
let scene = "fast",
  initial,
  stop,
  hits,
  animation;
const tabs = document.querySelectorAll("[data-case]");

// Orthografische Nahansicht entlang der x-Achse. Das Abtasten zum
// Zeichnen ist von der Kontaktsuche vollständig getrennt.
function project(p) {
  const { scale, latitude = 0 } = scenarios[scene];
  return [330 + R * p.y * scale, 132 - (R * p.z - latitude) * scale];
}
function outline(piece) {
  if (piece.center) {
    const north = unit(0, 0, 1).projectOnPlane(piece.center).normalize();
    const start = piece.center
      .clone()
      .multiplyScalar(Math.cos(piece.radius / R))
      .addScaledVector(north, Math.sin(piece.radius / R));
    const circle = smallCircle(piece.center, start);
    return Array.from({ length: 120 }, (_, i) => circle.point((i * Math.PI) / 60));
  }
  return piece.points.flatMap((p, i) => {
    const arc = greatArc(p, piece.points[(i + 1) % piece.points.length]);
    return Array.from({ length: 8 }, (_, j) => arc.point(j / 8));
  });
}
function path(piece) {
  return "M" + outline(piece).map(project).join("L") + "Z";
}
function draw() {
  const t = (stop * Number(el("time").value)) / 1000;
  const { bar, scale } = scenarios[scene];
  const pieces = initial.map((p) => positionAt(p, t));
  const colors = ["#42cab1", "#eb9666"];
  let drawing = "";
  for (const [i, piece] of pieces.entries()) {
    const anchor =
      piece.center ??
      piece.points.reduce((sum, p) => sum.add(p), piece.points[0].clone().setScalar(0)).normalize();
    const [x, y] = project(anchor);
    const v = Math.round(piece.omega.z * R);
    const label = piece.id + " " + (v > 0 ? v + " →" : "← " + -v);
    drawing +=
      '<path d="' +
      path(piece) +
      '" stroke="' +
      colors[i] +
      '" stroke-width="2" fill="' +
      colors[i] +
      '" fill-opacity=".52"/>';
    drawing += '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle">' + label + "</text>";
  }
  for (const piece of initial)
    drawing +=
      '<path d="' +
      path(piece) +
      '" fill="none" stroke="#eef8ff" stroke-opacity=".7" stroke-dasharray="5 5"/>';
  if (t === stop || +el("time").value === 1000)
    for (const hit of hits) {
      const [x, y] = project(hit.point);
      drawing +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="7" stroke="#0b1c2d" stroke-width="2" fill="#ffdc76"/>';
    }
  el("drawing").innerHTML =
    drawing +
    '<path d="M9 238v8h' +
    bar * scale +
    'v-8" stroke="white" fill="none"/><text x="9" y="229">' +
    bar +
    " km</text>";
  el("elapsed").textContent = years(t);
  el("status").textContent = "Tempo in mm/Jahr";
  if (pieces[0].center) {
    const gap = Math.max(
      0,
      R * angle(pieces[0].center, pieces[1].center) - pieces[0].radius - pieces[1].radius,
    );
    el("status").textContent +=
      " · Abstand " +
      (gap < 1
        ? Math.round(gap * 1000) + " m"
        : gap.toLocaleString("de-DE", { maximumFractionDigits: 2 }) + " km");
  }
}

function pause() {
  cancelAnimationFrame(animation);
  animation = null;
  el("run").textContent = "Abspielen";
}

function calculate() {
  pause();
  const speed = +el("speed").value,
    dt = +el("dt").value;
  const config = scenarios[scene];
  initial = config.pieces();
  for (const p of initial) p.omega.multiplyScalar(speed);
  // Volle Schritte anbieten, damit die Restzeit für E2 stimmt. Endet das
  // Beobachtungsfenster früher, kürzen wir nur die kontaktfreie Wiedergabe.
  const horizon = config.span / speed;
  let state = initial,
    result,
    steps = 0;
  stop = 0;
  do {
    result = advance(state, dt);
    if (stop + result.time > horizon) result = advance(state, horizon - stop);
    state = result.pieces;
    stop += result.time;
    hits = result.contacts;
    steps++;
  } while (!hits.length && horizon - stop > 1e-10);
  el("mesh").hidden = scene !== "tip";
  el("time").value = 0;
  el("end").textContent = hits.length ? "Zum Kontakt" : "Zum Ende";
  el("when").textContent = hits.length ? years(stop) : "Keiner";
  el("rest").textContent = years(result.remaining);
  el("step").textContent = steps;
  el("explain").textContent = !hits.length
    ? "Kein Kontakt im Zeitfenster. Ziehe den Zeitregler in die Mitte und prüfe den Abstand unter der Karte."
    : hits[0].kind === "tangent"
      ? "Die Ränder streifen sich. Die Bahnen würden sich anschließend wieder trennen."
      : scene === "tip"
        ? "Die Spitze trifft die Gegenseite zuerst. Verändere die Zahl der Teilbögen und prüfe, ob sich der Kontaktzeitpunkt verschiebt."
        : scene === "fast"
          ? "Bei einfachem Tempo sind die Stücke an beiden Enden eines ungebremsten Millionenschritts getrennt. Nur die Suche im Schritt findet den Kontakt."
          : "Die Mittelpunkte starten 275 km auseinander. Die beiden Radien lassen eine Lücke von 75 km.";
  for (const tab of tabs) tab.setAttribute("aria-pressed", tab.dataset.case === scene);
  draw();
}
for (const tab of tabs)
  tab.onclick = () => {
    scene = tab.dataset.case;
    calculate();
  };
for (const name of ["speed", "dt", "parts"]) el(name).onchange = calculate;
el("time").oninput = () => {
  pause();
  draw();
};
el("reset").onclick = () => {
  pause();
  el("time").value = 0;
  draw();
};
el("end").onclick = () => {
  pause();
  el("time").value = 1000;
  draw();
};
el("run").onclick = () => {
  if (animation != null) return pause();
  if (+el("time").value === 1000) el("time").value = 0;
  const start = performance.now() - 4 * Number(el("time").value);
  el("run").textContent = "Pause";
  function frame(now) {
    el("time").value = Math.min(1000, (now - start) / 4);
    draw();
    if (+el("time").value === 1000) pause();
    else animation = requestAnimationFrame(frame);
  }
  animation = requestAnimationFrame(frame);
};
calculate();
