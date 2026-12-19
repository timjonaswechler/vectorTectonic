import { equilibrium } from "./elasticity.js";
import { greatArc, motion } from "./sphere.js";
import { R } from "./contact.js";

// Nur ein einzelner Treffer Spitze gegen Bogen. Der Umlauf des getroffenen
// Randes hält dessen Inneres links. Für motion brauchen wir die Gegenrichtung.
export function contactDrive(step, years) {
  if (
    step.contacts.length !== 1 ||
    !Number.isFinite(years) ||
    years < 0 ||
    years > step.remaining * 1e6
  )
    throw Error("Ein Treffer und ein Zeitraum innerhalb der Restzeit erforderlich");
  const { point, pair, features } = step.contacts[0];
  const i = features.findIndex(Array.isArray);
  const edge = step.pieces.find((p) => p.id === pair[i]);
  const tip = step.pieces.find((p) => p.id === pair[1 - i]);
  if (!edge?.points || !tip?.points || Array.isArray(features[1 - i]))
    throw Error("Spitze gegen Bogen erforderlich");
  const tangent = greatArc(...features[i].map((k) => edge.points[k]))
    .tangent(point)
    .negate();
  const { normal, parallel } = motion(point, tangent, tip.omega, edge.omega, null, R);
  // Lokale Linearisierung ab Berührung. normal > 0 öffnet. mm/Jahr → m.
  return {
    approach: (-normal * years) / 1000,
    slide: (parallel * years) / 1000,
    remainingYears: step.remaining * 1e6 - years,
  };
}

// Zwei gleich große Prüfkörper. Breite entlang der Fuge, Dicke aus der Ebene.
// Die 1 m Dicke dient der Angabe der Kraft je Meter Tiefe.
export const length = 10000,
  width = 5000;
export function compress({
  approach,
  youngA = 30e9,
  youngB = 60e9,
  poisson = 0.25,
  rows = 4,
  slide = 0,
}) {
  if (
    ![approach, youngA, youngB, poisson, slide].every(Number.isFinite) ||
    youngA <= 0 ||
    youngB <= 0 ||
    poisson <= -1 ||
    poisson >= 0.5 ||
    ![2, 4, 8].includes(rows)
  )
    throw Error("Ungültige Eingabe für die elastische Probe");
  // Modellgrenze dieser Probe bei 0,1 % der jeweiligen Abmessung.
  if (Math.abs(approach) > length * 0.001 || Math.abs(slide) > width * 0.001)
    throw Error("Nur kleine Verschiebungen zulässig");
  const nodes = [],
    triangles = [],
    prescribed = new Map(),
    paired = new Map();
  const cols = 2 * rows;
  function block(side, young) {
    const start = nodes.length,
      faces = [];
    const index = (x, y) => start + y * (cols + 1) + x;
    const contact = [];
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        const i = index(x, y);
        nodes.push([length * (x / cols - (side < 0 ? 1 : 0)), width * (y / rows - 0.5)]);
        if (x === (side < 0 ? 0 : cols)) {
          prescribed.set(2 * i, (-side * approach) / 2);
          // Nur die seitliche Starrkörperverschiebung fixieren. Die übrigen
          // Knoten dürfen frei quer zur Last ausweichen.
          if (y === rows / 2) prescribed.set(2 * i + 1, (side * slide) / 2);
        }
        if (x === (side < 0 ? cols : 0)) contact.push(i);
        if (x && y) {
          const a = index(x - 1, y - 1),
            b = index(x, y - 1),
            c = index(x - 1, y);
          faces.push([a, b, i], [a, i, c]);
        }
      }
    }
    for (const corners of faces) triangles.push({ corners, young, poisson, thickness: 1 });
    return { start, end: nodes.length, faces, contact, side };
  }
  const a = block(-1, youngA),
    b = block(1, youngB);
  // Ebene, homogene Proben unter gleichmäßigem Vorschub. Bei Druck
  // schließen alle Knotenpaare gleichzeitig. Keine Kopplung entlang der Fuge.
  if (approach > 0) b.contact.forEach((id, j) => paired.set(2 * id, 2 * a.contact[j]));
  // Bei offener Fuge folgt jedes Stück exakt seinem Antrieb. Ohne äußere
  // Last gibt es auch keine numerischen Restkräfte aus dem Gleichungssystem.
  const { u, forces } =
    approach > 0
      ? equilibrium(nodes, triangles, prescribed, paired)
      : {
          u: nodes.flatMap((_, i) =>
            i < b.start ? [approach / 2, -slide / 2] : [-approach / 2, slide / 2],
          ),
          forces: new Float64Array(2 * nodes.length),
        };
  function result({ start, end, faces, contact, side }) {
    const points = nodes.slice(start, end).map(([x, y], j) => {
      const i = 2 * (start + j);
      return { x, y, dx: u[i], dy: u[i + 1] };
    });
    const rim = contact.map((i) => ({ x: u[2 * i], fx: forces[2 * i], fy: forces[2 * i + 1] }));
    const force = rim.reduce((sum, p) => sum + p.fx, 0);
    const shortening = approach / 2 + side * rim[rows / 2].x;
    return { points, faces: faces.map((f) => f.map((i) => i - start)), rim, force, shortening };
  }
  const A = result(a),
    B = result(b);
  return { A, B, gap: B.rim[rows / 2].x - A.rim[rows / 2].x, pressure: B.force / width };
}
