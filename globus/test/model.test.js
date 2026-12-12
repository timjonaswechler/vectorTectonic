import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { DEG, RADIUS, chart, fragments, axes, ridges, rift, transforms } from '../src/scenario.js'
import {
  area, atRidge, bandRing, boundaryAt, boundaryMotion, contains, coordinates, inspect, motion, point, pole,
  rotation, scars, section, snapshot, track
} from '../src/model.js'

function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance,
    `${actual} is not within ${tolerance} of ${expected}`)
}

// Independently sum the oriented solid angles of triangles. Their shape
// approximates the curved edges, but is exactly preserved under rotation.
function solidAngle(points) {
  const [a] = points
  let sum = 0
  for (let i = 2; i < points.length; i++) {
    const b = points[i - 1], c = points[i]
    sum += 2 * Math.atan2(a.dot(b.clone().cross(c)), 1 + a.dot(b) + b.dot(c) + c.dot(a))
  }
  return sum
}

test('Both continental fragments and their intact cratons rotate rigidly about the tilted pole', () => {
  assert.ok(pole.angleTo(new Vector3(0, 1, 0)) > 15 * DEG)
  for (const f of fragments) {
    for (const v of f.craton) assert.ok(contains(f.ring, ...v))
    for (const ring of [f.ring, f.craton]) {
      const initial = ring.map(point)
      const reference = solidAngle(initial)
      assert.ok(Math.abs(reference) > .1)
      for (const t of [3.8, 41, 100]) {
        const q = rotation(f.side, t)
        const moved = initial.map(v => v.clone().applyQuaternion(q))
        near(solidAngle(moved), reference)
        near(area(moved.map(coordinates)), area(ring), 1e-5)
        near(pole.dot(moved[12]), pole.dot(initial[12]))
        near(moved[5].angleTo(moved[38]), initial[5].angleTo(initial[38]))
      }
    }
  }
})

test('The closed rift fits in reverse on both rings, has no ocean and stays outside both cratons', () => {
  const start = snapshot(0)
  assert.equal(start.basinArea, 0)
  for (const [i, f] of fragments.entries()) {
    assert.equal(start.plates[i].bands.length, 0)
    for (const v of rift) {
      assert.ok(f.ring.includes(v))
      assert.ok(!contains(f.craton, ...v))
    }
    assert.equal(inspect(start, point(f.anchor)).kind, 'craton')
  }
  assert.equal(inspect(start, point(chart(179, 5))).kind, 'exterior')
  assert.throws(() => snapshot(NaN), RangeError)
  assert.throws(() => snapshot(100.01), RangeError)
  assert.throws(() => snapshot(-1), RangeError)
})

test('Every strip shares both borders, from the transported continental margin to the moving axis', () => {
  for (const t of [.001, 4.99, 5, 5.01, 37, 100]) {
    const frame = snapshot(t)
    for (const plate of frame.plates) {
      for (let k = 0; k < ridges.length; k++) {
        const path = ridges[k]
        let previous = path.map(v => point(v).applyQuaternion(rotation(plate.side, t)))
        for (const band of plate.bands) {
          const ring = bandRing(band, k)
          assert.ok(area(ring) > 0)
          for (let j = 0; j < path.length; j++) {
            near(point(ring[j]).distanceTo(previous[j]), 0)
            assert.ok(plate.side * (ring[j][0] - ring.at(-j-1)[0]) > 0)
          }
          previous = ring.slice(path.length).reverse().map(point)
        }
        for (let j = 0; j < path.length; j++) {
          const [lon,u] = path[j]
          near(previous[j].distanceTo(point([lon + .06 * DEG * t, u])), 0)
        }
      }
    }
  }
})

