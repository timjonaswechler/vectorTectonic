import { Quaternion } from 'three'
import { RADIUS, ridges, axes, transforms, north, south } from './scenario.js'
import { across, area, contains, coordinates, cut, point, pole, relativeMotion } from './geometry.js'
import { baseline } from './simulation.js'
import { incomingAt } from './subduction.js'
import { collisionAt, collisionBelt, crossSection, exposedArcs, inBlock, moveMargin, sectionAt } from './collision.js'
import { mountainAt, rangesFor } from './orogeny.js'

export { area, basis, contains, coordinates, point, pole } from './geometry.js'
export const rotation = (side,t,run=baseline) => new Quaternion().setFromAxisAngle(pole,run.turn(side,t))

export function section(u) {
  if (Math.abs(u) >= 1 - 1e-14) return null // no unique longitude at a pole
  const index = u < south ? ridges.length : u >= north ? ridges.length+1
    : ridges.findIndex(r => u < r.at(-1)[1])
  return { index, ...cut(axes[index],u) }
}


// Velocities in km/Myr, numerically equal to mm/yr.
function separation(run,t) {
  const [west,east]=run.at(t).plates
  return west.speed+east.speed
}

export function motion(p,tangent,t,run=baseline) {
  return relativeMotion(p,tangent,separation(run,t))
}

export function atRidge(u,t,run=baseline) {
  const slice=section(u)
  return slice && {index:slice.index,...across(slice,u,run.turn(0,t),separation(run,t))}
}

export function atTrench(side,u,t,run=baseline) {
  if (Math.abs(u)>=1-1e-14) return null
  const {plates,contact}=run.at(t)
  const p=plates.find(p=>p.side===side)
  const turn=run.turn(side,t)
  if (side<0 && inBlock(run.block,u)) {
    const row=crossSection(run.block,u,-turn)
    if (contact.attachedAt!==null) {
      return {...across(cut(run.block.far,u),u,-row.shift,-p.speed),
        phase:contact.openedAt===null?'passive':'rear'}
    }
    if (row.phase!=='ocean') return {...across(cut(run.block.near,u),u,0,0),phase:row.phase}
  }
  return {...across(cut(p.fragment.trench,u),u,turn,-p.speed),phase:'ocean'}
}

export function snapshot(t,run=baseline) {
  const state=run.stateAt(t)
  const center=(state.plates[0].turn+state.plates[1].turn)/2
  const impact=state.contact && collisionAt(state.contact,-state.plates[0].turn)
  const plates=state.plates.map(p=>{
    const {side,turn,fragment}=p
    const collision=side<0?impact:null
    const trench=collision?.front ?? fragment.trench.map(([x,u])=>[x+turn,u])
    const swept=turn ? [...fragment.trench,...(collision?.sweptFront??trench).slice().reverse()] : []
    const rearSweep=collision?.rearSweep??[]
    const ranges=exposedArcs(rangesFor(p.samples),collision,-turn)
    const mountainArea=ranges.reduce((a,r)=>r.level===0 ? a+area(r.ring) : a,0)+
      (collision?.landArea??0)+(collision?.attached?collision.blockArea+collision.rearArea:0)
    // Each isochron is stored in material coordinates on its own plate.
    const edge=e=>({birth:e.birth,offset:-side*e.half})
    const bands=state.seams.map((s,i)=>({
      id:(side<0?'N':'T')+String(i+1).padStart(2,'0'),side,
      older:edge(s.older),younger:edge(s.younger),
      outer:turn-side*s.older.half,
      inner:i===state.seams.length-1 ? center : turn-side*s.younger.half
    }))
    // The swept outline remains an independent geometric check. The
    // displayed balance comes from the actual pieces that left the surface.
    const consumedArea=p.incoming.reduce((a,m)=>a+m.consumedArea,0)
    const rearConsumedArea=p.incoming.reduce((a,m)=>m.source.rear?a+m.consumedArea:a,0)
    const remainingArea=p.incoming.reduce((a,m)=>a+m.remainingArea,0)
    return {...p,collision,surface:collision?.surface??fragment,trench,swept,rearSweep,bands,ranges,
      mountainArea,consumedArea,rearConsumedArea,remainingArea}
  })
  // Unwrap the outer plate at the eastern trench. The seam at ±π then
  // lies strictly inside this connected plate for the entire scenario.
  const [west,east]=plates
  const exterior=[...east.trench,...west.trench.map(([x,u])=>[x+2*Math.PI,u]).reverse()]
  return {t,run,plates,exterior,center,impact,shortenedArea:impact?.shortenedArea??0,
    connected:state.connected,events:state.events,
    axisDistance:state.axisDistance,opening:state.opening,spreading:west.speed+east.speed>0,
    basinArea:state.opening*(north-south)*RADIUS**2,
    formedArea:state.opening*2*RADIUS**2,
    remainingArea:west.remainingArea+east.remainingArea,
    consumedArea:west.consumedArea+east.consumedArea}
}

