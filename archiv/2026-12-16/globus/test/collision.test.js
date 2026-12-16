import test from 'node:test'
import assert from 'node:assert/strict'
import { DEG, RADIUS, chart, fragments } from '../src/scenario.js'
import { area, atTrench, boundaryAt, boundaryMotion, coordinates, inspect, point, section, snapshot, track } from '../src/model.js'
import { baseline, Simulation } from '../src/simulation.js'
import { collisionDates, crossSection, moveMargin, sectionAt } from '../src/collision.js'
import { incomingAt, milestones } from '../src/subduction.js'

const run=baseline.withBlock(0)
const welded=run.withBlock(-2).withMaterial({basal:1.3,rear:.25})
const u=lat=>Math.sin(lat*DEG)
const near=(a,b,tol=1e-7)=>assert.ok(Number.isFinite(a) && Math.abs(a-b)<tol,a+' vs '+b)
const when=(r,type)=>collisionDates(r.block,r).find(e=>e.type===type).t
const events=f=>f.events.filter(e=>e.distance!==undefined)
const at=(t,r=run)=>snapshot(t,r)
const total=xs=>xs.reduce((a,x)=>a+area(x.ring),0)

// Independent line/ring intersections, without the model's elevation,
// cross-section or point ownership functions.
function slices(ring,y,shift=0) {
  const values=[]
  for (let i=0;i<ring.length;i++) {
    const [x0,y0]=ring[i], [x1,y1]=ring[(i+1)%ring.length]
    if ((y0>y)===(y1>y)) continue
    values.push(x0+(x1-x0)*(y-y0)/(y1-y0)+shift)
  }
  values.sort((a,b)=>a-b)
  assert.equal(values.length%2,0)
  return values.flatMap((x,i)=>i%2 || values[i+1]-x<1e-12?[]:[[x,values[i+1]]])
}

test('A distinct continental polygon replaces ocean. The reference experiment stays unchanged',()=>{
  const base=snapshot(0),frame=at(0),m=frame.impact
  assert.equal(base.impact,null)
  assert.ok(when(run,'contact')>0)
  assert.equal(frame.shortenedArea,0)
  assert.equal(frame.impact.blockArea,0)
  assert.equal(frame.impact.landArea,0)
  assert.equal(events(frame).length,0)
  const p=point(chart(-56.7,48))
  assert.equal(inspect(base,p).kind,'exterior')
  assert.equal(inspect(frame,p).kind,'microcontinent')
  near(base.remainingArea-frame.remainingArea,m.block.original.area,1e-5)
  assert.deepEqual(run.withBlock(null).stateAt(92),baseline.stateAt(92))
  for (const x of [-2.1,6.1,NaN,Infinity,'0']) assert.throws(()=>baseline.withBlock(x),RangeError)
})

test('Clipping at either coast preserves old isochrons, even on disconnected remnants',()=>{
  const reference=snapshot(0).plates[0].incoming
  for (const offset of [-2,0,1.25,2,4.25,6]) {
    const {block}=run.withBlock(offset)
    const strips=block.incoming.filter(m=>m.source.sector>=4)
    assert.equal(new Set(strips.map(m=>m.source.id)).size,strips.length)
    let front=0,back=0
    for (let i=0;i<50;i++) {
      const y=u(46.05+i*.1),q=sectionAt(block,y)
      assert.equal(incomingAt(strips,(q.B+q.F)/2,y),null)
      for (let j=0;j<90;j++) {
        const x=q.T-(j+.37)*.2*DEG
        if (x>q.F && x<q.B) continue
        const original=incomingAt(reference,x,y),current=incomingAt(strips,x,y)
        assert.ok(current)
        assert.equal(current.id.slice(0,2),x<q.F?'WR':'WK')
        if (original.formed===null) assert.equal(current.formed,null)
        else {
          near(current.formed,original.formed,1e-9)
          if (x<q.F) back++
          else front++
        }
      }
    }
    assert.ok(front && back)
  }
})

