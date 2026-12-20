import { clearance } from "./bilateral.js";
import { cross, triangle, weights, intersection } from "./overlay.js";
import { size } from "./specimen.js";

// B5: abgeschlossene Säule mit konstanter Dichte. Sämtliche Eingaben in SI.
// 32 km sind ein Bilanzbeispiel, keine mechanische Randbedingung aus E2.3.
export const initialThickness = 32000;
export function thickness(volume, area) {
  if (!Number.isFinite(volume) || volume <= 0 || !Number.isFinite(area) || area <= 0)
    throw Error("Ungültiges Volumen oder umgekehrte Fläche");
  return volume / area;
}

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
  return mesh.faces.map((face) => triangle(face.map((i) => mesh.nodes[i])));
}

export function position(field, patch, address) {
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
export function areas(field, patch, polygon) {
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

// Kennungen und Adressen gehören zur Ausgangsprobe. Eine Nummer
// im Rechennetz wäre nach der ersten Verfeinerung mehrdeutig.
export function materialDefinition(side) {
  if (!["A", "B"].includes(side)) throw Error("Unbekannte Probe");
  return {
    origin: "K-" + side,
    thickness: initialThickness,
    marks: [
      [415, 175],
      [5415, 175],
      [415, 2175],
    ].map((address, i) => ({ id: side + (i + 1), address })),
  };
}

export function createMaterial(side, center, definition = materialDefinition(side)) {
  const { origin, marks, thickness } = definition;
  // Unabhängige Anfangsbilanz über die ganze Breite. Die quadratische
  // Profilfunktion ist im Mittel exakt durch die drei Stützwerte bestimmt.
  const gap = (y) => (side === "A" ? clearance(y, center) : 0);
  const area = size * (size - (gap(-size / 2) + 4 * gap(0) + gap(size / 2)) / 6);
  return Object.freeze({
    side,
    origin,
    center,
    formedAt: null,
    marks: Object.freeze(
      marks.map(({ id, address }) =>
        Object.freeze({ id, origin, address: Object.freeze([...address]) }),
      ),
    ),
    area,
    volume: area * thickness,
  });
}

// Ein Materialzustand enthält die ursprüngliche Lösungsfläche. Die
// Zielzellen sind nur eine weitere Aufteilung. Eine spätere Vergröberung
// darf lokale Gradienten und feste Marken nicht durch Zellmittel ersetzen.
export function materialState(sample, side) {
  return recalculate({ material: createMaterial(side, sample.center) }, sample);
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

// Eine optionale Größe pro Lösungsdreieck (z.B. Spannung in Pa) wird
// nach der Ausgangsfläche gemittelt. Die Werte gehören zu field.patches,
// auch wenn die Materialkarte schon einmal umgeteilt wurde.
export function transfer({ material, field }, mesh, measure = areas, values) {
  if (values && (values.length !== field.patches.length || !values.every(Number.isFinite)))
    throw Error("Feld passt nicht zum Lösungsnetz");
  if (material.origin !== field.origin) throw Error("Falsche Herkunft");
  const coverage = new Float64Array(field.patches.length);
  let chordArea = 0,
    totalReference = 0,
    totalCurrent = 0;
  const cells = triangles(mesh).map((target) => {
    let reference = 0,
      materialArea = 0,
      integral = 0,
      current = 0,
      covered = 0;
    for (const [i, patch] of field.patches.entries()) {
      const polygon = intersection(patch, target);
      if (polygon.length < 3) continue;
      let flat = 0;
      for (let j = 2; j < polygon.length; j++)
        flat += cross(polygon[0], polygon[j - 1], polygon[j]) / 2;
      if (flat <= 1e-8) continue;
      const part = measure(field, patch, polygon);
      if (!(part.current > 0)) throw Error("Umgekehrte Materialfläche");
      reference += part.reference;
      // Eine Projektion auf die Kugel ändert die dargestellte Fläche,
      // nicht die Menge des ursprünglichen Materials im Schnittpolygon.
      const weight = measure === areas ? part.reference : areas(field, patch, polygon).reference;
      materialArea += weight;
      if (values) integral += weight * values[i];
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
    const volume = material.volume * (materialArea / material.area);
    const cell = { ...target, ...summary(reference, current, volume) };
    if (values) cell.mean = integral / materialArea;
    return cell;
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
