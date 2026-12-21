export const cross = ([x, y], [a, b], [c, d]) => (a - x) * (d - y) - (b - y) * (c - x);

export function triangle(corners) {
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
}

// Schnitt in der festen Materialkarte (Abstand vom Rand, Position entlang
// des Rands). Die linken Halbebenen des konvexen Zielpolygons begrenzen die Zelle.
export function intersection(source, target) {
  if (
    source.right <= target.left ||
    source.left >= target.right ||
    source.high <= target.low ||
    source.low >= target.high
  )
    return [];
  let points = source.corners;
  for (let k = 0; k < target.corners.length && points.length >= 3; k++) {
    const a = target.corners[k],
      b = target.corners[(k + 1) % target.corners.length];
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

export function weights([a, b, c], p) {
  const area = cross(a, b, c);
  return [cross(p, b, c) / area, cross(p, c, a) / area, cross(p, a, b) / area];
}
