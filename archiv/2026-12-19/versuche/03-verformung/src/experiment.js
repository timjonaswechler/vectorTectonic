import { distance, triangleArea } from '../../gemeinsam/sphere.mjs'
import { options, approach, stepAt, onGlobe, tips, WIDTH, DEPTH, THICKNESS } from './setup.js'
import { buildBody } from './membrane.js'
import { solveInterface } from './interface.js'

const area = (points, ids) => triangleArea(points[ids[0]], points[ids[1]], points[ids[2]]) * 1e6

export function prepare(input = {}) {
  const config = { ...options, ...input }
  // The probe locations and their 500 m intervals must coincide with nodes.
  if (!Number.isInteger(config.nx) || config.nx < 16 || config.nx % 16)
    throw RangeError('Für die Messstrecken muss die Randteilung ein Vielfaches von 16 sein.')
  const geometry = approach(config)
  const { xs, faceA, faceB, f } = geometry
  const bodies = [buildBody(xs, faceA, -1, config.material), buildBody(xs, faceB, 1)]
  for (const body of bodies) {
    body.reference = body.nodes.map((p) => onGlobe(f, p.x, p.z))
    for (const t of body.triangles) t.area0 = area(body.reference, t.ids)
  }
  const tip = tips[config.shape]
  const probes = [
    { label: config.shape === 'flat' ? 'Randmitte' : 'Spitze', x: tip, depth: 0 },
    { label: 'Flanke links', x: tip - 1500, depth: 0 },
    { label: 'Flanke rechts', x: tip + 1500, depth: 0 },
    { label: 'Hinterland', x: tip, depth: 2000 },
    { label: 'Ferner Rand', x: tip <= 0 ? 2500 : -2500, depth: 0 },
  ]
  return { geometry, bodies, probes, config }
}

// Each cell is the same material triangle before and after the step. Its
// area is measured on the sphere and thickness closes its own volume balance.
function measureSide(state, side) {
  const { body, u, loads } = side
  const { travel, glide, model } = state
  const flat = body.nodes.map(({ x, z }, i) => ({
    x: x - (body.side * glide) / 2 + u[2 * i],
    z: z - (body.side * travel) / 2 + u[2 * i + 1],
  }))
  const points = flat.map((p) => onGlobe(model.geometry.f, p.x, p.z))
  let v0 = 0,
    v1 = 0
  const winding = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x)
  const cells = body.triangles.map((t) => {
    const current = area(points, t.ids)
    const [i, j, k] = t.ids
    const a = flat[i],
      b = flat[j],
      c = flat[k]
    const orig = body.nodes
    if (!(current > 0 && winding(a, b, c) * winding(orig[i], orig[j], orig[k]) > 0)) {
      throw Error('Ein Materialdreieck ist umgeklappt.')
    }
    const thickness = (THICKNESS * t.area0) / current
    v0 += THICKNESS * t.area0
    v1 += thickness * current
    const contraction = -(t.dz[0] * u[2 * i + 1] + t.dz[1] * u[2 * j + 1] + t.dz[2] * u[2 * k + 1])
    return { area: current, thickness, contraction }
  })
  let force = 0,
    work = 0
  const pressure = side.face.map((p, i) => {
    const f = loads[2 * i + 1]
    force += f
    work += (f * u[body.front(2 * i + 1)]) / 2
    const width = (WIDTH / body.nx) * (i === 0 || i === body.nx ? 0.5 : 1)
    return (body.side * f) / width / THICKNESS
  })
  Object.assign(side, { flat, points, cells, pressure, v0, v1, force, work })
}

// The section and the point reading address exactly the same material.
export function adjacent(side, i, j, mirror = false) {
  const { body, cells } = side
  const first = body.index(i, j)
  // Always choose the adjacent triangle towards the middle. Reflect that
  // choice with the sample so mirrored probes enclose the same material.
  const column = i > body.nx / 2 || (mirror && i === body.nx / 2) ? i - 1 : i
  const startCell = 2 * (column * body.nz + j)
  const cellIndex = [startCell, startCell + 1].find((index) => {
    const ids = body.triangles[index].ids
    return ids.includes(first) && ids.includes(first + 1)
  })
  return { triangle: body.triangles[cellIndex], cell: cells[cellIndex] }
}

// Keep the same material endpoints at every resolution.
export function gauge(side, x, depth = 0, mirror = false) {
  const { body, points } = side
  const i = Math.round((x / WIDTH + 0.5) * body.nx)
  const j = Math.round((depth / DEPTH) * body.nz)
  const first = body.index(i, j),
    second = body.index(i, j + body.nz / 6)
  const d0 = distance(body.reference[first], body.reference[second]) * 1000
  const d = distance(points[first], points[second]) * 1000
  const { triangle, cell } = adjacent(side, i, j, mirror)
  // The axial edge belongs to the measuring segment. Its third vertex
  // shares one of the two depth rows, defining the transverse edge.
  const other = triangle.ids.find((id) => id !== first && id !== first + 1)
  const corner = other % (body.nz + 1) === j ? first : first + 1
  const change = (a, b) =>
    1000 * (distance(points[a], points[b]) - distance(body.reference[a], body.reference[b]))
  return {
    first,
    second,
    i,
    j,
    triangle,
    cell,
    along: change(first, first + 1),
    across: change(corner, other),
    d0,
    d,
    shortening: d0 - d,
    pressure: depth === 0 ? side.pressure[i] : null,
    displacement: side.u[2 * first + 1] * body.side,
  }
}

export function evaluate(model, travel, settings = {}) {
  const { stiffA, stiffB, glide = 0 } = { ...model.config, ...settings }
  if (![stiffA, stiffB].every((s) => s > 0 && Number.isFinite(s)) || !Number.isFinite(travel + glide)) {
    throw Error('Ungültige Materialwerte oder Verschiebung')
  }
  const solved = solveInterface(model.bodies, [stiffA, stiffB], travel, glide)
  const result = { model, ...solved }
  for (const side of result.sides) measureSide(result, side)
  result.probes = model.probes.map((p) => ({
    ...p,
    values: result.sides.map((s) => gauge(s, p.x, p.depth, model.config.shape === 'right')),
  }))
  const force = result.hits.reduce((sum, h) => sum + h.force, 0)
  result.force = force
  result.center = force ? result.hits.reduce((sum, h) => sum + h.force * h.x, 0) / force : null
  return result
}

export function advance(model, endMyr, settings = {}) {
  const step = stepAt(model.geometry, endMyr)
  return { ...evaluate(model, step.travel, settings), ...step }
}
