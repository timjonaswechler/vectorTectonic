import { solveContact, loadThreshold } from "./bilateral.js";
import { limits } from "./contactStudy.js";
import { createMaterial, recalculate, transfer, initialThickness } from "./material.js";
import { gradedContact } from "./meshExperiment.js";
import { initialMesh, subdivideAll } from "./specimen.js";
import { slidingPlate, solveSliding, opposite } from "./sliding.js";
import { refineEdges, edgeKey } from "./refinement.js";

// E2.15. Die beiden Enden der gemeinsamen Projektion können auf A
// und B ganz andere Materialadressen haben. Nur belastete Enden verfeinern.
export function refineFreeEnds(mesh, frame, side, h) {
  const ends = [frame.rows[0], frame.rows.at(-1)]
    .filter((p) => p && p.force > loadThreshold)
    .map((p) => opposite(frame[side].edge, p.y).address);
  if (!ends.length) return mesh;
  // Versuchsradius in der unverformten Materialkarte (m). Ein Dreieck
  // mit mindestens einer Ecke im Kreis wird geviertelt. Der Nachbar
  // übernimmt den Kantenmittelpunkt auch außerhalb des Kreises.
  const split = new Set();
  const near = ([d, y]) => ends.some((at) => Math.hypot(d, y - at) <= 3 * h);
  for (const face of mesh.faces) {
    if (face.some((i) => near(mesh.nodes[i])))
      for (const [k, i] of face.entries()) split.add(edgeKey(i, face.at(k - 1)));
  }
  return refineEdges(mesh, split);
}

// Zwei unabhängige Karten für die mittlere Dicke, deren Unterteilung
// für alle Runden gleich bleibt. Die Mechanik liest diese Werte nie zurück.
const coarse = initialMesh();
export const materialMeshes = [coarse, subdivideAll(coarse)];
function fields(mesh, material, frame) {
  const { side, center } = material;
  const state = recalculate({ material }, { mesh, center, ...frame });
  const layers = materialMeshes.map((target) => {
    const { volume, cells } = transfer(state, target, undefined, frame[side].stress);
    return {
      volume,
      stress: cells.map((c) => c.mean),
      change: cells.map((c) => c.thickness - initialThickness),
    };
  });
  return {
    mesh,
    stress: Array.from(frame[side].stress),
    change: state.cells.map((c) => c.thickness - initialThickness),
    layers,
    volume: state.volume,
  };
}

function measure(run, drive) {
  const { A, B, materials } = run;
  const frame = solveSliding(
    slidingPlate(A, "A", drive.center),
    slidingPlate(B, "B", drive.center),
    drive,
  );
  const { force, rows } = frame;
  const gap = (p) => opposite(frame.B.edge, p.y).x - opposite(frame.A.edge, p.y).x;
  const contacts = rows.filter((p) => p.force > loadThreshold).map((p) => ({ y: p.y, force: p.force }));
  const row = {
    force,
    contacts,
    minGap: rows.length ? Math.min(...rows.map(gap)) : null,
    residual: Math.max(Math.abs(frame.A.reaction - force), Math.abs(frame.B.reaction + force)),
    A: fields(A, materials.A, frame),
    B: fields(B, materials.B, frame),
  };
  return { row, frame };
}

const difference = (a, b) => (a === 0 && b === 0 ? 0 : Math.abs(a - b) / Math.max(a, b));
export function compareForces(rows, previous) {
  const spread = difference(rows[0].force, rows[1].force);
  const change = previous
    ? Math.max(...rows.map((r, i) => difference(r.force, previous[i].force)))
    : null;
  return { spread, change, pass: spread <= limits.force && change !== null && change <= limits.force };
}

// Dieselbe Gleichgewichtslage auf beiden Startnetzen. Nach zwei
// bestandenen Runden anhalten, spätestens nach sechs Halbierungen.
// Eine offene Fuge lässt sich schon ohne zusätzliche Punkte feststellen.
export function freeEdgeStudy(slide, center = 2000) {
  const drive = { slide, center, approach: 3 };
  const materials = { A: createMaterial("A", center), B: createMaterial("B", center) };
  const base = solveContact(initialMesh(), { approach: 0 });
  const runs = [250, 125].map((spacing) => {
    const mesh = gradedContact(base, spacing);
    return { A: mesh, B: mesh, materials, spacing };
  });
  const history = [];
  function result(status) {
    return { slide, center, history, status };
  }
  for (let round = 0; round <= 6; round++) {
    const samples = runs.map((run) => measure(run, drive));
    const previous = history.at(-1);
    const rows = samples.map((s) => s.row);
    const check = compareForces(rows, previous?.rows);
    history.push({ rows, ...check });
    if (rows.every((r) => !r.contacts.length)) return result("unloaded");
    if (check.pass && previous?.pass) return result("stable");
    if (round === 6) break;
    let changed = false;
    for (const [i, run] of runs.entries()) {
      for (const side of ["A", "B"]) {
        const mesh = refineFreeEnds(run[side], samples[i].frame, side, run.spacing / 2 ** round);
        if (mesh !== run[side]) changed = true;
        run[side] = mesh;
      }
    }
    if (!changed) return result("noLoadedEnd");
  }
  return result("limit");
}
