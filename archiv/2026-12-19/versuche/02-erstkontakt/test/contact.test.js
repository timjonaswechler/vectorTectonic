import test from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { RADIUS, advect, distance, latLon } from '../../gemeinsam/sphere.mjs'
import {
  closest,
  disk,
  frame,
  gapAt,
  geographic,
  local,
  minimumGap,
  pairs,
  placements,
  polygon,
} from '../src/geometry.js'
import { firstContact, simulate } from '../src/contact.js'
import { settings, createScene } from '../src/scenarios.js'
import { referenceChecks, refinement, stepCheck } from '../src/checks.js'

const make = (preset = 'head', options = {}) => createScene({ ...settings(preset), ...options })
function near(actual, expected, epsilon = 1e-8) {
  assert.ok(Math.abs(actual - expected) < epsilon, actual + ' != ' + expected)
}
function custom(f, bodies, duration = 1) {
  return { frame: f, bodies, pairs: pairs(bodies), duration }
}

test('E1 – ein einziger Schritt übersieht bei bloßer Endpunktkontrolle die ganze Begegnung', () => {
  const scene = make()
  near(minimumGap(scene, 0), 10)
  near(minimumGap(scene, 1), 10)
  const { time, contacts } = firstContact(scene)
  near(time, 0.25)
  assert.equal(contacts.length, 1)
  near(distance(contacts[0].point, scene.frame.origin), 0)
  near(contacts[0].motion.across, -40)
  near(contacts[0].motion.along, 0)
  assert.equal(contacts[0].kind, 'approach')
  assert.equal(firstContact(scene, 0, 0.249999), null)
  near(firstContact(scene, 0.21, 0.25).time, 0.25)
  near(firstContact(scene, 0.25, 0.5).time, 0.25)
  assert.throws(() => firstContact(scene, 0.4, 1), /überdecken/)
})

test('E1 – Lage und Zeit folgen aus der Lücke und beiden Geschwindigkeiten', () => {
  for (const [a, b, t, x] of [
    [10, -10, 0.5, 0],
    [22, -3, 0.4, 3.8],
    [10, 0, 1, 5],
    [0, -30, 1 / 3, -5],
    [39, 19, 0.5, 14.5],
  ]) {
    const scene = make('head', { a, b })
    const { time, contacts } = firstContact(scene)
    near(time, t)
    const p = local(scene.frame, contacts[0].point)
    near(p.x, x)
    near(p.y, 0)
    near(contacts[0].motion.across, b - a)
    near(minimumGap(scene, time), 0)
  }
  for (const [a, b] of [
    [0, 0],
    [20, 20],
    [-11, 14],
    [4, -5],
  ]) {
    const run = simulate(make('head', { a, b }))
    assert.equal(run.result, null)
    assert.equal(run.until, 1)
  }
})

test('E1 – doppelte Nullstelle beim Streifen, einer von zwei knappen Fällen bleibt offen', () => {
  // The grazing instant is deliberately off any uniform display frame.
  const scene = make('graze', { a: 19, b: -12 })
  const { time, contacts } = firstContact(scene)
  near(time, 20 / 31)
  near(local(scene.frame, contacts[0].point).x, -10 + (19 * 20) / 31)
  near(contacts[0].motion.across, 0)
  near(Math.abs(contacts[0].motion.along), 31)
  assert.equal(contacts[0].kind, 'graze')
  near(minimumGap(scene, time), 0)
  for (const t of [time - 0.001, time + 0.001]) assert.ok(minimumGap(scene, t) > 0)
  // A 1 mm clearance must not be hidden by the 50 m acceptance tolerance.
  assert.equal(firstContact(make('graze', { offset: 10.000001 })), null)
  const hit = firstContact(make('graze', { offset: 9.999999 }))
  assert.ok(hit.time < 0.5)
  assert.equal(hit.contacts[0].kind, 'approach')
})

test('E1 – die engste Stelle eines Vorbeigangs ist kein Kollisionsereignis', () => {
  const run = simulate(make('miss', { a: 19, b: -12, location: 'pole' }))
  assert.equal(run.result, null)
  assert.equal(run.until, 1)
  near(run.pass.time, 20 / 31)
  near(run.pass.gap, 2)
  assert.equal(simulate(make('miss', { a: -20, b: 20 })).pass, null)
  assert.equal(simulate(make('miss', { a: 0, b: 0 })).pass, null)
})

test('E1 – zwei gleichzeitige Kontakte, ein späteres Paar und umbenannte Körper', () => {
  const original = make('triple')
  for (const order of [
    [0, 1, 2],
    [2, 1, 0],
    [1, 2, 0],
    [0, 2, 1],
    [1, 0, 2],
    [2, 0, 1],
  ]) {
    const bodies = order.map((n, i) => ({ ...original.bodies[n], id: 'Q' + i }))
    const scene = custom(original.frame, bodies)
    if (order[0] === 1) scene.pairs.reverse()
    const hit = firstContact(scene)
    near(hit.time, 0.5)
    assert.equal(hit.contacts.length, 2)
    const xs = hit.contacts.map((h) => local(scene.frame, h.point).x).sort((a, b) => a - b)
    near(xs[0], -5)
    near(xs[1], 5)
    assert.ok(hit.contacts.every((h) => h.material.some((m) => m.id === bodies[order.indexOf(1)].id)))
  }
  const different = firstContact(make('triple', { b: -19.999 }))
  assert.equal(different.contacts.length, 1)
  assert.deepEqual(
    different.contacts[0].material.map((m) => m.id),
    ['A', 'B'],
  )
})

