import { Quaternion, Vector3 } from "three";
import { advance, R } from "./contact.js";
import { clearance, loadThreshold } from "./bilateral.js";
import { freshLocal, localStepOn } from "./localCycle.js";
import { size, step } from "./specimen.js";
import { gradedMesh, sizing } from "./gradedMesh.js";
import { mirroredMesh, strainSources } from "./meshExperiment.js";
import { checkProfile, splitRim } from "./adaptiveContact.js";
import { solidAngle } from "./sphericalMaterial.js";

export const radius = R * 1000;

const sides = ["A", "B"];
const half = size / 2;
const north = new Vector3(0, 1, 0);
const spin = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, (degrees * Math.PI) / 180);
export const poses = {
  equator: new Quaternion(),
  date: spin(north, 180),
  pole: spin(new Vector3(1, 0, 0), -90),
};

// Mitbewegte Kugelkarte in m. Die lokale Nordachse ist der Eulerpol
// der Relativbewegung. Die Orientierung der ganzen Probe ist unabhängig.
export function site(x, y, orientation) {
  const phi = y / radius,
    lambda = x / radius;
  return new Vector3(
    Math.sin(lambda) * Math.cos(phi),
    Math.sin(phi),
    Math.cos(lambda) * Math.cos(phi),
  ).applyQuaternion(orientation);
}

// E1 sucht den ersten Treffer der noch starren Konturen. Zeit in Ma,
// relative Anfahrt mit 30 mm/Jahr. Die gefundene Entfernung bestimmt
// den Nullpunkt für alle folgenden geometrischen Vorschübe.
export function encounter(center, orientation, separation) {
  const a = [[-size, -half]],
    b = [
      [0, -half],
      [size, -half],
      [size, half],
      [0, half],
    ];
  for (let y = -half; y <= half; y += step) a.push([-clearance(y, center), y]);
  a.push([-size, half]);
  const pieces = [a, b].map((ring, i) => {
    const sign = i === 0 ? 1 : -1;
    return {
      id: sides[i],
      points: ring.map(([x, y]) => site(x - (sign * separation) / 2, y, orientation)),
      omega: north
        .clone()
        .applyQuaternion(orientation)
        .multiplyScalar((sign * 15) / R),
    };
  });
  const result = advance(pieces, 0.001);
  if (!result.contacts.length) throw Error("Kein Erstkontakt im Suchbereich");
  return { distance: result.time * 30000, point: result.contacts[0].point };
}

const solve = (mesh, memory, d) => localStepOn(mesh, memory, d, radius);
const minGap = (s) => Math.min(...s.rim.map((p) => p.gap));
const edge = { a: [0, -half], b: [0, half], h: 500 };
const base = mirroredMesh(sizing([edge], 750, 0.32));

// E2.7: Dehnungssprünge beider Flächen bestimmen die lokalen Abstände.
// Am Außenrand muss der Lagerpunkt bei y=0 ein Knoten bleiben.
export function regionalMesh(trial) {
  const maxSpacing = 650;
  const sources = strainSources(trial, 125, maxSpacing);
  if (!sources.length) return base;
  // Am Rand verkleinern Kontaktspannung und vorhandene Verkürzung
  // die Zielweite. Auch nach Entlastung muss der Restspalt aufgelöst
  // bleiben. 5 MPa und 0,1 Promille sind numerische Skalierungen.
  const loaded = trial.force > loadThreshold;
  const rimWidth = loaded ? 250 : 500;
  for (const p of trial.rim) {
    const row = (p.y + half) / step;
    let b = 0;
    for (const j of [Math.ceil(row) - 1, Math.floor(row)]) {
      if (j >= 0 && j < size / step) {
        const i = (j * size) / step;
        b = Math.max(b, trial.memory.A[i], trial.memory.B[i]);
      }
    }
    const h = Math.max(125, 250 / (1 + Math.abs(p.pressure) / 5e6 + b / 1e-4));
    if (loaded || b > 0) sources.push({ a: [0, p.y], h });
  }
  const field = sizing([{ ...edge, h: rimWidth }, ...sources], maxSpacing, 0.1);
  // Gleiche Teilung der Randkurve vor E2.8 erhält die exakten
  // Positionen der Spitze und die Vorzeichen der ersten Lücke.
  const target = (x, y) => (x === 0 ? rimWidth : field(x, y));

  if (trial.center === 0) return mirroredMesh(target);
  const sign = Math.sign(trial.center);
  const { nodes, faces } = gradedMesh([0, -half, size, half], [], (x, y) => target(x, sign * y), [
    [0, -half],
    [size, -half],
    [size, 0],
    [size, half],
    [0, half],
  ]);
  if (sign < 0) {
    for (const p of nodes) p[1] *= -1;
    for (const face of faces) face.reverse();
  }
  return { nodes, faces };
}