test('Independent latitude slices have exactly one owner even at oblique edges and between offsets', () => {
  for (const t of [1, 14.5, 15, 54.2, 100]) {
    const frame = snapshot(t)
    for (const [k, path] of ridges.entries()) {
      const bands = frame.plates.flatMap(p => p.bands.map(b => ({ b, ring: bandRing(b, k) })))
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i]
        for (const f of [.0002, .37, .9998]) {
          const u = a[1] + f * (b[1] - a[1])
          const center = point([a[0] + f * (b[0] - a[0]), u])
          const [w,e] = [-1,1].map(s => coordinates(center.clone().applyQuaternion(rotation(s,t)))[0])
          const intervals = bands.map(({ ring, b }) => {
            const cuts = []
            let last = ring.at(-1)
            for (const vertex of ring) {
              if ((last[1] < u) !== (vertex[1] < u))
                cuts.push(vertex[0] + (last[0]-vertex[0]) * (u-vertex[1]) / (last[1]-vertex[1]))
              last = vertex
            }
            assert.equal(cuts.length, 2)
            return { left: Math.min(...cuts), right: Math.max(...cuts), id: b.id }
          }).sort((a,b) => a.left - b.left)
          let cursor = w
          for (const { left, right, id } of intervals) {
            near(left, cursor)
            assert.ok(left < right)
            const x = .21 * left + .79 * right
            assert.equal(inspect(frame, point([x,u])).id, id)
            for (const p of frame.plates) assert.ok(!contains(p.fragment.ring, x - p.turn, u))
            cursor = right
          }
          near(cursor, e)
        }
      }
    }
  }
})

test('After 100 Myr the full opening is 45 degrees and the spherical zone covers the predicted area', () => {
  const frame = snapshot(100)
  const expected = RADIUS ** 2 * Math.PI / 4 * (Math.sin(62 * DEG) + Math.sin(31 * DEG))
  const measured = frame.plates.flatMap(p => p.bands)
    .flatMap(b => ridges.map((_, index) => area(bandRing(b, index)))).reduce((x,y) => x + y, 0)
  near(measured, expected, 1e-5)
  near(frame.basinArea, expected, 1e-5)
  near(frame.plates[0].turn, -16.5 * DEG)
  near(frame.plates[1].turn, 28.5 * DEG)
  // The widest transform offset is 4.8 degrees, crossed at 0.45° per Myr.
  assert.equal(snapshot(10.6).connected, false)
  assert.equal(snapshot(10.7).connected, true)
})

test('True ages survive motion, arbitrary seeking and repeated snapshots on either plate', () => {
  for (const side of [-1, 1]) {
    const born = 12.3, u = .17
    const birth = atRidge(u, born).p
    const local = birth.clone().applyQuaternion(rotation(side, born).invert())
    const known = t => local.clone().applyQuaternion(rotation(side, t))
    const probe = inspect(snapshot(67.5), known(67.5))
    assert.equal(probe.kind, 'ocean')
    assert.equal(probe.side, side)
    assert.equal(probe.id, side < 0 ? 'N03' : 'T03')
    near(probe.birth, born)
    assert.equal(track(probe, 12.29), null)
    for (const t of [13, 99.87, 12.3, 44]) {
      near(track(probe, t).distanceTo(known(t)), 0)
      const band = snapshot(t).plates.find(p => p.side === side).bands[2]
      assert.equal(band.older.birth, 10)
      assert.equal(band.younger.birth, Math.min(15, t))
    }
    const ageAtCenter = inspect(snapshot(28), atRidge(u, 28).p)
    near(ageAtCenter.birth, 28)
  }
})

