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

export function slidingPlate(mesh, side, center) {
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
  return elasticMargin(
    { nodes, faces: mesh.faces.map((face) => (sign < 0 ? [...face].reverse() : face)), rim, fixed },
    side,
  );
}

// Geometrie in m. Die Knoten am Kontaktrand folgen aufsteigendem y.
// Auch die freie Vektorkontur des Prüfstands verwendet diese Randrechnung.
export function elasticMargin({ nodes, faces, rim, fixed }, side) {
  const sign = side === "A" ? -1 : 1;
  const young = sign < 0 ? 30e9 : 60e9,
    poisson = 0.25;
  const triangles = faces.map((corners) => ({ corners, young, poisson, thickness: 1 }));
  const run = (loads) => equilibrium(nodes, triangles, fixed, undefined, loads);
  // Die Antwort auf 1 GN pro Randknoten einmal berechnen. Die
  // Linearität erlaubt das Überlagern auch bei wechselnden Partnern.
  // Eine lange freie Fuge braucht nur die Einheitslasten der tatsächlich
  // geprüften Lastpunkte. Die Antworten gelten nur für dieses Netz.
  const cache = new Map();
  function response(index) {
    if (cache.has(index)) return cache.get(index);
    const i = rim[index];
    const { u, forces, strains } = run(new Map([[2 * i, unit]]));
    let reaction = 0;
    for (const k of fixed.keys()) if (k % 2 === 0) reaction += forces[k];
    // Druck in x positiv, Pa im ebenen Spannungszustand wie E2.3.
    const stress = strains.map((s) => (-young * (s.xx + poisson * s.yy)) / (1 - poisson ** 2));
    const result = { u, reaction, stress };
    cache.set(index, result);
    return result;
  }
  const compliance = (w, v) => interpolate(w, (i) => interpolate(v, (j) => response(j).u[2 * rim[i]]));
  const initial = (w) => interpolate(w, (i) => nodes[rim[i]][0]);
  const edge = (points) =>
    rim.map((i) => ({
      address: nodes[i][1],
      y: nodes[i][1] + points[i].dy,
      x: nodes[i][0] + points[i].dx,
    }));
  function deform(rows, approach, slide) {
    const loads = new Float64Array(rim.length);
    for (const row of rows)
      for (const [i, w] of sign < 0 ? row.a : row.b) loads[i] += (sign * w * row.force) / unit;
    const u = new Float64Array(2 * nodes.length),
      stress = new Float64Array(faces.length);
    let reaction = 0;
    for (const [i, f] of loads.entries()) {
      if (!f) continue;
      const r = response(i);
      reaction += f * r.reaction;
      for (let j = 0; j < u.length; j++) u[j] += f * r.u[j];
      for (let j = 0; j < stress.length; j++) stress[j] += f * r.stress[j];
    }
    const points = nodes.map((_, i) => ({
      dx: u[2 * i] - (sign * approach) / 2,
      dy: u[2 * i + 1] + (sign > 0 ? slide : 0),
    }));
    return { points, edge: edge(points), reaction, stress };
  }
  return { initial, compliance, deform };
}

// g = g0 + H · F. Gesucht sind nichtnegative Abstände und Druckkräfte,
// wobei an jedem Prüfpunkt mindestens eine der beiden Größen null ist.
// Immer zuerst die größte Durchdringung schließen. Würde eine aktive
// Kraft negativ, nur bis zur ersten Entlastung gehen und dort lösen.
function contact(rows, A, B, approach) {
  const gap = rows.map((r) => B.initial(r.b) - A.initial(r.a) - approach);
  const columns = [];
  function column(j) {
    const s = rows[j];
    return (columns[j] ??= rows.map((r) => A.compliance(r.a, s.a) + B.compliance(r.b, s.b)));
  }
  const f = rows.map(() => 0),
    active = [];
  for (let iter = 0; iter < 10 * rows.length + 1; iter++) {
    let worst = -gapTolerance,
      next = -1;
    for (let i = 0; i < rows.length; i++) {
      const g = active.reduce((sum, j) => sum + column(j)[i] * f[j], gap[i]);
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
      const K = active.map((i) => new Map(active.map((j, k) => [k, column(j)[i]])));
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
  const A = slidingPlate(mesh, "A", center),
    B = slidingPlate(mesh, "B", center);
  const materials = { A: createMaterial("A", center), B: createMaterial("B", center) };
  return function solve({ slide = 0, approach = 3 } = {}) {
    const result = solveSliding(A, B, { slide, approach });
    function state(side) {
      const { volume, material } = recalculate(
        { material: materials[side] },
        { mesh, center, ...result },
      );
      const { edge, reaction } = result[side];
      return { edge, reaction, volume, material };
    }
    return { ...result, A: state("A"), B: state("B") };
  };
}

export function solveSliding(A, B, { slide, approach }) {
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
      A: a,
      B: b,
    };
  }
  throw Error("Seitliche Zuordnung konvergiert nicht");
}
