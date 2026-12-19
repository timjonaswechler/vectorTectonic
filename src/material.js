import { clearance } from "./bilateral.js";
import { size } from "./specimen.js";

// B5: abgeschlossene Säule mit konstanter Dichte. Sämtliche Eingaben in SI.
// 32 km sind ein Bilanzbeispiel, keine mechanische Randbedingung aus E2.3.
export const initialThickness = 32000;
export function thickness(volume, area) {
  if (!Number.isFinite(volume) || volume <= 0 || !Number.isFinite(area) || area <= 0)
    throw Error("Ungültiges Volumen oder umgekehrte Fläche");
  return volume / area;
}

const cross = ([x, y], [a, b], [c, d]) => (a - x) * (d - y) - (b - y) * (c - x);
const midpoint = ([x, y], [a, b]) => [(x + a) / 2, (y + b) / 2];

// Alle erlaubten Rechennetze überdecken dieselbe rechteckige Materialkarte.
// Auch wenn sich eine Lücke und eine Doppelbelegung in der Summe aufheben,
// müssen die gerichteten Innenkanten weiterhin paarweise übereinstimmen.
function checkMesh(mesh) {
  const edges = new Set();
  for (const [d, y] of mesh.nodes)
    if (!(d >= 0 && d <= size && Math.abs(y) <= size / 2)) throw Error("Außerhalb der Materialkarte");
  for (const face of mesh.faces)
    for (const [i, a] of face.entries()) {
      const b = face[(i + 1) % 3];
      if (edges.has(a + ":" + b)) throw Error("Doppelte Kante");
      edges.add(a + ":" + b);
    }
  for (const edge of edges) {
    const [a, b] = edge.split(":").map(Number);
    if (edges.has(b + ":" + a)) continue;
    const [x, y] = mesh.nodes[a],
      [u, v] = mesh.nodes[b];
    if ((x === u && (x === 0 || x === size)) || (y === v && Math.abs(y) === size / 2)) continue;
    throw Error("Offene Innenkante");
  }
}

function triangles(mesh) {
  checkMesh(mesh);
  return mesh.faces.map((face) => {
    const corners = face.map((i) => mesh.nodes[i]);
    if (!(cross(...corners) > 0)) throw Error("Ungültiges Materialdreieck");
    const xs = corners.map((p) => p[0]),
      ys = corners.map((p) => p[1]);
    return {
      corners,
      left: Math.min(...xs),
      right: Math.max(...xs),
      low: Math.min(...ys),
      high: Math.max(...ys),
    };
  });
}

// Schnitt in der festen Materialkarte (Abstand vom Rand, Position entlang
// des Rands). Die drei linken Halbebenen des Zieldreiecks begrenzen die Zelle.
function intersection(source, target) {
  if (
    source.right <= target.left ||
    source.left >= target.right ||
    source.high <= target.low ||
    source.low >= target.high
  )
    return [];
  let points = source.corners;
  for (let k = 0; k < 3 && points.length >= 3; k++) {
    const a = target.corners[k],
      b = target.corners[(k + 1) % 3];
    const inside = [];
    for (const [i, p] of points.entries()) {
      const q = points.at(i - 1),
        u = cross(a, b, q),
        v = cross(a, b, p);
      if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
        const t = u / (u - v);
        inside.push([q[0] + t * (p[0] - q[0]), q[1] + t * (p[1] - q[1])]);
      }
      if (v >= 0) inside.push(p);
    }
    points = inside;
  }
  return points;
}

function weights([a, b, c], p) {
  const area = cross(a, b, c);
  return [cross(p, b, c) / area, cross(p, c, a) / area, cross(p, a, b) / area];
}
function position(field, patch, address) {
  const [depth, y] = address;
  const x = field.sign * (depth + clearance(y, field.center) * (1 - depth / size));
  const w = weights(patch.corners, address);
  let dx = 0,
    dy = 0;
  for (const [i, p] of patch.motion.entries()) {
    dx += w[i] * p.dx;
    dy += w[i] * p.dy;
  }
  return { x, y, dx, dy };
}

// Fläche = Umlaufintegral x dy. Auf einer geraden Materialkante ist x
// höchstens kubisch, y sowie beide Verschiebungen sind linear. Simpson
// integriert deshalb auch den gekrümmten Rand ohne Sehnenfehler.
function areas(field, patch, polygon) {
  const points = polygon.map((p) => position(field, patch, p));
  let reference = 0,
    current = 0;
  for (const [i, p] of points.entries()) {
    const q = points.at(i - 1);
    const mid = position(field, patch, midpoint(polygon[i], polygon.at(i - 1)));
    const mean = (q.x + 4 * mid.x + p.x) / 6;
    reference += mean * (p.y - q.y);
    current += (mean + (p.dx + q.dx) / 2) * (p.y - q.y + p.dy - q.dy);
  }
  return { reference: field.sign * reference, current: field.sign * current };
}

