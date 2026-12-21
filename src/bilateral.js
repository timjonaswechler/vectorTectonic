import { Vector3 } from "three";
import { advance, R } from "./contact.js";
import { site } from "./contactExamples.js";
import { contactDrive } from "./compression.js";
import { equilibrium } from "./elasticity.js";
import { markedFaces, refine } from "./refinement.js";
import { initialMesh, stations, subdivideAll, size } from "./specimen.js";

export const loadThreshold = 0.01; // N, Rundungsgrenze für die Kontaktkraft je Knoten

// Versuch in m. Sanft gerundete Spitze: 1 m Rücksprung in 2 km
// seitlichem Abstand. Auf jeder Netzstufe dasselbe Profil abtasten.
export const clearance = (y, center) => (center === null ? 0 : ((y - center) / 2000) ** 2);

// Lokal liegt die Spitze auf dem Äquator. Die Längen sind in km,
// der erste Abstand ist 45 km wie in der E1-Probe. B hat eine gerade Kante.
export function firstTouch(center = 0) {
  if (![0, 2000, -2000].includes(center)) throw Error("Vorsprung erforderlich");
  const at = (x, y) => site(x / 1000, (y - center) / 1000);
  const a = [at(-size - 45000, -4000)];
  for (let y = -4000; y <= 4000; y += 1000) a.push(at(-45000 - clearance(y, center), y));
  a.push(at(-size - 45000, 4000));
  const b = [at(0, -4000), at(size, -4000), at(size, 4000), at(0, 4000)];
  return advance(
    [
      { id: "A", points: a, omega: new Vector3(0, 0, 20 / R) },
      { id: "B", points: b, omega: new Vector3(0, 0, -10 / R) },
    ],
    2,
  );
}

export function driveFromTip(center, years) {
  const step = firstTouch(center);
  return { ...contactDrive(step, years), time: step.time };
}

// Reibungsfreier Kontakt in linearer Näherung. Nur die x-Komponenten
// gegenüberliegender Knoten koppeln, seitliches Gleiten bleibt frei.
function contactSystem(nodes, triangles, fixed, rim, approach, adjust) {
  // Bei bleibender Stauchung können auch ohne Vorschub innere Kräfte
  // und verschobene Ränder übrig bleiben.
  if (approach <= 0 && !adjust) {
    // Druckfreie Berührung oder Öffnung. Beide Körper folgen ihrem Antrieb starr.
    for (const p of rim) {
      p.gap = p.initial - approach;
      p.force = 0;
    }
    return {
      u: nodes.flatMap((_, i) => [i < nodes.length / 2 ? approach / 2 : -approach / 2, 0]),
      forces: new Float64Array(2 * nodes.length),
      strains: triangles.map(() => ({ xx: 0, yy: 0, xy: 0 })),
    };
  }
  const active = new Set(rim.filter((p) => p.initial < approach));
  const seen = new Set();
  for (let iteration = 0; iteration <= 2 * rim.length; iteration++) {
    const signature = rim.map((p) => (active.has(p) ? 1 : 0)).join("");
    if (seen.has(signature)) break;
    seen.add(signature);
    const paired = new Map(),
      offset = new Map();
    for (const { a, b, initial } of active) {
      paired.set(a, b);
      offset.set(a, initial);
    }
    const state = equilibrium(nodes, triangles, fixed, paired, undefined, offset, adjust);
    let changed = false;
    for (const p of rim) {
      p.gap = p.initial + state.u[p.b] - state.u[p.a];
      // Druck wirkt auf B nach rechts. Offene Stellen tragen keine Kraft.
      p.force = active.has(p) ? state.forces[p.b] : 0;
      if (p.force < -loadThreshold) {
        active.delete(p);
        changed = true;
      } else if (!active.has(p) && p.gap < -1e-9) {
        active.add(p);
        changed = true;
      }
    }
    if (!changed) return state;
  }
  throw Error("Kontaktmenge nicht konvergiert");
}

