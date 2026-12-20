import { octant } from "./example.js";
import { surface } from "./surface.js";
import { unit, cross, greatArc } from "./sphere.js";
import { triangle, weights, intersection } from "./overlay.js";
import { initialThickness, thickness, position, locateMark, transfer } from "./material.js";
import { size } from "./specimen.js";
import { R } from "./contact.js";

const radius = 1000 * R;
function checkRotation(rotation) {
  if (rotation !== undefined && !(rotation?.isQuaternion && Math.abs(rotation.lengthSq() - 1) < 1e-12))
    throw Error("Ungültige Drehung");
}

// Referenzdreieck aus #16. Die Materialadresse (v,w) steht für
// (1-v-w,v,w). Erst die vollständige Linearkombination normieren.
const chart = ([u, v, w], [a, b]) =>
  u
    .clone()
    .multiplyScalar(1 - a - b)
    .addScaledVector(v, a)
    .addScaledVector(w, b)
    .normalize();
const layouts = {
  whole: { nodes: { U: [0, 0], V: [1, 0], W: [0, 1] }, faces: ["UVW"], boundary: "UWV" },
  fan: {
    nodes: { U: [0, 0], V: [1, 0], W: [0, 1], D: [0.2, 0.6] },
    faces: ["UVD", "VWD", "WUD"],
    boundary: "UWV",
  },
  split: {
    nodes: { U: [0, 0], V: [1, 0], W: [0, 1], M: [0.5, 0], N: [0, 0.5] },
    faces: ["UMN", "MVW", "MWN"],
    boundary: "UNWVM",
  },
};

// Orientierter Raumwinkel für kleine Kugeldreiecke. Das Vorzeichen
// bewahrt eine Umkehrung, die ein Betrag verdecken würde.
export function solidAngle(a, b, c) {
  return 2 * Math.atan2(a.dot(cross(b, c)), 1 + a.dot(b) + b.dot(c) + c.dot(a));
}
function polygonArea(basis, polygon) {
  const ring = polygon.map((p) => chart(basis, p));
  let sum = 0;
  for (let i = 2; i < ring.length; i++) sum += solidAngle(ring[0], ring[i - 1], ring[i]);
  return sum * radius ** 2;
}

// W wandert vorgegeben auf den Mittelpunkt des Bogens UV zu.
// Eine starre Drehung wirkt identisch auf Ausgangs- und Zielgestalt.
export function globeBalance({ layout = "whole", compression = 0, rotation, from = "whole" } = {}) {
  if (
    !Object.hasOwn(layouts, layout) ||
    !Object.hasOwn(layouts, from) ||
    !Number.isFinite(compression) ||
    compression < 0 ||
    compression > 0.5
  )
    throw Error("Ungültige Kugelprobe");
  checkRotation(rotation);
  const globe = octant();
  const data = (rotation ? globe.rotated(rotation) : globe).data;
  const [piece] = data.material;
  const initial = piece.points;
  const [u, v, w] = initial;
  const current = [u, v, greatArc(w, greatArc(u, v).point(0.5)).point(compression)];
  const source = layouts[from],
    target = layouts[layout];
  const patches = source.faces.map((id) => triangle([...id].map((k) => source.nodes[k])));
  const nodes = Object.fromEntries(
    Object.entries(target.nodes).map(([id, p]) => [id, chart(current, p)]),
  );
  const faces = Object.fromEntries(target.faces.map((id) => [id, [...id]]));
  faces.outside = [...target.boundary];
  // Ein und derselbe Bogen gehört zu zwei Umläufen. Die Außenfläche
  // schließt die Kugel und geht nicht in die Bilanz von K ein.
  const network = surface({ nodes, faces });
  const address = [1 / 3, 1 / 3];
  const mark = { ...data.marks[0], point: chart(current, address), address, cells: [] };
  const cells = target.faces.map((id) => {
    const cell = triangle([...id].map((k) => target.nodes[k]));
    const local = weights(cell.corners, address);
    if (local.every((x) => x >= -1e-12)) mark.cells.push({ id, weights: local });
    let reference = 0;
    for (const patch of patches) {
      const polygon = intersection(patch, cell);
      if (polygon.length >= 3) reference += polygonArea(initial, polygon);
    }
    const area = polygonArea(current, cell.corners);
    const volume = reference * initialThickness;
    return { id, reference, current: area, volume, thickness: thickness(volume, area) };
  });
  const reference = solidAngle(...initial) * radius ** 2;
  const area = solidAngle(...current) * radius ** 2;
  const volume = cells.reduce((sum, c) => sum + c.volume, 0);
  if (
    Math.abs(volume / (reference * initialThickness) - 1) > 1e-11 ||
    Math.abs(cells.reduce((sum, c) => sum + c.current, 0) / area - 1) > 1e-11 ||
    !mark.cells.length
  )
    throw Error("Kugelbilanz verletzt");
  return {
    network,
    mark,
    cells,
    initial,
    current: area,
    reference,
    volume,
    thickness: thickness(volume, area),
  };
}