test('Ridge and transform motion are distinct, including the small-circle speed away from the pole equator', () => {
  const t = 50
  const equator = .45 * DEG * RADIUS
  for (const lat of [-30, 0, 43]) {
    const m = atRidge(Math.sin(lat * DEG), t)
    near(m.velocity.length(), equator * Math.cos(lat * DEG))
    near(Math.hypot(m.normal, m.along), m.velocity.length())
    assert.ok(m.normal > 0)
    near(m.p.dot(m.velocity), 0)
  }
  assert.ok(Math.abs(atRidge(.16, t).along) > 1)
  for (const [i, { active, traces }] of scars(snapshot(t)).entries()) {
    const [a,b] = active
    const p = point(a), tangent = pole.clone().cross(p).normalize()
    const m = motion(p, tangent, t)
    near(m.normal, 0)
    near(m.along, m.velocity.length())
    near(b[0]-a[0], Math.abs(transforms[i][0][0]-transforms[i][1][0]))
    assert.deepEqual(traces[0][1], a)
    assert.deepEqual(traces[1][0], b)
    assert.equal(section(a[1]).index, i + 1)
  }
})
test('Picking distinguishes the active connector, both material traces, and the moving ridge', () => {
  for (const t of [2.4, 70, 100]) {
    const frame = snapshot(t)
    for (const [i,[a,b]] of transforms.entries()) {
      // The midpoint is constructed from the two transported ridge tips,
      // independently of the function which describes the active fault.
      const west = Math.min(a[0], b[0]) + t*.06*DEG
      const east = Math.max(a[0], b[0]) + t*.06*DEG
      const middle = point([(west+east)/2,a[1]])
      const tf = boundaryAt(frame,middle,.0001)
      assert.equal(tf.kind,'transform')
      assert.equal(tf.segment,i)
      near(boundaryMotion(tf,t).normal,0)
      near(track(tf,t).distanceTo(middle),0)
      for (const side of [-1,1]) {
        const birth = .35*t
        const tip = point([(side < 0 ? west : east) - (t-birth)*.06*DEG,a[1]])
        const material = tip.clone().applyQuaternion(rotation(side,birth).invert()).applyQuaternion(rotation(side,t))
        const trace = boundaryAt(frame,material,.0001)
        assert.equal(trace.kind,'trace')
        assert.equal(trace.side,side)
        near(trace.birth,birth)
        near(track(trace,birth).distanceTo(tip),0)
        assert.equal(track(trace,birth-.001),null)
      }
    }
    const ridge = boundaryAt(frame,atRidge(.37,t).p,.001)
    assert.equal(ridge.kind,'ridge')
    assert.ok(boundaryMotion(ridge,t).normal > 0)
    near(track(ridge,0).distanceTo(atRidge(.37,0).p),0)
    assert.equal(boundaryAt(frame,point(chart(155,30)),.02),null)
  }
})

test('Intervals have a deterministic half-open boundary and never refer to future formation', () => {
  const frame = snapshot(70)
  for (const side of [-1,1]) {
    const at40 = atRidge(-.15,40).p.applyQuaternion(rotation(side,40).invert())
    const material = at40.applyQuaternion(rotation(side,70))
    const sample = inspect(frame,material)
    assert.equal(sample.id,side < 0 ? 'N09' : 'T09')
    assert.equal(sample.birth,40)
  }
  for (const u of [-.4,-.01,0,.1,.79]) {
    const p = inspect(frame,atRidge(u,70).p)
    assert.equal(p.side,1)
    assert.equal(p.birth,70)
    assert.equal(p.id,'T14')
  }
})

test('A source outline cannot cross itself or intrude on the other side of the starting rift', () => {
  function orientation([x,y],[a,b],[c,d]) {
    return (a-x)*(d-y)-(b-y)*(c-x)
  }
  for (const f of fragments) {
    for (const path of [f.ring, f.craton.slice(0,-1), f.inherited]) {
      for (let i=0; i<path.length; i++) {
        const a = path[i], b = path[(i+1)%path.length]
        for (let j=i+2; j<path.length; j++) {
          const c = path[j], d = path[(j+1)%path.length]
          if (orientation(a,b,c)*orientation(a,b,d) < 0)
            assert.ok(orientation(c,d,a)*orientation(c,d,b) >= 0)
        }
      }
    }
    for (const p of f.coast.slice(1,-1)) {
      const [x,u] = p, row = section(u)
      if (axes[row.index].includes(p)) {
        // Only the two deliberately shared flanks can touch the offshore axis.
        assert.equal(row.index, f.side < 0 ? 7 : 6)
        near(x,row.lon)
      } else assert.ok(f.side*(x-row.lon) > 0)
    }
  }
})
