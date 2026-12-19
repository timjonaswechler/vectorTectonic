import { Vector3, Quaternion } from 'three'
import { RADIUS, advect } from '../../gemeinsam/sphere.mjs'
import { orientations } from '../../gemeinsam/orientation.mjs'
import { geographic, local, disk, polygon, pairs } from '../../gemeinsam/rims.mjs'
import { firstContact } from '../../gemeinsam/contact.mjs'

const { frame, placements } = orientations(Vector3, Quaternion)
export const WIDTH = 8000 // m along the contact
export const DEPTH = 3000 // m from the face to each driven edge
export const THICKNESS = 100 // m
export const MODULUS = 1000 // MPa, arbitrary comparison value
export const GAP = 10000 // m at the start of the approach
export const options = {
  shape: 'left',
  nx: 64,
  location: 'equator',
  stiffA: 1,
  stiffB: 1,
  material: 'homogeneous',
}
export const tips = { left: -1500, center: 0, right: 1500, flat: 0 }

// Visual offset from a flat, undeformed sample. Never passed to the solver.
export function displayZ(body, id, z, factor) {
  const base = (body.side * DEPTH * (id % (body.nz + 1))) / body.nz
  return base + (z - base) * factor
}

// Shape of the unloaded test coupon only. No spatial rule for how the
// resulting compression spreads is supplied to the mechanical solver.
export function profile(x, shape) {
  if (shape === 'flat') return 0
  const f = Math.min(1, Math.abs(x - tips[shape]) / 2000)
  return -4.5 * (1 - Math.cos(Math.PI * f))
}

// Material chart in metres. Map right to the south of the experiment
// and up to its east. Eastward rotation translates the chart vertically.
export function onGlobe(f, x, z) {
  return geographic(f, z / 1000, -x / 1000)
}

export function approach({ shape, nx, location }, gap = GAP) {
  const f = frame(placements[location])
  const xs = Array.from({ length: nx + 1 }, (_, i) => WIDTH * (i / nx - 0.5))
  const front = xs.map((x) => onGlobe(f, x, profile(x, shape) - gap / 2))
  const outline = [
    ...front,
    onGlobe(f, WIDTH / 2, -DEPTH - gap / 2),
    onGlobe(f, -WIDTH / 2, -DEPTH - gap / 2),
  ]
  const a = polygon(disk(f, 'A', -(gap + DEPTH) / 2000, 0, WIDTH / 1000, 20), outline)
  // A hemisphere gives an exactly straight meridian at its near edge.
  // Only a finite strip of B behind this edge is used in the elastic test.
  const hemisphere = (Math.PI * RADIUS) / 2
  const b = disk(f, 'B', hemisphere + gap / 2000, 0, hemisphere, -20)
  const scene = { frame: f, bodies: [a, b], pairs: pairs([a, b]), duration: 1 }
  const hit = firstContact(scene)
  if (!hit) throw Error('Die Ränder erreichen sich in diesem Zeitraum nicht.')
  const faceA = front.map((p) => local(f, advect(p, a.omega, hit.time)).x * 1000)
  const zB = (local(f, advect(b.center, b.omega, hit.time)).x - hemisphere) * 1000
  const faceB = xs.map(() => zB)
  const locations = hit.contacts.map((h) => -1000 * local(f, h.point).y)
  // Remove roundoff left by subtracting an arc a quarter globe long.
  const top = Math.max(...faceA)
  if (Math.abs(top - zB) > 1e-6) throw Error('Kontaktort und Ränder stimmen nicht überein.')
  for (let i = 0; i < faceA.length; i++) {
    faceA[i] = top - faceA[i] < 1e-8 ? 0 : faceA[i] - top
    faceB[i] = 0
  }
  return { f, xs, faceA, faceB, hit, locations, speed: a.speed - b.speed }
}

// Advance the driven edges only for the fraction of a step after contact.
// Rates in mm/yr are numerically equal to km/Myr.
export function stepAt(model, endMyr) {
  const remaining = endMyr - model.hit.time
  const travel = remaining * model.speed * 1000
  return { travel: Math.abs(travel) < 1e-8 ? 0 : travel, loadedMyr: Math.max(0, remaining) }
}
