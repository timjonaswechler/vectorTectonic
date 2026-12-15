import test from 'node:test'
import assert from 'node:assert/strict'
import { baseAt, columnAt, createMountainRun, examples, extraAt, MARKER_Y, toggleMotion } from '../src/mountain.js'
import { distance } from '../src/sphere.js'

const near=(v,expected,tol=1e-6)=>assert.ok(Math.abs(v-expected)<tol,`${v} ≠ ${expected}`)
const frontal={events:examples.frontal,spread:false}
const interval=(plate,row,start,end)=>distance(plate.materialPoint(row,start/plate.width),plate.materialPoint(row,end/plate.width))

test('the moving hinterland keeps its original spacing while both leading intervals shorten',()=>{
  const run=createMountainRun()
  const start=run({...frontal,time:0})
  for(const time of [20,21,40,80]){
    const s=run({...frontal,time})
    for(const key of ['a','b']) {
      const plate=s[key],r=s.cut[key]
      const w=plate.width
      const moved=distance(plate.materialPoint(r,0),start[key].materialPoint(start.cut[key],0))
      near(moved,s.drive/2)
      near(interval(plate,r,0,300),300)
      if(time===20) near(interval(plate,r,w-300,w),300)
      else assert.ok(interval(plate,r,w-300,w)<300)
      let total=0
      for(let x=0;x<w;x+=300) {
        const length=interval(plate,r,x,x+300)
        assert.ok(length>0 && length<=300+1e-7)
        total+=length
      }
      near(total,w-r.z)
    }
  }
})

test('the section retains the original thickness far inland during elastic and plastic loading',()=>{
  const run=createMountainRun()
  for(const time of [21,40,80]) {
    const {cut}=run({...frontal,time})
    for(const p of [cut.profileA,cut.profileB]) {
      const t=(p.length-150)/p.span
      near(baseAt(p,t),1)
      near(extraAt(p,t),0)
      assert.ok(baseAt(p,0)>1)
    }
  }
})
test('each 300 km cell retains its own crust with transport, erosion and basal slip disabled',()=>{
  const run=createMountainRun()
  for (const time of [40,80,120]) {
    const s=run({time,events:[{...examples.frontal[0],erosion:0}],spread:false})
    for (const key of ['a','b']) {
      const row=s.cut[key], plate=s[key], profile=key==='a'?s.cut.profileA:s.cut.profileB
      const origin=plate.materialPoint(row,1)
      let from=0
      for (let rest=300;rest<=plate.width;rest+=300) {
        const to=distance(origin,plate.materialPoint(row,1-rest/plate.width))
        const dx=(to-from)/512
        let amount=0
        for(let i=0;i<512;i++) {
          const t=(from+(i+0.5)*dx)/profile.span
          amount+=dx*(baseAt(profile,t)+extraAt(profile,t))
        }
        near(amount,300,0.0001)
        from=to
      }
    }
  }
})
test('thickening has a root, and a basal sheet contributes to the stack only once',()=>{
  const run=createMountainRun()
  for (const dip of ['none','a','b']) {
    const {cut}=run({events:examples.oblique,time:100,dip})
    const a=columnAt(cut,'a',0), b=columnAt(cut,'b',0)
    near(a.rise,b.rise)
    near(a.bottom+a.tongue,b.bottom+b.tongue)
    near(a.tongue+b.tongue,cut.basal.height)
    for (const key of ['a','b']) {
      const col=columnAt(cut,key,0)
      assert.ok(col.rise>0)
      near(col.bottom+col.tongue-1,6*col.rise)
      const rear=columnAt(cut,key,cut[key].source.length)
      near(rear.rise,0)
      near(rear.bottom,1)
    }
  }
  const rigid=run({...frontal,time:120,dip:'a',materialB:'rigid'})
  const control=columnAt(rigid.cut,'b',0)
  assert.ok(control.tongue>0)
  near(control.rise,0)
  near(control.bottom,1)
})

test('inland cells respond to enough load and stay fixed when only erosion acts',()=>{
  const run=createMountainRun()
  const back=s=>s.cut.intervals.at(-1).length
  const loaded={events:examples.oblique,materialA:'hard',materialB:'soft'}
  const early=run({...loaded,time:40}),late=run({...loaded,time:120})
  near(back(early),300)
  assert.ok(back(late)<290 && back(late)>0)
  const events=toggleMotion(examples.oblique,80)
  const stopped=run({events,time:80}),eroded=run({events,time:110})
  assert.ok(eroded.area<stopped.area)
  assert.deepEqual(stopped.cut.intervals,eroded.cut.intervals)
  for(const s of [early,late,stopped,eroded]) {
    const last=s.trace.at(-1)
    near(distance(last.a,s.a.materialPoint(s.a.at(MARKER_Y),0.25)),0)
    near(distance(last.b,s.b.materialPoint(s.b.at(MARKER_Y),1-920/s.b.width)),0)
  }
})
