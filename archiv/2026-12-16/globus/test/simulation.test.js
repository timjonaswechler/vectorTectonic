import test from 'node:test'
import assert from 'node:assert/strict'
import { DEG, RADIUS, axes, chart } from '../src/scenario.js'
import { baseline, Simulation } from '../src/simulation.js'
import { area, atRidge, atTrench, bandRing, firstDeformation, inspect, point, section, snapshot, track } from '../src/model.js'
import { profile, bareMargin, advanceMargin, rangesFor, mountainAt } from '../src/orogeny.js'

function near(a,b,tol=1e-8) {
  assert.ok(Math.abs(a-b)<tol, a+' ≠ '+b)
}
const both = (run,t,factor)=>run.withDrive(t,-1,factor).withDrive(t,1,factor)
const width = (p,s)=>mountainAt(p,s.site.x,s.site.u)?.width || 0

test('No drive at time zero produces no crust, uplift, subduction or basin links',()=>{
  const idle=both(baseline,0,0)
  const frame=snapshot(100,idle)
  assert.deepEqual(frame.events,[])
  assert.equal(frame.formedArea,0)
  assert.equal(frame.consumedArea,0)
  assert.ok(!frame.connected && !frame.spreading)
  for (const p of frame.plates) {
    assert.equal(p.turn,0)
    assert.equal(p.mountainArea,0)
    assert.equal(p.firstUplift,null)
    assert.deepEqual(p.bands,[])
    assert.deepEqual(p.ranges,[])
    assert.ok(p.samples.every(s=>!s || (!s.load && !s.convergence && s.since===null)))
    near(atTrench(p.side,.3,100,idle).normal,0)
  }
  near(atRidge(0,100,idle).normal,0)
  assert.equal(inspect(frame,point(chart(-53.2,58))).arrival,null)
})

test('Independent uplift times follow geometry and accumulated motion, not the clock',()=>{
  const normal=snapshot(100)
  const delayed=baseline.withDrive(0,-1,0).withDrive(20,-1,1)
  const fast=baseline.withDrive(0,-1,2)
  const west=normal.plates[0]
  for (const [run,t] of [[baseline,west.firstUplift],[delayed,west.firstUplift+20],[fast,west.firstUplift/2]]) {
    const before=snapshot(t-1e-5,run), at=snapshot(t,run), after=snapshot(t+.5,run)
    assert.equal(before.plates[0].firstUplift,null)
    assert.equal(before.plates[0].mountainArea,0)
    near(at.plates[0].firstUplift,t)
    assert.ok(after.plates[0].mountainArea>0)
    const beginnings=snapshot(100,run).events.filter(e=>e.type==='uplift')
    assert.equal(beginnings.length,2)
    near(beginnings.find(e=>e.side===1).t,normal.plates[1].firstUplift)
    near(beginnings.find(e=>e.side===-1).t,t)
  }
  near(snapshot(40,fast).plates[0].mountainArea,snapshot(100,delayed).plates[0].mountainArea)
  const eastOnly=snapshot(100,baseline.withDrive(0,-1,0))
  assert.equal(eastOnly.plates[0].ranges.length,0)
  near(eastOnly.plates[1].mountainArea,normal.plates[1].mountainArea)
  near(eastOnly.center,eastOnly.plates[1].turn/2)
})

test('Stopping exactly at the local onset cannot erode a mountain with zero area',()=>{
  for (const event of snapshot(100).events.filter(e=>e.type==='uplift')) {
    const run=baseline.withDrive(event.t,event.side,0)
    const end=snapshot(100,run)
    const p=end.plates.find(p=>p.side===event.side)
    assert.equal(p.mountainArea,0)
    assert.equal(end.events.some(e=>e.type==='erosion' && e.side===event.side),false)
    assert.ok(p.samples.some(s=>s?.site.u===event.u && s.site.x===event.local))
    const restarted=snapshot(100,run.withDrive(85,event.side,1))
    assert.ok(restarted.plates.find(p=>p.side===event.side).mountainArea>0)
  }
})

test('A synthetic coast, offshore distance and obliquity determine the first local response',()=>{
  // Rectangular continent outside the supplied example. The trench is
  // offset by d degrees at the equator and bends by k radians per unit u.
  function equator(d,k=0) {
    const sites=profile({
      side:-1, craton:[],
      ring:[chart(0,-6),chart(9,-6),chart(9,6),chart(0,6)],
      trench:[[-d*DEG-k,-1],[-d*DEG+k,1]]
    })
    const samples=advanceMargin(bareMargin(sites),.1*DEG,0,35)
    return {sample:samples.find(s=>s && s.site.u===0),ranges:rangesFor(samples)}
  }
  const nearCoast=equator(1),offshore=equator(3),oblique=equator(1,1)
  near(nearCoast.sample.since,10)
  near(offshore.sample.since,30)
  near(oblique.sample.since,10*Math.SQRT2)
  assert.ok(nearCoast.sample.load>offshore.sample.load)
  assert.ok(nearCoast.ranges.length>0)
  assert.deepEqual(equator(4).ranges,[])
})

