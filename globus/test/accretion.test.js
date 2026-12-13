import test from 'node:test'
import assert from 'node:assert/strict'
import { DEG, RADIUS, speeds } from '../src/scenario.js'
import { area, atTrench, boundaryAt, boundaryMotion, contains, coordinates, inspect, point, snapshot, track } from '../src/model.js'
import { baseline, Simulation } from '../src/simulation.js'
import { collisionBelt, sectionAt } from '../src/collision.js'
import { milestones } from '../src/subduction.js'

const material={basal:1.3,rear:.25}
const run=baseline.withBlock(-2).withMaterial(material)
const {attachedAt:join,openedAt:jump}=run.transfer
const u=Math.sin(48*DEG)
const near=(a,b,tol=1e-8)=>assert.ok(Number.isFinite(a) && Math.abs(a-b)<tol,a+' vs '+b)
const at=(t,r=run)=>snapshot(t,r)
const rear=f=>f.plates[0].incoming.filter(q=>q.source.rear)
const events=f=>f.events.filter(e=>['accretion','jump'].includes(e.type))
const sum=pieces=>pieces.reduce((v,p)=>v+area(p.ring),0)

test('Welding requires both complete contact and sufficient continental shortening',()=>{
  const {block}=run
  const lock=run.reached(-1,block.lock)
  const target=material.basal*area(block.original.ring)
  assert.ok(lock<join && join<jump && jump<100)
  assert.ok(at(lock).impact.continental<target)
  assert.ok(at(join-1e-4).impact.continental<target)
  near(at(join).impact.continental,target)
  near(at(jump).impact.continental,target)
  near(at(100).impact.continental,target)
  const weak=run.withMaterial({...material,basal:1})
  assert.ok(at(lock-.01,weak).impact.continental>block.original.area)
  near(weak.transfer.attachedAt,lock)
  assert.deepEqual(events(at(100,weak)).map(e=>e.type),['accretion','jump'])
  // No prescribed date. A later impact or a stronger base can prevent transfer.
  for (const r of [run.withBlock(0),run.withMaterial({...material,basal:4}),run.withDrive(86,-1,0)]) {
    assert.equal(r.transfer.attachedAt,null)
    assert.equal(r.transfer.openedAt,null)
    assert.deepEqual(events(at(100,r)),[])
    assert.equal(at(100,r).impact.owner,'exterior')
  }
  for (const m of [{basal:0,rear:1},{basal:2,rear:0},{basal:NaN,rear:1},{basal:5},{...material,rear:Infinity}]) {
    assert.throws(()=>run.withMaterial(m),RangeError)
  }
  assert.equal(new Simulation([],null,material).transfer,null)
})

test('An attached continent can remain on a quiet margin despite continued loading',()=>{
  const held=run.withMaterial({...material,rear:2})
  near(held.transfer.attachedAt,join)
  assert.equal(held.transfer.openedAt,null)
  const f=at(100,held),w=f.plates[0]
  assert.equal(f.impact.owner,'Noria')
  assert.equal(w.held,true)
  assert.equal(w.speed,0)
  assert.equal(w.factor,1)
  near(f.impact.deficit,(100-join)*speeds[0])
  assert.equal(f.impact.rearArea,0)
  assert.equal(w.rearConsumedArea,0)
  assert.equal(atTrench(-1,u,100,held).phase,'passive')
  assert.ok(rear(f).every(q=>q.source.shielded && !q.history.length &&
    milestones(q.source,held).every(e=>e.t===null)))
  assert.deepEqual(events(f).map(e=>e.type),['accretion'])
})

