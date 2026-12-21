import { freshLocal, localStepOn } from "./localCycle.js";
import { initialMesh, size, step, subdivideAll } from "./specimen.js";
import { edgeKey, refineEdges } from "./refinement.js";
import { loadThreshold } from "./bilateral.js";
import { limits } from "./contactStudy.js";

// E2.19 · Alle Netze gehen von demselben 500-m-Netz aus. Bei Tiefe 0
// teilen wir nur die Kanten der Fuge. Sonst teilen wir alle Kanten
// innerhalb des Streifens, die Nachbarn übernehmen seine Mittelpunkte.
const base = subdivideAll(initialMesh());
function stripMesh(depth) {
  const edges = new Set();
  for (const face of base.faces) {
    for (const [j, a] of face.entries()) {
      const b = face.at(j - 1);
      if (base.nodes[a][0] <= depth && base.nodes[b][0] <= depth) edges.add(edgeKey(a, b));
    }
  }
  return refineEdges(base, edges);
}

export const meshes = [base, ...[0, step, 2 * step, size].map(stripMesh)];

function measuredStep(mesh, memory, approach) {
  const sample = localStepOn(mesh, memory, approach);
  const { rim, force } = sample;
  // Toleranzen aus E2.18: 1 nm für den Kontakt, 0,01 N bei Kräften um 10¹⁰ N.
  for (const p of rim) {
    if (
      !(p.gap >= -1e-9 && p.force >= -loadThreshold && (p.force <= loadThreshold || p.gap <= 1e-9))
    )
      throw Error("Kontaktbedingung verletzt");
  }
  const reaction = (side) =>
    sample[side].points.filter((p) => p.depth === size).reduce((sum, p) => sum + p.fx, 0);
  const residual = Math.max(Math.abs(reaction("A") - force), Math.abs(reaction("B") + force));
  if (!(residual <= 0.01)) throw Error("Kräftebilanz verletzt");
  return { memory: sample.memory, force, residual, gap: Math.min(...rim.map((p) => p.gap)) };
}

function compare(peak, mesh) {
  const open = measuredStep(mesh, peak.memory, 0);
  const second = measuredStep(mesh, open.memory, 1);
  if (open.force > loadThreshold || open.gap <= 0) throw Error("Entlastete Fuge nicht offen");
  // Bei diesem Lastpfad muss dieselbe bleibende Stauchung in beiden
  // Schritten erhalten bleiben, sonst vergleichen wir andere Zustände.
  for (const sample of [open, second])
    for (const side of ["A", "B"]) {
      if (sample.memory[side].some((b, i) => b !== peak.memory[side][i]))
        throw Error("Weitere Stauchung beim Netzwechsel");
    }
  return {
    gap: open.gap,
    force: second.force,
    residual: Math.max(peak.residual, open.residual, second.residual),
  };
}

export function recontactStudy(cellSize, center = 0) {
  const start = freshLocal(center, false, cellSize);
  const history = meshes.map((mesh) => measuredStep(mesh, start, 3));
  const results = history.map((peak, i) => compare(peak, meshes[i]));
  // Zeilen bestimmen die gespeicherte Stauchung, Spalten das Netz für
  // Entlastung und erneuten Kontakt. Nur die Diagonale bleibt auf einem Netz.
  const ends = [0, meshes.length - 1];
  const matrix = ends.map((i) =>
    ends.map((j) => (i === j ? results[i] : compare(history[i], meshes[j]))),
  );
  const reference = results.at(-1).force;
  const rows = results.map((r, i) => {
    const difference = Math.abs(r.force - reference) / Math.max(r.force, reference);
    return { ...r, difference, pass: difference <= limits.force, memory: history[i].memory };
  });
  return { cellSize, matrix, rows };
}
