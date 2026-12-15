import test from 'node:test'
import assert from 'node:assert/strict'
import { createMountainRun, examples, intervene, toggleMotion, baseAt, extraAt, thickness, taper, LIMIT, ROW } from '../src/mountain.js'
import { distance } from '../src/sphere.js'
import { blankMargin, margin, solvePair } from '../src/collision.js'

const approx=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`)
const standard={time:80,events:examples.oblique}

test('the default collision shortens the actual surface of B as well as A',()=>{
  const run=createMountainRun()
  const initial=run({...standard,time:0}), current=run(standard)
  const widthB=s=>distance(s.right(0,0),s.right(1800,0))
  approx(widthB(initial),1800)
  assert.ok(widthB(current)<widthB(initial)-1,'B still has its entire undeformed width')
  for (const plate of [current.a,current.b]) {
    assert.ok(plate.rows.some(r=>r.p>0 && r.width>0))
    assert.ok(plate.area>0)
  }
  approx(current.area,current.a.area+current.b.area)
})
// Flat fronts of equal length remove the effect of the corners. The series
// spring law and the two yield conditions then have closed-form solutions.
function uniform(widthA=3600,widthB=1800,ma='normal',mb='normal',lower='none') {
  const a=margin(ma,widthA,540,5,lower==='a'),b=margin(mb,widthB,540,5,lower==='b')
  let oldA=blankMargin(a),oldB=blankMargin(b)
  return d=>{
    const result=solvePair(a,b,0,d,oldA,oldB)
    oldA=result.a
    oldB=result.b
    return result
  }
}

test('two equal materials share strain and force, not an arbitrary number of kilometres',()=>{
  const move=uniform()
  const elastic=move(270)
  for(const z of elastic.a.z) approx(z,180)
  for(const z of elastic.b.z) approx(z,90)
  assert.ok(elastic.a.p.every(v=>v===0) && elastic.b.p.every(v=>v===0))
  const plastic=move(720)
  approx(plastic.a.z[100],480)
  approx(plastic.b.z[100],240)
  approx(plastic.a.p[100],128)
  approx(plastic.b.p[100],64)
  approx(plastic.pressure[100],352)
  const detached=move(100)
  approx(detached.a.z[100],128)
  approx(detached.b.z[100],64)
  assert.ok(detached.pressure.every(v=>v===0))
  const reloaded=move(720)
  approx(reloaded.a.p[100],128)
  approx(reloaded.b.p[100],64)
})

test('interchanging the two materials interchanges the solution on symmetric strips',()=>{
  const first=uniform(1800,1800,'soft','hard')(540)
  const second=uniform(1800,1800,'hard','soft')(540)
  assert.ok(first.a.p[75]>first.b.p[75] && first.a.z[75]>first.b.z[75])
  for(const key of ['z','p','under']) {
    approx(first.a[key][75],second.b[key][75])
    approx(first.b[key][75],second.a[key][75])
  }
  approx(first.a.z[75]+first.b.z[75],540)
  const equal=uniform(1800,1800)(540)
  approx(equal.a.z[75],270)
  approx(equal.b.z[75],270)
})

test('a possible basal glide requires load and consumes a distinct part of the closure',()=>{
  const move=uniform(1800,1800,'normal','normal','b')
  const early=move(300)
  assert.equal(early.b.under[100],0)
  const late=move(650)
  const i=100
  assert.ok(late.b.under[i]>0 && late.b.p[i]>0 && late.a.p[i]>0)
  approx(late.a.under[i],0)
  const elasticA=late.a.z[i]-late.a.p[i]
  const elasticB=late.b.z[i]-late.b.p[i]-late.b.under[i]
  approx(elasticA,elasticB)
  approx(elasticB,0.095*1800+0.35*late.b.under[i])
  approx(elasticB,0.08*1800+0.5*late.b.p[i])
  approx(late.a.z[i]+late.b.z[i],650)
  const reversed=uniform(1800,1800,'normal','normal','a')(650)
  approx(late.b.under[i],reversed.a.under[i])
  approx(late.a.z[i],reversed.b.z[i])
  const open=move(0)
  approx(open.b.under[i],late.b.under[i])
  approx(open.b.p[i],late.b.p[i])
  assert.ok(open.pressure.every(v=>v===0))
})
test('a loaded shoulder can thicken outside the contact, but cannot go beneath empty space',()=>{
  const run=createMountainRun()
  const s=run({time:120,events:examples.frontal,dip:'a'})
  const wings=s.a.rows.filter(r=>Math.abs(r.y)>s.b.half)
  assert.ok(wings.some(r=>r.p>0))
  assert.ok(wings.every(r=>r.under===0))
  assert.ok(s.cut.a.under>0)
})

test('inherited basal overlap stays on its material row when the contact migrates',()=>{
  const run=createMountainRun()
  const events=intervene(examples.frontal,100,{slide:10})
  const first=run({events,time:100,dip:'a'}),late=run({events,time:120,dip:'a'})
  const row=first.a.at(-500)
  assert.ok(row.under>0 && late.low>row.y)
  const lost=run({events,time:105,dip:'a'})
  approx(late.a.at(-500).under,lost.a.at(-500).under)
  assert.ok(late.a.at(-500).under>=row.under)
  assert.ok(late.a.rows.filter(r=>r.y>late.high).every(r=>r.under===0))
})
test('normal displacement closes once per contact and no mesh cell flips during oblique motion',()=>{
  const run=createMountainRun()
  const back=intervene(examples.oblique,75,{slide:-10})
  for (const [materialA,materialB,dip] of [['normal','hard','none'],['hard','soft','b'],['soft','hard','a']]) {
    for(const time of [0,20,75,90,120]) {
      const s=run({materialA,materialB,dip,events:back,time})
      for(const pair of s.pairs) {
        const d=distance(s.a.point(pair.a,1),s.b.point(pair.b,1))
        const residual=240-s.drive+pair.a.z+pair.b.z
        assert.ok(residual>=-1e-7)
        if(pair.closed) {
          approx(d,0)
          approx(residual,0)
        } else assert.ok(d>0)
      }
      for(const plate of [s.a,s.b]) {
        const orientation=plate===s.a?-1:1
        let left=plate.rows.map(row=>plate.materialPoint(row,0))
        for(let column=1;column<=6;column++) {
          const right=plate.rows.map(row=>plate.materialPoint(row,column/6))
          for(let i=1;i<left.length;i++) {
            // Signed triple products for the two triangles of each cell.
            const p=left[i-1],q=left[i],r=right[i-1],v=right[i]
            assert.ok(orientation*p.dot(q.clone().cross(r))>0)
            assert.ok(orientation*v.dot(r.clone().cross(q))>0)
          }
          left=right
        }
      }
    }
  }
})

test('upper-crust transport is conservative, changes material paths and needs permanent strain',()=>{
  const run=createMountainRun()
  for (const events of [examples.tangent,[{...examples.oblique[0],approach:0}]]) {
    const s=run({events,time:120,dip:'b'})
    assert.equal(s.area,0)
    for (const plate of [s.a,s.b]) assert.ok(plate.rows.every(r=>!r.p && !r.under && !r.offset && !r.z))
  }
  const input={events:examples.oblique,time:120,dip:'b'}
  const on=run(input),off=run({...input,spread:false})
  for(const key of ['a','b']) {
    const plate=on[key]
    assert.ok(plate.rows.some(r=>Math.abs(r.offset)>0.1))
    assert.ok(off[key].rows.every(r=>!r.offset))
    let budget=0,net=0
    for(const [i,r] of plate.rows.entries()) {
      approx(r.z,off[key].rows[i].z)
      approx(r.under,off[key].rows[i].under)
      assert.ok(r.retained>=-1e-10 && r.loss>=-1e-10)
      const w=plate.weights[i]
      budget+=w*(r.retained+r.loss-r.p)
      net+=w*Math.abs(r.retained+r.loss-r.p)
      approx(off[key].rows[i].retained+off[key].rows[i].loss,r.p)
    }
    assert.ok(net>0)
    approx(budget,0,1e-5)
    assert.ok(plate.rows.some((r,i)=>distance(plate.materialPoint(r,0.5),off[key].materialPoint(off[key].rows[i],0.5))>0.1))
    for (const r of [plate.rows[0],plate.rows.at(-1)]) assert.equal(r.offset,0)
  }
})

test('the coloured contour and the cross-section use the same local thickness and conserve area',()=>{
  const run=createMountainRun()
  const s=run({events:examples.oblique,time:120,dip:'b'})
  // Trapezoidal quadrature of the displayed profiles, independent of the
  // formula used to compute their peak values.
  const integral=(length,value)=>{
    let sum=0
    for(let i=0;i<200;i++) sum+=(value(i/200)+value((i+1)/200))*0.5
    return sum*length/200
  }
  for(const plate of [s.a,s.b]) for(const r of plate.rows.filter((_,i)=>i%20===0)) {
    const profile=thickness(r,plate.width)
    const {length,span,base}=profile
    assert.ok(length>0 && span<=length)
    approx(integral(span,t=>extraAt(profile,t)),r.retained)
    approx(length*base+r.p+r.under,plate.width)
    if (r.width) {
      approx(extraAt(profile,(r.inset+r.width)/span),LIMIT)
      if (r.inset>0) approx(extraAt(profile,r.inset/span),LIMIT)
      else assert.ok(extraAt(profile,0)>=LIMIT)
    } else assert.ok(extraAt(profile,r.crest/span)<=LIMIT+1e-8)
  }
  const {height,length}=s.cut.basal
  approx(integral(length,t=>height*taper(t)),s.cut.b.under)
  assert.ok(length>0 && length<s.cut.profileA.length)
})

test('material and position comparisons preserve both histories, time and the prescribed intervention',()=>{
  const run=createMountainRun(),events=toggleMotion(examples.oblique,80)
  const input={time:100,events,dip:'b'}
  const before=run({...input,time:80}),late=run(input)
  assert.ok(before.cut.b.under>0)
  assert.equal(late.drive,960)
  assert.equal(late.shift,800)
  assert.ok(late.area<before.area)
  for(const key of ['a','b']) {
    for(const [i,r] of late[key].rows.entries()) {
      const original=before[key].rows[i]
      approx(r.under,original.under)
      approx(r.p,original.p)
      approx(r.offset,original.offset)
      approx(r.retained,original.retained*0.98**20)
    }
  }
  const north=run({...input,transect:480})
  assert.notEqual(north.cut.b.z,late.cut.b.z)
  approx(north.area,late.area)
  const rigid=run({...input,materialB:'rigid',dip:'none'})
  assert.equal(rigid.b.area,0)
  approx(rigid.cut.b.z,0)
  approx(rigid.cut.a.z,720)
  const again=run(input)
  assert.deepEqual(again.a.rows,late.a.rows)
  assert.deepEqual(again.b.rows,late.b.rows)
  const restarted=run({...input,events:toggleMotion(events,100),time:120})
  assert.ok(restarted.cut.b.under>late.cut.b.under && restarted.cut.a.p>late.cut.a.p)
  assert.throws(()=>run({...input,materialB:'rigid'}),RangeError)
  assert.throws(()=>run({...input,materialA:'unknown'}),RangeError)
  assert.throws(()=>run({...input,transect:ROW/2}),RangeError)
})
test('closed profiles meet at the surface and keep the rock on each side, even with underthrusting',()=>{
  const run=createMountainRun()
  for (const [materialA,materialB,dip] of [
    ['hard','soft','none'],['soft','hard','a'],['normal','hard','b'],['normal','rigid','a']
  ]) for(const transect of [-480,0,480]) {
    const {cut}=run({events:examples.oblique,time:120,materialA,materialB,dip,transect})
    assert.ok(cut.closed)
    const top=(r,p)=>baseAt(p,0)+extraAt(p,0)-(r.under ? cut.basal.height : 0)
    approx(top(cut.a,cut.profileA),top(cut.b,cut.profileB))
    for (const [row,profile] of [[cut.a,cut.profileA],[cut.b,cut.profileB]]) {
      const {base,span,length}=profile
      approx(baseAt(profile,0),profile.edgeBase)
      approx(extraAt(profile,1),0)
      // Integrate over the entire section, splitting at both changes of
      // support. The elastic zone can extend past the permanent belt.
      const heights=d=>{
        const t=d/span
        assert.ok(baseAt(profile,t)>=1-1e-10 && extraAt(profile,t)>=0)
        return baseAt(profile,t)+extraAt(profile,t)
      }
      let total=0, start=0
      for(const end of [span,profile.reach,length].sort((a,b)=>a-b)) {
        const dx=(end-start)/64
        for(let i=0;i<64;i++) {
          const d=start+i*dx
          total+=(heights(d)+4*heights(d+dx/2)+heights(d+dx))*dx/6
        }
        start=end
      }
      approx(total,base*length+row.retained)
    }
  }
})
test('the documented comparison comes from loading and has an additive local kilometre budget',()=>{
  const run=createMountainRun()
  for (const [changes,expected] of [
    [{},[473,247,0]],[{materialB:'rigid'},[720,0,0]],[{dip:'b'},[424,230,66]]
  ]) {
    const {cut:{km}}=run({...standard,...changes})
    assert.deepEqual([km.a.shortening,km.b.shortening,km.under],expected)
    for (const time of [0,20,21,59,61,73,80,89,116,120]) for (const transect of [-480,0,480]) {
      const s=run({...standard,...changes,time,transect})
      const {a,b,under}=s.cut.km
      assert.equal(a.shortening+b.shortening+under,Math.max(0,s.drive-240))
      for (const part of [a,b]) {
        assert.equal(part.elastic+part.permanent,part.shortening)
        assert.ok(part.elastic>=0 && part.permanent>=0)
      }
    }
  }
  const first=key=>[...Array(121).keys()].find(time=>key(run({...standard,time})))
  assert.equal(first(s=>s.b.rows.some(r=>r.p>0)),50)
  assert.equal(first(s=>s.cut.b.p>0),65)
  assert.equal(first(s=>s.b.area>0),58)
  assert.equal(first(s=>s.a.area>0),69)
})
test('sliding back just after yielding keeps the existing plastic strain on both soft plates',()=>{
  const events=intervene(intervene(examples.oblique,45,{approach:6}),50,{approach:0,slide:-5})
  const run=createMountainRun()
  const config={materialA:'soft',materialB:'soft',events}
  const before=run({...config,time:50})
  for(const time of [51,54,62]) {
    const after=run({...config,time})
    assert.equal(after.drive,before.drive)
    assert.equal(after.shift,before.shift-5*(time-50))
    for (const pair of after.pairs) approx(pair.a.z+pair.b.z,330)
    for (const key of ['a','b']) for (const [i,row] of after[key].rows.entries()) {
      assert.ok(row.p>=before[key].rows[i].p)
    }
  }
})

test('the first tiny step past the basal threshold converges without chatter',()=>{
  // At e=171 each margin has 54 km of plastic strain and the basal
  // mechanism is exactly at yield. A small additional load must converge
  // even when its elastic residue is below the activation tolerance.
  const move=uniform(1800,1800,'normal','normal','b')
  const result=move(450+7.5e-8)
  const u=result.b.under[100]
  assert.ok(u>0 && u<7.5e-8)
  approx(result.a.z[100]+result.b.z[100],450+7.5e-8,1e-9)
  approx(move(450).b.under[100],u,1e-10)
})
