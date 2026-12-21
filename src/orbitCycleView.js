import { Color, Euler, Quaternion, Vector3 } from "three";
import { weights } from "./overlay.js";
import { site, radius } from "./orbitCycle.js";

const el = (id) => document.getElementById(id);
const show = (id, value) => (el(id).textContent = value);
const fmt = (x, n = 2) =>
  x.toLocaleString("de-DE", { minimumFractionDigits: n, maximumFractionDigits: n });
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const worker = new Worker(
  URL.createObjectURL(new Blob([ORBIT_WORKER], { type: "text/javascript" })),
);
const targets = [...document.querySelectorAll("[data-target]")];
let frame,
  running = false,
  busy = false,
  target = null,
  timer,
  selected;
let camera = new Quaternion(),
  pitch = -0.36,
  yaw = 0.1;
const rotation = () => new Quaternion().fromArray(frame.state.rotation);
const vec = (x, y, z) => new Vector3(x, y, z);
const center = () => vec(0, 0, 1).applyQuaternion(rotation());

function focus() {
  camera.setFromUnitVectors(center(), vec(0.25, 0.2, 1).normalize());
  globe();
}

function globe() {
  const p = center(),
    m = p.clone().applyQuaternion(camera);
  let lines = "";
  const pixel = (q) => [130 + 114 * q.x, 130 - 114 * q.y].map((n) => n.toFixed(2)).join(",");
  // Nur die vordere Halbkugel zeichnen. Die Kugelkarte und die
  // Detailansicht verwenden dieselbe Drehung der Probe.
  for (let i = -5; i <= 17; i++) {
    let pen = false;
    for (let j = 0; j <= 180; j++) {
      const a = i <= 5 ? j * 2 : (i - 6) * 30,
        b = i <= 5 ? i * 15 : j - 90;
      const v = site((a * Math.PI * radius) / 180, (b * Math.PI * radius) / 180, camera);
      if (v.z >= 0) lines += (pen ? "L" : "M") + pixel(v);
      pen = v.z >= 0;
    }
  }
  const lat = (Math.asin(clamp(p.y, -1, 1)) * 180) / Math.PI;
  const lon = (Math.atan2(p.x, p.z) * 180) / Math.PI;
  show(
    "where",
    fmt(lat, 1) +
      "° Breite" +
      (Math.abs(lat) < 89.999 ? " · " + fmt(lon, 1) + "° Länge" : "") +
      (m.z < 0 ? " · Rückseite" : ""),
  );
  el("globe").innerHTML =
    `<defs><radialGradient id="ocean" cx="30%" cy="24%" r="80%"><stop stop-color="#34858e"/><stop offset="1" stop-color="#102c47"/></radialGradient></defs>
    <circle cx="130" cy="130" r="115" fill="url(#ocean)" stroke="#518498"/>
    <path d="${lines}" fill="none" stroke="#abd8db" opacity=".34" stroke-width=".8"/>
    ${m.z < 0 ? "" : `<g transform="translate(${pixel(m)})" fill="#ffda76"><circle r="12" fill-opacity=".16" stroke="#ffda76"/><circle r="5"/></g>`}`;
}

function inspect() {
  if (!selected) return;
  const [s, i] = selected;
  const stress = frame.sample[s].pressure[i] / 1e6;
  show(
    "inspect",
    `${s} · Zelle ${i + 1}   /   ${fmt(Math.abs(stress))} MPa ${stress < 0 ? "Zug" : "Druck"}   /   ${fmt(frame.state.memory[s][i] * 100, 4)} % bleibende Stauchung`,
  );
}