test('Independent trench and rim intersections determine the event dates and locations',()=>{
  const block=run.block
  const dates=collisionDates(block,run)
  const [touch,pinned,collision,complete]=dates
  assert.deepEqual(dates.map(e=>e.type),['contact','blocked','collision','joinedRims'])
  near(touch.t,5/.165)
  near(touch.u,u(48))
  assert.ok(collision.u>touch.u)
  for (const e of dates) {
    const surface=at(e.t),west=surface.plates[0]
    const before=at(e.t-1e-5)
    assert.ok(!events(before).some(q=>q.type===e.type))
    assert.equal(events(surface).filter(q=>q.type===e.type).length,1)
    if (e===collision || e===complete) {
      // The undeformed leading rim has just reached the actual material.
      const level=Math.min(e.u,block.north-1e-12)
      near(slices(west.fragment.ring,level,west.turn)[0][0],e.x)
    }
  }
  assert.equal(at(touch.t).impact.blockArea,0)
  assert.equal(at(touch.t).shortenedArea,0)
  assert.ok(at(touch.t+.1).impact.blockArea>0)
  assert.equal(at(collision.t).impact.landArea,0)
  assert.ok(at(collision.t+.1).impact.landArea>0)
  near(at(pinned.t).impact.touching,at(0).impact.span)
  near(at(complete.t).impact.connected,at(0).impact.span)
  near(crossSection(block,u(48),touch.distance).gap,646.69,.01)
  const half=at((collision.t+complete.t)/2).impact
  assert.ok(half.connected>0 && half.connected<half.span)
  assert.ok(half.lines.continent.length && half.lines.forearc.length)
  assert.ok(half.lines.ocean.length>=2)
})

test('Earlier and later encounters follow initial geometry, interventions and complete stalls',()=>{
  const pause=run.withDrive(20,-1,0).withDrive(30,-1,1)
  const stopped=run.withDrive(20,-1,0)
  const faster=run.withDrive(0,-1,2)
  const eastOnly=run.withDrive(0,1,0)
  for (const {type,t} of collisionDates(run.block,run)) {
    if (t+10>100) assert.equal(when(pause,type),null)
    else near(when(pause,type),t+10)
    near(when(faster,type),t/2)
    near(when(eastOnly,type),t)
    assert.equal(when(stopped,type),null)
    near(when(run.withBlock(-2),type),t-2/.165)
  }
  assert.equal(when(run.withBlock(6),'collision'),null)
  assert.equal(at(100,stopped).impact.blockArea,0)
  assert.equal(at(100,stopped).shortenedArea,0)
  const touching=run.withDrive(when(run,'contact'),-1,0)
  assert.equal(events(at(100,touching)).length,1)
  assert.equal(at(100,touching).impact.blockArea,0)
  const resumed=touching.withDrive(34,-1,1)
  assert.equal(events(at(100,resumed)).filter(e=>e.type==='contact').length,1)
  assert.ok(at(35,resumed).impact.blockArea>0)
})

test('Complete contact slows the actual drive, changes spreading and recalculates later probes',()=>{
  const moving=run.withDrive(0,-1,2),t=when(moving,'joinedRims')
  const before=at(t-1e-4,moving),locked=at(t,moving),after=at(t+2,moving)
  assert.ok(!before.plates[0].jammed)
  assert.ok(locked.plates[0].jammed)
  near(after.plates[0].factor,2)
  near(after.plates[0].speed,before.plates[0].speed/4)
  near(after.plates[1].speed,before.plates[1].speed)
  near(after.plates[0].turn,locked.plates[0].turn-2*locked.plates[0].speed)
  assert.ok(after.formedArea<at(t+2,baseline.withDrive(0,-1,2)).formedArea)
  const delayedProbe=inspect(at(0,moving),point(chart(-69,8)))
  near(delayedProbe.arrival,t+(19*DEG-moving.block.lock)/locked.plates[0].speed)
  assert.ok(delayedProbe.arrival>19/.33)
  const paused=moving.withDrive(t,-1,0).withDrive(t+2,-1,2)
  near(at(t+4,paused).plates[0].turn,after.plates[0].turn)
  near(at(t+1,paused).plates[0].turn,locked.plates[0].turn)
  assert.equal(events(at(100,paused)).filter(e=>e.type==='joinedRims').length,1)
  assert.equal(moving.changes.length,1)
})

