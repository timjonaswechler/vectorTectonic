import { DEG, RADIUS } from './scenario.js'
import { across, contains, cut } from './geometry.js'

// Parameters of the illustrative deformation model, in km and Myr.
// None of these constants specify a place or a date of mountain formation.
const LAT_STEP = .5 * DEG
const SETBACK = 55
const MAX_WIDTH = 240
const BUILD_SCALE = 410
const DECAY_TIME = 26
export const contours = [0,.38,.72]
const mix = (a,b,f) => a+(b-a)*f

// Intersect the actual polygons with a strip containing no polygon vertex
// in its interior. Inward x increases from the trench towards the continent.
// All crossing edges are linear in u, so the two ends bound the whole strip.
function crossings(ring,dir,south,north) {
  const edges=[]
  let a=ring.at(-1)
  for (const b of ring) {
    if (Math.min(a[1],b[1])<=south && Math.max(a[1],b[1])>=north) {
      const x = u => dir*mix(a[0],b[0],(u-a[1])/(b[1]-a[1]))
      edges.push([x(south),x(north)])
    }
    a=b
  }
  return edges.sort((a,b)=>a[0]+a[1]-b[0]-b[1])
}

// Find a common continental interval across an entire latitude cell. Stop
// at the first inlet or craton. This prevents a ribbon bridging a bay.
function landCell(f, levels, south, north) {
  let near=-Infinity, far=Infinity, a=south
  for (const b of [...levels.filter(u=>u>south && u<north),north]) {
    const [rim,end]=crossings(f.ring,-f.side,a,b)
    if (!rim || !end) return null
    const [core]=crossings(f.craton,-f.side,a,b)
    near=Math.max(near,...rim)
    far=Math.min(far,...end,...(core||[]))
    a=b
  }
  return near<far ? {near,far} : null
}

// This is geometric preprocessing only. The profile does not contain any
// uplift or outline. It can be reused as long as the upper plate is rigid.
export function profile(f) {
  const levels=[...new Set([...f.ring,...f.craton].map(p=>p[1]))].sort((a,b)=>a-b)
  const first=Math.floor(Math.asin(levels[0])/LAT_STEP)
  const last=Math.ceil(Math.asin(levels.at(-1))/LAT_STEP)
  const rows=Array.from({length:last-first+1},(_,i)=>Math.sin((first+i)*LAT_STEP))
  const cells=rows.slice(1).map((u,i)=>landCell(f,levels,rows[i],u))
  return rows.map((u,i)=>{
    const a=cells[i-1], b=cells[i]
    if (!a || !b) return null
    const scale=RADIUS*Math.sqrt(1-u*u)
    const near=Math.max(a.near,b.near), far=Math.min(a.far,b.far)
    const width=Math.min(MAX_WIDTH,(far-near)*scale-2*SETBACK)
    if (width<=0) return null
    const trench=cut(f.trench,u)
    const normal=across(trench,u,0,1).normal
    // Distance from the outer plate boundary to the near continental edge
    // on this parallel. An offshore trench takes longer to affect the land.
    const gap=(near+f.side*trench.lon)*scale
    if (gap<0 || normal<=0) return null
    const x=-f.side*(near+(SETBACK+width/2)/scale)
    return { x,u,scale,normal,gap,capacity:width/(2*scale),low:rows[i-1],high:rows[i+1] }
  })
}

export function bareMargin(sites) {
  return sites.map(site=>site && {site, convergence:0, since:null, load:0})
}

// Exact integration between changes in plate motion. Only the normal
// component supplies shortening. The response starts when accumulated
// convergence reaches the local gap. A stopped margin retains a decaying
// memory of previous uplift. Re-activation builds on that remaining state.
export function advanceMargin(samples,speed,from,to) {
  const dt=to-from
  if (dt===0) return samples
  return samples.map(sample=>{
    if (!sample) return null
    const {site}=sample
    const rate=Math.max(0,site.normal*speed)
    const limit=site.limit??Infinity
    const convergence=Math.min(limit,sample.convergence+rate*dt)
    let {since,load}=sample
    if (rate && convergence>sample.convergence && convergence>=site.gap-1e-9) {
      if (since===null) since=Math.min(to,from+(site.gap-sample.convergence)/rate)
      const increase=convergence-Math.max(site.gap,sample.convergence)
      if (increase>1e-9) load+=increase
    }
    // Once the trench stops against a fragment, the old arc can erode
    // even while the plate keeps moving and the collision belt grows.
    const idle=!rate ? dt : convergence<limit ? 0 : dt-(convergence-sample.convergence)/rate
    if (idle>0) load*=Math.exp(-idle/DECAY_TIME)
    return {site,convergence,since,load}
  })
}

// Follow adjacent positive cross-sections. A new component nucleates as
// a point, expands along and across the margin and can join a neighbour.
function rings(samples,level) {
  const ranges=[]
  const value = s => (s.since===null ? (s.convergence-s.site.gap)/BUILD_SCALE
    : -Math.expm1(-s.load/BUILD_SCALE))-level
  function tip(i,step) {
    const a=samples[i], b=samples[i+step]
    const {x,u,low,high}=a.site
    if (!b) return [x,mix(u,step<0 ? low : high,.5)]
    const f=value(a)/(value(a)-value(b))
    return [mix(x,b.site.x,f),mix(u,b.site.u,f)]
  }
  for (let i=0; i<samples.length; i++) {
    if (!samples[i] || value(samples[i])<=0) continue
    const left=[tip(i,-1)], right=[]
    let since=Infinity
    while (samples[i] && value(samples[i])>0) {
      const s=samples[i], {x,u,capacity}=s.site
      const w=capacity*value(s)
      left.push([x-w,u])
      right.push([x+w,u])
      since=Math.min(since,s.since)
      i++
    }
    const ring=[...left,tip(i-1,1),...right.reverse()]
    ranges.push({level,since,ring})
  }
  return ranges
}

export function rangesFor(samples) {
  return contours.flatMap(level=>rings(samples,level))
}

export function mountainAt(plate,x,u) {
  const range=plate.ranges.find(r=>r.level===0 && contains(r.ring,x,u))
  if (!range) return null
  // A collision can truncate either tip or one side of the original arc.
  let west=Infinity,east=-Infinity,a=range.ring.at(-1)
  for (const b of range.ring) {
    if ((a[1]>u)!==(b[1]>u)) {
      const lon=mix(a[0],b[0],(u-a[1])/(b[1]-a[1]))
      west=Math.min(west,lon)
      east=Math.max(east,lon)
    }
    a=b
  }
  const width=(east-west)*RADIUS*Math.sqrt(1-u*u)
  return {since:range.since, width, growing:!range.pinned && plate.speed>0}
}
