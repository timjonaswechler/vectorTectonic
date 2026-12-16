import test from 'node:test'
import assert from 'node:assert/strict'
import { distance, R } from '../src/sphere.js'
import { BLOCK, contact, GAP, HALF, highestDrive, materialPoint, moveBlock, WIDTH, YIELD } from '../src/contact.js'

const base = { drive:1080, coupling:540, shift:0 }
const near = (a,b,tol=1e-8) => assert.ok(Math.abs(a-b) < tol, `${a} ≠ ${b}`)

test('before first contact, every material point moves as part of one rigid plate', () => {
  const rest = contact({...base, drive:0}), free = contact({...base, drive:GAP-1})
  assert.equal(free.touching,false)
  assert.equal(contact({...base, drive:GAP}).touching,true)
  near(free.area, free.original, 1e-6)
  const span = (s,d) => distance(materialPoint(s.rows[1],d,0), materialPoint(s.rows.at(-6),d,1))
  near(span(rest,0), span(free,GAP-1))
  for (const r of free.rows) near(r.strain,0)
})

test('the uncoupled control has two sharp one-sided offsets, never a one-cell chamfer', () => {
  for (const step of [60,30,15]) {
    const s = contact({...base, coupling:0, step})
    const [south,block,north] = s.sections
    assert.equal(south.at(-1).y, block[0].y)
    assert.equal(north[0].y, block.at(-1).y)
    near(south.at(-1).front, base.drive)
    near(north[0].front, base.drive)
    near(s.middle.front, GAP)
    near(s.neighbour.z,0)
    near(s.original - s.area, 2*(base.drive-GAP)*R*Math.sin(BLOCK/R), 1e-6)
  }
})

test('elastic solution approaches the continuous free-end cosh profile under refinement', () => {
  const L = base.coupling
  const exact = y => (base.drive-GAP)*Math.cosh((HALF-Math.abs(y))/L)/Math.cosh((HALF-BLOCK)/L)
  let previous = Infinity
  for (const step of [60,30,15,5]) {
    const s = contact({...base, step})
    const err = Math.max(...s.rows.filter(r => Math.abs(r.y)>BLOCK).map(r => Math.abs(r.z-exact(r.y))))
    assert.ok(err < previous/3)
    previous = err
  }
  assert.ok(previous < 0.002)
})

test('moving an obstacle north or south mirrors the whole solution even close to a free end', () => {
  const a = contact({...base, shift:1200}), b = contact({...base, shift:-1200})
  a.rows.forEach((r, i) => near(r.z,b.rows.at(-1-i).z))
  assert.ok(a.rows.at(-1).z > a.rows[0].z)
})

test('neighbours feel stronger coupling and shortening is recovered on elastic unloading', () => {
  const nearBy = [0,60,240,600,1200].map(coupling => contact({...base,coupling}).neighbour.strain)
  for (let i=1;i<nearBy.length;i++) assert.ok(nearBy[i] > nearBy[i-1])
  const unloaded = contact({...base, peak:1440, drive:0})
  assert.ok(unloaded.rows.every(r => r.z === 0 && r.p === 0))
})

test('plasticity starts at yield, survives unloading and retains the same peak history on reloading', () => {
  for (const coupling of [0,540,1200]) {
    const p = {...base, coupling, plastic:true, drive:0}
    near(contact({...p,peak:GAP+YIELD}).middle.z,0)
    const relaxed = contact({...p,peak:1080}), reloaded = contact({...p,peak:1080,drive:720})
    assert.ok(relaxed.middle.z > 0 && relaxed.middle.z < 1080-GAP)
    assert.equal(relaxed.touching,false)
    assert.deepEqual(relaxed.rows.map(r => r.p), reloaded.rows.map(r => r.p))
    near(relaxed.middle.p, (1080-GAP-YIELD)/1.5)
    assert.ok(relaxed.middle.z < reloaded.middle.z)
  }
})