test('Stopping and resuming a margin preserves residual relief and the original onset',()=>{
  const run=baseline.withDrive(50,-1,0).withDrive(80,-1,1)
  const [a,b,c,d]=[50,65,80,85].map(t=>snapshot(t,run).plates[0])
  const seed=a.samples.filter(Boolean).sort((s,r)=>r.load-s.load)[0]
  const atSeed=p=>p.samples.find(s=>s?.site===seed.site)
  for (const p of [b,c,d]) near(atSeed(p).since,seed.since)
  assert.ok(a.mountainArea>b.mountainArea && b.mountainArea>c.mountainArea && d.mountainArea>c.mountainArea)
  assert.ok(width(a,seed)>width(b,seed) && width(b,seed)>width(c,seed) && width(d,seed)>width(c,seed))
  near(atSeed(c).load,seed.load*Math.exp(-30/26))
  near(atSeed(c).convergence,seed.convergence)
  near(atSeed(d).load,atSeed(c).load+5*d.speed*seed.site.normal)
  assert.deepEqual(snapshot(100,run).events.filter(e=>e.side===-1).map(e=>e.type),
    ['started','uplift','stopped','erosion','started','rebuilding'])
})

test('A particular piece of rock remembers its first deformation through retreat and renewed uplift',()=>{
  const run=baseline.withDrive(50,-1,0).withDrive(80,-1,2)
  const p=snapshot(50,run).plates[0]
  const {site}=p.samples.find(s=>s?.since===p.firstUplift)
  const probe={local:site.x+40/site.scale,side:-1,u:site.u}
  const onset=firstDeformation(snapshot(100,run),probe)
  const covered=t=>Boolean(mountainAt(snapshot(t,run).plates[0],probe.local,probe.u))
  assert.ok(onset>p.firstUplift && onset<50)
  near(firstDeformation(snapshot(50,run),probe),onset)
  assert.equal(covered(onset-1e-5),false)
  assert.equal(covered(onset),true)
  assert.equal(covered(80),false)
  assert.equal(covered(100),true)
  assert.equal(firstDeformation(snapshot(30,run),probe),null)
})

test('Identical final plate positions can have different mountains and seafloor ages',()=>{
  const early=baseline.withDrive(0,-1,2).withDrive(50,-1,0)
  const late=baseline.withDrive(0,-1,0).withDrive(50,-1,2).withDrive(100,-1,0)
  const a=snapshot(100,early), b=snapshot(100,late)
  for (const key of ['opening','formedArea','consumedArea','center']) near(a[key],b[key])
  assert.deepEqual(a.exterior,b.exterior)
  assert.deepEqual(a.plates.map(p=>p.speed),b.plates.map(p=>p.speed))
  assert.ok(a.plates[0].mountainArea<b.plates[0].mountainArea/3)
  near(a.plates[1].mountainArea,b.plates[1].mountainArea)
  near(b.plates[0].firstUplift-a.plates[0].firstUplift,50)
  const q=point([section(0).lon+a.center+8*DEG,0])
  const old=inspect(a,q), young=inspect(b,q)
  assert.equal(old.kind,'ocean')
  assert.equal(young.kind,'ocean')
  near(old.local,young.local)
  near(old.birth,2*(22.5-8)/(.33+.285))
  near(young.birth,50+(2*(22.5-8)-50*.285)/(.33+.285))
  assert.ok(young.birth-old.birth>20)
  assert.ok(track(old,60,early))
  assert.equal(track(young,60,late),null)
})

test('A fractional pause deposits nothing, preserves material and defers the exact trench crossing',()=>{
  const stop=37.3,resume=62.7
  const run=both(both(baseline,stop,0),resume,1)
  const before=snapshot(stop,run), after=snapshot(resume,run)
  assert.deepEqual(before.plates[0].bands,after.plates[0].bands)
  assert.deepEqual(before.exterior,after.exterior)
  const rim=inspect(before,point([section(0).lon+before.center,0]))
  near(rim.birth,stop)
  near(rim.normal,atRidge(0,stop-1,run).normal)
  assert.ok(rim.normal>0)
  const final=snapshot(100,run)
  const bands=final.plates[0].bands
  assert.ok(bands.every(b=>b.older.birth>=resume || b.younger.birth<=stop))
  near(bands.find(b=>b.older.birth===resume).outer,before.center+final.plates[0].turn-before.plates[0].turn)
  const marker=point(chart(-40-.165*55,58))
  const probe=inspect(before,marker)
  assert.equal(probe.kind,'exterior')
  near(probe.arrival,55+resume-stop)
  assert.ok(track(probe,probe.arrival,run))
  assert.equal(track(probe,probe.arrival+1e-5,run),null)
  near(run.reached(0,.225*DEG*stop),stop)
  near(run.reached(0,.225*DEG*40),40+resume-stop)
  near(final.formedArea,snapshot(100-resume+stop).formedArea,1e-5)
})

