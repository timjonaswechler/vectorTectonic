import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { area, DEG, distance, point, R, rotate } from '../src/sphere.js'
import { rigid } from '../src/rigid.js'
import { components, motion } from '../src/motion.js'

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a-b) < tol, `${a} ≠ ${b}`)

test('octant, winding and distances across the dateline', () => {
  const triangle = [point(0,0), point(Math.PI/2,0), point(0,Math.PI/2)]
  near(area(triangle), Math.PI*R*R/2, 1e-7)
  near(area(triangle.reverse()), -Math.PI*R*R/2, 1e-7)
  near(distance(point(179*DEG,0), point(-179*DEG,0)), 2*DEG*R)
})

test('positive rotation around the north pole carries the equator east and leaves the pole fixed', () => {
  const pole = new Vector3(0,1,0)
  const p = rotate(point(0,0), pole, Math.PI/2)
  near(p.distanceTo(new Vector3(1,0,0)), 0)
  near(rotate(pole,pole,-1.7).distanceTo(pole), 0)
  near(rotate(p,pole,-Math.PI/2).distanceTo(point(0,0)), 0)
})

test('elapsed time and signed mm/year determine the angle and preserve all six distances', () => {
  for (const lat of [-90,-70,0,35,90]) for (const speed of [-60,0,60]) {
    const s = rigid({ lon:31, lat, speed, time:75 })
    near(s.angle * R, speed*75)
    near(s.current, s.original, 1e-7)
    near(s.drift, 0)
    near(s.track.at(-1).distanceTo(s.material(0.65,0.6)), 0)
    near(s.speedHere * 75, s.track.slice(1).reduce((sum,p,i) => sum + distance(s.track[i],p), 0), 0.01)
    for (const p of s.moved) near(p.length(),1)
  }
})

const base = { speedA: 20, speedB: 30, bearingA: 180, bearingB: 0, bend: 0, probe: 0 }

test('a straight meridian at the equator distinguishes opening, closing and pure slip', () => {
  const opening = motion(base)
  near(opening.here.opening, 50)
  near(opening.here.slip, 0)
  near(motion({...base, bearingA:0, bearingB:180}).here.opening, -50)
  for (const q of motion({...base, bearingA:-90, bearingB:90}).edge) {
    near(q.slip, 50)
    near(q.opening, 0)
  }
})

test('a common rotation cancels, swapping plates reverses both components', () => {
  const scene = motion({...base, bend:-15, bearingB:56})
  for (const q of scene.edge) {
    const same = components(q.p, q.tangent, scene.axisA, scene.axisA)
    near(same.opening, 0)
    near(same.slip, 0)
    const reverse = components(q.p, q.tangent, scene.axisB, scene.axisA)
    near(reverse.opening,-q.opening)
    near(reverse.slip,-q.slip)
    near(q.opening**2+q.slip**2, q.relative.lengthSq())
  }
})

test('the same spin pair opens one end of a bent boundary while closing the other', () => {
  const s = motion({...base, bend:14, bearingA:-90, bearingB:90})
  assert.ok(s.edge[0].opening < -30 && s.edge.at(-1).opening > 30)
  near(s.here.opening,0)
  // Independent tangent from neighbouring points, including the cos(latitude) term.
  for (const q of [-0.93, -0.5, 0, 0.41, 0.9]) {
    const t = s.station(q+1e-5).p.sub(s.station(q-1e-5).p).normalize()
    near(t.distanceTo(s.station(q).tangent),0)
  }
})
