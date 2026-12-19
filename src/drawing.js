import { greatArc } from "./sphere.js";

// Nur an der Grenze zur Darstellung von kartesischen Punkten zu Grad wechseln.
export function lonLat(p) {
  const scale = 180 / Math.PI;
  return [Math.atan2(p.y, p.x) * scale, Math.atan2(p.z, Math.hypot(p.x, p.y)) * scale];
}

export function sample(ring, count) {
  const points = [];
  for (const [i, a] of ring.entries()) {
    const arc = greatArc(a, ring[(i + 1) % ring.length]);
    for (let j = 0; j < count; j++) points.push(lonLat(arc.point(j / count)));
  }
  // D3 erwartet für die kleine Fläche einen Umlauf im Uhrzeigersinn.
  points.reverse();
  points.push(points[0]);
  return { type: "Polygon", coordinates: [points] };
}