test('Shortening and the loss of oceanic crust balance spreading through the whole run',()=>{
  const cases=[run,run.withBlock(6),run.withBlock(-2).withDrive(0,-1,2),
    welded,welded.withDrive(0,-1,2),welded.withBlock(6).withDrive(0,-1,2),
    run.withDrive(36,-1,0).withDrive(63,-1,1.9).withDrive(44,1,0)]
  const old=area(snapshot(0).exterior)
  for (const r of cases) for (const t of [0,20,30.5,35,43,51,78.5,80,87,98,100]) {
    const f=at(t,r),m=f.impact,w=f.plates[0]
    near(area(f.exterior),f.remainingArea+(m.attached?0:m.block.original.area),1e-5)
    near(f.remainingArea+f.consumedArea+m.block.original.area,old,1e-5)
    near(f.consumedArea+f.shortenedArea,f.formedArea,1e-5)
    near(area(w.swept)+area(w.rearSweep),total(w.incoming.flatMap(i=>i.retired)),1e-5)
    near(area(w.rearSweep),w.rearConsumedArea,1e-5)
    near(area(w.surface.ring)+m.continental,area(fragments[0].ring),1e-5)
    near(area(w.surface.inherited)+m.forearc,area(fragments[0].inherited),1e-5)
    near(m.forearc+m.continental,f.shortenedArea)
    assert.ok(m.forearc>=-1e-6 && m.continental>=0)
    near(area(m.ring),m.block.original.area,1e-5)
    assert.ok(m.blockArea+m.rearArea<=m.block.original.area)
    for (const source of w.incoming.filter(i=>i.source.shielded)) {
      assert.equal(source.retired.length,0)
      assert.ok(milestones(source.source,r).every(e=>e.t===null || e.t>t))
    }
  }
})

test('Polygon slices tile both lateral faults, the closing forearc and the compressed margin',()=>{
  const cases=[run,run.withDrive(0,-1,2).withBlock(-2),welded,welded.withDrive(0,-1,2),
    welded.withBlock(6).withDrive(0,-1,2)]
  for (const r of cases) for (const t of [0,33,44,80,90,100]) {
    const f=at(t,r),w=f.plates[0],parts=w.incoming.flatMap(m=>m.parts)
    const surfaces=[...parts.map(part=>[part.ring,0,'exterior']),
      [f.impact.ring,0,'microcontinent'],[w.surface.ring,w.turn,'continent'],
      [w.surface.inherited,w.turn,'inherited']]
    for (const y of [45.99999,46.00001,46.52,47.87,48,48.76,49.98,50.35,50.99999,51.00001].map(u)) {
      const cuts=surfaces.flatMap(([ring,angle,kind])=>slices(ring,y,angle)
        .map(([a,b])=>({a,b,kind}))).sort((a,b)=>a.a-b.a)
      let cursor=-Math.PI
      for (const {a,b,kind} of cuts) {
        near(a,cursor,1e-10)
        const rock=inspect(f,point([(a+b)/2,y]))
        assert.equal(rock.kind,kind,JSON.stringify({t,lat:Math.asin(y)/DEG,a:a/DEG,b:b/DEG,kind,rock,off:r.blockOffset}))
        near(track(rock,t,r).distanceTo(point([(a+b)/2,y])),0)
        if (kind==='exterior') assert.ok(rock.id)
        cursor=b
      }
      near(cursor,section(y).lon+w.turn,1e-10)
    }
  }
})