function patch() {
  const { sample, state, surface, rim } = frame;
  const field = el("field").value,
    memory = field === "memory";
  const mesh = el("mesh").value,
    factor = el("exaggerate").checked ? 200 : 1;
  const unrotate = rotation().invert(),
    tilt = new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, "YXZ"));
  const stops = memory ? ["#24516a", "#55cbc7", "#f2fbae"] : ["#24516a", "#df895c", "#ffe098"];
  show("min", memory ? "0 %" : "0 MPa");
  show("max", memory ? "≥ 0,04 %" : "≥ 16 MPa");
  el("ramp").style.background = "linear-gradient(90deg," + stops.join(",") + ")";
  const colors = stops.map((s) => new Color(s));
  const color = (value) => {
    const f = clamp(value, 0, 1) * 2;
    return (
      "#" +
      colors[f < 1 ? 0 : 1]
        .clone()
        .lerp(colors[f < 1 ? 1 : 2], f < 1 ? f : f - 1)
        .getHexString()
    );
  };
  const path = (p, stroke, width) =>
    `<path d="${p}" stroke="${stroke}" stroke-width="${width}" fill="none" pointer-events="none"/>`;
  let svg = "",
    cells = "",
    borders = "",
    seam = "",
    highlight = "";
  for (const s of ["A", "B"]) {
    const sign = s === "A" ? -1 : 1;
    const points = sample[s].points.map((p, i) => {
      // Nur in der Darstellung die Abweichung vom rechteckigen
      // Referenzkörper längs vergrößern, einschließlich des Randprofils.
      const x = sign * p.depth;
      const v =
        factor === 1
          ? vec().copy(surface[s].points[i])
          : site(x + factor * (p.x + p.dx - x), p.y + p.dy, rotation());
      v.applyQuaternion(unrotate)
        .sub(vec(0, 0, 1))
        .multiplyScalar(radius)
        .applyQuaternion(tilt);
      return [430 + v.x * 0.047, 220 - v.y * 0.047];
    });
    const data = memory ? state.memory[s] : sample[s].pressure;
    const fills = data.map((x) =>
      !memory && x < -1e4 ? "#5366a0" : color(x / (memory ? 0.0004 : 16e6)),
    );
    const pixel = (xy) => xy.map((x) => x.toFixed(2)).join(",");
    // Die Schnittpolygone der Materialrechnung folgen der Verschiebung
    // im zugehörigen Dreieck. Ihre Innenkanten sind keine Zellgrenzen.
    if (mesh === "solver" || mesh === "both") {
      for (const face of sample.mesh.faces)
        borders += "M" + face.map((id) => pixel(points[id])).join("L") + "Z";
    }
    sample.groups.forEach((pieces, cell) => {
      let d = "";
      const active = selected?.[0] === s && selected[1] === cell;
      for (const piece of pieces) {
        const ids = sample.mesh.faces[piece.face];
        const triangle = ids.map((i) => sample.mesh.nodes[i]);
        const vertices = piece.points.map((q) => {
          const w = weights(triangle, q);
          return pixel(
            [0, 1].map((k) => ids.reduce((sum, id, j) => sum + w[j] * points[id][k], 0)),
          );
        });
        d += "M" + vertices.join("L") + "Z";
        for (const [j, p] of piece.points.entries()) {
          const q = piece.points.at(j - 1);
          // Unter einem Mikrometer im Materialraum als gleiche Linie werten.
          if (
            p.some(
              (v, k) =>
                Math.abs(v - q[k]) < 1e-6 && Math.abs(v - Math.round(v / 1000) * 1000) < 1e-6,
            )
          ) {
            const line = "M" + vertices.at(j - 1) + "L" + vertices[j];
            if (mesh === "material" || mesh === "both") cells += line;
            if (active) highlight += line;
          }
        }
      }
      svg += `<path data-cell="${cell}" data-side="${s}" d="${d}" fill="${fills[cell]}"/>`;
    });
    const edge = rim.map((p) => pixel(points[p.a / 2]));
    seam += path("M" + edge.join("L"), "#9fcfd7", 1.3);
    for (let i = 0; i < rim.length; i++)
      if (rim[i].force > 0.01) {
        const [x, y] = edge[i].split(",").map(Number);
        const mid = (j) =>
          edge[j]
            ?.split(",")
            .map((v, k) => (Number(v) + (k ? y : x)) / 2)
            .join(",") ?? edge[i];
        seam += path("M" + mid(i - 1) + "L" + edge[i] + "L" + mid(i + 1), "#ffda76", 4);
      }
  }
  el("patch").innerHTML =
    svg +
    path(borders, "#081c2bb0", 0.85) +
    path(cells, mesh === "both" ? "#d1f6ffbf" : "#081c2bb0", 1.6) +
    seam +
    path(highlight, "white", 2.5) +
    '<g fill="white" text-anchor="middle" font-family="system-ui" font-weight="700" font-size="21" pointer-events="none"><text x="231" y="23">A</text><text x="629" y="23">B</text></g>';
  show(
    "count",
    fmt(sample.mesh.faces.length, 0) + " Dreiecke je Seite" + (memory ? "" : " · Violett = Zug"),
  );
  const rounds = sample.rounds;
  show(
    "profile",
    "Profilüberlappung " + rounds.map((r) => fmt(r.overlap * 1000, 3)).join(" → ") + " mm",
  );
  show(
    "revision",
    rounds.length > 1
      ? "Nachverfeinerung " + rounds.map((r) => r.faces).join(" → ")
      : "Keine weitere Teilung nötig",
  );
  inspect();
}

function draw() {
  const { state, force, gap } = frame;
  const n = state.memory.A.concat(state.memory.B).filter((b) => b > 0).length;
  show("year", fmt(state.year, 1) + " J.");
  show("phase", force > 0.01 ? "Unter Druck" : gap > 1e-8 ? "Getrennt" : "Berührung");
  show("approach", fmt(state.approach) + " m");
  show("gap", fmt(gap, 3) + " m");
  show("force", fmt(force / 1e9, 3) + " GN");
  show("cells", n + " / 128");
  show("law", state.memory.elasticOnly ? "Rein elastisch" : "Mit bleibender Stauchung");
  const names = { touch: "Erste Berührung", open: "Fuge öffnet sich", again: "Erneute Berührung" };
  el("events").innerHTML =
    state.events
      .slice()
      .reverse()
      .map((e) => `<li><span>${fmt(e.year, 2)} J.</span>${names[e.kind]}</li>`)
      .join("") || "<li>Die Flächen haben sich noch nicht berührt.</li>";
  show(
    "guide",
    force > 0.01
      ? "Der gelbe Rand überträgt Kraft. Fahre zurück auf 0 m und beobachte den Spalt. Der Vorschub misst den Weg ab der ersten Berührung."
      : n
        ? "Die Kontaktkraft ist weg. Wechsle auf „Bleibende Stauchung“ und fahre auf 1 m. Die verkürzten Flächen müssen erst den Restspalt schließen."
        : "Fahre auf 3 m und dann zurück auf 0 m. Vergleiche den Restspalt mit einer neuen, rein elastischen Probe. Die Zielknöpfe rechnen mit der gewählten Schrittlänge.",
  );
  globe();
  patch();
}

