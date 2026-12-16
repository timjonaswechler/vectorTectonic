import test from 'node:test'
import assert from 'node:assert/strict'
import { camera } from '../src/globe.js'
import { point, DEG } from '../src/sphere.js'

const view={width:500,height:300,radius:100,lat:0,lon:0}
const front = camera(view)
const at = (lon,lat) => point(lon*DEG,lat*DEG)

test('front hemisphere round-trips the pointer at oblique camera angles, clicks in space miss', () => {
  assert.equal(front.unproject(0,0),null)
  for(const [lon,lat] of [[0,0],[179,25],[-43,-86],[86,88]]) {
    const cam=camera({...view,lon:lon*DEG,lat:lat*DEG})
    for (const [x,y] of [[250,150],[345,152],[192,198],[250,50]]) {
      const p=cam.unproject(x,y)
      assert.ok(Math.abs(p.length()-1)<1e-10)
      const q=cam.project(p)
      assert.ok(q.z>=-1e-10 && Math.hypot(x-q.x,y-q.y)<1e-9)
    }
  }
})

test('the back is invisible, horizon-crossing fills close along an arc and lines do not bridge the back', () => {
  const hidden=[at(115,0),at(120,12),at(180,20)]
  assert.equal(front.path(hidden,true),'')
  const cut = [at(80,-10),at(106,-10),at(106,10),at(80,10)]
  assert.match(front.path(cut,true),/A100 100 0 [01] [01] .*Z$/)
  const line=front.path(cut)
  assert.equal(line.match(/M/g).length,2)
  assert.doesNotMatch(line,/A|Z/)
})

test('a surface can pass the dateline without a split when facing the camera', () => {
  const pacific=camera({...view,lon:Math.PI})
  const d=pacific.path([at(177,3),at(-177,2),at(-175,-7),at(178,-5)],true)
  assert.ok(d.startsWith('M') && d.endsWith('Z'))
  assert.doesNotMatch(d,/A|NaN|Infinity/)
})
