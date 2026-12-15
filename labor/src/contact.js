// Small-displacement scalar experiment. The driven (west) edge moves by
// D/R radians. z = D - u measures shortening at the leading edge. All
// longitudes use equatorial km, y is distance along a meridian in km.
import { lerp, point, R } from './sphere.js'

export const WIDTH = 3600, HALF = 2100, BLOCK = 540, GAP = 240, BACK = 1840
export const YIELD = 0.08 * WIDTH, HARDENING = 0.5
export const MAX_DRIVE = 1440, MAX_SHIFT = 1200
export const surface = (x, y) => point(x/R, y/R)

export function materialPoint(row, drive, fraction) {
  return surface(drive - WIDTH + fraction * (WIDTH - row.z), row.y)
}

// Solve (I - l² d²/dy²) z = p with free ends and prescribed contact rows.
// At the ends a half control volume gives twice the neighbour coefficient.
function equilibrium(k, p, fixed, stop) {
  const n = p.length, upper = new Float64Array(n), z = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    if (fixed[i]) {
      z[i] = stop
      continue
    }
    const a = i === 0 ? 0 : (i === n-1 ? 2*k : k)
    const b = i === n-1 ? 0 : (i === 0 ? 2*k : k)
    const pivot = 1 + a + b - a * (upper[i-1] ?? 0)
    upper[i] = b / pivot
    z[i] = (p[i] + a * (z[i-1] ?? 0)) / pivot
  }
  for (let i = n-2; i >= 0; i--) z[i] += upper[i] * z[i+1]
  return z
}

// Archive the peak for each position of the moving block. Even a fast drag
// must visit every intervening row under the current load. Unloaded movement
// does not write new marks on the plate.
export function moveBlock({drive,peak,shift,history=[],step=30}, next) {
  const count = Math.abs(next-shift)/step
  if (!Number.isInteger(count) || Math.abs(next)>MAX_SHIFT) throw new RangeError('Ungültige Blocklage.')
  if (!count) return {shift,peak,history}
  const past = history.slice()
  for (let i=0; i<count; i++) {
    const load = i===0 ? peak : drive
    if (load>0) past.push({shift:shift+i*Math.sign(next-shift)*step,peak:load})
  }
  return {shift:next, peak:drive, history:past}
}

export function highestDrive({peak,history=[]}) {
  return history.reduce((max,event)=>Math.max(max,event.peak),peak)
}

// Keep the irreversible shortening at each material coordinate. For a fixed
// obstacle location only the peak can increase it. At a new location some
// rows may already be detached, so enforce unilateral contact throughout.
function retainPlasticity(k, p, inside, stop) {
  if (stop <= 0) return
  for (let iter = 0; iter < 120; iter++) {
    const z = constrained(k, p, inside, stop)
    let change = 0
    for (let i = 0; i < z.length; i++) {
      const next = Math.max(p[i], (z[i] - YIELD) / (1 + HARDENING))
      change = Math.max(change, next - p[i])
      p[i] = next
    }
    if (change < 1e-9) return
  }
  throw new Error('Die plastische Verkürzung konvergiert nicht.')
}

// Only compressive reactions are admissible. Starting with the entire block
// constrained, releasing a tensile node can only increase z at its neighbours.
function constrained(k, p, inside, stop) {
  const fixed = inside.map(hit => hit && stop > 0)
  for (let pass = 0; pass <= fixed.length; pass++) {
    const z = equilibrium(k, p, fixed, stop)
    let released = false
    for (let i = 1; i < z.length-1; i++) {
      if (!fixed[i]) continue
      const pressure = z[i] - p[i] + k * (2*z[i] - z[i-1] - z[i+1])
      if (pressure < -1e-8) {
        fixed[i] = false
        released = true
      }
    }
    if (!released) return z
  }
  throw new Error('Der Kontakt konvergiert nicht.')
}

// Shared by the static contact test and the time-dependent experiment.
// The previous plastic state belongs to material rows, not to the moving block.
export function coupledMargin({drive,shift,coupling,step,half=HALF}, loads, previous) {
  const ys = Array.from({ length: 1 + 2*half/step }, (_, i) => i*step - half)
  const k = (coupling/step)**2
  const p = previous ? previous.slice() : new Float64Array(ys.length)
  const mask = centre => ys.map(y => Math.abs(y-centre)<=BLOCK)
  const inside = mask(shift)
  for (const load of loads) {
    retainPlasticity(k,p,load.shift===shift ? inside : mask(load.shift),load.peak-GAP)
  }
  const z = constrained(k,p,inside,drive-GAP)
  return {ys,p,z,inside}
}

