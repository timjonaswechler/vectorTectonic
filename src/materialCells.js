import { cross, intersection, triangle } from "./overlay.js";
import { size } from "./specimen.js";

// Unverformte Materialkarte in m. Die affinen Dreiecke behalten ihre
// Freiheitsgrade. Nur für die Integration und die Darstellung zerschneiden
// wir sie an den Grenzen der ortsfesten Materialadressen.
export function materialCells(mesh, h) {
  const count = size / h;
  const cells = Array.from({ length: count ** 2 }, (_, id) => {
    const left = (id % count) * h,
      low = Math.floor(id / count) * h - size / 2;
    const right = left + h,
      high = low + h;
    return {
      left,
      right,
      low,
      high,
      corners: [
        [left, low],
        [right, low],
        [right, high],
        [left, high],
      ],
      pieces: [],
    };
  });
  for (const [i, face] of mesh.faces.entries()) {
    const tri = triangle(face.map((j) => mesh.nodes[j]));
    const area = cross(...tri.corners);
    let sum = 0;
    for (let row = Math.floor((tri.low + size / 2) / h); row < (tri.high + size / 2) / h; row++) {
      for (let col = Math.floor(tri.left / h); col < tri.right / h; col++) {
        const cell = cells[row * count + col];
        const points = intersection(tri, cell);
        let twice = 0;
        for (let j = 2; j < points.length; j++) twice += cross(points[0], points[j - 1], points[j]);
        if (twice <= 0) continue;
        const fraction = twice / area;
        cell.pieces.push({ face: i, fraction, points });
        sum += fraction;
      }
    }
    if (Math.abs(sum - 1) > 1e-9) throw Error("Materialkarte deckt das Dreieck nicht vollständig");
  }
  return cells.map((c) => c.pieces);
}
