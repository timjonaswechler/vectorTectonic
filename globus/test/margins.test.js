import test from 'node:test'
import assert from 'node:assert/strict'
import { DEG, RADIUS, axes, chart, fragments } from '../src/scenario.js'
import { area, atRidge, bandRing, boundaryAt, boundaryMotion, coordinates, inspect,
  point, rotation, snapshot, track } from '../src/model.js'

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual-expected) < tolerance, actual+' vs '+expected)
}

test('At the north headland and south flank new ocean replaces the trailing margin, not the bay', () => {
  const start = snapshot(0), after = snapshot(70)
  for (const [x,lat,side] of [[-11,68,-1], [16,-35,1]]) {
    const site = point(chart(x,lat))
    const rock = inspect(start,site)
    assert.equal(rock.kind,'continent')
    assert.equal(rock.side,side)
    const shifted = track(rock,70)
    assert.equal(inspect(after,shifted).kind,'continent')
    const water = inspect(after,site)
    assert.equal(water.kind,'ocean')
    assert.ok(water.birth > 0 && water.birth < 70)
    near(track(water,water.birth).distanceTo(atRidge(rock.u,water.birth).p),0)
  }
  // Opposite walls of a single re-entrant bay and its floor are all on Noria.
  for (const [x,kind] of [[-32,'continent'],[-27,'inherited'],[-22,'continent']]) {
    const p = point(chart(x,53))
    const sample = inspect(start,p)
    assert.equal(sample.kind,kind)
    assert.equal(sample.side,-1)
    for (const t of [9,100,70,0]) {
      const expected = p.clone().applyQuaternion(rotation(-1,t))
      near(track(sample,t).distanceTo(expected),0)
      assert.equal(inspect(snapshot(t),expected).kind,kind)
    }
  }
})

test('Stationary old crust vanishes at the moving trench, with an exact time and reversible tracking', () => {
  // The constant baseline drives turn by 13.2° and 22.8° in 80 Myr.
  for (const [x,lat,side] of [[-53.2,58,-1],[76.8,10,1]]) {
    const p = point(chart(x,lat))
    const sample = inspect(snapshot(20),p)
    assert.equal(sample.kind,'exterior')
    assert.equal(sample.toward,side)
    near(sample.arrival,80)
    const front = boundaryAt(snapshot(80),p,1e-7)
    assert.equal(front.kind,'trench')
    assert.equal(front.side,side)
    const {normal,along,velocity} = boundaryMotion(front,80)
    assert.ok(normal < 0)
    near(Math.hypot(normal,along),velocity.length())
    near(velocity.length(),Math.cos(lat*DEG)*RADIUS*DEG*(side===1 ? .285 : .165))
    near(track(front,80).distanceTo(track(sample,80)),0)
    assert.equal(track(sample,80.001),null)
    near(track(sample,79.999).distanceTo(p),0)
    assert.equal(inspect(snapshot(79.999),p).kind,'exterior')
    assert.equal(inspect(snapshot(80.001),p).kind,'inherited')
    near(track(sample,0).distanceTo(p),0)
  }
  for (const lon of [-179,179]) {
    const sample = inspect(snapshot(0),point(chart(lon,0)))
    assert.equal(sample.kind,'exterior')
    assert.equal(sample.arrival,null)
    near(coordinates(track(sample,100))[0],lon*DEG)
  }
})

test('The three plates meet at each Euler pole, without a gap or a spurious velocity', () => {
  for (const u of [-1,1]) {
    const p = point([0,u])
    for (const t of [0,70,100]) {
      const frame = snapshot(t)
      for (const plate of frame.plates) {
        near(point(plate.trench.at(u>0 ? -1 : 0)).distanceTo(p),0)
      }
      const sample = inspect(frame,p)
      assert.equal(sample.kind,'pole')
      near(track(sample,t).distanceTo(p),0)
      assert.equal(boundaryAt(frame,p,.0001),null)
      const close = atRidge(u*.9999999,t)
      assert.ok(close.velocity.length() < .04 && close.normal > 0)
    }
  }
})