function measure(sections) {
  // Integrate the actual spherical area with piecewise-linear shortening.
  // The cos(latitude) factor accounts for the length of each parallel.
  let area = 0
  for (const rows of sections) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i-1], b = rows[i]
      const slope = (b.z - a.z) / (b.y - a.y)
      const primitive = row => R * ((WIDTH-row.z) * Math.sin(row.y/R) - slope * R * Math.cos(row.y/R))
      area += primitive(b) - primitive(a)
    }
  }
  return area
}

export function contact({ drive, peak = drive, coupling, shift, plastic = false, step = 30, history = [] }) {
  const lo = shift - BLOCK, hi = shift + BLOCK
  if (![drive, peak, coupling, shift, step].every(Number.isFinite) ||
      drive < 0 || peak < drive || peak > MAX_DRIVE || coupling < 0 ||
      Math.abs(shift) > MAX_SHIFT || step <= 0 ||
      ![HALF, BLOCK, shift, 300].every(v => Number.isInteger(v / step)) ||
      history.some(e => !Number.isInteger(e.shift/step) || Math.abs(e.shift)>MAX_SHIFT ||
        !Number.isFinite(e.peak) || e.peak<0 || e.peak>MAX_DRIVE)) {
    throw new RangeError('Ungültiger Lastverlauf oder Messpunkte außerhalb des Gitters.')
  }
  const stop = drive - GAP
  const loads = plastic ? [...history,{shift,peak}] : []
  const row = (y, z, p) => ({
    y, z, p, front: drive - z, strain: z / WIDTH, thickness: WIDTH / (WIDTH-z)
  })
  let sections, face
  if (coupling === 0) {
    // Both sides of a current or former offset must survive as vertices.
    // Each open cell keeps its own peak and can carry a different rest length.
    sections = []
    face = []
    let previous
    for (let y=-HALF; y<HALF; y+=step) {
      const blocked = y>=lo && y<hi
      let p = 0
      for (const load of loads) {
        if (Math.abs(y+step/2-load.shift)<BLOCK) p = Math.max(p,(load.peak-GAP-YIELD)/(1+HARDENING))
      }
      const z = blocked ? Math.max(stop,p) : p
      if (!sections.length || previous!==blocked || sections.at(-1).at(-1).p!==p) {
        const start = row(y,z,p)
        sections.push([start])
        if (blocked) face.push(start)
      }
      const end = row(y+step,z,p)
      sections.at(-1).push(end)
      if (blocked) face.push(end)
      previous=blocked
    }
  } else {
    const {ys,p,z,inside} = coupledMargin({drive,shift,coupling,step},loads)
    sections = [ys.map((y,i) => row(y, z[i], p[i]))]
    face = sections[0].filter((r,i) => inside[i])
  }
  const rows = sections.flat()
  const at = y => rows.findLast(r => r.y === y)
  // Only the inside trace can press on the west face of the block. At a
  // sharp fault the neighbouring strip can pass the same corner freely.
  const patches = []
  let count = 0, patch = null
  for (const r of face) {
    if (Math.abs(r.front - GAP) >= 1e-6) {
      patch = null
      continue
    }
    if (!patch) patches.push(patch = [])
    patch.push(r)
    count++
  }
  return {
    sections, rows, lo, hi, middle: at(shift), neighbour: at(hi+300),
    patches, touching: count > 0, partial: count > 0 && count < face.length,
    area: measure(sections), original: 2 * WIDTH * R * Math.sin(HALF/R)
  }
}

// Interpolate inside a single material region. Never interpolate across a fault.
export function rowAt(rows, y) {
  const i = rows.findIndex(r => r.y >= y)
  if (i <= 0) return i < 0 ? rows.at(-1) : rows[0]
  const a = rows[i-1], b = rows[i], f = (y-a.y)/(b.y-a.y)
  return { y, z: lerp(a.z,b.z,f), front: lerp(a.front,b.front,f) }
}
