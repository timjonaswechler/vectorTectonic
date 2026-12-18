import { Vector3, Quaternion } from 'three'

export const RADIUS = 6371 // km
export const CAP = Math.PI / 3
export const DEG = Math.PI / 180
export const EPS = 1e-9
export const GLOBE_AREA = 4 * Math.PI * RADIUS ** 2

// Right handed. At the reference centre +x is east, +y north, +z radial.
// A change of placement rotates every vector of the experiment together.
export function setup(speed = 20, central = false, rotation = new Quaternion()) {
  const basis = (x, y, z) => new Vector3(x, y, z).applyQuaternion(rotation)
  const center = basis(0, 0, 1)
  const north = basis(0, 1, 0)
  const east = basis(1, 0, 0)
  const pole = central ? center : north
  // Angular velocities multiplied by R, expressed in mm/year (= km/Myr).
  const a = new Vector3()
  const b = pole.clone().multiplyScalar(speed)
  const edge = new Vector3()
  return { center, east, north, pole, a, b, edge }
}

export function radial(frame, angle) {
  return frame.east.clone().multiplyScalar(Math.cos(angle)).addScaledVector(frame.north, Math.sin(angle))
}

export function circlePoint(frame, angle, radius = CAP) {
  return frame.center
    .clone()
    .multiplyScalar(Math.cos(radius))
    .addScaledVector(radial(frame, angle), Math.sin(radius))
}

export function angleAt(frame, point) {
  return Math.atan2(point.dot(frame.north), point.dot(frame.east))
}

export function latLon(p) {
  const lat = Math.atan2(p.y, Math.hypot(p.x, p.z)) / DEG
  const lon = Math.hypot(p.x, p.z) < EPS ? null : Math.atan2(p.x, p.z) / DEG
  return { lat, lon }
}

export function velocity(omegaR, point) {
  return new Vector3().crossVectors(omegaR, point)
}

// The normal points from the cap into its complement, independent of vertex order.
// The positive tangent runs counterclockwise when looking straight at the cap.
export function resolveMotion(point, normal, a, b, edge) {
  const tangent = new Vector3().crossVectors(point, normal).normalize()
  const va = velocity(a, point)
  const vb = velocity(b, point)
  const ve = velocity(edge, point)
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

export function measure(frame, angle) {
  const p = circlePoint(frame, angle)
  const outward = p.clone().multiplyScalar(frame.center.dot(p)).sub(frame.center).normalize()
  return resolveMotion(p, outward, frame.a, frame.b, frame.edge)
}

// Two given shorelines solely for B1. The passive margin lies inside plate A.
export function margin(angle) {
  return (
    0.483 +
    0.056 * Math.cos(2 * angle - 0.6) -
    0.047 * Math.sin(3 * angle + 0.3) +
    0.05 * Math.cos(5 * angle + 0.7) +
    0.022 * Math.cos(8 * angle + 2.9) +
    0.013 * Math.sin(13 * angle) +
    0.006 * Math.cos(26 * angle - 0.2)
  )
}

export function coastline(angle, high) {
  return margin(angle) - (high ? 0.148 : 0.074) + 0.012 * Math.sin(6 * angle + 0.6)
}

export function passiveMotion(frame, angle) {
  const at = (t) => circlePoint(frame, t, margin(t))
  const p = at(angle)
  const tangent = at(angle + 1e-5).sub(at(angle - 1e-5))
  const outward = tangent.cross(p).normalize()
  return resolveMotion(p, outward, frame.a, frame.a, frame.a)
}

// Finite rotation of a material point. One mm/yr sustained for one Myr is one km.
export function advect(point, omegaR, myr) {
  const norm = omegaR.length()
  if (!norm) return point.clone()
  return point.clone().applyAxisAngle(omegaR.clone().divideScalar(norm), (norm * myr) / RADIUS)
}

// Marked material on B. Arc length follows its small circle around the
// rotation axis. The endpoints' great-circle distance would be shorter.
export function marker(frame, myr) {
  const start = circlePoint(frame, 232 * DEG, 72 * DEG)
  const vertices = [
    [228, 69],
    [236, 69],
    [232, 78],
  ].map(([theta, r]) => advect(circlePoint(frame, theta * DEG, r * DEG), frame.b, myr))
  return {
    start,
    vertices,
    point: advect(start, frame.b, myr),
    path: velocity(frame.b, start).length() * myr,
  }
}

export function distance(a, b) {
  return RADIUS * Math.atan2(new Vector3().crossVectors(a, b).length(), a.dot(b))
}

export function triangleArea(a, b, c) {
  const triple = a.dot(new Vector3().crossVectors(b, c))
  return 2 * RADIUS ** 2 * Math.atan2(Math.abs(triple), 1 + a.dot(b) + b.dot(c) + c.dot(a))
}

export function capArea(radius) {
  return 2 * Math.PI * RADIUS ** 2 * (1 - Math.cos(radius))
}

// Counterexample: two independently moved rigid shapes. A contains its centre,
// B covers the *outside* of its rotated circle. Test occupancy off the boundary.
export function coverage(frame, myr) {
  const a = advect(frame.center, frame.a, myr)
  const b = advect(frame.center, frame.b, myr)
  const limit = Math.cos(CAP)
  const owners = (p) => Number(a.dot(p) > limit) + Number(b.dot(p) < limit)
  // Two transects in the plane containing both centres. At zero displacement
  // use the original equator as a stable reference. The direction is eastward.
  const shift = Math.atan2(b.dot(frame.east), b.dot(a))
  function cut(side) {
    const offset = shift * side
    const site = side > 0 ? 0 : Math.PI
    const midpoint = circlePoint(frame, site, CAP + offset / 2)
    const count = Math.abs(offset) < EPS ? 1 : owners(midpoint)
    return { count, width: Math.abs(offset) * RADIUS, midpoint }
  }
  return { a, b, owners, east: cut(1), west: cut(-1), totalArea: capArea(CAP) + capArea(Math.PI - CAP) }
}
