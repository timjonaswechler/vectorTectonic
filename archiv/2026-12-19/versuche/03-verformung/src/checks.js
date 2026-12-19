import { prepare, evaluate } from './experiment.js'
import { internalForces } from './membrane.js'
import { MODULUS, THICKNESS, WIDTH, DEPTH } from './setup.js'

// Recover nodal forces from stresses rather than echoing the interface loads.
// A nonzero residual at an unconstrained interior node would reveal a defect
// in the assembled stiffness matrix or in the boundary conditions.
export function equilibrium(s) {
  const { body, loads } = s
  const forces = internalForces(body, s.u, s.stiffness)
  let reaction = 0,
    residual = 0,
    shear = 0,
    energy = 0
  for (let i = 0; i < forces.length; i++) {
    const vertex = i >> 1
    const j = vertex % (body.nz + 1)
    const col = Math.floor(vertex / (body.nz + 1))
    const input = j === 0 ? loads[2 * col + (i & 1)] : 0
    energy += (forces[i] * s.u[i]) / 2
    if (i % 2 === 0) shear += Math.abs(input)
    if (j === body.nz && i % 2) reaction += forces[i]
    else residual = Math.max(residual, Math.abs(forces[i] - input))
  }
  return { reaction, residual, shear, energy }
}

// Independent inspection of the two deformed polylines. Every possible
// minimum is at a vertex of one outline, including the ends of the overlap.
function inspectContact(run) {
  const [a, b] = run.sides.map((s) => s.face.map((_, i) => s.flat[s.body.index(i, 0)]))
  const at = (face, x) => {
    for (let i = 1; i < face.length; i++) {
      const p = face[i - 1],
        q = face[i]
      if (x >= p.x && x <= q.x) return p.z + ((q.z - p.z) * (x - p.x)) / (q.x - p.x)
    }
    return null
  }
  const separation = (x) => {
    const lower = at(a, x),
      upper = at(b, x)
    return lower === null || upper === null ? Infinity : upper - lower
  }
  const gap = Math.min(...[...a, ...b].map((node) => separation(node.x)))
  const contact = run.hits.every((h) => h.force > 0 && Math.abs(separation(h.x)) <= 1e-7)
  return { gap, contact }
}

export function inspect(run) {
  const balance = run.sides.map(equilibrium)
  const residual = Math.max(...balance.map((b) => b.residual))
  const difference = Math.abs(balance[0].reaction + balance[1].reaction)
  const shear = balance[0].shear + balance[1].shear
  const volume = Math.max(...run.sides.map((s) => Math.abs(s.v1 / s.v0 - 1)))
  const { gap, contact } = inspectContact(run)
  const ok =
    Number.isFinite(gap) &&
    gap >= -1e-7 &&
    contact &&
    difference < 1e-5 &&
    residual < 1e-5 &&
    shear === 0 &&
    volume < 1e-10
  return { gap, contact, volume, residual, balance, difference, shear, ok }
}

export function seriesCheck() {
  const model = prepare({ shape: 'flat', nx: 32 })
  return [
    [1, 1],
    [1, 2],
    [2, 1],
  ].map(([stiffA, stiffB]) => {
    const run = evaluate(model, 3, { stiffA, stiffB })
    const a = run.probes[0].values[0].displacement
    const b = run.probes[0].values[1].displacement
    const target = [(3 * stiffB) / (stiffA + stiffB), (3 * stiffA) / (stiffA + stiffB)]
    const force = (MODULUS * stiffA * WIDTH * THICKNESS * target[0]) / DEPTH
    return {
      stiffA,
      stiffB,
      a,
      b,
      target,
      ok:
        Math.abs(a - target[0]) < 1e-7 &&
        Math.abs(b - target[1]) < 1e-7 &&
        Math.abs(run.force - force) < 1e-5,
    }
  })
}

export function resolutionCheck() {
  return [32, 64, 96].map((nx) => {
    const r = evaluate(prepare({ nx, shape: 'left' }), 3)
    const measure = (i) => 1000 * r.probes[i].values[0].shortening
    return { nx, force: r.force, tip: measure(0), flank: measure(1), back: measure(3) }
  })
}

// Apply the exact same nodal forces from one reference solve to the isolated
// A sample with three different material maps. This is a separate load test,
// not an assertion that the pressure would stay unchanged in a collision.
export function equalLoadCheck() {
  const uniform = prepare()
  const run = evaluate(uniform, 3)
  const loads = run.sides[0].loads
  return ['homogeneous', 'core', 'belt'].map((material) => {
    const body = material === 'homogeneous' ? uniform.bodies[0] : prepare({ material }).bodies[0]
    const u = body.displace(loads, 1)
    const i = (body.nx * 5) / 16
    const segment = (j) => 2 * body.index(i, (j * body.nz) / 6) + 1
    const compression = Array.from({ length: 6 }, (_, j) => u[segment(j + 1)] - u[segment(j)])
    return { material, compression, force: run.force }
  })
}
