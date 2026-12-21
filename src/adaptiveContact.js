import { solveContact } from "./bilateral.js";
import { initialMesh } from "./specimen.js";
import { gradedContact, gapIntervals } from "./meshExperiment.js";
import { triangulate } from "./gradedMesh.js";

export const minSpacing = 62.5; // m, Untergrenze der ebenen Versuchsnetze

// Alle alten Knoten bleiben fest. Am betroffenen Abschnitt halbieren
// wir die Randkante und setzen hinter beiden Enden im halben
// Kantenabstand Stützpunkte, um spitze Dreiecksfächer zu vermeiden.
// 80 % des neuen Abstands sind die gewählte Sperrzone um vorhandene Punkte.
export function splitRim(mesh, intervals, symmetric = true) {
  const nodes = mesh.nodes.slice();
  for (const { a, b } of intervals) {
    const y = (a.y + b.y) / 2,
      h = (b.y - a.y) / 2;
    nodes.push([0, y]);
    for (const z of [a.y, b.y]) {
      if (!nodes.some(([u, v]) => (u - h) ** 2 + (v - z) ** 2 < (0.8 * h) ** 2)) nodes.push([h, z]);
    }
  }
  // Die Symmetrieachse der Referenzprobe bleibt eine gemeinsame Kantenkette.
  const axis = nodes
    .flatMap(([, y], i) => (y === 0 ? [i] : []))
    .sort((a, b) => nodes[a][0] - nodes[b][0]);
  // Bei außermittigem Kontakt gibt es keine Spiegelachse. Eine
  // Verbindung einzelner Randpunkte würde das ganze Gebiet durchqueren.
  const edges = symmetric ? axis.slice(1).map((id, i) => [axis[i], id]) : [];
  return { nodes, faces: triangulate(nodes, edges) };
}

// Die nächste Nachbarkante darf höchstens doppelt so lang bleiben.
// Sonst entstehen am Übergang zur freien Flanke sehr spitze Dreiecke.
function balance(intervals, violations) {
  const split = new Set(violations);
  const length = (i) => (i.b.y - i.a.y) / (split.has(i) ? 2 : 1);
  let before;
  do {
    before = split.size;
    for (let i = 1; i < intervals.length; i++) {
      const left = intervals[i - 1],
        right = intervals[i];
      if (length(left) > 2 * length(right)) split.add(left);
      if (length(right) > 2 * length(left)) split.add(right);
    }
  } while (split.size > before);
  return intervals.filter((i) => split.has(i));
}

export function checkProfile(sample, tolerance = 0.001) {
  const intervals = gapIntervals(sample);
  const violations = intervals.filter((i) => i.gap < -tolerance);
  const overlap = Math.max(0, ...intervals.map((i) => -i.gap));
  const split = balance(
    intervals,
    violations.filter((i) => i.b.y - i.a.y > minSpacing),
  );
  return { intervals, violations, overlap, split };
}

// Toleranz in m bei unverändertem Vorschub ab Erstkontakt. Jeder Durchgang
// löst erneut das vollständige elastische Gleichgewicht beider Seiten.
// Für den Vergleich beschränken wir diese Probe auf
// drei Halbierungen ab 500 m bzw. die gleiche Untergrenze von 62,5 m.
export function adaptiveContact({ tolerance = 0.001, spacing = 500, ...options } = {}) {
  if (!Number.isFinite(tolerance) || tolerance <= 0) throw Error("Ungültige Toleranz");
  const coarse = solveContact(initialMesh(), options);
  let mesh = gradedContact(coarse, spacing);
  const steps = [];
  for (;;) {
    const sample = solveContact(mesh, options);
    const { intervals, violations, overlap, split } = checkProfile(sample, tolerance);
    steps.push({ sample, intervals, violations, overlap, split });
    if (!violations.length) return { steps, status: "reached" };
    if (!split.length) return { steps, status: "limit" };
    mesh = splitRim(mesh, split);
  }
}
