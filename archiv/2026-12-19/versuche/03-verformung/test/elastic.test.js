import test from 'node:test'
import assert from 'node:assert/strict'
import { prepare, advance, evaluate } from '../src/experiment.js'
import { inspect, seriesCheck, resolutionCheck, equalLoadCheck } from '../src/checks.js'
import { DEPTH, THICKNESS, WIDTH, MODULUS } from '../src/setup.js'
import { distance } from '../../gemeinsam/sphere.mjs'
import { buildBody } from '../src/membrane.js'
import { solveInterface } from '../src/interface.js'
import { transect } from '../src/section.js'

const near = (actual, expected, tol = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tol, actual + ' ≠ ' + expected + ' ± ' + tol)

test('Only the part of the step after first contact loads the two bodies', () => {
  const model = prepare()
  near(model.geometry.hit.time, 0.25, 1e-12)
  near(model.geometry.locations[0], -1500)
  const open = advance(model, 0.249925)
  near(open.gap, 3)
  near(open.loadedMyr, 0)
  assert.equal(open.force, 0)
  const touch = advance(model, 0.25)
  near(touch.travel, 0)
  assert.equal(touch.force, 0)
  const step = advance(model, 0.250075)
  near(step.loadedMyr, 75e-6, 1e-12)
  near(step.travel, 3)
  near(step.force, evaluate(model, 3).force, 1e-5)
  assert.ok(step.force > 0)
})

test('Two uniform strips in series match displacement, pressure, lateral expansion and energy', () => {
  const model = prepare({ shape: 'flat', nx: 32 })
  for (const { stiffA, stiffB, target, ok } of seriesCheck()) {
    assert.ok(ok)
    const run = evaluate(model, 3, { stiffA, stiffB })
    const stress = 3 / (DEPTH / (stiffA * MODULUS) + DEPTH / (stiffB * MODULUS))
    near(run.force, WIDTH * THICKNESS * stress, 1e-5)
    let energy = 0
    for (const [k, s] of run.sides.entries()) {
      const { body } = s
      for (const p of s.pressure) near(p, stress)
      for (const [i, node] of body.nodes.entries()) {
        near(s.u[2 * i], (node.x * 0.5 * target[k]) / DEPTH)
        near(s.u[2 * i + 1], (1 - Math.abs(node.z) / DEPTH) * body.side * target[k])
      }
      for (const probe of run.probes) near(probe.values[k].shortening, target[k] / 6, 1e-7)
      const edge = run.probes[0].values[k]
      near(edge.along, -target[k] / body.nz, 1e-7)
      near(edge.across, ((WIDTH / body.nx) * 0.5 * target[k]) / DEPTH, 1e-7)
      energy += s.work
    }
    near(energy, (run.force * 3) / 2, 1e-5)
    assert.ok(inspect(run).ok)
  }
})

test('Reflection swaps load, flanks and material triangles on both bodies', () => {
  const left = evaluate(prepare(), 3),
    right = evaluate(prepare({ shape: 'right' }), 3)
  assert.ok(left.center < -1450)
  near(right.center, -left.center)
  near(right.force, left.force)
  for (const [i, j] of [0, 2, 1, 3, 4].entries())
    for (const k of [0, 1]) {
      const a = left.probes[i].values[k],
        b = right.probes[j].values[k]
      near(a.shortening, b.shortening)
      near(a.along, b.along)
      near(a.across, b.across)
      near(a.cell.area, b.cell.area)
      near(a.cell.thickness, b.cell.thickness)
      assert.ok(a.shortening > 0)
    }
  for (const k of [0, 1]) {
    const [tip, l, r, back, far] = left.probes.map((p) => p.values[k])
    assert.ok(tip.pressure > 0 && tip.shortening > back.shortening && back.shortening > far.shortening)
    assert.ok(tip.cell.thickness > THICKNESS)
    for (const flank of [l, r, far]) {
      near(flank.pressure, 0)
      assert.ok(flank.shortening < 0.05 * tip.shortening)
      assert.ok(flank.cell.thickness < THICKNESS)
      assert.ok(flank.across > 0)
    }
    assert.equal(back.pressure, null)
  }
})

test('Unloading releases both sides, separation and free sliding carry no force, reloading recovers the same state', () => {
  const m = prepare({ material: 'belt', nx: 32 })
  const settings = { stiffB: 2, glide: 1 }
  const peak = evaluate(m, 6, settings)
  const smaller = evaluate(m, 3, settings)
  assert.ok(peak.force > smaller.force && smaller.force > 0)
  for (const t of [0, -0.05, -3]) {
    const unloaded = evaluate(m, t, settings)
    near(unloaded.gap, -t)
    assert.equal(unloaded.hits.length, 0)
    assert.equal(unloaded.force, 0)
    for (const s of unloaded.sides) {
      assert.ok(s.u.every((v) => v === 0))
      near(s.work, 0)
      for (const c of s.cells) near(c.thickness, THICKNESS, 1e-7)
    }
    for (const p of unloaded.probes) for (const v of p.values) near(v.shortening, 0, 1e-7)
  }
  const again = evaluate(m, 6, settings)
  assert.equal(again.force, peak.force)
  for (const k of [0, 1]) assert.deepEqual(again.sides[k].u, peak.sides[k].u)
})