// Die beiden lokalen Felder aus E2.4 liegen gemeinsam in einer Tangentialebene.
// Zentralprojektion (x,y,R) auf die Kugel mit R in m. Für die Flächenmessung
// hat die Abbildung den Faktor (1+(x²+y²)/R²)^(-3/2). Die Stammfunktion
// nach x liefert ein Randintegral F(x,y) dy mit korrektem Vorzeichen.
function primitive(x, y) {
  return x / ((1 + (y / radius) ** 2) * Math.sqrt(1 + (x / radius) ** 2 + (y / radius) ** 2));
}

// Vier Gaußpunkte je Kante auf [0,1]. Anders als in der Ebene ist
// der Integrand am gekrümmten Vorsprung kein Polynom mehr.
const quadrature = [
  [0.06943184420297371, 0.17392742256872693],
  [0.33000947820757187, 0.32607257743127305],
  [0.6699905217924281, 0.32607257743127305],
  [0.9305681557970262, 0.17392742256872693],
];
function curvedAreas(field, patch, polygon) {
  let reference = 0,
    current = 0;
  const points = polygon.map((p) => position(field, patch, p));
  for (const [i, p] of points.entries()) {
    const q = points.at(i - 1);
    const a = polygon.at(i - 1),
      b = polygon[i];
    for (const [t, weight] of quadrature) {
      const { x, y, dx, dy } = position(field, patch, [
        a[0] + t * (b[0] - a[0]),
        a[1] + t * (b[1] - a[1]),
      ]);
      reference += weight * primitive(x, y) * (p.y - q.y);
      current += weight * primitive(x + dx, y + dy) * (p.y - q.y + p.dy - q.dy);
    }
  }
  return { reference: field.sign * reference, current: field.sign * current };
}

export function projectBalance(state, mesh = state.mesh, rotation) {
  checkRotation(rotation);
  const { field, material } = state;
  // Die Startfläche des ganzen Stücks unabhängig von allen Zielzellen
  // bestimmen. Beim Wechsel der Geometrie bleibt sein Volumen erhalten.
  const a = [0, -size / 2],
    b = [size, -size / 2],
    c = [size, size / 2],
    d = [0, size / 2];
  const rest = { corners: [a, b, c], motion: Array(3).fill({ dx: 0, dy: 0 }) };
  const { reference } = curvedAreas(field, rest, [a, b, c, d]);
  const result = transfer(state, mesh, curvedAreas);
  if (Math.abs(reference - result.reference) > 1e-5) throw Error("Abweichende Kugelfläche");
  const marks = material.marks.map((m) => {
    const { x, y, dx, dy } = locateMark(result, m);
    const point = unit(x + dx, y + dy, radius);
    if (rotation) point.applyQuaternion(rotation);
    return { ...m, point };
  });
  return {
    cells: result.cells,
    marks,
    reference: result.reference,
    current: result.current,
    volume: result.volume,
    thickness: result.thickness,
    initialThickness: material.volume / reference,
  };
}
