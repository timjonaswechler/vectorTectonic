import { clamp } from './sphere.js'

const FRACTION=0.30

// Normal coordinate d runs inland from the deformed front. In this
// experiment basal resistance reduces the transmitted load linearly and
// the local shortening per remaining km varies with its square. Thus
// q(d) = ((reach - d) / transfer)^2 up to the end of the loaded zone.
// Its integral is the imposed retreat z. Increase the amplitude only if
// a very short specimen cannot fit the unconstrained zone.
export function reachFor(width,z,transfer) {
  return Math.min(width-z,Math.cbrt(3*transfer*transfer*z))
}

// All thicknesses are multiples of the initial crust. The elastic
// shortening is accommodated in the base, and the surviving plastic
// shortening supplies the cap. The basal tongue has its own budget.
export const taper=t=>0.5+0.5*Math.cos(Math.PI*clamp(t,0,1))

export function thickness(row,width) {
  const length=width-row.z
  // Once the cap is as thick as the original crust, broaden the zone
  // before thickening further. Saturation is possible on a short plate.
  const reach=row.reach??length
  const span=Math.min(reach || length,Math.max(FRACTION*length,2*row.retained))
  const base=1+row.elastic/length, peak=2*row.retained/span
  const compression=reach ? 3*row.elastic/reach : 0
  return {length,span,reach,base,peak,edge:row.edge??peak,compression,edgeBase:row.source?.edgeBase??1+compression}
}

// t is distance inland divided by the span. Both the edge cosine and
// the inland sin² lobe integrate to 1/2. Their blend meets the other
// side without adding or removing rock from either specimen.
export function extraAt({edge,peak},t) {
  const f=taper(t)
  return f*(edge+4*(peak-edge)*(1-f))
}

// Both (1-x)² and 4x(1-x)² integrate to 1/3. A change of edge
// thickness bends the section locally without affecting the far field
// or the integral. The second basis allows a crest behind the front.
export function baseAt({reach,span,compression,edgeBase},t) {
  const d=t*span
  if (d>=reach) return 1
  const x=d/reach, edge=edgeBase-1
  return 1+(1-x)**2*(edge+4*x*(compression-edge))
}

// Integrate the untransported and uneroded thickness from the front.
// The basal contribution leaves the surface, but its original material
// coordinate still belongs to this row. Only the surviving cap is drawn.
function originalAt(row,d) {
  const {reach,elastic,under,p,source}=row
  const x=d/reach
  const stored=(elastic+under)*x*(3+x*(x-3))-
    (3*elastic-(source.edgeBase-1)*reach)*x*(1-x)**3
  if (!p || d>=source.span) return d+stored+p
  const t=d/source.span
  const first=Math.sin(Math.PI*t)/Math.PI
  const second=Math.sin(2*Math.PI*t)/(2*Math.PI)
  return d+stored+p*(t-second)+0.5*source.span*source.edge*(first+second)
}

// The derivative of the integral is positive. Keep a bracket in case
// the peak is inland and a Newton step overshoots it.
export function distanceInland(original,row) {
  const {z,reach,under,source}=row
  if (!z || original===0) return original
  if (original>=reach+z) return original-z
  let lo=Math.max(0,original-z),hi=Math.min(reach,original)
  let d=original*reach/(z+reach)
  for (let n=0;n<40;n++) {
    const residual=originalAt(row,d)-original
    if (Math.abs(residual)<1e-10) break
    if (residual<0) lo=d
    else hi=d
    const t=d/source.span
    const slope=baseAt(source,t)+extraAt(source,t)+3*under/reach*(1-d/reach)**2
    const next=d-residual/slope
    d=next>lo && next<hi ? next : (lo+hi)/2
  }
  return d
}
export const INTERVAL=300

// Listed from the left edge of A to the right edge of B. Distances
// themselves always run from the facing edge into that plate.
export function sectionIntervals(a,b) {
  const intervals=(row,key)=>{
    const width=row.source.length+row.z
    const list=[]
    let near=0
    for(let i=1;i<=Math.round(width/INTERVAL);i++) {
      const far=distanceInland(i*INTERVAL,row)
      list.push({key,near,far,length:far-near})
      near=far
    }
    return list
  }
  return [...intervals(a,'a').reverse(),...intervals(b,'b')]
}