test('No interpenetration, tensile or shear contact loads, even at displaced nonmatching knots', () => {
  for (const shape of ['left', 'flat', 'center', 'right'])
    for (const material of ['homogeneous', 'core', 'belt']) {
      const model = prepare({ shape, material, nx: 32 })
      for (const [travel, glide, stiffA, stiffB] of [
        [0.05, 1, 1, 2],
        [3, 0, 1, 1],
        [6, -1, 2, 1],
      ]) {
        const run = evaluate(model, travel, { glide, stiffA, stiffB })
        const balance = inspect(run)
        assert.ok(balance.ok)
        near(balance.gap, 0, 1e-7)
        assert.ok(run.hits.length > 0)
        assert.ok(run.hits.every((h) => h.force > 0 && Math.abs(h.gap) < 1e-7))
        for (const [i, s] of run.sides.entries()) {
          assert.ok(s.pressure.every((p) => p >= 0))
          near(s.force, s.body.side * run.force, 1e-6)
          const { reaction, energy, shear } = balance.balance[i]
          near(reaction, -s.force, 1e-5)
          near(energy, s.work, 1e-5)
          assert.equal(shear, 0)
          for (const [j, c] of s.cells.entries()) {
            assert.ok(c.area > 0 && c.thickness > 0)
            near(c.area * c.thickness, s.body.triangles[j].area0 * THICKNESS, 1e-6)
          }
        }
      }
    }
})

test('Changing location through the seam or pole preserves spherical material measurements', () => {
  const reference = evaluate(prepare({ shape: 'center' }), 3)
  for (const location of ['pole', 'seam']) {
    const m = prepare({ shape: 'center', location })
    const run = evaluate(m, 3)
    near(distance(m.geometry.f.origin, m.geometry.hit.contacts[0].point), 0, 1e-7)
    near(m.geometry.hit.time, 0.25)
    near(run.force, reference.force, 1e-5)
    for (const [j, p] of run.probes.entries())
      for (const [k, v] of p.values.entries()) {
        near(v.shortening, reference.probes[j].values[k].shortening)
        near(v.cell.thickness, reference.probes[j].values[k].cell.thickness)
        near(v.cell.area, reference.probes[j].values[k].cell.area, 1e-5)
      }
  }
})

test('Refinement preserves localization and integrated load, without demanding pointwise equality', () => {
  const values = resolutionCheck()
  for (const r of values) {
    assert.ok(r.tip > r.back && r.back > r.flank)
    near(r.tip / values.at(-1).tip, 1, 0.03)
    near(r.force / values.at(-1).force, 1, 0.01)
  }
})

test('The same nodal forces produce a stiffer interior and a more compliant belt', () => {
  const [plain, core, belt] = equalLoadCheck()
  assert.equal(plain.force, core.force)
  assert.equal(core.force, belt.force)
  assert.ok(core.compression[2] < plain.compression[2])
  assert.ok(belt.compression[3] > core.compression[3])
  assert.ok(belt.compression[3] > belt.compression[0])
})

test('Rejects an invalid stiffness or a nonfinite imposed movement', () => {
  assert.throws(() => prepare({ nx: 24 }))
  const model = prepare({ nx: 32 })
  assert.throws(() => evaluate(model, 1, { stiffB: 0 }))
  assert.throws(() => evaluate(model, NaN))
})
test('Two separated pressure patches emerge from the same contact law, with an open centre', () => {
  const xs = Array.from({ length: 65 }, (_, i) => (i / 64 - 0.5) * WIDTH)
  const face = xs.map((x) => -Math.min(8, ((Math.abs(x) - 2000) / 400) ** 2))
  const a = buildBody(xs, face, -1)
  const b = buildBody(
    xs,
    xs.map(() => 0),
    1,
  )
  const run = solveInterface([a, b], [1, 1], 2)
  const left = run.hits.filter((h) => h.x < 0),
    right = run.hits.filter((h) => h.x >= 0)
  assert.ok(left.length && right.length)
  const force = (hits) => hits.reduce((sum, h) => sum + h.force, 0)
  near(force(left), force(right), 1e-6)
  assert.ok(run.hits.every((h) => Math.abs(h.x) > 1500 && Math.abs(h.gap) < 1e-7))
  assert.ok(run.sides[1].face[32].z - run.sides[0].face[32].z > 5)
})

test('Independent contact check detects an open loaded face even with unchanged solver data', () => {
  const run = evaluate(prepare(), 3)
  assert.ok(inspect(run).ok)
  const first = run.probes[0].values[1].first
  run.sides[1].flat[first].z += 0.01
  assert.ok(!inspect(run).contact)
  run.sides[1].flat[first].z -= 0.02
  assert.ok(inspect(run).gap < -0.009)
  assert.ok(!inspect(run).ok)
})

test('Every section marker reads the exact triangle selected in the map', () => {
  for (const shape of ['left', 'right', 'center', 'flat']) {
    const run = evaluate(prepare({ nx: 32, shape, material: 'core' }), 4)
    for (const p of run.probes) {
      const samples = transect(run, p)
      for (const [k, v] of p.values.entries()) near(samples[k][v.j], 1000 * (v.cell.thickness - THICKNESS))
    }
  }
})
