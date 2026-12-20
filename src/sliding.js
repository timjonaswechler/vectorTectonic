import { clearance, solveContact } from "./bilateral.js";
import { equilibrium, solvePositive } from "./elasticity.js";
import { createMaterial, recalculate } from "./material.js";
import { gradedContact } from "./meshExperiment.js";
import { initialMesh, size } from "./specimen.js";

// E2.14. Reibungsfreie Fuge, nur x-Kräfte. Die große starre Translation
// von B in y bleibt außerhalb der kleinen elastischen Dehnungen.
// Intern GN für die Antwortmatrix, nach außen wieder N je 1 m Tiefe.
const unit = 1e9;
const tolerance = 1e-9; // m, Änderung der seitlichen Lage
// Bei fast deckungsgleichen Knoten verstärkt die Neuzuordnung kleine
// Lückenfehler. Innen deshalb enger lösen als außen (siehe 125-m-Test).
const gapTolerance = 1e-13; // m, bei Vorschüben von wenigen Metern

// Die Gewichte interpolieren die Materialadresse und verteilen die
// Gegenkraft auf dieselben zwei Knoten. So bleibt ihr Hebelarm erhalten.
function weights(edge, y) {
  const j = edge.findIndex((p) => p.y >= y);
  if (j === -1 || y < edge[0].y) return null;
  if (edge[j].y === y) return [[j, 1]];
  const t = (y - edge[j - 1].y) / (edge[j].y - edge[j - 1].y);
  return [
    [j - 1, 1 - t],
    [j, t],
  ];
}
const interpolate = (w, get) => w.reduce((s, [i, f]) => s + f * get(i), 0);

export function opposite(edge, y) {
  const w = weights(edge, y);
  if (!w) return null;
  return { address: interpolate(w, (i) => edge[i].address), x: interpolate(w, (i) => edge[i].x) };
}

// Beide Ränder sind stückweise linear. An allen Knicken der gemeinsamen
// Projektion testen, damit auch zwischen zwei A-Knoten kein B-Knoten eindringt.
function pairs(a, b) {
  for (const edge of [a, b])
    if (edge.some((p, i) => i && p.y <= edge[i - 1].y)) throw Error("Gefalteter Rand");
  const start = Math.max(a[0].y, b[0].y),
    end = Math.min(a.at(-1).y, b.at(-1).y);
  if (end <= start) return [];
  const locations = [...new Set([...a, ...b].map((p) => p.y))]
    .filter((y) => y >= start && y <= end)
    .sort((u, v) => u - v);
  return locations.map((y) => ({ y, a: weights(a, y), b: weights(b, y) }));
}

function plate(mesh, side, center) {
  const sign = side === "A" ? -1 : 1;
  const fixed = new Map(),
    rim = [];
  const nodes = mesh.nodes.map(([d, y], i) => {
    if (d === size) {
      fixed.set(2 * i, 0);
      if (y === 0) fixed.set(2 * i + 1, 0);
    }
    if (d === 0) rim.push(i);
    const gap = sign < 0 ? clearance(y, center) : 0;
    return [sign * (d + gap * (1 - d / size)), y];
  });
  rim.sort((i, j) => nodes[i][1] - nodes[j][1]);
  const triangles = mesh.faces.map((face) => ({
    corners: sign < 0 ? [...face].reverse() : face,
    young: sign < 0 ? 30e9 : 60e9,
    poisson: 0.25,
    thickness: 1,
  }));
  const run = (loads) => equilibrium(nodes, triangles, fixed, undefined, loads);
  // Einheitslast pro Randknoten. Lineare Überlagerung erlaubt einen
  // neue Paarungen ohne erneute Berechnung aller Einzelantworten.
  const response = rim.map((i) => {
    const { u } = run(new Map([[2 * i, unit]]));
    return rim.map((j) => u[2 * j]);
  });
  const compliance = (w, v) => interpolate(w, (i) => interpolate(v, (j) => response[i][j]));
  const initial = (w) => interpolate(w, (i) => nodes[rim[i]][0]);
  const edge = (points) =>
    rim.map((i) => ({
      address: nodes[i][1],
      y: nodes[i][1] + points[i].dy,
      x: nodes[i][0] + points[i].dx,
    }));
  const material = createMaterial(side, center);
  function deform(rows, approach, slide) {
    const loads = new Map();
    for (const row of rows)
      for (const [i, w] of sign < 0 ? row.a : row.b) {
        const k = 2 * rim[i];
        loads.set(k, (loads.get(k) ?? 0) + sign * w * row.force);
      }
    const { u, forces } = run(loads);
    const points = nodes.map((_, i) => ({
      dx: u[2 * i] - (sign * approach) / 2,
      dy: u[2 * i + 1] + (sign > 0 ? slide : 0),
    }));
    let reaction = 0;
    for (const k of fixed.keys()) if (k % 2 === 0) reaction += forces[k];
    return { points, edge: edge(points), reaction };
  }
  return { initial, compliance, deform, material };
}