function solve(mesh, marks, { approach, center, youngA, youngB }, adjust, radius) {
  const { nodes: reference, faces } = mesh;
  const nodes = [],
    triangles = [],
    fixed = new Map(),
    rim = [];
  const nu = 0.25;
  const count = reference.length;
  for (const side of [-1, 1]) {
    const start = nodes.length;
    for (const [depth, y] of reference) {
      const i = 2 * nodes.length;
      const gap = side < 0 ? clearance(y, center) : 0;
      nodes.push([side * (depth + gap * (1 - depth / size)), y]);
      if (depth === size) {
        fixed.set(i, (-side * approach) / 2);
        if (y === 0) fixed.set(i + 1, 0);
      }
      if (depth === 0 && side < 0) rim.push({ a: i, b: i + 2 * count, initial: gap, y });
    }
    for (const face of faces) {
      const corners = face.map((i) => start + i);
      if (side < 0) corners.reverse();
      const triangle = { corners, young: side < 0 ? youngA : youngB, poisson: nu, thickness: 1 };
      if (radius) {
        const latitude = corners.reduce((sum, i) => sum + nodes[i][1], 0) / (3 * radius);
        triangle.metric = { cos: Math.cos(latitude), gradient: -Math.tan(latitude) / (3 * radius) };
      }
      triangles.push(triangle);
    }
  }
  rim.sort((a, b) => a.y - b.y);
  const { u, forces, strains } = contactSystem(nodes, triangles, fixed, rim, approach, adjust);
  // Breite der tragenden Knotenzellen entlang der Referenzkante.
  // Auch eine einzige Kraft hat eine Zellenbreite, keinen exakten Fußabdruck.
  let width = 0,
    force = 0,
    moment = 0;
  for (const [i, p] of rim.entries()) {
    p.lo = ((rim[i - 1]?.y ?? p.y) + p.y) / 2;
    p.hi = ((rim[i + 1]?.y ?? p.y) + p.y) / 2;
    p.pressure = p.force / (p.hi - p.lo); // N / (Länge in m × 1 m Tiefe)
    if (p.force > loadThreshold) width += p.hi - p.lo;
    force += p.force;
    moment += p.force * p.y;
  }
  function body(start, side, young) {
    const shift = start ? faces.length : 0;
    const field = strains.slice(shift, shift + faces.length);
    // Druckspannung in x positiv angegeben. Anders als bei einachsiger
    // Belastung trägt im ebenen Spannungszustand auch die Querdehnung bei.
    const stress = field.map((s) => (-young * (s.xx + nu * s.yy)) / (1 - nu ** 2));
    const points = reference.map(([depth, y], i) => {
      const j = start + i;
      return {
        x: nodes[j][0],
        y,
        depth,
        dx: u[2 * j],
        dy: u[2 * j + 1],
        fx: forces[2 * j],
        fy: forces[2 * j + 1],
      };
    });
    // Fläche des Messfensters: 1 km in Druckrichtung, 2 km quer dazu
    // im Referenznetz. Fenstergrenzen liegen auf den ursprünglichen Kanten.
    const gauges = marks.map(({ x, y, start: i, end: j }) => {
      let area = 0,
        integral = 0;
      for (const [k, face] of faces.entries()) {
        const [p, q, r] = face.map((id) => points[id]);
        const depth = (p.depth + q.depth + r.depth) / 3,
          across = (p.y + q.y + r.y) / 3;
        if (depth < x || depth > x + 1000 || Math.abs(across - y) > 1000) continue;
        const weight = Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) / 2;
        integral += stress[k] * weight;
        area += weight;
      }
      return {
        depth: x,
        y,
        shortening: side * (points[i].dx - points[j].dx),
        stress: integral / area,
        displacement: points[i].dx,
      };
    });
    return { points, strains: field, stress, gauges };
  }
  return {
    mesh,
    center,
    A: body(0, -1, youngA),
    B: body(count, 1, youngB),
    rim,
    width,
    force,
    centerOfForce: force > loadThreshold ? moment / force : null,
  };
}

function parameters({ center = 0, approach = 3, youngA = 30e9, youngB = 60e9 } = {}) {
  if (
    ![null, -2000, 0, 2000].includes(center) ||
    !Number.isFinite(approach) ||
    approach < -2 ||
    approach > 6 ||
    ![youngA, youngB].every((e) => Number.isFinite(e) && e >= 15e9 && e <= 90e9)
  )
    throw Error("Ungültige Eingabe für E2.3");
  return { center, approach, youngA, youngB };
}

// Freie Netze müssen keine Knoten an den Messstationen von E2.3 haben.
// Dort folgen wir den Materialmarken mit der Interpolation aus E2.4.
export function solveContact(mesh, options, adjust, radius) {
  return solve(mesh, [], parameters(options), adjust, radius);
}

export function bilateral(options) {
  const params = parameters(options);
  const mesh = initialMesh(),
    marks = stations(mesh);
  const run = (m) => solve(m, marks, params);
  const coarse = run(mesh);
  function adapt(sample) {
    const { mesh, A, B } = sample;
    // Beide Ränder brauchen dieselben y-Positionen. Beide Seiten tragen
    // zur Auswahl bei, ihre Verschiebungen bleiben unabhängig.
    const marked = new Set([
      ...markedFaces(mesh.faces, A.strains),
      ...markedFaces(mesh.faces, B.strains),
    ]);
    return marked.size ? run(refine(mesh, marked)) : sample;
  }
  const regional = adapt(coarse);
  return { coarse, regional, uniform: run(subdivideAll(mesh)), regional2: adapt(regional) };
}
