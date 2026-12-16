import { Quaternion, Vector3 } from 'three'

export const R = 6371 // km
export const DEG = Math.PI / 180

// Unit sphere, north = +Y. The origin of the map faces the viewer (+Z).
export function point(lon, lat) {
  const c = Math.cos(lat)
  return new Vector3(c * Math.sin(lon), Math.sin(lat), c * Math.cos(lon))
}

export const east = lon => new Vector3(Math.cos(lon), 0, -Math.sin(lon))
export const north = (lon, lat) => point(lon, lat + Math.PI / 2)
export const rotate = (p, pole, angle) => p.clone().applyQuaternion(
  new Quaternion().setFromAxisAngle(pole, angle)
)

export function distance(a, b) {
  return R * Math.atan2(a.clone().cross(b).length(), a.dot(b))
}

// Signed solid angle of a fan of minor great-circle triangles, for small plates.
export function area(polygon) {
  const a = polygon[0]
  let sum = 0
  for (let i = 2; i < polygon.length; i++) {
    const b = polygon[i - 1], c = polygon[i]
    sum += 2 * Math.atan2(a.dot(b.clone().cross(c)), 1 + a.dot(b) + b.dot(c) + c.dot(a))
  }
  return sum * R * R
}

export const samples = (count, f) => Array.from({ length: count + 1 }, (_, i) => f(i / count))
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
