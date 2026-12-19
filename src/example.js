import { unit } from "./sphere.js";
import { surface } from "./surface.js";

export function octant() {
  return surface({
    nodes: { X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] },
    faces: { A: ["X", "Y", "Z"], B: ["Y", "X", "Z"] },
    material: [
      {
        id: "K",
        origin: "k1",
        points: [
          [3, 1, 1],
          [1, 3, 1],
          [1, 1, 3],
        ],
      },
    ],
    marks: [{ id: "p1", material: "K", origin: "k1", plate: "A", point: unit(1, 1, 1) }],
  });
}