test('contacts cannot pull or penetrate, free nodes balance and material stays ordered', () => {
  for (const shift of [-1200,0,660]) for (const coupling of [30,180,750,1440]) {
    for (const drive of [0,240,450,570,600,970,1440]) {
      const s = contact({drive,peak:1440,shift,coupling,plastic:true})
      const k = (coupling/30)**2
      for (let i=0; i<s.rows.length; i++) {
        const r = s.rows[i]
        assert.ok(r.z >= -1e-7 && r.z < WIDTH)
        const inside = Math.abs(r.y - shift) <= BLOCK
        if (inside) assert.ok(r.front <= GAP + 1e-6)
        const left = s.rows[i-1] ?? s.rows[i+1], right = s.rows[i+1] ?? s.rows[i-1]
        const pressure = r.z-r.p+k*(2*r.z - left.z - right.z)
        if (inside && Math.abs(r.front - GAP)<1e-6) assert.ok(pressure > -1e-6)
        else near(pressure,0,1e-6)
        // Sum the material width along an actual parallel, not the map x value.
        const west = materialPoint(r,drive,0), east = materialPoint(r,drive,1)
        const span = Math.atan2(east.x,east.z) - Math.atan2(west.x,west.z)
        assert.ok(span>0)
        near(span*R*r.thickness, WIDTH)
      }
    }
  }
})

test('invalid history and grids that miss an obstacle end are rejected', () => {
  assert.throws(() => contact({...base, peak:0}), RangeError)
  assert.throws(() => contact({...base, shift:11}), RangeError)
  assert.throws(() => contact({...base, step:0}), RangeError)
})

test('unloading can leave two separated contacts, passing a free corner cannot load the block', () => {
  const pulse={...base,peak:1080,plastic:true}
  const partial=contact({...pulse,drive:510})
  assert.ok(partial.partial && partial.touching)
  assert.ok(partial.middle.front<GAP)
  assert.equal(partial.patches.length,2)
  assert.equal(partial.patches[0][0].y,-BLOCK)
  assert.equal(partial.patches[1].at(-1).y,BLOCK)
  const sharp=contact({...pulse,drive:GAP,coupling:0})
  assert.equal(sharp.sections[0].at(-1).front,GAP)
  assert.ok(sharp.middle.front<GAP)
  assert.equal(sharp.touching,false)
})

test('unloaded translation leaves permanent shortening on the old material, not on the obstacle', () => {
  for (const coupling of [0,540,1440]) {
    const start = {...base, coupling, drive:0, peak:1080, plastic:true}
    const moved = {...start, ...moveBlock(start,1200)}
    const a=contact(start), b=contact(moved)
    assert.equal(highestDrive(moved),1080)
    near(a.area,b.area,1e-6)
    for (const r of a.rows) {
      const match = b.rows.find(s=>s.y===r.y && s.p===r.p)
      assert.ok(match)
      near(r.z,match.z)
    }
    const second=contact({...moved,peak:1080})
    assert.ok(second.area < a.area)
    near(second.rows.find(r=>r.y===0).p,368)
    near(second.middle.p,368)
    if (!coupling) {
      near(b.middle.strain,0)
      near(second.rows.find(r=>r.y===600).strain,0) // untouched sliver between the two positions
    }
  }
})

test('drag speed does not skip material rows, and moving under load differs from moving after release', () => {
  for (const coupling of [0,540]) {
    const start={...base,peak:1080,coupling,plastic:true}
    const jump={...start,...moveBlock(start,1200)}
    let steps=start
    for (let y=30;y<=1200;y+=30) steps={...steps,...moveBlock(steps,y)}
    const a=contact({...jump,drive:0}), b=contact({...steps,drive:0})
    assert.deepEqual(a.rows,b.rows)
    near(a.rows.find(r=>r.y===600).p,368)
    const elastic=contact({...jump,drive:0,plastic:false})
    near(elastic.area,elastic.original,1e-6)
    assert.ok(elastic.rows.every(r=>r.z===0))
  }
})
