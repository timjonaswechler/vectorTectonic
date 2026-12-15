import test from 'node:test'
import assert from 'node:assert/strict'
import { belt, beltPoint, EXTENT, SPLIT } from '../src/belt.js'
import { distance } from '../src/sphere.js'

const base = { time:115, end:40, spacing:240, phase:0 }
const near = (a,b,tol=1e-7) => assert.ok(Math.abs(a-b) < tol, `${a} ≠ ${b}`)

test('no inherited mountain at t=0 and no artificial seam during uniform growth', () => {
  const start = belt({...base,time:0})
  assert.equal(start.lower.area+start.upper.area,0)
  for (const time of [1,20,40]) {
    const s = belt({...base,time})
    near(s.lower.width(SPLIT),s.upper.width(SPLIT))
    near(s.lower.area+s.upper.area, 4/3*EXTENT*4*time)
  }
})

test('old and active records diverge only after the local stop', () => {
  const a = belt({...base,time:40}), b = belt({...base,time:41})
  assert.ok(b.lower.area < a.lower.area && b.upper.area > a.upper.area)
  near(b.lower.width(0),158)
  near(b.upper.width(SPLIT),164*(1-(280/800)**2))
  const c = belt({...base,time:41,end:60})
  assert.ok(c.lower.area > a.lower.area)
  near(c.upper.area,b.upper.area)
})

test('a narrow surviving patch has an analytic area even when no sample falls inside it', () => {
  // At t=115 the relict has w(y)=10-y²/400, supported on [-200,200].
  for (const spacing of [20,85,180,240,360,560,1200]) {
    for (let phase=0;phase<=100;phase+=5) {
      const s = belt({...base,spacing,phase})
      near(s.lower.area, 400*10*2/3)
      assert.ok(s.lower.curve.some(p => p.w > 9.99))
      near(s.lower.curve.at(-1).w,0)
      assert.ok(s.upper.curve[0].w > 400)
    }
  }
})

test('the deliberately mixed control is phase-sensitive and can invent a vanished patch', () => {
  const a = belt(base), b = belt({...base,phase:60})
  assert.ok(b.apparent > 2*a.apparent)
  near(a.apparent,belt({...base,phase:100}).apparent)
  const lost = belt({...base,time:120})
  near(lost.lower.area,0)
  assert.ok(lost.apparent > 1000)
  assert.ok(lost.upper.area > 0)
})

test('belt material co-rotates with its plate, changing only the observation grid has no physical effect', () => {
  const span = time => distance(beltPoint(20,-530,time),beltPoint(-120,700,time))
  near(span(0),span(73))
  assert.throws(() => belt({...base,spacing:0}),RangeError)
})

test('the resolved vector outline stays identical for sub-cell grid shifts and refinement', () => {
  const ref = belt(base)
  for (const phase of [1,15,37,77]) for (const spacing of [20,130,360]) {
    const s = belt({...base,phase,spacing})
    assert.deepEqual(s.lower.curve,ref.lower.curve)
    assert.deepEqual(s.upper.curve,ref.upper.curve)
  }
})
test('before the stop a chord can only omit area from the concave reference', () => {
  const b=belt({...base,time:20})
  // Reference integral on [-800,280] is 64152. Trapezoids on this grid give 62856.
  near(b.comparison.extra,0)
  near(b.comparison.missed,1296)
  assert.ok(b.comparison.pieces.every(p=>p.kind==='missed'))
})

test('after complete loss, the artificial triangle has a 180 km base and 120 km height', () => {
  const b=belt({...base,time:120})
  near(b.comparison.extra,180*120/2)
  near(b.comparison.missed,0)
  assert.ok(b.comparison.pieces.every(p=>p.kind==='extra'))
})

test('overlap, excess and omissions are distinct even when the signed error nearly cancels', () => {
  const b=belt({...base,phase:40})
  assert.ok(b.comparison.extra>Math.abs(b.error) && b.comparison.missed>0)
  for(const time of [0,20,40,41,95,115,119,120]) for(const phase of [0,18,40,49,50,80]) {
    const s=belt({...base,time,phase})
    near(s.comparison.extra-s.comparison.missed,s.error)
    assert.ok(s.comparison.extra<=s.apparent+1e-6 && s.comparison.missed<=s.lower.area+1e-6)
    for(const piece of s.comparison.pieces) for(const p of piece.rows) {
      assert.ok(p.y<=SPLIT && p.inner>=0 && p.outer>=p.inner)
      near(piece.kind==='extra'?p.inner:p.outer,s.lower.width(p.y))
    }
  }
})
test('the map marks only excess and missed areas in the southern comparison', async () => {
  const {drawBelt}=await import('../src/draw-belt.js')
  const {camera,paint}=await import('../src/globe.js')
  const cam=paint(camera({width:560,height:560,lon:0.1,lat:0,radius:1500}))
  const render=time=>drawBelt(cam,belt({...base,time}),true,{...base,time,coarse:true})
  const early=render(20)
  assert.doesNotMatch(early,/url\(#excess\)/)
  assert.match(early,/url\(#missed\)/)
  const late=render(120)
  assert.match(late,/url\(#excess\)/)
  assert.doesNotMatch(late,/url\(#missed\)/)
})
