import { solveContact } from "./bilateral.js";
import { assess, measure, splitTransitions, spread } from "./contactStudy.js";
import { strainJump, edgeKey, refineEdges } from "./refinement.js";

// Länge in m mal Sprung des dimensionslosen Dehnungstensors. Ein
// gleich großer Sprung zählt auf einer langen Kante stärker. Wie in
// E2.2 markieren wir ab einem Viertel des Spitzenwerts beider Seiten.
function interiorEdges({ mesh, A, B }) {
  const first = new Map(),
    edges = [];
  let peak = 0;
  for (const [i, face] of mesh.faces.entries()) {
    for (const [k, a] of face.entries()) {
      const b = face.at(k - 1),
        key = edgeKey(a, b);
      const j = first.get(key);
      if (j === undefined) {
        first.set(key, i);
        continue;
      }
      const jump = Math.max(
        strainJump(A.strains[i], A.strains[j]),
        strainJump(B.strains[i], B.strains[j]),
      );
      if (jump <= 1e-12) continue;
      const [x, y] = mesh.nodes[a],
        [u, v] = mesh.nodes[b];
      const weight = jump * Math.hypot(u - x, v - y);
      edges.push({ key, weight });
      peak = Math.max(peak, weight);
    }
  }
  return edges.filter((e) => e.weight >= peak / 4);
}

// Ausschließlich gemeinsame Innenkanten teilen. Die beiden Nachbarn
// erhalten dieselbe Knoten-ID. Die Fuge bleibt exakt wie zuvor.
export function refineInterior(sample, budget = Infinity) {
  const edges = interiorEdges(sample);
  // Bei gleichem Gewicht beide Flanken mitnehmen. 10⁻⁸ relativ
  // vermeidet eine Bevorzugung durch Rundungsreste im Gleichgewicht.
  const cutoff =
    edges.length > budget
      ? edges.sort((a, b) => b.weight - a.weight)[budget - 1].weight * (1 - 1e-8)
      : 0;
  const split = new Set(edges.filter((e) => e.weight >= cutoff).map((e) => e.key));
  return refineEdges(sample.mesh, split);
}

// Faktorversuch mit unveränderter Auswahl. Die kombinierte Variante
// übernimmt beide Markierungen aus derselben Ausgangslösung. Pro
// Übergang genau eine Halbierung, hier auch von 62,5 auf 31,25 m.
function compare(sample, options) {
  const inside = refineInterior(sample);
  const rim = splitTransitions(sample, 0);
  const both = splitTransitions({ mesh: inside, rim: sample.rim }, 0);
  const base = measure(sample);
  return [sample.mesh, rim, inside, both].map((mesh) => {
    const added = mesh.nodes.slice(sample.mesh.nodes.length);
    return { ...(added.length ? measure(solveContact(mesh, options)) : base), added };
  });
}

export function refinementStudy({ options, stages }) {
  const cases = stages.slice(-2).map(({ spacing, tolerance, samples }) => ({
    spacing,
    tolerance,
    comparisons: samples.map((s) => compare(s, options)),
  }));
  const variants = ["base", "rim", "inside", "both"].map((name, i) => {
    const levels = cases.map(({ spacing, tolerance, comparisons }) => {
      const rows = comparisons.map((c) => c[i]);
      return { spacing, tolerance, rows, spread: spread(rows) };
    });
    // Eine bisher freie Flanke kann nun Druck tragen. Die ursprüngliche
    // Profiltoleranz muss darum nach der Lastumlagerung erneut gelten.
    const profile = levels.every((l) => l.rows.every((r) => r.overlap <= l.tolerance));
    return { name, levels, profile, ...assess(levels) };
  });
  const meshes = stages.slice(-2).map((s) => s.samples.map((sample) => sample.mesh));
  return { ...options, variants, meshes };
}