// A vector ring for one part of a band. At a transform, adjoining segments
// end on the same small circle, with different offsets along that circle.
export function bandRing(band, segment) {
  const path = axes[segment]
  const edge = shift => path.map(([lon, u]) => [lon + shift, u])
  return [...edge(band.outer), ...edge(band.inner).reverse()]
}

export function scars(frame) {
  return transforms.map(([a, b]) => {
    const west = Math.min(a[0], b[0]), east = Math.max(a[0], b[0]), u = a[1]
    return {
      active: [[west + frame.center, u], [east + frame.center, u]],
      traces: [
        [[west + frame.plates[0].turn, u], [west + frame.center, u]],
        [[east + frame.center, u], [east + frame.plates[1].turn, u]]
      ]
    }
  })
}


// Motion is constant inside a deposit, even if a drive changed mid-band.
function formedAt(band,distance) {
  const lo=Math.abs(band.older.offset),hi=Math.abs(band.younger.offset)
  if (distance<=lo+1e-12) return band.older.birth
  if (distance>=hi-1e-12) return band.younger.birth
  return band.older.birth+(band.younger.birth-band.older.birth)*(distance-lo)/(hi-lo)
}

// Identify a symbol independently of its underlying material. The small
// pick radius is in unit-sphere chord lengths and scales with zoom.
export function boundaryAt(frame, p, radius) {
  const [lon,u] = coordinates(p)
  const slice = section(u)
  let hit = null, best = radius
  function consider(probe) {
    const d = p.distanceTo(track(probe, frame.t,frame.run))
    if (d < best) {
      best = d
      hit = probe
    }
  }
  if (!slice) return null
  consider({kind:'ridge', segment:slice.index, u, local:slice.lon, side:0})
  for (const {fragment,side} of frame.plates) {
    if (side<0 && frame.impact?.attached && inBlock(frame.impact.block,u)) {
      const {B,F}=sectionAt(frame.impact.block,u)
      const birth=frame.impact.attachedAt
      consider({kind:'suture',u,local:B,side,birth})
      consider({kind:'rear',u,local:F,side,birth})
    } else consider({kind:'trench', u, local:cut(fragment.trench,u).lon, side})
  }
  // The bounding faults link a moving trench to a pinned endpoint. Track
  // a relative position along the growing line, just as a boundary symbol.
  for (const [[a,v],[b]] of frame.impact?.offsets??[]) {
    const fraction=Math.min(1,Math.max(0,(b-lon)/(b-a)))
    const birth=frame.impact.attachedAt??frame.run.reached(-1,sectionAt(frame.impact.block,v).touch)
    consider({kind:'shear',u:v,local:b,side:-1,fraction,birth})
  }
  for (const [segment,{active,traces}] of scars(frame).entries()) {
    const [[a,v],[b]] = active
    const x = Math.max(a, Math.min(b, lon))
    consider({kind:'transform', segment, local:x - frame.center, u:v, side:0})
    for (const [i, [[start],[end]]] of traces.entries()) {
      if (lon <= start || lon >= end) continue
      const {side,turn} = frame.plates[i]
      const b0 = Math.abs(lon-(side < 0 ? start : end))
      consider({kind:'trace', segment, local:lon-turn, u:v, side, birth:frame.run.reached(0,b0)})
    }
  }
  return hit
}

export function boundaryMotion(probe,t,run=baseline) {
  if (probe.kind==='ridge') return atRidge(probe.u,t,run)
  const p=track(probe,t,run)
  if (!p) return null
  if (probe.kind==='suture' || (probe.kind==='trench' && probe.side<0 &&
      inBlock(run.block,probe.u) && run.at(t).contact.attachedAt!==null)) {
    return across(cut(run.block.near,probe.u),probe.u,run.turn(-1,t)+run.block.detach,0)
  }
  if (probe.kind==='trench' || probe.kind==='rear') return atTrench(probe.side,probe.u,t,run)
  const tangent=pole.clone().cross(p).normalize()
  if (probe.kind==='shear') return relativeMotion(p,tangent,run.at(t).plates[0].speed)
  return motion(p,tangent,t,run)
}

// A selected point may have entered a growing belt, left it through erosion
// and re-entered later. Between drive events the local outline only grows or
// only shrinks. Search the first growing interval that covered the point, then
// bisect *that* interval against the same polygon used for drawing and picking.
export function firstDeformation(frame,probe) {
  const {side,local,u}=probe, {run,t}=frame
  const i=side<0 ? 0 : 1
  const covered = time => rangesFor(run.stateAt(time).plates[i].samples).some(
    r=>r.level===0 && contains(r.ring,local,u))
  for (const [j,state] of run.checkpoints.entries()) {
    if (state.t>=t) break
    if (!state.plates[i].speed) continue
    let lo=state.t, hi=Math.min(t,run.checkpoints[j+1]?.t ?? t)
    if (!covered(hi)) continue
    while (hi-lo>1e-8) {
      const mid=(lo+hi)/2
      if (covered(mid)) hi=mid
      else lo=mid
    }
    return hi
  }
  return null
}