function chooseMesh(memory, d) {
  const trial = solve(base, memory, d);
  let mesh = regionalMesh(trial);
  const rounds = [];
  for (;;) {
    // Wie in E2.8 nur die verletzten Abschnitte und ihre Nachbarn
    // aufteilen. Kein Zwischenergebnis darf b fortschreiben.
    const sample = mesh === base ? trial : solve(mesh, memory, d);
    const { overlap, violations, split } = checkProfile(sample);
    rounds.push({ faces: mesh.faces.length, overlap, splits: split.length });
    if (!violations.length) return { ...sample, rounds };
    if (!split.length || rounds.length >= 5) throw Error("Profiltoleranz von 1 mm nicht erreicht");
    mesh = splitRim(mesh, split, memory.center === 0);
  }
}

function frame(state, sample) {
  const orientation = new Quaternion().fromArray(state.rotation);
  const surface = {};
  for (const side of sides) {
    const points = sample[side].points.map((p) => site(p.x + p.dx, p.y + p.dy, orientation));
    let area = 0;
    for (const [a, b, c] of sample.mesh.faces) {
      const angle = solidAngle(points[a], points[b], points[c]) * (side === "A" ? -1 : 1);
      if (!(angle > 0)) throw Error("Umgekehrte Kugelfläche");
      area += angle * radius ** 2;
    }
    surface[side] = { points, area };
  }
  // Die generalisierte x-Kraft ist zum Weg R·δλ konjugiert.
  // Auf dem Breitenkreis ist der physische Weg um cos(φ) kleiner.
  const rim = sample.rim.map((p) => {
    const cos = Math.cos(p.y / radius);
    return { ...p, gap: p.gap * cos, force: p.force / cos, pressure: p.pressure / cos };
  });
  return {
    state,
    sample,
    surface,
    rim,
    gap: Math.max(0, Math.min(...rim.map((p) => p.gap))),
    force: rim.reduce((sum, p) => sum + Math.max(0, p.force), 0),
  };
}

export function startOrbit({
  center = 0,
  pose = "equator",
  elasticOnly = false,
  separation = 1.5,
} = {}) {
  if (
    !Object.hasOwn(poses, pose) ||
    ![0, 2000, -2000].includes(center) ||
    typeof elasticOnly !== "boolean" ||
    !Number.isFinite(separation) ||
    !(separation > 0 && separation <= 2)
  )
    throw Error("Ungültige Kugelprobe");
  const orientation = poses[pose];
  const hit = encounter(center, orientation, separation);
  const approach = -Math.min(2, hit.distance);
  const memory = freshLocal(center, elasticOnly);
  return frame(
    {
      version: 2,
      year: 0,
      approach,
      rotation: orientation.toArray(),
      memory,
      before: memory,
      events: [],
    },
    chooseMesh(memory, approach),
  );
}

