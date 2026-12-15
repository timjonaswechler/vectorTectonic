import test from 'node:test'
import assert from 'node:assert/strict'
import { BLOCK, coupledMargin, GAP, WIDTH } from '../src/contact.js'
import { beltSections, createMountainRun, HALF, initialMotion, intervene, MARKER_Y, ROW, toggleMotion } from '../src/mountain.js'
import { distance, R } from '../src/sphere.js'

// The original experiment is an independent limiting case of the new one.
// Its old assertions apply to A with a rigid obstacle and no lateral flow.
function rigidRun() {
  const solve=createMountainRun()
  return config=>solve({...config,materialB:'rigid',spread:false})
}

const base=[initialMotion]
const approx=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`)
const only=values=>[{...initialMotion,...values}]
const at=(s,y)=>s.a.rows.find(r=>r.y===y)
const directions=s=>s.trace.at(-1)

test('sliding rotates both plates in opposite directions and alone cannot build a belt',()=>{
  const run=rigidRun(), events=only({approach:0})
  const start=run({events,time:0}), s=run({events,time:80})
  assert.equal(s.drive,0)
  assert.equal(s.shift,800)
  assert.equal(s.contact,false)
  assert.ok(directions(s).a.y<0 && directions(s).b.y>0)
  assert.ok(s.a.rows.every(r=>r.p===0 && r.width===0))
  const spanA=m=>distance(m.left(at(m,-1000),0),m.left(at(m,930)))
  const spanB=m=>distance(m.right(0,-BLOCK),m.right(1800,BLOCK))
  approx(spanA(s),spanA(start))
  approx(spanB(s),spanB(start))
  approx(Math.atan2(s.right(0,0).y,Math.hypot(s.right(0,0).x,s.right(0,0).z))*R,400)
})

test('sliding at first contact keeps both fronts touching without compression or uplift',()=>{
  const run=rigidRun()
  const events=intervene(base,20,{approach:0})
  const s=run({events,time:120})
  assert.equal(s.drive,GAP)
  assert.equal(s.shift,1200)
  assert.ok(s.contact)
  assert.ok(s.a.rows.every(r=>!r.p && !r.z && !r.width))
  for (let b=-BLOCK;b<=BLOCK;b+=30) approx(distance(s.left(at(s,s.shift+b)),s.right(0,b)),0)
})

test('a moving corner compresses fresh material only after B has indented A',()=>{
  const run=rigidRun()
  const events=intervene(base,80,{approach:0})
  const before=run({events,time:80}), after=run({events,time:100})
  assert.equal(after.drive,before.drive)
  assert.equal(after.shift-before.shift,200)
  assert.ok(after.a.rows.some((r,i)=>r.y>before.high && r.p>before.a.rows[i].p && r.growing))
  assert.ok(after.a.rows.every((r,i)=>r.y>=before.low || Math.abs(r.p-before.a.rows[i].p)<1e-7))
})

test('resume remembers a same-time edit, even at time zero and through erosion changes',()=>{
  for(const time of [0,80]) {
    const changed=intervene(base,time,{approach:7,slide:-5})
    const halt=toggleMotion(changed,time)
    const erode=intervene(halt,time+2,{erosion:4})
    const resume=toggleMotion(erode,time+5)
    assert.deepEqual(resume.at(-1),{time:time+5,approach:7,slide:-5,erosion:4})
    const run=rigidRun()
    const stopped=run({events:resume,time:time+5}), later=run({events:resume,time:time+10})
    assert.equal(stopped.drive,time*12)
    assert.equal(later.drive-stopped.drive,35)
    assert.equal(later.shift-stopped.shift,-25)
  }
})

test('normal motion closes the gap, then elastic shortening precedes irreversible thickening',()=>{
  const run=rigidRun(),events=only({slide:0})
  for(const time of [0,5,19,20]) {
    const s=run({events,time})
    approx(distance(s.left(at(s,0)),s.right(0,0)),GAP-12*time)
    assert.equal(s.contact,time===20)
    assert.equal(s.area,0)
    approx(directions(s).a.y,Math.sin(MARKER_Y/R))
    approx(directions(s).b.y,Math.sin(MARKER_Y/R))
  }
  const elastic=run({events,time:40})
  approx(at(elastic,0).z,240)
  assert.equal(elastic.area,0)
  const grown=run({events,time:70})
  assert.ok(grown.area>0 && grown.growing)
  const check=coupledMargin({drive:840,shift:0,coupling:360,step:ROW,half:HALF},[{shift:0,peak:840}])
  for(const [i,r] of grown.a.rows.entries()){
    approx(r.p,check.p[i],1e-6)
    assert.ok(r.width>=0 && r.width<WIDTH-r.z)
  }
})

test('oblique contact advances along A and coincides with the full facing edge of B',()=>{
  const run=rigidRun()
  for (const sign of [-1,1]) for (const time of [20,44,75,120]) {
    const s=run({events:only({slide:sign*10}),time})
    for(let b=-BLOCK;b<=BLOCK;b+=30) {
      const row=at(s,s.shift+b)
      approx(distance(s.left(row),s.right(0,b)),0)
    }
    const a=directions(s).a, b=directions(s).b
    assert.ok(a.x>s.trace[0].a.x && b.x<s.trace[0].b.x)
    assert.ok((a.y-s.trace[0].a.y)*sign<0 && (b.y-s.trace[0].b.y)*sign>0)
    if(time>=75) {
      assert.ok(s.a.rows.some(r=>r.width>0 && r.growing))
      assert.ok(s.a.rows.some(r=>r.width>0 && !r.growing))
      assert.equal(s.a.sections[0].profile[0].width,0)
      assert.equal(s.a.sections.at(-1).profile.at(-1).width,0)
      assert.equal(s.a.rows.at(-1).p,0)
      assert.equal(s.a.rows[0].p,0)
    }
  }
})

test('a change of slide direction cannot push the edges through B on the sphere',()=>{
  const run=rigidRun()
  for (const sign of [-1,1]) {
    const events=intervene(only({slide:10*sign}),82,{slide:-10*sign})
    for (const time of [81,82,83,120]) {
      const s=run({events,time}), centre=s.right(0,0)
      const up=s.right(0,BLOCK).addScaledVector(centre,-Math.cos(BLOCK/R)).normalize()
      const east=s.right(1800,0).addScaledVector(centre,-Math.cos(1800/R)).normalize()
      for (const row of s.a.rows) {
        const point=s.left(row)
        const lat=Math.asin(point.dot(up))*R,lon=Math.atan2(point.dot(east),point.dot(centre))*R
        if (Math.abs(lat)<BLOCK-1e-8) assert.ok(lon<=1e-8)
        assert.ok(row.width>=0 && row.width<WIDTH-row.z)
      }
    }
  }
})

test('a narrow belt closes at both threshold crossings and never bridges a gap',()=>{
  const row=(y,retained,growing=false)=>({y,retained,z:0,growing})
  const sections=beltSections([row(-10,0),row(-5,108),row(0,0),row(5,108,true),row(10,0)])
  assert.deepEqual(sections.map(s=>s.growing),[false,true])
  assert.deepEqual(sections.map(s=>s.profile.map(r=>r.y)),[[-7.5,-5,-2.5],[2.5,5,7.5]])
  for (const s of sections) assert.deepEqual(s.profile.map(r=>r.width),[0,540,0])
  const run=rigidRun()
  for (const time of [51,80,120]) {
    const north=run({events:base,time})
    const south=run({events:only({slide:-10}),time})
    approx(north.area,south.area,1e-5)
    approx(north.a.sections[0].profile[0].y,-south.a.sections.at(-1).profile.at(-1).y,1e-5)
  }
})

test('a halt freezes both motions, retains old deformation and allows erosion or renewed growth',()=>{
  const run=rigidRun(), original=run({events:base,time:80})
  const stop=intervene(base,80,{slide:0,approach:0})
  const justStopped=run({events:stop,time:80})
  approx(justStopped.area,original.area)
  const late=run({events:stop,time:100})
  assert.equal(late.drive,original.drive)
  assert.equal(late.shift,original.shift)
  assert.ok(late.area<original.area && late.area>0 && !late.growing)
  for(const [i,row] of late.a.rows.entries()){
    approx(row.p,original.a.rows[i].p)
    approx(row.retained,original.a.rows[i].retained*.98**20)
    approx(row.loss+row.retained,row.p)
  }
  const noLoss=run({events:intervene(stop,80,{erosion:0}),time:100})
  approx(noLoss.area,original.area)
  const resume=intervene(stop,100,{approach:12})
  assert.ok(run({events:resume,time:115}).growing)
  assert.deepEqual(run({events:resume,time:79}).a.rows,rigidRun()({events:base,time:79}).a.rows)
})

test('turning, rewinding and replacing later commands preserve material history deterministically',()=>{
  const run=rigidRun()
  const back=intervene(base,65,{slide:-10})
  const turn=run({events:back,time:115})
  assert.equal(turn.shift,150)
  assert.equal(turn.drive,1380)
  for(const r of turn.a.rows) approx(r.p,r.retained+r.loss)
  const branch=intervene(back,40,{slide:0,approach:0})
  assert.deepEqual(branch.map(x=>x.time),[0,40])
  assert.equal(run({events:branch,time:115}).area,0)
  assert.deepEqual(run({events:back,time:115}).a.rows,turn.a.rows)
  assert.throws(()=>run({events:only({slide:40}),time:80}),RangeError)
})