// g = g0 + H · F. Gesucht sind nichtnegative Abstände und Druckkräfte,
// wobei an jedem Prüfpunkt mindestens eine der beiden Größen null ist.
// Immer zuerst die größte Durchdringung schließen. Würde eine aktive
// Kraft negativ, nur bis zur ersten Entlastung gehen und dort lösen.
function contact(rows, A, B, approach) {
  const gap = rows.map((r) => B.initial(r.b) - A.initial(r.a) - approach);
  const H = rows.map((r) => rows.map((s) => A.compliance(r.a, s.a) + B.compliance(r.b, s.b)));
  const f = rows.map(() => 0),
    active = [];
  for (let iter = 0; iter < 10 * rows.length + 1; iter++) {
    let worst = -gapTolerance,
      next = -1;
    for (let i = 0; i < rows.length; i++) {
      const g = active.reduce((sum, j) => sum + H[i][j] * f[j], gap[i]);
      if (g < worst) {
        worst = g;
        next = i;
      }
    }
    if (next === -1) {
      rows.forEach((r, i) => (r.force = f[i] * unit));
      return;
    }
    if (active.includes(next)) break;
    active.push(next);
    while (active.length) {
      const K = active.map((i) => new Map(active.map((j, k) => [k, H[i][j]])));
      const trial = solvePositive(
        K,
        active.map((i) => -gap[i]),
      );
      let alpha = 1,
        drop = -1;
      active.forEach((i, k) => {
        if (trial[k] >= 0) return;
        const t = f[i] / (f[i] - trial[k]);
        if (t <= alpha) {
          alpha = t;
          drop = k;
        }
      });
      active.forEach((i, k) => (f[i] += alpha * (trial[k] - f[i])));
      if (drop < 0) break;
      f[active[drop]] = 0;
      active.splice(drop, 1);
    }
  }
  throw Error("Druckkräfte konvergieren nicht");
}

export function slidingExperiment({ center = null, spacing = 250 } = {}) {
  if (![null, 0, 2000, -2000].includes(center)) throw Error("Ungültige Lage der Spitze");
  const mesh = gradedContact(solveContact(initialMesh(), { approach: 0 }), spacing);
  const A = plate(mesh, "A", center),
    B = plate(mesh, "B", center);
  return function solve({ slide = 0, approach = 3 } = {}) {
    if (
      !Number.isFinite(slide) ||
      Math.abs(slide) > 2 * size ||
      !Number.isFinite(approach) ||
      approach < -2 ||
      approach > 6
    )
      throw Error("Ungültiger Antrieb");
    let a = A.deform([], approach, slide),
      b = B.deform([], approach, slide);
    for (let iteration = 1; iteration <= 24; iteration++) {
      const rows = pairs(a.edge, b.edge);
      contact(rows, A, B, approach);
      const left = A.deform(rows, approach, slide),
        right = B.deform(rows, approach, slide);
      const change = (p, q) => Math.max(...p.edge.map((r, i) => Math.abs(r.y - q.edge[i].y)));
      const delta = Math.max(change(a, left), change(b, right));
      a = left;
      b = right;
      if (delta > tolerance) continue;
      const sample = { mesh, center, A: a, B: b };
      const state = (plate, body) => {
        const { volume, material } = recalculate(plate, sample);
        return { edge: body.edge, reaction: body.reaction, volume, material };
      };
      const force = rows.reduce((s, r) => s + r.force, 0);
      // Unabhängig an der zuletzt berechneten Geometrie nachmessen.
      const current = pairs(a.edge, b.edge);
      const overlap = current.length ? current.at(-1).y - current[0].y : 0;
      // Ein äußerer Knoten kann sich im letzten Schritt noch um Bruchteile
      // eines Nanometers verschieben. Auch die gemeldeten Angriffspunkte
      // müssen auf dem endgültigen gemeinsamen Abschnitt liegen.
      for (const row of rows) {
        if (!current.length) throw Error("Gemeinsamer Abschnitt verschwunden");
        const y = row.a.length === 1 ? a.edge[row.a[0][0]].y : b.edge[row.b[0][0]].y;
        row.y = Math.max(current[0].y, Math.min(current.at(-1).y, y));
        row.a = weights(a.edge, row.y);
        row.b = weights(b.edge, row.y);
      }
      const gap = (r) => interpolate(r.b, (i) => b.edge[i].x) - interpolate(r.a, (i) => a.edge[i].x);
      if (
        current.some((r) => gap(r) < -tolerance) ||
        rows.some((r) => r.force > 0 && Math.abs(gap(r)) > tolerance)
      )
        throw Error("Kontaktbedingung verletzt");
      // Auflager zählen unabhängig von den Kontaktgewichten. 0,01 N bei
      // Kräften um 10¹⁰ N wie bei der Gegenprobe in E2.3.
      if (!(Math.abs(a.reaction - force) <= 0.01 && Math.abs(b.reaction + force) <= 0.01))
        throw Error("Kraftbilanz verletzt");
      return {
        slide,
        approach,
        iteration,
        delta,
        force,
        overlap,
        rows,
        A: state(A, a),
        B: state(B, b),
      };
    }
    throw Error("Seitliche Zuordnung konvergiert nicht");
  };
}
