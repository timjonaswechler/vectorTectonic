import Delaunator from "delaunator";
import Constrainautor from "@kninnug/constrainautor";
import { cross } from "./overlay.js";

// Zielabstand in m. Jede Quelle begrenzt die lokale Größe unabhängig
// vom größten Wert im Rest der Karte. growth in m je m Entfernung.
export function sizing(sources, max, growth) {
  if (!(max > 0 && growth > 0 && Number.isFinite(max + growth))) throw Error("Ungültiges Größenfeld");
  const segments = sources.map(({ a, b = a, h }) => {
    const [x, y] = a,
      dx = b[0] - x,
      dy = b[1] - y;
    if (!(h > 0 && Number.isFinite(h + x + y + dx + dy))) throw Error("Ungültige Quelle");
    return { x, y, dx, dy, len2: dx * dx + dy * dy, h };
  });
  return (x, y) => {
    let best = max;
    for (const s of segments) {
      const u = x - s.x,
        v = y - s.y;
      const t = s.len2 ? Math.max(0, Math.min(1, (u * s.dx + v * s.dy) / s.len2)) : 0;
      const d2 = (u - t * s.dx) ** 2 + (v - t * s.dy) ** 2;
      if (s.h < best && d2 < ((best - s.h) / growth) ** 2) best = s.h + growth * Math.sqrt(d2);
    }
    return best;
  };
}

// Abstände entlang gerader Segmente in Einheiten der örtlichen Zielgröße
// integrieren. Die Endpunkte bleiben exakt erhalten, auch an scharfen Ecken.
function sampleEdge(a, b, spacing) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    length = Math.hypot(dx, dy);
  if (!length) throw Error("Doppelte Konturecke");
  const n = 64,
    cum = [0];
  const at = (t) => [a[0] + t * dx, a[1] + t * dy];
  for (let i = 0; i < n; i++) cum.push(cum[i] + length / n / spacing(...at((i + 0.5) / n)));
  const count = Math.max(1, Math.round(cum[n]));
  const points = [a];
  for (let i = 1, j = 1; i < count; i++) {
    const d = (i * cum[n]) / count;
    while (cum[j] < d) j++;
    points.push(at((j - 1 + (d - cum[j - 1]) / (cum[j] - cum[j - 1])) / n));
  }
  return points;
}

// Geschlossene, einfache Konturen innerhalb eines Rechtecks. Jede Kontur
// wird nur einmal abgetastet. Beide angrenzenden Flächen nutzen dieselben IDs.
export function gradedMesh(box, contours, target, boundaryPoints) {
  function spacing(x, y) {
    const value = target(x, y);
    if (!(value > 0 && Number.isFinite(value))) throw Error("Ungültiger Punktabstand");
    return value;
  }
  const [left, bottom, right, top] = box;
  if (
    !(left < right && bottom < top) ||
    contours.some(
      (r) => r.length < 3 || r.some(([x, y]) => !(left < x && x < right && bottom < y && y < top)),
    )
  )
    throw Error("Ungültige Kontur im Versuchsgebiet");
  const nodes = [],
    edges = [];
  function ring(vertices) {
    const ids = [];
    for (const [i, p] of vertices.entries()) {
      for (const q of sampleEdge(p, vertices[(i + 1) % vertices.length], spacing)) {
        ids.push(nodes.length);
        nodes.push(q);
      }
    }
    for (const [i, id] of ids.entries()) edges.push([ids.at(i - 1), id]);
    return ids;
  }
  const rings = contours.map(ring);
  const boundary = ring(boundaryPoints ?? [
    [left, bottom],
    [right, bottom],
    [right, top],
    [left, top],
  ]);
  // Reproduzierbare Kandidaten um jeden gesetzten Knoten. Der Mindestabstand
  // hängt von beiden Nachbarn ab. Keine Ausrichtung an einem Grundraster.
  let seed = 2811;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const radii = nodes.map((p) => spacing(...p));
  for (let i = 0; i < nodes.length; i++) {
    const [a, b] = nodes[i],
      start = random() * 2 * Math.PI;
    candidates: for (let j = 0; j < 16; j++) {
      const theta = start + (j * Math.PI) / 8,
        r = radii[i] * (1 + 0.63 * random());
      const x = a + r * Math.cos(theta),
        y = b + r * Math.sin(theta);
      if (x <= left || x >= right || y <= bottom || y >= top) continue;
      const h = spacing(x, y);
      if (Math.min(x - left, right - x, y - bottom, top - y) < 0.55 * h) continue;
      for (let k = nodes.length - 1; k >= 0; k--) {
        const p = nodes[k];
        if ((p[0] - x) ** 2 + (p[1] - y) ** 2 < (0.48 * (h + radii[k])) ** 2) continue candidates;
      }
      nodes.push([x, y]);
      radii.push(h);
    }
  }
  const faces = triangulate(nodes, edges, boundary.length);
  return { nodes, faces, rings, boundary };
}

// Vorgaben sind zunächst Innenkanten, gefolgt von den gerichteten
// Außenkanten (falls vorgegeben). Der Rand des Rechtecks ist konvex.
export function triangulate(nodes, edges, boundaryCount = 0) {
  const del = Delaunator.from(nodes);
  new Constrainautor(del, edges);
  const faces = [],
    directed = new Set();
  for (let i = 0; i < del.triangles.length; i += 3) {
    const [a, b, c] = del.triangles.subarray(i, i + 3);
    if (!(cross(nodes[a], nodes[c], nodes[b]) > 0)) throw Error("Entartetes Dreieck");
    faces.push([a, c, b]);
    directed
      .add(a + ":" + c)
      .add(c + ":" + b)
      .add(b + ":" + a);
  }
  for (const [i, [a, b]] of edges.entries()) {
    const internal = i < edges.length - boundaryCount;
    if (!directed.has(a + ":" + b) || internal !== directed.has(b + ":" + a))
      throw Error("Falsche Nachbarschaft am Rand");
  }
  return faces;
}
