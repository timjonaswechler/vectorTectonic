import { adaptiveContact, minSpacing } from "./adaptiveContact.js";
import { solveContact } from "./bilateral.js";
import { createMaterial, materialDefinition, recalculate, transfer } from "./material.js";
import { gradedContact } from "./meshExperiment.js";
import { initialMesh, size } from "./specimen.js";

// Dieses Format beschreibt ausschließlich die unbelastete 8-km-Probe.
// Die Fuge hat ein Profil für beide Seiten. E in Pa, alle Längen in m.
export function contactModel(center = 0) {
  return {
    format: "contact-8km-v1",
    center,
    A: { ...materialDefinition("A"), young: 30e9 },
    B: { ...materialDefinition("B"), young: 60e9 },
  };
}

function checkModel(model) {
  if (model.format !== "contact-8km-v1" || ![0, null].includes(model.center))
    throw Error("Unbekannte Kontaktgeometrie");
  const ids = new Set();
  for (const piece of [model.A, model.B]) {
    if (
      !piece ||
      !Number.isFinite(piece.young) ||
      !Number.isFinite(piece.thickness) ||
      piece.thickness <= 0 ||
      !Array.isArray(piece.marks)
    )
      throw Error("Ungültige Materialdaten");
    for (const id of [piece.origin, ...piece.marks.map((m) => m.id)]) {
      if (typeof id !== "string" || !id.trim() || ids.has(id))
        throw Error("Ungültige oder doppelte Kennung");
      ids.add(id);
    }
    for (const { address } of piece.marks) {
      if (
        !Array.isArray(address) ||
        address.length !== 2 ||
        !address.every(Number.isFinite) ||
        address[0] < 0 ||
        address[0] > size ||
        Math.abs(address[1]) > size / 2
      )
        throw Error("Marke außerhalb des Materials");
    }
  }
}

// Derselbe Lastfall wie in E2.9. Alle Ergebnisse gelten gemeinsam für
// eine Gleichgewichtslage. Kein Rückgriff auf Daten einer früheren Last.
export function solveLayers(model, { approach = 3, method = "local" } = {}) {
  checkModel(model);
  const { center, A, B } = model;
  const options = { center, approach, youngA: A.young, youngB: B.young };
  let sample;
  if (method === "local") {
    const run = adaptiveContact({ ...options, tolerance: 0.00025 });
    if (run.status !== "reached") throw Error("Profilziel der Kontaktprobe verfehlt");
    sample = run.steps.at(-1).sample;
  } else if (method === "edge") {
    sample = solveContact(gradedContact(solveContact(initialMesh(), options), minSpacing), options);
  } else throw Error("Unbekanntes Rechennetz");
  const state = (side) => recalculate({ material: createMaterial(side, center, model[side]) }, sample);
  return { sample, A: state("A"), B: state("B") };
}

// Die Dreiecke beider Materialkarten haben dieselben Referenzadressen,
// aber unabhängige Volumina und Verschiebungen.
export function thicknessLayer(solution, mesh) {
  return { A: transfer(solution.A, mesh), B: transfer(solution.B, mesh) };
}

// Eine einzige Randlast für das Paar A/B. Jede Kraft (N pro 1 m Tiefe)
// verteilt sich gleichmäßig über ihre ursprüngliche Knotenzelle. Nur
// der überdeckte Längenanteil trägt zum neuen Abschnitt bei. Die Breite
// der tragenden Zone bleibt eine Messung am ursprünglichen Rechennetz.
export function pressureLayer({ sample }, count) {
  if (!Number.isInteger(count) || count < 1 || count > size / minSpacing)
    throw Error("Ungültige Abschnittszahl");
  const edge = (i) => size * (i / count - 0.5);
  return Array.from({ length: count }, (_, i) => {
    const lo = edge(i),
      hi = edge(i + 1);
    let force = 0;
    for (const p of sample.rim) {
      const length = Math.min(hi, p.hi) - Math.max(lo, p.lo);
      if (length > 0) force += p.force * (length / (p.hi - p.lo));
    }
    return { lo, hi, force, pressure: force / (hi - lo) };
  });
}