function controls() {
  for (const b of [el("step"), el("reset"), el("turn"), el("load"), ...targets])
    b.disabled = busy || running;
  el("load").parentElement.classList.toggle("disabled", el("load").disabled);
  el("save").disabled = !frame || busy || running;
  el("run").disabled = (busy && !running) || !frame;
  show("run", running ? "Pause" : "Start");
  show("feedback", busy ? "Berechne …" : running ? "Läuft" : "Pausiert");
}

function send(action, options = {}) {
  busy = true;
  controls();
  worker.postMessage({ action, ...options });
}

function stop() {
  clearTimeout(timer);
  target = null;
  running = false;
  controls();
}

function step() {
  const velocity = Number(el("velocity").value);
  let years = Number(el("years").value);
  const end = target ?? (velocity > 0 ? 6 : -2);
  if (velocity !== 0) {
    const remaining = ((end - frame.state.approach) * 1000) / velocity;
    if (remaining < 1e-6) {
      stop();
      show("feedback", "Ziel erreicht · Richtung frei wählbar");
      return;
    }
    years = Math.min(remaining, years);
  }
  send("step", { years, velocity });
}

worker.onmessage = ({ data }) => {
  busy = false;
  if (data.error) {
    stop();
    show("feedback", data.error);
    return;
  }
  frame = data.frame;
  if (["start", "load"].includes(data.action)) {
    selected = null;
    show(
      "inspect",
      "Zelle anklicken, um Spannung und Stauchung abzulesen. Ziehen neigt die Ansicht.",
    );
    focus();
  }
  draw();
  controls();
  if (frame.migrated) show("feedback", "Älterer Lauf · Gleichgewicht und Stauchung neu berechnet");
  if (running) timer = setTimeout(step, 250);
};
worker.onerror = () => {
  busy = false;
  stop();
  show("feedback", "Rechenkern konnte nicht gestartet werden.");
};

el("step").onclick = step;
el("run").onclick = () => {
  if (running) stop();
  else {
    running = true;
    step();
  }
};
el("velocity").onchange = () => {
  target = null;
};
for (const button of targets)
  button.onclick = () => {
    target = Number(button.dataset.target);
    el("velocity").value = target >= frame.state.approach ? "30" : "-30";
    running = true;
    step();
  };
el("focus").onclick = () => frame && focus();
el("turn").onclick = () => send("turn", { degrees: 30 });
for (const id of ["field", "mesh", "exaggerate"]) el(id).onchange = () => frame && patch();

function draggable(id, move) {
  const node = el(id);
  let touch;
  node.onpointerdown = (e) => {
    touch = {
      x: e.clientX,
      y: e.clientY,
      cell: e.target.dataset.cell,
      side: e.target.dataset.side,
      moved: false,
    };
    node.setPointerCapture(e.pointerId);
  };
  node.onpointermove = (e) => {
    if (!touch || !frame) return;
    const dx = e.clientX - touch.x,
      dy = e.clientY - touch.y;
    if (!touch.moved && Math.hypot(dx, dy) < 3) return;
    touch.x = e.clientX;
    touch.y = e.clientY;
    touch.moved = true;
    move(dx, dy);
  };
  node.onpointerup = () => {
    if (touch && !touch.moved && touch.side) {
      selected = [touch.side, Number(touch.cell)];
      patch();
    }
    touch = null;
  };
  node.onpointercancel = () => {
    touch = null;
  };
}
draggable("globe", (dx, dy) => {
  camera.premultiply(new Quaternion().setFromEuler(new Euler(dy / 100, dx / 100, 0))).normalize();
  globe();
});
draggable("patch", (dx, dy) => {
  pitch = clamp(pitch + dy / 150, -1.15, 1.15);
  yaw = clamp(yaw + dx / 150, -0.75, 0.75);
  patch();
});

el("save").onclick = () => {
  const link = document.createElement("a");
  link.download = "kugelkollision.json";
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(frame.state)], { type: "application/json" }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
el("load").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  stop();
  busy = true;
  controls();
  try {
    send("load", { json: await file.text() });
  } catch {
    busy = false;
    stop();
    show("feedback", "Datei konnte nicht gelesen werden.");
  }
};
function reset() {
  stop();
  el("velocity").value = "30";
  send("start", {
    options: {
      center: Number(el("center").value),
      pose: el("pose").value,
      elasticOnly: el("material").value === "elastic",
    },
  });
}
el("reset").onclick = reset;
reset();
