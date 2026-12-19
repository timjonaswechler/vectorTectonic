// Longer opt-in verification of every nonnegative slider position,
// including intermediate frames of loading and unloading.
import assert from 'node:assert/strict'
import { advance, prepare } from '../src/experiment.js'
import { inspect } from '../src/checks.js'
import { displayZ } from '../src/setup.js'

function checkWinding(s) {
  const z = s.flat.map((p, i) => displayZ(s.body, i, p.z, 60))
  for (const {
    ids: [i, j, k],
  } of s.body.triangles) {
    const sign = (s.flat[j].x - s.flat[i].x) * (z[k] - z[i]) - (z[j] - z[i]) * (s.flat[k].x - s.flat[i].x)
    assert.ok(sign * s.body.side > 0, 'Inverted display triangle')
  }
}

for (const nx of [32, 64, 96]) {
  let count = 0,
    maxGap = 0,
    maxResidual = 0
  for (const shape of ['left', 'flat', 'center', 'right'])
    for (const material of ['homogeneous', 'core', 'belt']) {
      const model = prepare({ nx, shape, material })
      const { hit, speed } = model.geometry
      for (const [stiffA, stiffB] of [
        [1, 1],
        [1, 2],
        [2, 1],
      ]) {
        let previous = 0
        for (let j = 0; j <= 120; j++) {
          const travel = j / 20
          try {
            const run = advance(model, hit.time + travel / (speed * 1000), { stiffA, stiffB })
            const checks = inspect(run)
            assert.ok(checks.ok, JSON.stringify(checks))
            assert.ok(run.force >= previous, 'Decreasing reaction force')
            previous = run.force
            maxGap = Math.max(maxGap, run.residual)
            maxResidual = Math.max(maxResidual, checks.residual)
            for (const s of run.sides) checkWinding(s)
            count++
          } catch (error) {
            console.error({ nx, shape, material, stiffA, stiffB, travel })
            throw error
          }
        }
      }
    }
  assert.equal(count, 4356)
  console.log({ nx, count, maxGapMetres: maxGap, maxNodalResidualN: maxResidual * 1e6 })
}
