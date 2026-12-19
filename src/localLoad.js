import { equilibrium } from "./elasticity.js";
import { refine, markedFaces } from "./refinement.js";

// x in m ab Druckrand, y in m entlang des Randes. Die wechselnde Diagonale
// vermeidet eine Vorzugsrichtung beim Spiegeln um die Mittellinie.
const step = 1000,
  size = 8 * step;
function initialMesh() {
  const nodes = [],
    faces = [];
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 8; i++) {
      const d = nodes.length;
      nodes.push([i * step, (j - 4) * step]);
      if (i && j) {
        const a = d - 10,
          b = d - 9,
          c = d - 1;
        if ((i + j) % 2) faces.push([a, b, c], [b, d, c]);
        else faces.push([a, b, d], [a, d, c]);
      }
    }
  return { nodes, faces };
}
function subdivideAll(mesh) {
  return refine(mesh, new Set(mesh.faces.keys()));
}

// Die Marken sind über ihre Referenzorte definiert. Alle ursprünglichen
// Knoten bleiben bei dieser einen Unterteilung erhalten.
function stations(base) {
  return [2000, 0, -2000].flatMap((y) =>
    [0, 2000, 5000].map((x) => {
      const at = (v) => base.nodes.findIndex(([a, b]) => a === v && b === y);
      return { x, y, start: at(x), end: at(x + step) };
    }),
  );
}

function response(mesh, marks, center, pressure) {
  const { nodes, faces } = mesh;
  const fixed = new Map(),
    loads = new Map();
  for (const [i, [x, y]] of nodes.entries()) {
    // Rückseite in x gehalten, Querdehnung frei. Nur ein y-Wert
    // verhindert die starre seitliche Verschiebung der ganzen Probe.
    if (x === size) {
      fixed.set(2 * i, 0);
      if (y === 0) fixed.set(2 * i + 1, 0);
    }
  }
  // Lastenden liegen schon im Ausgangsnetz auf Knoten. Die konstante
  // Drucklast je Kante (Pa × Länge × 1 m Tiefe) geht hälftig an beide Enden.
  const rim = nodes
    .map((_, i) => i)
    .filter((i) => nodes[i][0] === 0)
    .sort((a, b) => nodes[a][1] - nodes[b][1]);
  for (let k = 1; k < rim.length; k++) {
    const a = rim[k - 1],
      b = rim[k],
      y0 = nodes[a][1],
      y1 = nodes[b][1];
    if (center !== null && Math.abs((y0 + y1) / 2 - center) > step) continue;
    for (const i of [a, b]) loads.set(2 * i, (loads.get(2 * i) ?? 0) + (pressure * (y1 - y0)) / 2);
  }
  const triangles = faces.map((corners) => ({ corners, young: 30e9, poisson: 0.25, thickness: 1 }));
  const { u, forces, strains } = equilibrium(nodes, triangles, fixed, undefined, loads);
  const gauges = marks.map(({ x, y, start, end }) => {
    // Längenänderung erster Ordnung einer horizontalen Strecke.
    // Eine gemeinsame Verschiebung kürzt sich heraus. Positiv = kürzer.
    return { x, y, shortening: u[2 * start] - u[2 * end] };
  });
  let reaction = 0,
    reactionMoment = 0,
    applied = 0;
  // Drehmoment um die Probenmitte in Nm. Der einzelne seitliche
  // Fixpunkt trägt bei rein horizontaler Last keine resultierende Kraft.
  for (const i of fixed.keys())
    if (i % 2 === 0) {
      reaction += forces[i];
      reactionMoment -= nodes[i / 2][1] * forces[i];
    }
  for (const force of loads.values()) applied += force;
  return { nodes, faces, strains, u, gauges, applied, reaction, reactionMoment };
}

// center=null belastet den gesamten Rand. Modellwerte in m und Pa.
// Alle drei Netze lösen dieselbe Last aus derselben unbelasteten Geometrie.
export function localLoad({ center = 0, pressure = 6e6, checkFiner = false } = {}) {
  if (
    ![null, -2000, 0, 2000].includes(center) ||
    !Number.isFinite(pressure) ||
    pressure < 0 ||
    pressure > 12e6
  )
    throw Error("Ungültige Last für E2.2");
  const base = initialMesh(),
    marks = stations(base);
  const run = (mesh) => response(mesh, marks, center, pressure);
  const coarse = run(base);
  const marked = markedFaces(coarse.faces, coarse.strains);
  const regional = marked.size ? run(refine(base, marked)) : coarse;
  const fine = subdivideAll(base);
  const uniform = run(fine);
  const comparison = { coarse, regional, uniform };
  if (checkFiner) comparison.finer = run(subdivideAll(fine));
  return comparison;
}

// Abstand zum Vergleichsnetz in m. Kein Fehlermaß gegenüber einer exakten Lösung.
export function deviation(sample, reference) {
  const differences = sample.gauges.map((g, i) => g.shortening - reference.gauges[i].shortening);
  return Math.hypot(...differences) / Math.sqrt(differences.length);
}

// Für eine Deutungswarnung nur messbare Vorzeichen vergleichen. Beträge
// bis zur numerischen Wegtoleranz (1 nm) zählen als null.
export function uncertainGauges(results) {
  return results.coarse.gauges.map((_, i) => {
    const values = Object.values(results).map((sample) => sample.gauges[i].shortening);
    return Math.max(...values) > 1e-9 && Math.min(...values) < -1e-9;
  });
}