function summary(reference, current, volume) {
  return { reference, current, volume, thickness: thickness(volume, current) };
}

// Ein Materialzustand enthält die ursprüngliche Lösungsfläche. Die
// Zielzellen sind nur eine weitere Aufteilung. Eine spätere Vergröberung
// darf lokale Gradienten und feste Marken nicht durch Zellmittel ersetzen.
export function materialState(sample, side) {
  if (!["A", "B"].includes(side)) throw Error("Unbekannte Probe");
  const origin = "K-" + side;
  const marks = [
    [415, 175],
    [5415, 175],
    [415, 2175],
  ].map(([depth, y], i) =>
    Object.freeze({
      id: side + (i + 1),
      origin,
      address: Object.freeze([depth, y]),
    }),
  );
  // Unabhängige Anfangsbilanz über die ganze Breite. Die quadratische
  // Profilfunktion ist im Mittel exakt durch die drei Stützwerte bestimmt.
  const gap = (y) => (side === "A" ? clearance(y, sample.center) : 0);
  const area = size * (size - (gap(-size / 2) + 4 * gap(0) + gap(size / 2)) / 6);
  const material = Object.freeze({
    side,
    origin,
    center: sample.center,
    formedAt: null,
    marks: Object.freeze(marks),
    area,
    volume: area * initialThickness,
  });
  return recalculate({ material }, sample);
}

// Neue elastische Gleichgewichtslage auf derselben Ausgangsform. Das
// Material behält seine Kennungen. Die Wege sind absolut ab Erstkontakt.
export function recalculate({ material }, sample) {
  const { side, origin, center } = material;
  if (sample.center !== center) throw Error("Andere Ausgangsform");
  const field = {
    origin,
    sign: side === "A" ? -1 : 1,
    center: side === "A" ? center : null,
    patches: triangles(sample.mesh),
  };
  for (const [i, patch] of field.patches.entries()) {
    patch.motion = sample.mesh.faces[i].map((j) => {
      const { dx, dy } = sample[side].points[j];
      return { dx, dy };
    });
  }
  return transfer({ material, field }, sample.mesh);
}

export function transfer({ material, field }, mesh) {
  if (material.origin !== field.origin) throw Error("Falsche Herkunft");
  const coverage = new Float64Array(field.patches.length);
  let chordArea = 0,
    totalReference = 0,
    totalCurrent = 0;
  const cells = triangles(mesh).map((target) => {
    let reference = 0,
      current = 0,
      covered = 0;
    for (const [i, patch] of field.patches.entries()) {
      const polygon = intersection(patch, target);
      if (polygon.length < 3) continue;
      let flat = 0;
      for (let j = 2; j < polygon.length; j++)
        flat += cross(polygon[0], polygon[j - 1], polygon[j]) / 2;
      if (flat <= 1e-8) continue;
      const part = areas(field, patch, polygon);
      if (!(part.current > 0)) throw Error("Umgekehrte Materialfläche");
      reference += part.reference;
      current += part.current;
      coverage[i] += flat;
      covered += flat;
    }
    if (Math.abs(covered - cross(...target.corners) / 2) > 1e-6) throw Error("Lücke in der Zielzelle");
    const chord = target.corners.map(([d, y]) => [d + clearance(y, field.center) * (1 - d / size), y]);
    chordArea += cross(...chord) / 2;
    totalReference += reference;
    totalCurrent += current;
    // Bei gleichmäßiger Ausgangsdicke trägt jede Zelle den Anteil
    // ihrer ursprünglichen Fläche am unveränderten Materialvolumen.
    const volume = material.volume * (reference / material.area);
    return { ...target, ...summary(reference, current, volume) };
  });
  for (const [i, p] of field.patches.entries())
    if (Math.abs(coverage[i] - cross(...p.corners) / 2) > 1e-6)
      throw Error("Material fehlt oder wurde doppelt erfasst");
  const volume = cells.reduce((sum, c) => sum + c.volume, 0);
  if (Math.abs(volume - material.volume) > material.volume * 1e-11)
    throw Error("Materialbilanz verletzt");
  return { material, field, mesh, cells, chordArea, ...summary(totalReference, totalCurrent, volume) };
}

// Eine innere Kante darf mehrere Treffer haben. Die Adresse bleibt eine
// einzige Marke. Der Ort folgt der Lastrechnung, nie dem Mittel der Zielzelle.
export function locateMark(state, mark) {
  const { field, cells } = state;
  if (mark.origin !== field.origin) throw Error("Falsche Herkunft");
  const contains = (t) => weights(t.corners, mark.address).every((w) => w >= -1e-12);
  const patch = field.patches.find(contains);
  const matches = cells.flatMap((cell, i) => (contains(cell) ? [i] : []));
  if (!patch || !matches.length) throw Error("Marke außerhalb des Materials");
  return { ...mark, ...position(field, patch, mark.address), cells: matches };
}