// Ein Lastschritt hat konstantes Relativtempo in mm/Jahr. Positive
// Werte schließen die Fuge. Starre Drehungen erfolgen getrennt davon.
export function advanceOrbit(previous, velocity, years) {
  if (!Number.isFinite(velocity) || !Number.isFinite(years) || years <= 0)
    throw Error("Ungültiger Zeitschritt");
  const { state } = previous;
  let d = state.approach + (velocity * years) / 1000;
  // Rundung der Erstkontaktzeit darf am Hüllrand keine Verletzung
  // der Weggrenzen vortäuschen.
  for (const stop of [-2, 0, 6]) if (Math.abs(d - stop) < 1e-9) d = stop;
  if (d < -2 || d > 6) throw Error("Grenze der Kleinverformungsprobe");
  const year = state.year + years;
  if (!Number.isFinite(year) || year <= state.year) throw Error("Ungültiges Jahr");
  if (d === state.approach) return { ...previous, state: { ...state, year } };
  const sample = chooseMesh(state.memory, d);
  const events = state.events.slice();
  const wasOpen = minGap(previous.sample) > 1e-8,
    open = minGap(sample) > 1e-8;
  if (wasOpen !== open) {
    // Ohne Kontakt ist die Bewegung eine starre Verschiebung in λ.
    // Auf dem Zielnetz ergibt die offene Gleichgewichtslage den Weg
    // bis zur ersten Berührung, auch bei einer bleibenden Verkürzung.
    const threshold =
      minGap(solve(open ? previous.sample.mesh : sample.mesh, state.memory, -1)) - 1;
    const time =
      state.year + Math.max(0, Math.min(years, ((threshold - state.approach) * 1000) / velocity));
    events.push({ year: time, kind: open ? "open" : events.length ? "again" : "touch" });
  }
  return frame(
    { ...state, year, approach: d, before: state.memory, memory: sample.memory, events },
    sample,
  );
}

export function turnOrbit(previous, degrees) {
  if (!Number.isFinite(degrees)) throw Error("Ungültige Drehung");
  const { state, sample } = previous;
  const rotation = spin(new Vector3(1, 1, 0).normalize(), degrees)
    .multiply(new Quaternion().fromArray(state.rotation))
    .normalize()
    .toArray();
  return frame({ ...state, rotation }, sample);
}

export function resumeOrbit(json) {
  const state = JSON.parse(json);
  // Version 1 kannte nur den Zustand nach dem letzten Lastschritt.
  // Beim Import das Gleichgewicht auf dem freien Netz neu berechnen.
  const legacy = state.version === 1;
  if (legacy) {
    state.version = 2;
    state.before = state.memory;
    delete state.band;
  }
  const { memory, before, approach, rotation, year, events } = state;
  if (
    state.version !== 2 ||
    !Number.isFinite(year) ||
    year < 0 ||
    !Number.isFinite(approach) ||
    !Array.isArray(rotation) ||
    rotation.length !== 4 ||
    !rotation.every(Number.isFinite) ||
    Math.abs(new Quaternion().fromArray(rotation).lengthSq() - 1) > 1e-12 ||
    ![0, 2000, -2000].includes(memory.center) ||
    memory.cellSize !== step ||
    typeof memory.elasticOnly !== "boolean" ||
    sides.some(
      (side) =>
        !Array.isArray(memory[side]) ||
        memory[side].length !== (size / step) ** 2 ||
        memory[side].some(
          (b) => !Number.isFinite(b) || b < 0 || b > 0.01 || (memory.elasticOnly && b !== 0),
        ),
    ) ||
    !Array.isArray(events) ||
    events.some(
      (e, i) =>
        (i > 0 && e.year < events[i - 1].year) ||
        !["touch", "again", "open"].includes(e.kind) ||
        !Number.isFinite(e.year) ||
        e.year < 0 ||
        e.year > year,
    ) ||
    !before ||
    before.center !== memory.center ||
    before.elasticOnly !== memory.elasticOnly ||
    before.cellSize !== step ||
    sides.some(
      (s) =>
        !Array.isArray(before[s]) ||
        before[s].length !== memory[s].length ||
        before[s].some((b, i) => !Number.isFinite(b) || b < 0 || b > memory[s][i]),
    )
  )
    throw Error("Ungültiger gespeicherter Lauf");
  // Die Vorprobe benötigt die Geschichte vor der Belastung. Mit dem
  // Ergebnis als Eingabe könnte ein anderes Größenfeld entstehen.
  const sample = chooseMesh(before, approach);
  if (legacy) return { ...frame({ ...state, memory: sample.memory }, sample), migrated: true };
  for (const side of sides)
    if (sample.memory[side].some((b, i) => b !== memory[side][i]))
      throw Error("Materialgeschichte passt nicht zur Last");
  return frame(state, sample);
}
