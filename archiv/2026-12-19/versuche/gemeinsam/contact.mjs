import { RADIUS, advect, distance, resolveMotion } from './sphere.mjs'
import { closest, foot, minimumGap } from './rims.mjs'

const TAU = 2 * Math.PI
const SPACE_EPS = 1e-8 // km, 0.01 mm, well below the 50 m acceptance limit
const TIME_EPS = 1e-9 // Myr, one thousandth of a year

// Project away the common rotation axis to measure signed relative longitude.
function relativePhase(fixed, moving, pole) {
  const x = fixed.clone().addScaledVector(pole, -fixed.dot(pole))
  const y = moving.clone().addScaledVector(pole, -moving.dot(pole))
  const phase = Math.atan2(pole.dot(x.clone().cross(y)), x.dot(y))
  return { x, y, phase }
}

function timeToPhase(phase, goal, rate) {
  const angle = (goal - phase) * Math.sign(rate)
  return (angle < 0 ? angle + TAU : angle) / Math.abs(rate)
}

// In A's frame the centre of B follows a small circle. Intersect it with
// a circle of angular radius "reach" around a fixed point. Solve the
// haversine relation for both relative longitudes, including a double root.
// Using sin((r+d)/2) sin((r-d)/2) avoids subtracting two cosines near one.
function crossings(fixed, moving, pole, rate, reach, window) {
  const { x, y, phase } = relativePhase(fixed, moving, pole)
  const product = x.length() * y.length()
  if (product < 1e-15 || !rate) return []
  const latA = Math.atan2(fixed.dot(pole), x.length())
  const latB = Math.atan2(moving.dot(pole), y.length())
  const min = Math.abs(latA - latB)
  const max = Math.PI - Math.abs(latA + latB)
  const eps = SPACE_EPS / RADIUS
  if (reach < min - eps || reach > max + eps) return []
  const u = (Math.sin((reach + min) / 2) * Math.sin((reach - min) / 2)) / product
  const spread = Math.abs(min - reach) <= eps ? 0 : 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, u))))
  const times = []
  for (const goal of spread === 0 ? [0] : [-spread, spread]) {
    const dt = timeToPhase(phase, goal, rate)
    if (dt <= window + TIME_EPS) times.push(Math.min(window, dt))
  }
  return times
}

function pairEvents([a, b], pole, start, end) {
  const relative = b.omega.clone().sub(a.omega)
  const rate = (b.speed - a.speed) / RADIUS
  const moving = advect(b.center, relative, start)
  const atStart = closest(a, moving)
  const gap = atStart.clearance - b.radius
  if (gap < -SPACE_EPS) throw RangeError('Krustenstücke überdecken sich bereits zu Beginn des Schritts.')
  if (Math.abs(gap) <= SPACE_EPS) return [event(a, b, start, atStart.site)]
  if (!rate || start === end) return []

  // Both circle tangencies and polygon contacts reduce to intersections of
  // circles on the unit sphere. For each arc check endpoints and the normal
  // foot on either side of its supporting great circle.
  let earliest = Infinity
  let hits = []
  const consider = (dt, site) => {
    if (!site || dt > earliest + TIME_EPS) return
    if (dt < earliest - TIME_EPS) hits = []
    earliest = Math.min(earliest, dt)
    if (!hits.some((hit) => distance(hit.site, site) < SPACE_EPS)) hits.push({ dt, site })
  }
  const times = (fixed, reach) => crossings(fixed, moving, pole, rate, reach, end - start)
  const position = (dt) => advect(moving, relative, dt)
  if (!a.edges) {
    for (const dt of times(a.center, (a.radius + b.radius) / RADIUS)) {
      consider(dt, closest(a, position(dt)).site)
    }
  } else {
    const reach = b.radius / RADIUS
    for (const edge of a.edges) {
      for (const dt of times(edge.start, reach)) consider(dt, edge.start)
      // A hemisphere is bounded by a great circle. If a minor arc has
      // both ends outside, it lies entirely outside. At first contact a
      // vertex touches, possibly along with the entire edge.
      if (Math.abs(reach - Math.PI / 2) < 1e-14) continue
      for (const angle of [Math.PI / 2 - reach, Math.PI / 2 + reach]) {
        for (const dt of times(edge.normal, angle)) consider(dt, foot(edge, position(dt)))
      }
    }
  }
  return hits.map(({ dt, site }) => event(a, b, start + dt, site))
}

function event(a, b, time, site) {
  const point = advect(site, a.omega, time)
  const center = advect(b.center, b.omega, time)
  const normal = center.clone().addScaledVector(point, -center.dot(point)).normalize()
  const motion = resolveMotion(point, normal, a.omega, b.omega)
  const kind =
    motion.across < -1e-7
      ? 'approach'
      : motion.across > 1e-7
        ? 'separating'
        : motion.relative.length() < 1e-7
          ? 'rest'
          : 'graze'
  const material = [a, b].map((body) => ({ id: body.id, start: advect(point, body.omega, -time) }))
  return { time, point, motion, kind, material }
}

// End the geometry experiment at its first event. A simultaneous group
// shares one unmodified input state. Reading one hit must not consume another.
export function firstContact(scene, start = 0, end = scene.duration) {
  if (!(Number.isFinite(end) && start >= 0 && start <= end)) throw RangeError('Ungültiges Zeitintervall')
  const candidates = scene.pairs.flatMap((pair) => pairEvents(pair, scene.frame.pole, start, end))
  if (!candidates.length) return null
  const time = Math.min(...candidates.map((hit) => hit.time))
  const contacts = candidates.filter((hit) => hit.time <= time + TIME_EPS)
  return { time, contacts }
}

// A near miss of two disks has an interior minimum when their centres
// share the same longitude around the rotation axis. No time sampling.
function closestPass(scene) {
  if (scene.pairs.length !== 1) return null
  const [a, b] = scene.pairs[0]
  const rate = (b.speed - a.speed) / RADIUS
  if (a.edges || !rate) return null
  const { x, y, phase } = relativePhase(a.center, b.center, scene.frame.pole)
  if (x.length() * y.length() < 1e-15) return null
  const time = timeToPhase(phase, 0, rate)
  if (time <= TIME_EPS || time >= scene.duration - TIME_EPS) return null
  return { time, gap: minimumGap(scene, time) }
}

export function simulate(scene, step = 1) {
  if (!(step > 0 && Number.isFinite(step))) throw RangeError('Ungültige Schrittweite')
  let result = null
  let steps = 0
  for (let start = 0; start < scene.duration && !result; start = steps * step) {
    steps++
    result = firstContact(scene, start, Math.min(steps * step, scene.duration))
  }
  const pass = result ? null : closestPass(scene)
  return { scene, result, steps, pass, until: result?.time ?? scene.duration }
}
