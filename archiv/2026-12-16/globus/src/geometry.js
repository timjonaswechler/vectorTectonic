import { Quaternion, Vector3 } from 'three'
import { DEG, RADIUS } from './scenario.js'

// The pole is intentionally oblique to geographic north. A point rotates
// along a small circle of constant u = sin(Euler latitude).
export const basis = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 19 * DEG)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 12 * DEG))
const inverseBasis = basis.clone().invert()
export const pole = new Vector3(0, 1, 0).applyQuaternion(basis)

export function point([lon, u]) {
  const r = Math.sqrt(Math.max(0, 1 - u * u))
  return new Vector3(r * Math.sin(lon), u, r * Math.cos(lon)).applyQuaternion(basis)
}

export function coordinates(p) {
  const v = p.clone().applyQuaternion(inverseBasis)
  return [Math.atan2(v.x, v.z), v.y]
}


// Absolute area in the equal-area chart. All curves are piecewise linear
// in (longitude, u), including the exact small-circle connectors.
export function area(ring) {
  let total = 0, prev = ring.at(-1)
  for (const p of ring) {
    total += (prev[0] + p[0]) * (p[1] - prev[1]) / 2
    prev = p
  }
  return Math.abs(total) * RADIUS ** 2
}

export function contains(ring, lon, u) {
  let inside = false, prev = ring.at(-1)
  for (const p of ring) {
    if ((p[1] > u) !== (prev[1] > u) &&
        lon < p[0] + (prev[0] - p[0]) * (u - p[1]) / (prev[1] - p[1])) inside = !inside
    prev = p
  }
  return inside
}

// Intersect a monotone boundary with a small circle. At an interior
// vertex the northern segment owns the row, including at a transform.
export function cut(path,u) {
  let i = 1
  while (i < path.length - 1 && path[i][1] <= u) i++
  const [lon,start] = path[i-1], end = path[i]
  const slope = (end[0] - lon) / (end[1] - start)
  return { lon: lon + (u - start) * slope, slope }
}


// A constant angular velocity about this pole projects to different
// speeds along an oblique boundary. The normal points from west to east.
export function relativeMotion(p, tangent, angularRate) {
  const velocity = pole.clone().cross(p).multiplyScalar(angularRate * RADIUS)
  const normal = tangent.clone().cross(p).normalize()
  return { velocity, normal: velocity.dot(normal), along: velocity.dot(tangent) }
}

export function across({lon,slope}, u, shift, angularRate) {
  const p = point([lon + shift, u])
  const east = pole.clone().cross(p)
  const tangent = pole.clone().addScaledVector(p, -u).divideScalar(1 - u * u)
    .addScaledVector(east, slope).normalize()
  return { p, tangent, ...relativeMotion(p, tangent, angularRate) }
}