test('All generated strips balance only the exterior crust swept by the two trenches', () => {
  const old = area(snapshot(0).exterior)
  const rigid = fragments.reduce((a,f) => a + area(f.ring) + area(f.inherited),0)
  for (const t of [0,.001,4.99,5,39.4,70,100]) {
    const frame = snapshot(t)
    let fresh = 0
    for (const plate of frame.plates) {
      for (const b of plate.bands) for (const k of axes.keys()) fresh += area(bandRing(b,k))
      near(area(plate.swept),Math.abs(plate.turn)*2*RADIUS**2,1e-5)
    }
    near(fresh,frame.formedArea,1e-5)
    near(fresh,frame.consumedArea,1e-5)
    near(fresh,old-area(frame.exterior),1e-5)
    near(fresh+rigid+area(frame.exterior),4*Math.PI*RADIUS**2,1e-5)
    if (t>0) assert.ok(fresh > frame.basinArea)
  }
})

// Independently intersect each *closed ring*, including both parts of the
// unwrapped outer plate, then walk a complete small circle once around Earth.
function intervals(ring, u, shift = 0) {
  const xs = []
  let a = ring.at(-1)
  for (const b of ring) {
    if ((a[1] > u) !== (b[1] > u)) xs.push(shift + a[0] + (b[0]-a[0])*(u-a[1])/(b[1]-a[1]))
    a = b
  }
  xs.sort((a,b) => a-b)
  assert.equal(xs.length%2,0)
  const pairs = []
  for (let i=0; i<xs.length; i+=2) pairs.push([xs[i],xs[i+1]])
  return pairs
}

test('Independent polygon slices tile every tested parallel once, including bays and both extensions', () => {
  for (const t of [0,.1,15,70,100]) {
    const frame = snapshot(t)
    const rings = frame.plates.flatMap(p => [
      [p.fragment.ring,p.turn,'continent'],[p.fragment.inherited,p.turn,'inherited'],
      ...p.bands.flatMap(b => axes.map((_,k) => [bandRing(b,k),0,'ocean']))
    ])
    for (const lat of [-89.99,-73,-46,-36.3,-32.2,-31.1,-30.9,-27,-14.5,2,17,28,37,49,53,
      54.3,56.2,58,61.9,62.1,64.5,67.1,69.8,71,79,85,89.99]) {
      const u = Math.sin(lat*DEG)
      const [[east,west]] = intervals(frame.exterior,u)
      let cursor = west - 2*Math.PI
      const pieces = rings.flatMap(([ring,shift,kind]) =>
        intervals(ring,u,shift).map(([a,b]) => [a,b,kind])).sort((a,b) => a[0]-b[0])
      for (const [a,b,kind] of pieces) {
        near(a,cursor)
        if (b-a > 1e-8) {
          const hit = inspect(frame,point([(a+b)/2,u]))
          assert.equal(hit.kind === 'craton' ? 'continent' : hit.kind,kind)
        }
        cursor=b
      }
      near(cursor,east)
    }
  }
})

test('Generated deformation stays on real continental crust outside the cratons', () => {
  const start=snapshot(0)
  for (const t of [20,38,51,70,100]) {
    const frame=snapshot(t)
    for (const p of frame.plates) {
      for (const {ring} of p.ranges) {
        assert.ok(area(ring)>0)
        let a=ring.at(-1)
        for (const b of ring) {
          for (let k=0; k<=4; k++) {
            const q=point([a[0]+(b[0]-a[0])*k/4,a[1]+(b[1]-a[1])*k/4])
            const rock=inspect(start,q)
            assert.equal(rock.kind,'continent')
            assert.equal(rock.side,p.side)
            assert.equal(rock.belt,false)
          }
          a=b
        }
        const left=ring[1], right=ring.at(-1)
        const inside=point([(left[0]+right[0])/2+p.turn,left[1]])
        assert.equal(inspect(frame,inside).belt,true)
      }
    }
  }
})
