import { solveContact } from "./bilateral.js";
import { loaded, measure } from "./contactStudy.js";
import { gradedContact } from "./meshExperiment.js";
import { initialMesh } from "./specimen.js";

// Alle Orte entlang der Fuge beziehen sich auf das unverformte Material.
// Die drei Marken bleiben auch dann dieselben, wenn der Druckrand sie überholt.
function snapshot(mesh, options) {
  const { center, approach } = options;
  const sample = solveContact(mesh, options);
  const { bands, overlap } = measure(sample);
  if (bands.length > 1) throw Error("E2.13 setzt eine zusammenhängende Druckzone voraus");
  const band = bands[0];
  const marks = [-1000, 0, 1000].map((offset) => {
    const y = center + offset;
    const point = sample.rim.find((p) => p.y === y);
    if (!point) throw Error("Materialmarke fehlt im Netz");
    // A und B verwenden dieselben lokalen Indizes. Zwei Freiheitsgrade je Knoten.
    const index = point.a / 2;
    return { y, a: sample.A.points[index].dy, b: sample.B.points[index].dy, loaded: loaded(point) };
  });
  return {
    approach,
    marks,
    overlap,
    zone: band ? { ...band, middle: (band.from + band.to) / 2, centroid: sample.centerOfForce } : null,
    // Druck je Knotenzelle in Pa für das Stufenprofil.
    profile: sample.rim.filter(loaded).map(({ lo, hi, pressure }) => [lo, hi, pressure]),
  };
}

export function migrationStudy() {
  // Das unbelastete, gespiegelte Netz bleibt über alle Lasten und Lagen gleich.
  // Nur im zweiten Durchgang ändern wir den Zielabstand an der Fuge (m).
  const base = solveContact(initialMesh(), { approach: 0 });
  return [125, 62.5].flatMap((spacing) => {
    const mesh = gradedContact(base, spacing);
    return [2000, 0, -2000].flatMap((center) =>
      [60e9, 30e9].map((youngB) => ({
        spacing,
        center,
        youngB,
        steps: [0, 0.5, 1.5, 3].map((approach) => snapshot(mesh, { center, approach, youngB })),
      })),
    );
  });
}

// Wege in m von einem Lastzustand zum anderen. Positive Werte gehen
// in Richtung wachsendes y. Relativweg immer B gegenüber A.
export function migrationChange(before, after) {
  const prev = before.zone,
    next = after.zone;
  return {
    zone:
      prev && next
        ? {
            from: next.from - prev.from,
            to: next.to - prev.to,
            middle: next.middle - prev.middle,
            centroid: next.centroid - prev.centroid,
          }
        : null,
    marks: after.marks.map((mark, i) => {
      const start = before.marks[i];
      if (mark.y !== start.y) throw Error("Materialmarken stimmen nicht überein");
      const a = mark.a - start.a,
        b = mark.b - start.b;
      return { a, b, relative: b - a };
    }),
  };
}
