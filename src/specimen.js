import { refine } from "./refinement.js";
// x in m ab Druckrand, y in m entlang des Randes. Die wechselnde Diagonale
// vermeidet eine Vorzugsrichtung beim Spiegeln um die Mittellinie.
export const step = 1000,
  size = 8 * step;
export function initialMesh() {
  const nodes = [],
    faces = [];
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 8; i++) {
      const d = nodes.length;
      nodes.push([i * step, (j - 4) * step]);
      if (i && j) {
        const a = d - 10,
          b = d - 9,
          c = d - 1;
        if ((i + j) % 2) faces.push([a, b, c], [b, d, c]);
        else faces.push([a, b, d], [a, d, c]);
      }
    }
  return { nodes, faces };
}
export function subdivideAll(mesh) {
  return refine(mesh, new Set(mesh.faces.keys()));
}

// Die Marken sind über ihre Referenzorte definiert. Alle ursprünglichen
// Knoten bleiben bei dieser einen Unterteilung erhalten.
export function stations(base) {
  return [2000, 0, -2000].flatMap((y) =>
    [0, 2000, 5000].map((x) => {
      const at = (v) => base.nodes.findIndex(([a, b]) => a === v && b === y);
      return { x, y, start: at(x), end: at(x + step) };
    }),
  );
}
