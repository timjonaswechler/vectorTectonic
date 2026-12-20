import { loadThreshold } from "./bilateral.js";
import { gradedMesh, sizing } from "./gradedMesh.js";
import { elasticMargin, opposite, solveSliding } from "./sliding.js";

// Zwei frei gezeichnete Umrisse in m ab dem Kontaktrand. Die erste
// Koordinate ist die Tiefe ins Material, die zweite der Ort entlang der Fuge.
const coasts = {
  A: [
    [740, 4240],
    [1330, 3890],
    [2110, 4380],
    [2980, 4160],
    [3210, 3740],
    [4220, 3870],
    [4600, 3210],
    [5510, 3130],
    [6120, 2400],
    [5720, 1760],
    [6340, 1540],
    [6680, 710],
    [6380, 0],
    [6730, -530],
    [6180, -1260],
    [5490, -1380],
    [5570, -2180],
    [4940, -2520],
    [4590, -3390],
    [3650, -3110],
    [3090, -3700],
    [2170, -3280],
    [1540, -3870],
    [900, -3510],
  ],
  B: [
    [790, 3520],
    [1260, 3750],
    [1590, 3250],
    [2320, 3420],
    [2680, 3940],
    [3660, 3540],
    [4180, 3040],
    [4930, 3310],
    [5660, 2910],
    [5350, 2270],
    [6390, 1660],
    [5970, 1120],
    [6680, 600],
    [6460, 0],
    [6630, -940],
    [6070, -1760],
    [5550, -1620],
    [5180, -2420],
    [4390, -2590],
    [3970, -3410],
    [2920, -3750],
    [2280, -3430],
    [1680, -4170],
    [950, -3880],
  ],
};

// Sanft wechselnde Rücksprünge in m. Nur Anfangsgeometrie, beide
// Ränder bleiben eindeutig über ihrer jeweiligen y-Koordinate abfragbar.
function profile(side, y) {
  const t = y / 1000;
  return side === "A"
    ? 0.25 * (t - 0.8) ** 2 + 0.65 * (1 - Math.cos(2.4 * (t - 0.8))) + 0.18 * (1 - Math.cos(5.3 * t))
    : 0.19 * (t + 0.6) ** 2 + 0.58 * (1 - Math.cos(2.1 * (t + 0.6))) + 0.22 * (1 - Math.cos(4.5 * t));
}

function inside(ring, x, y) {
  let hit = false;
  for (const [i, [a, b]] of ring.entries()) {
    const [c, d] = ring.at(i - 1);
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}

function specimen(side) {
  const sign = side === "A" ? -1 : 1;
  const front = Array.from({ length: 33 }, (_, i) => {
    const y = 250 * i - 4000;
    return [profile(side, y), y];
  });
  // Kleine Unregelmäßigkeiten am freien Rand gehören schon zur
  // Ausgangsgeometrie und werden in die Triangulierung übernommen.
  const back = [front.at(-1), ...coasts[side], front[0]];
  const polygon = front.slice();
  for (let i = 1; i < back.length; i++) {
    const [x, y] = back[i - 1],
      [u, v] = back[i];
    for (let j = 1; j <= 4; j++) {
      const t = j / 4,
        bend = j === 4 ? 0 : 0.105 * Math.sin(16 * i + 4 * j + sign);
      if (i !== back.length - 1 || j !== 4)
        polygon.push([x + (u - x) * t - (v - y) * bend, y + (v - y) * t + (u - x) * bend]);
    }
  }
  const grid = gradedMesh(
    [-1000, -5500, 8000, 5500],
    [polygon],
    sizing([{ a: [0, -4000], b: [0, 4000], h: 250 }], 900, 0.35),
  );
  // Alle Polygonkanten sind Zwangskanten. Ein Dreieck kann den Rand
  // daher nicht schneiden. Sein Schwerpunkt entscheidet über die Zugehörigkeit.
  const nodes = [],
    ids = new Map();
  function index(i) {
    if (!ids.has(i)) {
      const [d, y] = grid.nodes[i];
      ids.set(i, nodes.push([sign * d, y]) - 1);
    }
    return ids.get(i);
  }
  const ring = grid.rings[0].map(index);
  const faces = [];
  for (const face of grid.faces) {
    const mean = (k) => face.reduce((s, i) => s + grid.nodes[i][k], 0) / 3;
    if (!inside(polygon, mean(0), mean(1))) continue;
    const corners = face.map(index);
    faces.push(sign < 0 ? corners.reverse() : corners);
  }
  // Antrieb auf der fernen Seite. Ein seitlich gehaltener Punkt
  // beseitigt die starre Verschiebung relativ zum Antrieb.
  const fixed = new Map();
  for (const i of ring)
    if (Math.abs(nodes[i][0]) > 5900) {
      fixed.set(2 * i, 0);
      if (nodes[i][1] === 0) fixed.set(2 * i + 1, 0);
    }
  const rim = ring.slice(0, front.length);
  return { nodes, faces, ring, rim, fixed };
}

export const steps = 200;
export function drive(step, direction = 1, peak = 3) {
  if (
    !Number.isInteger(step) ||
    step < 0 ||
    step > steps ||
    ![-1, 0, 1].includes(direction) ||
    ![0, 2, 3, 4].includes(peak)
  )
    throw Error("Ungültiger Versuch");
  const t = step / steps;
  // Dimensionslose Versuchszeit. Vorgegeben sind nur die Außenbewegungen
  // in m. Annäherung positiv, Versatz von B nach oben positiv.
  return {
    approach: -2 + (peak + 2) * Math.sin(Math.PI * t) ** 2,
    slide: direction * 4000 * (t - 0.5),
  };
}

export function bench() {
  const A = specimen("A"),
    B = specimen("B");
  const left = elasticMargin(A, "A"),
    right = elasticMargin(B, "B");
  function frame(step, direction = 1, peak = 3) {
    const result = solveSliding(left, right, drive(step, direction, peak));
    const mark = (body) => body.edge.find((p) => p.address === 1000);
    const a = mark(result.A),
      b = mark(result.B);
    const match = opposite(result.B.edge, a.y);
    return {
      ...result,
      // Die Marken bleiben bei ihrem Material. Die Spaltweite folgt
      // dem tatsächlichen Gegenüber von A1, auch wenn B1 vorbeizieht.
      marks: { A: a, B: b, gap: Math.max(0, match.x - a.x), partner: match.address },
      normal: Math.sign(steps / 2 - step),
      direction,
      contacts: result.rows
        .filter((r) => r.force > loadThreshold)
        .map((r) => ({ x: opposite(result.A.edge, r.y).x, y: r.y, force: r.force })),
    };
  }
  return { A, B, frame };
}
