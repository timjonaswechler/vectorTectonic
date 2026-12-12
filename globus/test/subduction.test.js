import test from 'node:test'
import assert from 'node:assert/strict'
import { DEG, RADIUS, chart } from '../src/scenario.js'
import { area, contains, inspect, point, snapshot, track } from '../src/model.js'
import { baseline, Simulation } from '../src/simulation.js'
import { crustPolygon, subduct, incomingAt, milestones } from '../src/subduction.js'

function near(a,b,epsilon=1e-7) {
  assert.ok(Number.isFinite(a) && Math.abs(a-b)<epsilon, a+' vs '+b)
}
const unit=DEG*RADIUS**2
const parcel=(f,id)=>f.plates.flatMap(p=>p.incoming).find(m=>m.source.id===id)
const slice=(m,lo,hi)=>subduct([m],lo*DEG,DEG,lo,hi)[0]

function fixture(side,front=[[0,-.5],[0,.5]],left=[[4,-.5],[4,.5]],right=[[6,-.5],[6,.5]]) {
  const shape=path=>path.map(([x,u])=>[x*DEG*side,u])
  return crustPolygon({id:'test',side,trench:shape(front),near:shape(left),far:shape(right),
    older:-60,younger:-50})
}

test('A rectangular strip loses precisely half its area and then disappears on either margin',()=>{
  for (const side of [-1,1]) {
    const m=fixture(side)
    assert.equal(slice(m,0,3),m)
    const touch=slice(m,0,4)
    assert.equal(touch.parts,m.parts)
    assert.equal(touch.consumedArea,0)
    assert.deepEqual(touch.history,[{t:4,type:'contact',id:'test'}])
    const half=slice(m,0,5)
    assert.equal(half.parts.length,1)
    assert.equal(half.retired.length,1)
    near(half.remainingArea,unit)
    near(half.consumedArea,unit)
    near(half.retired[0].from,4)
    near(half.retired[0].to,5)
    assert.equal(incomingAt([half],side*4.5*DEG,0),null)
    near(incomingAt([half],side*5.5*DEG,0).formed,-52.5)
    const gone=slice(half,5,8)
    assert.equal(gone.parts.length,0)
    assert.equal(gone.remainingArea,0)
    near(gone.consumedArea,2*unit)
    near(gone.retired.at(-1).to,6)
    assert.equal(slice(gone,8,11),gone)
    near(m.remainingArea,2*unit)
    assert.equal(m.retired.length,0)
  }
})

test('A V-shaped trench splits a single plate polygon into two exact triangles without a bridge',()=>{
  for (const side of [-1,1]) {
    const m=fixture(side,[[0,-.5],[2,0],[0,.5]])
    const before=slice(m,0,4-1e-6),touch=slice(m,0,4)
    assert.equal(before.parts.length,1)
    assert.equal(touch.parts.length,2)
    const after=slice(m,0,5)
    assert.equal(after.parts.length,2)
    // Each remaining triangle has a 1° base and 0.25 height in sin(latitude).
    for (const p of after.parts) {
      assert.equal(p.ring.length,3)
      near(p.area,unit/8)
    }
    near(after.consumedArea,1.75*unit)
    assert.equal(incomingAt([after],side*5.9*DEG,0),null)
    for (const u of [-.4,.4]) near(incomingAt([after],side*5.75*DEG,u).formed,-51.25)
    const progressive=slice(slice(slice(m,0,3),3,4),4,5)
    near(progressive.remainingArea,after.remainingArea)
    near(progressive.consumedArea,after.consumedArea)
    assert.equal(progressive.parts.length,after.parts.length)
    const schedule=milestones(m.source,{reached:(_,x)=>x/DEG})
    assert.deepEqual(schedule.map(e=>e.type),['contact','split','consumed'])
    schedule.forEach((e,i)=>near(e.t,2+2*i))
  }
})

test('Sibling IDs survive unequal loss, including splits crossed in a single jump',()=>{
  for (const side of [-1,1]) {
    const m=fixture(side,[[1,-.5],[2,0],[0,.5]])
    const both=slice(m,0,4)
    assert.deepEqual(both.parts.map(p=>p.id),['test.1','test.2'])
    const remaining=slice(both,4,5.5)
    assert.equal(remaining.parts.length,1)
    const [part]=remaining.parts
    assert.equal(part.id,'test.2')
    assert.equal(part.parent,'test')
    near(part.separatedAt,4)
    assert.equal(incomingAt([remaining],side*5.95*DEG,.45).partId,'test.2')
    const direct=slice(m,0,7), stepped=slice(remaining,5.5,7)
    for (const item of [direct,stepped]) {
      assert.deepEqual(item.history.map(e=>[e.type,e.id]),[
        ['contact','test'],['split','test'],['consumed','test.1'],['consumed','test.2']])
      assert.deepEqual(item.history[1].children,['test.1','test.2'])
      item.history.forEach((e,i)=>near(e.t,[2,4,5,6][i]))
      assert.deepEqual([...new Set(item.retired.map(r=>r.id))],['test','test.1','test.2'])
      near(item.consumedArea,m.source.original.area)
    }
  }
})

