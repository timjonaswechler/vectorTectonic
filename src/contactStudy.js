import { adaptiveContact, minSpacing } from "./adaptiveContact.js";
import { solveContact, loadThreshold } from "./bilateral.js";
import { gradedContact, minGap } from "./meshExperiment.js";
import { initialMesh, size, subdivideAll } from "./specimen.js";

// Vergleichswerte aus #28. Die relative Spannweite verwendet den
// größten Betrag als Nenner. Die Breite messen wir in m.
export const limits = { force: 0.01, width: 125 };
export const loaded = (point) => point.force > loadThreshold;

export function spread(rows) {
  const forces = rows.map((r) => r.force),
    widths = rows.map((r) => r.width);
  const max = Math.max(...forces);
  return {
    force: max === 0 ? 0 : (max - Math.min(...forces)) / max,
    width: Math.max(...widths) - Math.min(...widths),
  };
}

// Jede zusammenhängende Gruppe tragender Knoten hat zwei Übergänge.
// Die Mitte zwischen dem letzten tragenden und dem nächsten freien
// Knoten ergibt jeweils den geschätzten Rand. An der Probenkante
// gibt es keine weitere halbe Knotenzelle außerhalb des Materials.
export function contactBands(rim) {
  return sampledBands(rim).map(({ from, to }) => ({ from, to }));
}

// Knotenabstände an den beiden Übergängen in m. An der äußeren
// Probenkante ist das Ende des beobachteten Bereichs fest.
export function sampledBands(rim, carries = loaded) {
  const bands = [];
  for (let i = 0; i < rim.length; i++) {
    if (!carries(rim[i])) continue;
    const first = i;
    while (i + 1 < rim.length && carries(rim[i + 1])) i++;
    const left = rim[first],
      right = rim[i];
    const before = rim[first - 1] ?? left,
      after = rim[i + 1] ?? right;
    bands.push({
      from: (before.y + left.y) / 2,
      to: (right.y + after.y) / 2,
      leftStep: left.y - before.y,
      rightStep: after.y - right.y,
    });
  }
  return bands;
}

export function measure(sample) {
  const { rim, force, width, A, B, mesh } = sample;
  const bands = contactBands(rim);
  const length = bands.reduce((sum, b) => sum + b.to - b.from, 0);
  if (Math.abs(length - width) > 1e-9) throw Error("Abweichende Kontaktbreite");
  // Reaktionen der vorgeschriebenen Außenränder in N pro 1 m Tiefe.
  // Auf A nach rechts, auf B nach links. Summation unabhängig von der Fuge.
  const reaction = (body) => body.points.reduce((sum, p) => sum + (p.depth === size ? p.fx : 0), 0);
  const residual = Math.max(Math.abs(reaction(A) - force), Math.abs(reaction(B) + force));
  const overlap = Math.max(0, -minGap(sample));
  // 0,01 N bei Reaktionen um 10¹⁰ N wie in der Gleichgewichtsprüfung E2.3.
  if (![force, width, residual, overlap].every(Number.isFinite) || residual > 0.01)
    throw Error("Kraftbilanz verletzt");
  return {
    force,
    width,
    residual,
    overlap,
    bands,
    faces: mesh.faces.length,
    rim: rim.map((p) => ({ y: p.y, gap: p.gap, loaded: loaded(p) })),
  };
}

// Separate Gegenprobe zur Abtastung. Ausschließlich an Übergängen
// zwischen belastet und frei die Randkante und ihr Dreieck halbieren.
// Die Innenpunkte und alle anderen Dreiecke behalten ihre Lage.
export function splitTransitions({ mesh, rim }, floor = minSpacing) {
  const intervals = [];
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1],
      b = rim[i];
    if (loaded(a) !== loaded(b) && b.y - a.y > floor) intervals.push({ a, b });
  }
  return bisectRim(mesh, intervals);
}

export function bisectRim(mesh, intervals) {
  const nodes = mesh.nodes.slice(),
    faces = mesh.faces.slice();
  for (const { a, b } of intervals) {
    // a.a und b.a sind die x-Freiheitsgrade von A (zwei pro Knoten).
    const left = a.a / 2,
      right = b.a / 2;
    const index = faces.findIndex((f) => f.includes(left) && f.includes(right));
    if (index < 0) throw Error("Fugenkante fehlt");
    const triangle = faces[index],
      mid = nodes.push([0, (a.y + b.y) / 2]) - 1;
    faces.splice(
      index,
      1,
      triangle.map((k) => (k === left ? mid : k)),
      triangle.map((k) => (k === right ? mid : k)),
    );
  }
  return { nodes, faces };
}

// Jeder Lauf beginnt beim selben unbelasteten Material. Die Bezeichnung
// einer Stufe ist der Randabstand am durchgehend abgetasteten Netz.
// Die örtliche Rechnung erhält nur die zugehörige Profiltoleranz in m.
const levels = [
  [500, 0.016],
  [250, 0.004],
  [125, 0.001],
  [62.5, 0.00025],
];
export function contactSamples({ center = 0, approach = 3 } = {}) {
  const options = { center, approach };
  let previous = initialMesh();
  const coarse = solveContact(previous, options);
  const stages = levels.map(([spacing, tolerance]) => {
    const local = adaptiveContact({ ...options, tolerance });
    if (local.status !== "reached") throw Error("Profilziel der Messreihe verfehlt");
    const mesh = gradedContact(coarse, spacing);
    const edge = solveContact(mesh, options);
    // Voriges Vergleichsnetz überall vierteln. Dadurch erhalten beide
    // Netze exakt dieselben Randpunkte, aber unterschiedliche Innenknoten.
    const interior = solveContact(subdivideAll(previous), options);
    previous = mesh;
    if (edge.rim.length !== interior.rim.length || edge.rim.some((p, i) => p.y !== interior.rim[i].y))
      throw Error("Abweichende Randkoordinaten");
    return { spacing, tolerance, samples: [local.steps.at(-1).sample, edge, interior] };
  });
  return { options, stages };
}

export function contactStudy(options) {
  return summarizeContact(contactSamples(options));
}

export function summarizeContact({ options, stages: inputs }) {
  const stages = inputs.map(({ spacing, tolerance, samples }) => {
    const sample = samples[0];
    const rows = samples.map(measure);
    const split = splitTransitions(sample);
    const probe =
      split.nodes.length > sample.mesh.nodes.length ? measure(solveContact(split, options)) : null;
    return { spacing, tolerance, rows, spread: spread(rows), probe };
  });
  return { ...options, stages, ...assess(stages) };
}

export function assess(stages) {
  const [a, b] = stages.slice(-2);
  // Bei jedem Verfahren separat die letzte Halbierung prüfen. Auch
  // zwei fast identische Stufen können zwischen Verfahren abweichen.
  const changes = a.rows.map((row, i) => spread([row, b.rows[i]]));
  const checks = [a.spread, b.spread, ...changes];
  const peak = {
    force: Math.max(...checks.map((c) => c.force)),
    width: Math.max(...checks.map((c) => c.width)),
  };
  return {
    changes,
    peak,
    stable: { force: peak.force <= limits.force, width: peak.width <= limits.width },
  };
}