export function arrivalAt(run,side,distance,u) {
  if (side<0 && inBlock(run.block,u)) {
    const {T,F,touch}=sectionAt(run.block,u)
    const beyond=distance-(T-F)
    if (beyond>=-1e-12) return run.rearReached(Math.max(0,beyond),{crossing:true})
    if (distance>=touch-1e-12) return null
  }
  return run.reached(side,distance,{crossing:true})
}

// Look up an actual material point in its birth band. Tracking stores its
// local coordinate, so after selection the position follows the plate.
export function inspect(frame, p) {
  const [lon, u] = coordinates(p)
  const slice = section(u)
  if (!slice) return { kind:'pole', local:0, u:Math.sign(u), side:0 }
  if (frame.t > 0) {
    const delta = lon - slice.lon - frame.center
    // At an isochron choose the younger interval, at the axis the east
    // side. Snap only roundoff-sized discrepancies from the sphere inverse.
    const eps = 1e-12
    const plate = frame.plates[delta < -eps ? 0 : 1]
    const distance = Math.abs(delta)
    const band = plate.bands.find((b,i) => distance <= Math.abs(b.outer - frame.center) + eps &&
      (i === plate.bands.length - 1 || distance > Math.abs(b.inner - frame.center) + eps))
    if (band) {
      const local = lon - plate.turn
      const birth = formedAt(band,Math.abs(local-slice.lon))
      // At the last rim before a pause the speed comes from the interval
      // that formed the rock, even when the current rate is already zero.
      const normal=atRidge(u,band.older.birth,frame.run).normal
      return { kind: 'ocean', side: plate.side, local, u, id: band.id, segment: slice.index, birth, normal }
    }
  }
  const plate = frame.plates[lon < slice.lon + frame.center ? 0 : 1]
  const {fragment,side,turn} = plate
  const front = cut(fragment.trench,u).lon
  const distance = side * (lon - front)
  const block=plate.collision?.block
  const row=inBlock(block,u) ? crossSection(block,u,-turn) : null
  if (row && lon>=row.F && lon<row.B) {
    return {kind:'microcontinent',side:plate.collision.attached?-1:0,id:block.id,local:lon+row.shift,u,
      touch:frame.run.reached(side,row.touch),collision:frame.run.reached(side,row.land),
      belt:!!collisionBelt(plate.collision,lon,u)}
  }
  if (row ? lon<row.front : distance>side*turn) {
    const material=incomingAt(plate.incoming,lon,u)
    const arrival=arrivalAt(frame.run,side,distance,u)
    return {kind:'exterior',side:0,toward:side,local:lon,u,distance,arrival,...material}
  }
  const local = row ? moveMargin(block,u,lon,-turn,true) : lon-turn
  const kind = !contains(fragment.ring,local,u) ? 'inherited'
    : contains(fragment.craton,local,u) ? 'craton' : 'continent'
  const belt = kind==='continent' && Boolean(mountainAt(plate,lon-turn,u) || collisionBelt(plate.collision,lon,u,true))
  if (row && kind==='inherited') {
    return {kind,side,local,u,belt,closure:frame.run.reached(side,row.land)}
  }
  return {kind,side,local,u,belt}
}

export function track(probe,t,run=baseline) {
  if (!probe || (probe.birth != null && probe.birth > t + 1e-8)) return null
  const p = point([probe.local, probe.u])
  if (probe.arrival != null && t > probe.arrival + 1e-8) return null
  if (probe.kind==='exterior' || probe.kind==='pole') return p
  const d=-run.turn(-1,t)
  if (['microcontinent','suture','rear'].includes(probe.kind)) {
    return point([probe.local-Math.max(0,d-run.block.detach),probe.u])
  }
  if (probe.kind==='shear') {
    const row=crossSection(run.block,probe.u,d)
    const end=run.at(t).contact.attachedAt===null?row.front:row.F
    return point([end-probe.fraction*(end-(row.T-d)),probe.u])
  }
  if (probe.side===-1 && inBlock(run.block,probe.u)) {
    // A selected old trench stays with its own trace through welding.
    if (probe.kind==='trench') return point([crossSection(run.block,probe.u,d).front,probe.u])
    const x=moveMargin(run.block,probe.u,probe.local,d)
    return x===null ? null : point([x,probe.u])
  }
  return p.applyQuaternion(rotation(probe.side,t,run))
}
