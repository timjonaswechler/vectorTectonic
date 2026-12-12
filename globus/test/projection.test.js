import test from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { chart, DEG, fragments } from '../src/scenario.js'
import { basis, point, snapshot } from '../src/model.js'
import { projection } from '../src/projection.js'
import { createSurface } from '../src/surface.js'

function lookingAt(lon,lat,radius=300) {
  const orientation = new Quaternion().setFromAxisAngle(new Vector3(1,0,0),lat*DEG)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-lon*DEG))
    .multiply(basis.clone().invert())
  return projection({width:955.75,height:642.5,cx:477.875,cy:321.25,radius,orientation})
}

test('Fractional SVG coordinates and inverse picks agree after rotations and extreme zoom', () => {
  for (const [lon,lat] of [[4,14],[-29,58],[175,5],[0,-90],[-75,85]]) {
    for (const radius of [160,302.15,3600]) {
      const view=lookingAt(lon,lat,radius)
      const center=point(chart(lon,lat))
      assert.ok(center.distanceTo(view.spherePoint(view.cx,view.cy))<1e-12)
      for (let a=0; a<360; a+=17) {
        const x=view.cx+.999*radius*Math.sin(a*DEG)
        const y=view.cy+.999*radius*Math.cos(a*DEG)
        const p=view.screen(view.spherePoint(x,y))
        assert.ok(Math.hypot(p.x-x,p.y-y)<1e-8)
      }
      assert.equal(view.spherePoint(view.cx+radius+1,view.cy),null)
    }
  }
})

test('Polygons cross the horizon on arcs, open lines stop there and hidden land disappears', () => {
  const view=lookingAt(0,0)
  const crossing=[chart(72,-30),chart(105,-30),chart(105,20),chart(72,20)]
  for (const ring of [crossing, crossing.slice().reverse()]) {
    const d=view.path(ring,0,true)
    assert.equal(d.match(/A/g).length,1)
    assert.match(d,/A300 300 0 0 [01] /)
    assert.ok(d.endsWith('Z'))
    assert.doesNotMatch(view.path(ring),/A|Z/)
  }
  for (const f of fragments) {
    assert.equal(lookingAt(180,0).path(f.ring,0,true),'')
    const normal=view.path(f.ring,0,true)
    assert.match(normal,/^M[^A]+Z$/)
    assert.ok(lookingAt(0,0,3600).path(f.ring,0,true).length>normal.length)
  }
})

test('SVG stays finite, including pole-to-pole silhouettes, both poles and an entirely hidden basin', () => {
  const svg={ setAttribute() {} }
  const draw=createSurface(svg)
  const layers={ origin:true, grid:true, motion:true, labels:true, edges:true, cores:true, belts:true, age:true }
  for (const [lon,lat] of [[0,0],[90,0],[-90,0],[180,0],[0,90],[0,-90],[-41,60],[137,-38]]) {
    const view=lookingAt(lon,lat)
    for (const t of [0,.001,70,100]) {
      draw(view,snapshot(t),layers,null)
      assert.doesNotMatch(svg.innerHTML,/NaN|Infinity|undefined|<image\b|<canvas\b/)
      assert.ok(svg.innerHTML.includes('data-kind="exterior"'))
      const landCount=svg.innerHTML.match(/data-kind="continent"/g)?.length ?? 0
      if (lon===180) assert.equal(landCount,0)
      if (lat===0 && lon===0) assert.equal(landCount,2)
    }
  }
})