test('Changing the drive pauses loading and delays the actual cut without adding fictitious crust',()=>{
  const width=area(run.block.original.ring)/(RADIUS**2*(run.block.north-run.block.south))
  near(jump-join,material.rear*width/speeds[0])
  const pause=run.withDrive(join+1,-1,0).withDrive(join+5,-1,1).withDrive(join,1,0)
  near(pause.transfer.openedAt,jump+4)
  near(at(join+1,pause).impact.deficit,at(join+4,pause).impact.deficit)
  for (const t of [join+1,join+5,jump+4]) {
    const f=at(t,pause),start=at(join,pause)
    near(f.formedArea,start.formedArea)
    near(f.shortenedArea,start.shortenedArea)
    near(f.consumedArea,start.consumedArea)
    assert.equal(f.plates[0].rearConsumedArea,0)
    assert.equal(f.impact.rearArea,0)
  }
  assert.ok(at(jump+4.1,pause).plates[0].rearConsumedArea>0)
  const stopped=run.withDrive(join,-1,0)
  assert.equal(stopped.transfer.openedAt,null)
  assert.equal(at(100,stopped).impact.deficit,0)
  const stopAtJump=run.withDrive(jump,-1,0)
  assert.equal(stopAtJump.transfer.openedAt,jump)
  assert.equal(at(100,stopAtJump).plates[0].rearConsumedArea,0)
  assert.equal(stopAtJump.rearReached(0,{crossing:true}),null)
  near(stopAtJump.withDrive(99,-1,1).rearReached(0,{crossing:true}),99)
  const fast=run.withDrive(0,-1,2)
  near(fast.transfer.attachedAt,join/2)
  near(fast.transfer.openedAt,jump/2)
})

test('An event at the time limit is reported once, but a slower drive cannot trigger it early',()=>{
  for (const [type,key] of [['accretion','attachedAt'],['jump','openedAt']]) {
    // Stretch a known path so its last event falls exactly on the final tick.
    const factor=run.transfer[key]/100
    const exact=run.withDrive(0,-1,factor)
    assert.equal(exact.transfer[key],100)
    assert.equal(events(at(100,exact)).filter(e=>e.type===type).length,1)
    assert.equal(events(at(99.99999,exact)).filter(e=>e.type===type).length,0)
    assert.equal(at(100,exact).plates[0].rearConsumedArea,0)
    assert.equal(exact.withDrive(0,-1,factor-1e-7).transfer[key],null)
  }
})

test('Transfer preserves plate material in place. A point picked later can be traced back across the suture event',()=>{
  const {B,F}=sectionAt(run.block,u),initial=point([(B+F)/2,u])
  const old=inspect(at(0),initial)
  assert.equal(old.kind,'microcontinent')
  assert.equal(old.side,0)
  for (const t of [join-1e-5,join,jump]) near(track(old,t,run).distanceTo(initial),0)
  const end=track(old,100,run),picked=inspect(at(100),end)
  assert.equal(picked.side,-1)
  assert.equal(picked.id,old.id)
  near(picked.local,old.local)
  near(coordinates(end)[0]-old.local,run.turn(-1,100)-run.turn(-1,join))
  near(track(picked,0,run).distanceTo(initial),0)
  near(track(picked,join,run).distanceTo(initial),0)
  const before=at(join-1e-5),welded=at(join)
  assert.deepEqual(before.impact.ring,welded.impact.ring)
  assert.equal(before.impact.lines.suture.length,0)
  assert.equal(welded.impact.lines.continent.length,0)
  assert.equal(welded.impact.lines.suture.length,1)
  assert.equal(welded.impact.lines.rear.length,1)
  // Moving the polygon into the upper plate is a transfer, not consumption.
  near(area(before.exterior)-area(welded.exterior),area(welded.impact.ring)+
    welded.consumedArea-before.consumedArea,1e-5)
})

test('The fossil trace moves with M1 but has no relative velocity. Only the new trench converges',()=>{
  const {B,F}=sectionAt(run.block,u)
  const old=boundaryAt(at(join-1),point([B,u]),1e-7)
  assert.equal(old.kind,'trench')
  const suture=boundaryAt(at(join),point([B,u]),1e-7)
  const outer=boundaryAt(at(join),point([F,u]),1e-7)
  assert.equal(suture.kind,'suture')
  assert.equal(outer.kind,'rear')
  for (const probe of [suture,outer]) {
    assert.equal(track(probe,join-.01,run),null)
    near(boundaryMotion(probe,join,run).normal,0)
    assert.equal(boundaryAt(at(100),track(probe,100,run),1e-7).kind,probe.kind)
  }
  near(track(old,100,run).distanceTo(track(suture,100,run)),0)
  near(boundaryMotion(old,100,run).normal,0)
  near(boundaryMotion(suture,100,run).normal,0)
  assert.ok(boundaryMotion(outer,100,run).normal<0)
  near(track(outer,100,run).distanceTo(atTrench(-1,u,100,run).p),0)
  for (const [[a,y],[b]] of at(100).impact.offsets) {
    const p=point([(a+b)/2,y]),probe=boundaryAt(at(100),p,1e-7)
    assert.equal(probe.kind,'shear')
    near(track(probe,100,run).distanceTo(p),0)
  }
})