test('Trench, forearc, microcontinent and adjacent ocean follow separate material histories',()=>{
  const sample=(x,y)=>inspect(at(0),point(chart(x,y)))
  const y=u(48)
  const block=sample(-56.7,48),rear=sample(-62,48),sea=sample(-53,48),fore=sample(-46,48),land=sample(-38,48)
  near(sea.arrival,3/.165)
  assert.equal(track(sea,40,run),null)
  assert.equal(rear.arrival,null)
  assert.equal(fore.kind,'inherited')
  assert.ok(fore.closure>when(run,'collision'))
  assert.ok(track(fore,fore.closure-1e-5,run))
  assert.equal(track(fore,fore.closure+1e-5,run),null)
  near(coordinates(track(block,95,run))[0],-56.7*DEG)
  near(coordinates(track(rear,95,run))[0],-62*DEG)
  const pressed=track(land,99,run)
  assert.ok(coordinates(pressed)[0]>land.local+run.turn(-1,99))
  near(inspect(at(99),pressed).local,land.local)
  assert.equal(atTrench(-1,y,60,run).phase,'forearc')
  assert.equal(atTrench(-1,y,92,run).phase,'continent')
  near(atTrench(-1,y,60,run).velocity.length(),0)
  for (const lat of [45.99,51.01]) assert.ok(atTrench(-1,u(lat),92,run).normal<0)
  const front=atTrench(-1,y,60,run).p
  assert.equal(boundaryAt(at(60),front,1e-6).kind,'trench')
  near(coordinates(front)[0],-55*DEG)
})

test('Both lateral offsets can be selected, traced to zero length and stopped independently of Talas',()=>{
  const f=at(90)
  assert.equal(f.impact.offsets.length,2)
  for (const [[a,y],[b]] of f.impact.offsets) {
    const p=point([.6*a+.4*b,y])
    const q=boundaryAt(f,p,1e-7)
    assert.equal(q.kind,'shear')
    near(track(q,90,run).distanceTo(p),0)
    near(track(q,q.birth,run).distanceTo(point([b,y])),0)
    assert.equal(track(q,q.birth-.01,run),null)
    const rate=boundaryMotion(q,90,run)
    near(rate.normal,0)
    near(rate.along,RADIUS*f.plates[0].speed*Math.sqrt(1-y*y))
    const hold=run.withDrive(90,-1,0)
    near(track(q,100,hold).distanceTo(p),0)
    near(boundaryMotion(q,100,hold).along,0)
  }
})

test('A later encounter leaves ordinary arc growth intact until the local trench actually stops',()=>{
  const delayed=run.withBlock(6)
  for (const t of [40,50,60,66,when(delayed,'contact')]) {
    const normal=snapshot(t).plates[0],west=at(t,delayed).plates[0]
    near(west.mountainArea,normal.mountainArea)
    assert.deepEqual(west.ranges,normal.ranges)
  }
  const sample=(t,lat)=>at(t,delayed).plates[0].samples.find(s=>s && Math.abs(s.site.u-u(lat))<1e-10)
  const t=when(delayed,'contact'),arc=sample(t,48),later=sample(t+10,48)
  assert.ok(arc.load>0)
  near(arc.convergence,later.convergence)
  near(later.load,arc.load*Math.exp(-10/26))
  assert.ok(sample(t+10,52).load>sample(t,52).load)
  const other=delayed.withDrive(t+.5,1,0).withDrive(t+1,1,2)
  near(at(100,other).plates[0].mountainArea,at(100,delayed).plates[0].mountainArea)
})

