import { Quaternion, Vector3 } from 'three'
import {
  CAP,
  DEG,
  RADIUS,
  GLOBE_AREA,
  setup,
  measure,
  advect,
  distance,
  triangleArea,
  coverage,
  circlePoint,
} from './motion.js'

// Independent analytic solutions for the two prescribed axes and the 60° cap.
// Never used to position a plate, draw an arrow or decide the observed behaviour.
export function expected(speed, central, angle) {
  return central
    ? { across: 0, along: (Math.sqrt(3) / 2) * speed }
    : { across: speed * Math.cos(angle), along: (-speed / 2) * Math.sin(angle) }
}

export const stations = [
  ['Ost', 0],
  ['Nordost', 45],
  ['Nord', 90],
  ['West', 180],
  ['Süd', 270],
]

export const placements = [
  ['Äquator', new Quaternion()],
  ['180° Länge', new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)],
  ['Nordpol', new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)],
]

// Probe one metre on either side of each outline. Compute expected ownership
// independently with the spherical law of cosines. The angle to the other
// centre has opposite signs in the two plate frames.
export function checkRims(frame, shiftKm) {
  const offset = 0.001 / RADIUS
  for (const myr of [0, 1]) {
    const { owners } = coverage(frame, myr)
    const shift = (shiftKm * myr) / RADIUS
    for (let i = 0; i < 360; i++) {
      const angle = (i + 0.5) * DEG
      for (const side of [-1, 1]) {
        const radius = CAP + side * offset
        const local = circlePoint(frame, angle, radius)
        const common = Math.cos(radius) * Math.cos(shift)
        const delta = Math.sin(radius) * Math.sin(shift) * Math.cos(angle)
        const expectedA = Number(side < 0) + Number(common + delta < Math.cos(CAP))
        const expectedB = Number(side > 0) + Number(common - delta > Math.cos(CAP))
        if (
          owners(advect(local, frame.a, myr)) !== expectedA ||
          owners(advect(local, frame.b, myr)) !== expectedB
        )
          return false
      }
    }
  }
  return true
}

export function checkSetup(speed, central) {
  const frame = setup(speed, central)
  const reference = stations.map(([name, degrees]) => {
    const angle = degrees * DEG
    const actual = measure(frame, angle)
    const target = expected(speed, central, angle)
    const error = Math.max(Math.abs(actual.across - target.across), Math.abs(actual.along - target.along))
    return { name, actual, target, ok: error <= 0.01 }
  })

  const rotations = placements.map(([name, rotation]) => {
    const placed = setup(speed, central, rotation)
    let error = 0
    for (let i = 0; i < 360; i++) {
      const actual = measure(placed, i * DEG)
      const target = expected(speed, central, i * DEG)
      error = Math.max(error, Math.abs(actual.across - target.across), Math.abs(actual.along - target.along))
    }
    return { name, error, ok: error <= 0.01 }
  })

  // An octant crosses the map seam, then encloses the pole. Compare the
  // actual area and arcs to the exact eighth surface and quarter circles.
  const triangle = [frame.center, frame.east, frame.north]
  const seam = triangle.map((p) => advect(p, frame.north, 135 * DEG * RADIUS))
  const tilt = new Quaternion().setFromUnitVectors(
    seam[0].clone().add(seam[1]).add(seam[2]).normalize(),
    frame.north,
  )
  const polar = seam.map((p) => p.clone().applyQuaternion(tilt))
  const shapeOK = [triangle, seam, polar].every(
    (points) =>
      Math.abs(triangleArea(...points) - GLOBE_AREA / 8) < 1e-5 &&
      points.every((p, i) => Math.abs(distance(p, points[(i + 1) % 3]) - (Math.PI * RADIUS) / 2) < 1e-6),
  )

  const result = coverage(frame, 1)
  const signedWidth = central ? 0 : speed
  const coverageOK =
    Math.abs(result.totalArea - GLOBE_AREA) < 1e-5 &&
    [result.east, result.west].every(
      ({ count, width }, i) =>
        count === 1 - Math.sign(i ? -signedWidth : signedWidth) &&
        Math.abs(width - Math.abs(signedWidth)) < 1e-6,
    )
  const rimsOK = checkRims(frame, signedWidth)
  return {
    reference,
    rotations,
    shapeOK,
    coverageOK,
    rimsOK,
    ok: reference.every((p) => p.ok) && rotations.every((p) => p.ok) && shapeOK && coverageOK && rimsOK,
  }
}