test('Rear ocean preserves its isochrons, then splits under its own clock and archives only swept material',()=>{
  const start=rear(at(0)),next=rear(at(jump)),end=rear(at(100))
  assert.ok(start.length && end.some(q=>q.history.some(e=>e.type==='split')))
  for (const [i,q] of next.entries()) {
    assert.deepEqual(q.parts,start[i].parts)
    assert.equal(q.source.id,start[i].source.id)
    assert.equal(q.source.shielded,false)
    assert.equal(q.consumedArea,0)
    assert.ok(q.history.every(e=>e.t===jump))
    const {parts,retired,source,history}=end[i]
    near(sum(parts)+sum(retired),area(source.original.ring),1e-5)
    assert.ok(retired.every(p=>p.from>=jump && p.to>=p.from))
    assert.ok(history.every(e=>e.t>=jump))
    const first=milestones(start[i].source,run)[0]
    if (history.length) near(first.t,history[0].t)
    else assert.equal(first.t,null)
  }
  const {F}=sectionAt(run.block,u)
  const place=point([F-.5*DEG,u]),probe=inspect(at(0),place)
  assert.match(probe.id,/^WR-/)
  assert.ok(Number.isFinite(probe.formed))
  near(inspect(at(jump+.1),place).formed,probe.formed)
  near(probe.arrival,jump+.5*DEG/speeds[0])
  near(track(probe,probe.arrival,run).distanceTo(place),0)
  assert.equal(track(probe,probe.arrival+.01,run),null)
  assert.equal(inspect(at(probe.arrival+.01),place).kind,'microcontinent')
})

test('Both old belts erode after welding. The rear belt grows only from new subduction and stays on M1',()=>{
  const welded=at(join).impact,first=at(jump).impact,f=at(100),end=f.impact
  assert.ok(welded.landArea>first.landArea && first.landArea>end.landArea)
  assert.ok(welded.blockArea>first.blockArea && first.blockArea>end.blockArea)
  assert.equal(first.rearArea,0)
  assert.ok(end.rearArea>0)
  const pause=run.withDrive(96,-1,0)
  assert.ok(at(100,pause).impact.rearArea<at(96,pause).impact.rearArea)
  near(at(100,pause).plates[0].rearConsumedArea,at(96,pause).plates[0].rearConsumedArea)
  for (const r of [run,run.withDrive(0,-1,2)]) {
    const m=at(100,r).impact
    for (const {u:y,F,B} of m.rows.slice(1,-1)) {
      for (let i=0;i<20;i++) {
        const x=F+(B-F)*(i+.5)/20
        const hits=[...m.blockBelts,...m.rearBelts].filter(b=>!b.level && contains(b.ring,x,y))
        assert.ok(hits.length<=1)
        if (hits.length) {
          assert.ok(contains(m.ring,x,y))
          assert.equal(collisionBelt(m,x,y).side,hits[0].side)
        }
      }
    }
  }
})

test('Direct seeks, rewinds and unrelated interventions reproduce the same margin and material history',()=>{
  const other=run.withDrive(86,1,0).withDrive(89.25,1,1.9).withDrive(94.5,1,1)
  const end=at(100)
  for (const t of [100,89,20,99,join,jump,100]) {
    const expected=at(t),f=at(t,other)
    near(f.impact.landArea,expected.impact.landArea)
    near(f.impact.rearArea,expected.impact.rearArea)
    near(f.plates[0].rearConsumedArea,expected.plates[0].rearConsumedArea)
    near(f.impact.shift,expected.impact.shift)
    assert.deepEqual(events(f).map(e=>e.type),events(expected).map(e=>e.type))
    for (const [i,item] of rear(f).entries()) {
      const match=rear(expected)[i]
      assert.deepEqual(item.parts.map(p=>p.id),match.parts.map(p=>p.id))
      assert.deepEqual(item.history.map(e=>e.id),match.history.map(e=>e.id))
      item.history.forEach((e,j)=>near(e.t,match.history[j].t))
    }
  }
  assert.deepEqual(at(100).impact,end.impact)
  assert.deepEqual(rear(at(100)),rear(end))
  assert.deepEqual(run.withBlock(null).withBlock(-2).material,material)
})
