// Points are unit vectors. Angular velocity is scaled by the globe radius.
// The caller supplies three.js vectors, so each offline experiment can build independently.
export const RADIUS = 6371 // km

export const DEG = Math.PI / 180
export const EPS = 1e-9

export function latLon(p) {
  const lat = Math.atan2(p.y, Math.hypot(p.x, p.z)) / DEG
  const lon = Math.hypot(p.x, p.z) < EPS ? null : Math.atan2(p.x, p.z) / DEG
  return { lat, lon }
}

export function velocity(omegaR, point) {
  return omegaR.clone().cross(point)
}

// The supplied unit tangent-plane normal points from A towards B.
// A speed for the boundary itself is optional at a first contact.
export function resolveMotion(point, normal, a, b, edge) {
  const tangent = point.clone().cross(normal).normalize()
  const va = velocity(a, point)
  const vb = velocity(b, point)
  const ve = edge ? velocity(edge, point) : null
  const relative = vb.clone().sub(va)
  return {
    point,
    normal,
    tangent,
    va,
    vb,
    ve,
    relative,
    across: relative.dot(normal),
    along: relative.dot(tangent),
  }
}

// Finite rotation of a material point. One mm/yr sustained for one Myr is one km.
export function advect(point, omegaR, myr) {
  const norm = omegaR.length()
  if (!norm) return point.clone()
  return point.clone().applyAxisAngle(omegaR.clone().divideScalar(norm), (norm * myr) / RADIUS)
}

export function distance(a, b) {
  return RADIUS * Math.atan2(a.clone().cross(b).length(), a.dot(b))
}

// Use short chords for the triple product. This avoids cancellation when
// the triangle covers metres rather than continents. Area in km².
export function triangleArea(a, b, c) {
  const triple = a.dot(b.clone().sub(a).cross(c.clone().sub(a)))
  return 2 * RADIUS ** 2 * Math.atan2(Math.abs(triple), 1 + a.dot(b) + b.dot(c) + c.dot(a))
}