test('Multiple arbitrary drive changes preserve dates in the actual deposited crust',()=>{
  let seed=3379
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32)
  let tested=0
  for (let trial=0; trial<20; trial++) {
    const changes=Array.from({length:20},()=>({
      t:100*random(), side:random()<.5 ? -1 : 1,
      factor:random()<.3 ? 0 : Math.round(40*random())/20
    })).sort((a,b)=>a.t-b.t)
    const run=new Simulation(changes)
    // Integrate displacement independently of checkpoints, material bands
    // and the inverse plate rotation used by the interactive probe.
    function displacement(t,side) {
      let last=0,sum=0,factor=1
      for (const change of changes) {
        if (change.side!==side || change.t>t) continue
        sum+=(change.t-last)*factor
        last=change.t
        factor=change.factor
      }
      return (sum+(t-last)*factor)*(side===-1 ? -.165 : .285)*DEG
    }
    for (const t of [20,50,100,...changes.map(e=>e.t)]) {
      const frame=snapshot(t,run)
      near(frame.formedArea,frame.consumedArea,1e-5)
      const u=random()*1.97-.985, lon=section(u).lon
      const birth=t*random()
      // A time inside a complete pause has no material to probe.
      const factors=side=>changes.findLast(c=>c.t<=birth && c.side===side)?.factor??1
      if (!factors(-1) && !factors(1)) continue
      const center=(displacement(birth,-1)+displacement(birth,1))/2
      for (const side of [-1,1]) {
        const q=point([lon+center+displacement(t,side)-displacement(birth,side),u])
        const sample=inspect(frame,q)
        assert.equal(sample.kind,'ocean')
        assert.equal(sample.side,side)
        near(sample.birth,birth)
        tested++
      }
    }
  }
  assert.ok(tested>750)
})

test('Arbitrary seeks and edits to earlier inputs rebuild only the corresponding history',()=>{
  const run=baseline.withDrive(70,-1,2).withDrive(9,1,0).withDrive(43.1,1,1.5)
  const copy=new Simulation([...run.changes].reverse())
  const expected=copy.stateAt(100)
  for (const t of [50,10,70,100,0,9,65,2.1]) snapshot(t,run)
  assert.deepEqual(run.stateAt(100),expected)
  const altered=run.withDrive(30,-1,0)
  assert.deepEqual(run.stateAt(29.5),altered.stateAt(29.5))
  assert.notEqual(run.stateAt(68).plates[0].turn,altered.stateAt(68).plates[0].turn)
  assert.equal(altered.at(70).plates[0].factor,2)
  assert.deepEqual(run.stateAt(100),expected)
  assert.deepEqual(altered.withDrive(30,-1,1).changes,run.changes)
  assert.equal(baseline.changes.length,0)
  for (const args of [[-1,-1,1],[101,1,0],[11,0,1],[9,1,NaN],[50,1,3],[NaN,-1,0]]) {
    assert.throws(()=>run.withDrive(...args),RangeError)
  }
})

test('Simultaneous changes leave no transient seam and reordered events conserve surface area',()=>{
  const runs=[both(baseline,0,2), both(baseline,0,0).withDrive(8,1,1)
    .withDrive(11.13,-1,1.75).withDrive(11.13,1,0).withDrive(63,1,.65)]
  for (const run of runs) {
    const final=snapshot(100,run)
    const joins=final.events.filter(e=>e.type==='joined')
    assert.equal(joins.length,5)
    near(run.turn(1,joins.at(-1).t)-run.turn(-1,joins.at(-1).t),4.8*DEG)
    assert.equal(snapshot(joins.at(-1).t-1e-6,run).connected,false)
    assert.equal(snapshot(joins.at(-1).t,run).connected,true)
    let fresh=0
    for (const p of final.plates) for (const b of p.bands) {
      assert.ok(b.younger.birth>b.older.birth)
      for (const k of axes.keys()) fresh+=area(bandRing(b,k))
    }
    near(fresh,final.formedArea,1e-5)
    near(fresh,final.consumedArea,1e-5)
    near(fresh+area(final.exterior),area(snapshot(0).exterior),1e-5)
    near(fresh,2*RADIUS**2*final.opening,1e-5)
  }
})