test('A2, A3 und G4 – starre Drehung der Probe, Datumsgrenze und Pol', () => {
  const arbitrary = new Quaternion().setFromAxisAngle(new Vector3(3, -7, 4).normalize(), 1.77)
  for (const rotation of [...Object.values(placements), arbitrary]) {
    const f = frame(rotation)
    const scene = custom(f, [disk(f, 'A', -10, 0, 2, 12), disk(f, 'B', 10, 0, 8, -8)])
    const { time, contacts } = firstContact(scene)
    near(time, 0.5)
    near(distance(contacts[0].point, geographic(f, -2)), 0)
    near(contacts[0].motion.across, -20)
    near(contacts[0].motion.along, 0)
  }
  const longitude = latLon(firstContact(make('head', { location: 'seam' })).contacts[0].point)
  near(Math.abs(longitude.lon), 180)
  const pole = latLon(firstContact(make('head', { location: 'pole' })).contacts[0].point)
  assert.equal(pole.lon, null)
  near(pole.lat, 90)
})

test('E1 – große Kreise treffen sich 150 km vom linken Startzentrum entfernt, mitten in Schritt drei', () => {
  const scene = make('large', { location: 'seam' })
  const run = simulate(scene, 1)
  assert.equal(run.steps, 3)
  near(run.until, 2.5)
  near(distance(scene.bodies[0].center, run.result.contacts[0].point), 150)
  near(minimumGap(scene, 3), -15)
  near(minimumGap(scene, 0), 75)
})

test('G3 – beide Materialpunkte führen auf den berechneten Kontaktort zurück', () => {
  for (const preset of ['head', 'graze', 'triple', 'large', 'nose']) {
    const scene = make(preset, { location: 'pole' })
    const { time, contacts } = firstContact(scene)
    for (const hit of contacts) {
      for (const m of hit.material) {
        const body = scene.bodies.find((b) => b.id === m.id)
        near(closest(body, m.start).clearance, 0, 1e-7)
        near(distance(advect(m.start, body.omega, time), hit.point), 0)
      }
    }
  }
})

test('E1 – unterschiedliche Zeitschritte ergeben dieselben ersten Ereignisse', () => {
  for (const preset of ['head', 'graze', 'miss', 'triple', 'nose', 'large']) {
    const run = simulate(make(preset))
    for (const step of [0.5, 0.1, 0.047, 0.01]) {
      assert.equal(stepCheck(run, step).ok, true, preset + ' bei ' + step)
    }
  }
})

test('E1 – Berührung zu Beginn gehört zum Schritt, auch in Ruhe oder bei Trennung', () => {
  const f = frame()
  for (const [speed, kind] of [
    [0, 'rest'],
    [30, 'approach'],
    [-20, 'separating'],
  ]) {
    const scene = custom(f, [disk(f, 'A', -5, 0, 5, speed), disk(f, 'B', 5, 0, 5, 0)])
    const event = firstContact(scene)
    assert.equal(event.time, 0)
    assert.equal(event.contacts[0].kind, kind)
  }
  assert.throws(() => simulate(make(), 0), /Schritt/)
  assert.throws(() => firstContact(make(), 0.5, 0.4), /Zeitintervall/)
})

test('E1 – Berührung mitten auf einem Bogen, auch mit umgekehrter Kontur', () => {
  const f = frame()
  // The target edge follows longitude -5 km. Neither of its vertices
  // touches the other disk, even at closest approach.
  const corners = [
    [-15, -8],
    [-5, -8],
    [-5, 8],
    [-15, 8],
  ].map(([x, y]) => geographic(f, x, y))
  for (const ring of [corners, [...corners].reverse()]) {
    const fixed = polygon(disk(f, 'Z', -10, 0, 5, 0), ring)
    const other = disk(f, 'A', 10, 0, 5, -20)
    const scene = custom(f, [other, fixed])
    const hit = firstContact(scene)
    near(hit.time, 0.5)
    near(distance(hit.contacts[0].point, geographic(f, -5)), 0)
    near(gapAt(scene.pairs[0], hit.time), 0)
    assert.ok(ring.every((p) => distance(p, hit.contacts[0].point) > 7))
  }
})

test('E1 – versetzte Stützpunkte am Vorsprung entlarven eine zu grobe Kontur', () => {
  const rows = [24, 48, 96, 192].map((n) => refinement(n))
  assert.equal(rows[0].ok, false)
  assert.equal(rows.at(-1).ok, true)
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].timeError < rows[i - 1].timeError)
    assert.ok(rows[i].placeError < rows[i - 1].placeError)
  }
  const atVertex = refinement(24, 0)
  near(atVertex.placeError, 0)
  near(atVertex.timeError, 0)
})

test('E1 – Kugelabstand und zeitliche Ableitung sind mit der Relativbewegung verträglich', () => {
  const scene = make('head', { offset: 7.3, a: 26, b: -11 })
  const hit = firstContact(scene)
  const velocity = (minimumGap(scene, hit.time + 0.00001) - minimumGap(scene, hit.time - 0.00001)) / 0.00002
  near(velocity, hit.contacts[0].motion.across, 1e-6)
  assert.ok(Math.abs(hit.contacts[0].motion.along) > 20)
  // A direct spherical construction away from the equator. The initial
  // along-track speed is 10 km/Myr per piece at latitude 60 degrees.
  const f = frame()
  const y = (RADIUS * Math.PI) / 3
  const scene60 = custom(f, [disk(f, 'A', -15, y, 5, 20), disk(f, 'B', 15, y, 5, -20)])
  const contact = firstContact(scene60)
  near(minimumGap(scene60, contact.time), 0)
  assert.ok(Math.abs(contact.time - 0.25) < 0.00001)
})

test('H4 – alle unabhängigen Referenzfälle bestehen in drei Lagen', () => {
  for (const check of referenceChecks()) assert.equal(check.ok, true, check.label)
})
