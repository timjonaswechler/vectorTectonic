import { Vector3 } from 'three'
import { DEG, east, north, point, samples } from './sphere.js'

export const LIMIT = 20 * DEG

// R * angular velocity. Direction in degrees from east towards north at (0,0).
export function spin(direction, speed) {
  const a = direction * DEG
  return new Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(speed)
}

export function components(p, tangent, axisA, axisB) {
  const normal = tangent.clone().cross(p).normalize() // positive from A to B
  const vA = axisA.clone().cross(p), vB = axisB.clone().cross(p)
  const relative = vB.clone().sub(vA)
  return { normal, relative, vA, vB, opening: relative.dot(normal), slip: relative.dot(tangent) }
}

export function motion({ bearingA, speedA, bearingB, speedB, bend, probe }) {
  const axisA = spin(bearingA, speedA), axisB = spin(bearingB, speedB)
  // q in [-1, 1] runs from south to north. Differentiate the curve on
  // the sphere, including the changing circumference of the parallels.
  const lonAt = q => bend * DEG * (1 - q * q)
  function station(q) {
    const lat = q * LIMIT, lon = lonAt(q)
    const p = point(lon, lat)
    const slope = -2 * bend * DEG * q / LIMIT
    const tangent = north(lon, lat).addScaledVector(east(lon), Math.cos(lat) * slope).normalize()
    return { p, q, lat, lon, tangent, ...components(p, tangent, axisA, axisB) }
  }
  return { axisA, axisB, station, lonAt, edge: samples(120, f => station(2*f-1)), here: station(probe/20) }
}
