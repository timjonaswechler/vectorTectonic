import { Vector3, Quaternion } from 'three'
import { orientations } from '../../gemeinsam/orientation.mjs'
import { rimPoint, polygon } from '../../gemeinsam/rims.mjs'

export * from '../../gemeinsam/rims.mjs'
export const { placements, frame } = orientations(Vector3, Quaternion)
const TAU = 2 * Math.PI

// A single smooth reference contour. Sampling changes which points are
// connected by minor great-circle arcs, never the underlying contour.
export function promontory(body, samples, shift = 0.5) {
  const vertices = Array.from({ length: samples }, (_, i) => {
    const theta = (TAU * (i + shift)) / samples
    const lobe = Math.exp(-12 * (1 - Math.cos(theta)))
    const inset = 0.24 + 0.07 * Math.sin(3 * theta) + 0.05 * Math.cos(5 * theta) + 0.035 * Math.sin(9 * theta)
    return rimPoint(body, theta, body.radius * (1 - inset * (1 - lobe)))
  })
  return polygon(body, vertices)
}