test('A single oblique edge crosses both sides of the strip between adjacent input vertices',()=>{
  const m=fixture(1,[[0,-.5],[3,.5]])
  const cut=slice(m,0,3.5)
  near(cut.remainingArea,unit)
  near(cut.consumedArea,unit)
  assert.equal(cut.parts.length,1)
  assert.equal(cut.retired.length,1)
  const remainder=cut.parts[0]
  assert.ok(remainder.ring.some(([x,u])=>Math.abs(x-4*DEG)<1e-9 && Math.abs(u+1/3)<1e-9))
  assert.ok(remainder.ring.some(([x,u])=>Math.abs(x-6*DEG)<1e-9 && Math.abs(u-1/3)<1e-9))
})

test('A coincident far edge leaves no line fragments or doubled vertices',()=>{
  const m=fixture(1,[[0,-.5],[2,-.25],[2,.25],[0,.5]])
  const cut=slice(m,0,4)
  assert.equal(cut.parts.length,2)
  near(cut.remainingArea,unit/2)
  for (const {ring} of [...cut.parts,...cut.retired]) {
    assert.ok(ring.length>=3)
    assert.equal(new Set(ring.map(q=>q.join(','))).size,ring.length)
  }
  assert.equal(milestones(m.source,baseline).filter(e=>e.type==='split').length,1)
  const all=slice(cut,4,6)
  assert.equal(all.parts.length,0)
  near(all.consumedArea,2*unit)
})

// Independent scanline test on closed polygons. Intersect ring edges in
// the stationary plate, without using the clipping rows or cut() helper.
function intervals(segments,u,side) {
  const result=[]
  for (const {ring} of segments) {
    const xs=[]
    let a=ring.at(-1)
    for (const b of ring) {
      if ((a[1]>u)!==(b[1]>u)) {
        const f=(u-a[1])/(b[1]-a[1])
        xs.push(side*(a[0]*(1-f)+b[0]*f))
      }
      a=b
    }
    xs.sort((x,y)=>x-y)
    assert.equal(xs.length%2,0)
    for (let i=0;i<xs.length;i+=2) result.push([xs[i],xs[i+1]])
  }
  return result.sort((a,b)=>a[0]-b[0])
}

test('The surviving and retired polygons partition the initial crust at every tested latitude and date',()=>{
  const runs=[baseline,baseline.withDrive(0,-1,2).withDrive(0,1,2),
    baseline.withDrive(10,1,0).withDrive(21.3,-1,2).withDrive(33.1,-1,0)
      .withDrive(52,1,2).withDrive(72.5,-1,1)]
  const old=area(snapshot(0).exterior)
  for (const run of runs) for (const t of [0,.001,8,13.4,25,42,50,73.75,90,100]) {
    const frame=snapshot(t,run)
    near(frame.remainingArea,area(frame.exterior),1e-5)
    near(frame.consumedArea,frame.formedArea,1e-5)
    near(frame.remainingArea+frame.consumedArea,old,1e-5)
    for (const p of frame.plates) {
      const active=p.incoming.flatMap(m=>m.parts)
      const removed=p.incoming.flatMap(m=>m.retired)
      near(removed.reduce((a,r)=>a+area(r.ring),0),area(p.swept),1e-5)
      const source=p.incoming.map(m=>m.source.original)
      for (const lat of [-89.99,-73.5,-45,-27,-20,-15,-9.5,-6,0,1.3,17,25,32,41,48,55.25,69,82,89.99]) {
        const u=Math.sin(lat*DEG)
        const [[start]]=intervals(source,u,p.side)
        let cursor=start
        for (const [a,b] of intervals(removed,u,p.side)) {
          near(a,cursor,1e-11)
          cursor=b
        }
        near(cursor,start+p.side*p.turn,1e-11)
        for (const [a,b] of intervals(active,u,p.side)) {
          near(a,cursor,1e-11)
          cursor=b
          if (b-a<1e-8) continue
          const q=inspect(frame,point([p.side*(a+b)/2,u]))
          assert.equal(q.kind,'exterior')
          assert.ok(q.id)
        }
        near(cursor,Math.PI,1e-11)
      }
    }
  }
})

