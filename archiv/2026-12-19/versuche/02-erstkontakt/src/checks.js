import { distance } from '../../gemeinsam/sphere.mjs'
import { firstContact, simulate } from './contact.js'
import { local, minimumGap, pairs } from './geometry.js'
import { settings, createScene } from './scenarios.js'

// Hand-worked cases from the test plan. Neither the solver nor the geometry
// receives a predicted time, contact point or classification.
const cases = [
  { label: 'Frontal', config: settings(), time: 0.25, x: [0] },
  { label: 'Halbes Tempo', config: { ...settings(), a: 10, b: -10 }, time: 0.5, x: [0] },
  { label: 'Streifen', config: settings('graze'), time: 0.5, x: [0], kind: 'graze' },
  { label: '2 km Lücke', config: settings('miss'), time: null, x: [] },
  { label: 'Zwei Kontakte', config: settings('triple'), time: 0.5, x: [-5, 5] },
  { label: 'Vorsprung', config: settings('nose'), time: 0.25, x: [0] },
  { label: 'Große Kreise', config: settings('large'), time: 2.5, x: [12.5] },
]

export const timeLimit = 0.001 // Myr
export const placeLimit = 0.05 // km

function compare(scene, found, expected) {
  if (!found || expected.time === null) return { ok: !found && expected.time === null }
  if (found.contacts.length !== expected.x.length) return { ok: false }
  const points = found.contacts.map((hit) => local(scene.frame, hit.point)).sort((a, b) => a.x - b.x)
  const error = Math.max(...points.map((p, i) => Math.hypot(p.x - expected.x[i], p.y)))
  const ok =
    error <= placeLimit &&
    Math.abs(found.time - expected.time) <= timeLimit &&
    found.contacts.every((hit) => hit.kind === (expected.kind ?? 'approach'))
  return { ok, error }
}

export function referenceChecks() {
  return cases.map((test) => {
    let ok = true
    let error = 0
    let time = null
    for (const location of ['equator', 'seam', 'pole']) {
      const scene = createScene({ ...test.config, location })
      const found = firstContact(scene)
      const row = compare(scene, found, test)
      if (location === 'equator') time = found?.time ?? null
      ok &&= row.ok
      error = Math.max(error, row.error ?? 0)
      if (test.config.preset === 'triple') {
        const reversed = { ...scene, pairs: pairs([...scene.bodies].reverse()).reverse() }
        ok &&= compare(scene, firstContact(reversed), test).ok
      }
      if (test.kind === 'graze') {
        ok &&=
          found !== null &&
          Math.abs(found.contacts[0].motion.across) < 1e-7 &&
          minimumGap(scene, test.time - 0.01) > 0 &&
          minimumGap(scene, test.time + 0.01) > 0
      }
    }
    return { ...test, ok, error, timeFound: time }
  })
}

export function refinement(samples, shift = 0.5) {
  const scene = createScene({ ...settings('nose'), samples, shift })
  const hit = firstContact(scene)
  if (!hit) return { samples, timeError: Infinity, placeError: Infinity, ok: false }
  const timeError = Math.abs(hit.time - 0.25)
  const placeError = distance(hit.contacts[0].point, scene.frame.origin)
  return { samples, timeError, placeError, ok: timeError <= timeLimit && placeError <= placeLimit }
}

// Recompute the user's input with a separate time partition. Compare sites
// and participating material, even if the order of simultaneous hits changes.
export function stepCheck(run, step) {
  const { result, steps } = simulate(run.scene, step)
  const original = run.result
  if (!result || !original) return { step, result, steps, ok: result === original }
  const key = (hit) => hit.material.map((m) => m.id).join('/')
  const ok =
    Math.abs(original.time - result.time) <= timeLimit &&
    original.contacts.length === result.contacts.length &&
    original.contacts.every((a) =>
      result.contacts.some(
        (b) => key(a) === key(b) && a.kind === b.kind && distance(a.point, b.point) <= placeLimit,
      ),
    )
  return { step, result, steps, ok }
}
