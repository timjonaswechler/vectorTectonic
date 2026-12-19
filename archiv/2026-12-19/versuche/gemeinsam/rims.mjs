import { RADIUS, advect, distance } from './sphere.mjs'

export function geographic(f, x, y = 0) {
  const equator = f.origin.clone().applyAxisAngle(f.pole, x / RADIUS)
  return equator.multiplyScalar(Math.cos(y / RADIUS)).addScaledVector(f.pole, Math.sin(y / RADIUS))
}

export function local(f, point) {
  const x = f.east.dot(point)
  const z = f.origin.dot(point)
  return { x: RADIUS * Math.atan2(x, z), y: RADIUS * Math.atan2(f.pole.dot(point), Math.hypot(x, z)) }
}

export function disk(f, id, x, y, radius, speed) {
  const center = geographic(f, x, y)
  const east = f.pole.clone().cross(center).normalize()
  const north = center.clone().cross(east)
  return { id, center, east, north, radius, speed, omega: f.pole.clone().multiplyScalar(speed) }
}

export function rimPoint(body, theta, radius = body.radius) {
  const r = radius / RADIUS
  return body.center
    .clone()
    .multiplyScalar(Math.cos(r))
    .addScaledVector(body.east, Math.cos(theta) * Math.sin(r))
    .addScaledVector(body.north, Math.sin(theta) * Math.sin(r))
}

export function polygon(body, vertices) {
  const edges = vertices.map((start, i) => {
    const end = vertices[(i + 1) % vertices.length]
    // Cross the short chord instead of two almost parallel unit vectors.
    const normal = start.clone().cross(end.clone().sub(start)).normalize()
    if (normal.lengthSq() < 0.5) throw Error('Entartete Kante')
    return { start, end, normal, forward: normal.clone().cross(start), backward: end.clone().cross(normal) }
  })
  return { ...body, vertices, edges }
}

// Foot of the perpendicular on the finite great-circle arc, if on the arc.
export function foot(edge, point) {
  if (edge.forward.dot(point) < -1e-13 || edge.backward.dot(point) < -1e-13) return null
  return point.clone().addScaledVector(edge.normal, -edge.normal.dot(point)).normalize()
}

// Signed distance to the rim in the reference frame of the body.
// The winding angle distinguishes a centre inside a small polygon from one outside.
export function closest(body, point) {
  if (!body.edges) {
    const axis = body.center.clone().cross(point)
    if (axis.lengthSq() < 1e-28) axis.copy(body.north)
    const site = body.center.clone().applyAxisAngle(axis.normalize(), body.radius / RADIUS)
    return { site, clearance: distance(body.center, point) - body.radius }
  }
  let site
  let d = Infinity
  let winding = 0
  for (const edge of body.edges) {
    const { start, end } = edge
    const a = start.clone().sub(point)
    const b = end.clone().sub(point)
    winding += Math.atan2(point.dot(a.clone().cross(b)), a.dot(b) - a.dot(point) * b.dot(point))
    for (const candidate of [start, foot(edge, point)]) {
      if (!candidate) continue
      const length = distance(candidate, point)
      if (length < d) {
        d = length
        site = candidate
      }
    }
  }
  const inside = point.dot(body.center) > 0 && Math.abs(winding) > Math.PI
  return { site, clearance: inside ? -d : d }
}

export function pairs(bodies) {
  const ordered = [...bodies].sort((a, b) => a.id.localeCompare(b.id))
  return ordered.flatMap((a, i) =>
    ordered.slice(i + 1).map((b) => {
      if (a.edges && b.edges) throw Error('Diese Probe braucht mindestens einen Kreis pro Paar.')
      // Freeze the polygon, if present, in the relative frame.
      return b.edges ? [b, a] : [a, b]
    }),
  )
}

// A signed separation for diagnostics. A negative value means that the
// unimpeded extrapolation overlaps. It is not a measure of deformation.
export function gapAt([a, b], time) {
  const center = advect(b.center, b.omega.clone().sub(a.omega), time)
  return closest(a, center).clearance - b.radius
}

export function minimumGap(scene, time) {
  return Math.min(...scene.pairs.map((pair) => gapAt(pair, time)))
}