test('Milestones shift with drive changes, vanish if unreachable and work when skipped in a single jump',()=>{
  const start=parcel(snapshot(0),'W3-01')
  const history=run=>milestones(start.source,run)
  const normal=history(baseline)
  const contact=normal[0].t, split=normal[1].t, end=normal.at(-1).t
  assert.ok(contact>0 && split>contact && end>split && end<100)
  const fast=history(baseline.withDrive(0,-1,2))
  const pause=baseline.withDrive(20,-1,0).withDrive(30,-1,1)
  const delayed=history(pause)
  for (const [i,e] of normal.entries()) {
    near(fast[i].t,e.t/2)
    near(delayed[i].t,e.t+(e.t<20?0:10))
  }
  const stopped=baseline.withDrive(20,-1,0)
  assert.equal(history(stopped).at(-1).t,null)
  assert.equal(history(stopped)[1].t,null)
  assert.deepEqual(parcel(snapshot(100,stopped),'W3-01'),parcel(snapshot(20),'W3-01'))
  assert.equal(parcel(snapshot(contact),'W3-01').consumedArea,0)
  assert.ok(parcel(snapshot(contact+.01),'W3-01').consumedArea>0)
  assert.equal(parcel(snapshot(split-1e-5),'W3-01').parts.length,1)
  assert.equal(parcel(snapshot(split),'W3-01').parts.length,2)
  assert.ok(parcel(snapshot(end-1e-5),'W3-01').parts.length)
  assert.equal(parcel(snapshot(end),'W3-01').parts.length,0)
  const gone=parcel(snapshot(100,pause),'W3-01')
  near(gone.remainingArea,0)
  near(gone.consumedArea,start.source.original.area)
  near(Math.max(...gone.retired.map(r=>r.to)),end+10)
  assert.ok(gone.retired.every(r=>r.to<=20 || r.from>=30))
  assert.deepEqual(parcel(snapshot(0,pause),'W3-01'),start)
})

test('Stopping exactly on a contact preserves its time and delays the actual crossing',()=>{
  const material=parcel(snapshot(0),'W3-01')
  const t=milestones(material.source,baseline)[0].t
  const pause=baseline.withDrive(t,-1,0).withDrive(t+8,-1,1)
  const contact=parcel(snapshot(t+7,pause),'W3-01')
  near(contact.history[0].t,t)
  assert.equal(contact.consumedArea,0)
  const advanced=parcel(snapshot(t+9,pause),'W3-01')
  near(advanced.history[0].t,t)
  assert.equal(advanced.history.length,1)
  near(Math.min(...advanced.retired.map(r=>r.from)),t+8)

  const p=point(chart(-54.5,49))
  const arrival=inspect(snapshot(0),p).arrival
  const stopped=baseline.withDrive(arrival,-1,0)
  const resumed=stopped.withDrive(arrival+12,-1,1)
  const sample=inspect(snapshot(0,resumed),p)
  assert.equal(inspect(snapshot(0,stopped),p).arrival,null)
  near(sample.arrival,arrival+12)
  assert.ok(track(sample,arrival+8,resumed))
  assert.equal(track(sample,arrival+13,resumed),null)
})

test('A submerged material point disappears independently of the rest of its age strip',()=>{
  const p=point(chart(-54.5,49))
  const q=inspect(snapshot(0),p)
  assert.equal(q.id,'W3-01')
  near(q.formed,-95)
  const arrival=q.arrival
  const before=snapshot(arrival-1),later=snapshot(arrival+1)
  assert.equal(inspect(before,p).id,q.id)
  near(inspect(before,p).formed,-95)
  assert.ok(track(q,arrival))
  assert.equal(track(q,later.t),null)
  assert.ok(parcel(later,q.id).remainingArea>0)
  assert.equal(inspect(later,p).kind,'inherited')
  assert.ok(parcel(later,q.id).retired.some(r=>contains(r.ring,-54.5*DEG,q.u)))
  assert.ok(!parcel(later,q.id).parts.some(r=>contains(r.ring,-54.5*DEG,q.u)))
  for (const x of [-180,-179.99,179.99,180]) {
    const atSeam=inspect(snapshot(100),point(chart(x,14)))
    assert.equal(atSeam.kind,'exterior')
    assert.ok(atSeam.id.endsWith('-B'))
    assert.equal(atSeam.formed,null)
  }
})

test('Arbitrary input histories are repeatable and preserve each source area',()=>{
  let seed=2179
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  for (let i=0;i<12;i++) {
    const inputs=Array.from({length:24},()=>({
      t:random()*96,side:random()<.5?-1:1,factor:Math.floor(random()*6)/2.5
    }))
    const run=new Simulation(inputs)
    const final=snapshot(100,run)
    for (const p of final.plates) {
      const straight=baseline.withDrive(0,p.side,Math.abs(p.turn)/(100*(p.side<0?.165:.285)*DEG))
      const direct=snapshot(100,straight).plates.find(q=>q.side===p.side)
      for (const [j,m] of p.incoming.entries()) {
        near(m.consumedArea+m.remainingArea,m.source.original.area,1e-5)
        near(m.remainingArea,direct.incoming[j].remainingArea,1e-5)
        const other=direct.incoming[j]
        assert.deepEqual(m.parts.map(p=>p.id),other.parts.map(p=>p.id))
        const genealogy=item=>item.history.map(({type,id,children})=>[type,id,children])
        assert.deepEqual(genealogy(m),genealogy(other))
        for (const r of m.retired) assert.ok(r.from>=0 && r.from<r.to && r.to<=100)
      }
    }
    for (const t of [80,10,65,35,0]) snapshot(t,run)
    assert.deepEqual(run.stateAt(100),new Simulation(inputs.slice().reverse()).stateAt(100))
  }
})