test('Relict arcs stay on Noria and their exposed area never overlaps the collision belt',()=>{
  let split=false,merger=false
  for (const offset of [-2,0,2.25,4,6]) {
    const r=run.withBlock(offset).withDrive(0,-1,2)
    for (const t of [18,25,36,45,51,62,74,86,100]) {
      const f=at(t,r),w=f.plates[0],m=f.impact
      const old=w.ranges.filter(p=>p.level===0)
      const belt=m.landBelts.filter(p=>p.level===0)
      near(w.mountainArea,total(old)+total(belt),1e-5)
      const levels=new Set([...old,...belt].flatMap(p=>p.ring.map(v=>v[1])).filter(y=>y>=m.block.south && y<=m.block.north))
      const ys=[m.block.south,...[...levels].sort((a,b)=>a-b),m.block.north]
      for (let i=1;i<ys.length;i++) {
        if (ys[i]-ys[i-1]<1e-10) continue
        const y=(ys[i-1]+ys[i])/2
        const inherited=old.flatMap(p=>slices(p.ring,y,w.turn))
        const young=belt.flatMap(p=>slices(p.ring,y))
        for (const [a,b] of inherited) {
          const hit=inspect(f,point([(a+b)/2,y]))
          assert.equal(hit.kind,'continent')
          assert.equal(hit.belt,true)
          for (const [c,d] of young) {
            assert.ok(a>=d-1e-10 || b<=c+1e-10)
            if (Math.abs(a-d)<1e-10) merger=true
            if (a>d+1e-5) split=true
          }
        }
      }
    }
  }
  assert.ok(merger && split)
})

test('New belts occupy their own crust, erode during a stop and retain their history',()=>{
  const stop=run.withDrive(89,-1,0),resume=stop.withDrive(96,-1,1)
  const held=at(96,stop).impact,first=at(89).impact,later=at(100,resume).impact
  near(held.shortenedArea,first.shortenedArea)
  assert.ok(held.landArea<first.landArea && held.landArea>0)
  assert.ok(held.blockArea<first.blockArea && held.blockArea>0)
  assert.ok(later.landArea>held.landArea && later.blockArea>held.blockArea)
  near(later.shortenedArea,at(93).impact.shortenedArea)
  assert.ok(later.landArea<at(93).impact.landArea)
  for (const d of [at(42),at(80),at(90),at(100),at(100,resume)]) {
    const m=d.impact
    for (const r of [...m.blockBelts,...m.landBelts]) {
      const n=r.ring.length/2
      for (let i=0;i<n;i++) {
        const [x,y]=r.ring[i],a=r.ring.at(-i-1)[0]
        if (Math.abs(a-x)<1e-10 || y>=m.block.north-1e-12 || y<=m.block.south+1e-12) continue
        const hit=inspect(d,point([(a+x)/2,y]))
        assert.equal(hit.kind,r.side==='land'?'continent':'microcontinent')
        assert.equal(hit.belt,true)
      }
    }
  }
})

test('A single jump, checkpoints and replay yield identical contacts and reversible material coordinates',()=>{
  const inputs=[{side:-1,t:18,factor:1.75},{side:-1,t:63,factor:0},{side:-1,t:74,factor:.85}]
  const a=new Simulation(inputs,1.25)
  const b=a.withDrive(31,1,0).withDrive(84,1,1)
  const end=at(100,a)
  for (const t of [99,2,78,40,35,1,100,0,66]) at(t,a)
  assert.deepEqual(at(100,a).impact,end.impact)
  near(at(100,b).impact.landArea,end.impact.landArea)
  near(at(100,b).impact.blockArea,end.impact.blockArea)
  near(at(100,b).shortenedArea,end.shortenedArea)
  events(at(100,b)).forEach((e,i)=>near(e.t,events(end)[i].t))
  const y=u(48.5),block=a.block,row=sectionAt(block,y)
  for (const t of [0,32,55,78,100]) for (const x of [(row.T+row.C)/2,row.C,(row.C+block.interior)/2]) {
    const d=-a.turn(-1,t),current=moveMargin(block,y,x,d)
    if (current!==null) near(moveMargin(block,y,current,d,true),x)
  }
})
