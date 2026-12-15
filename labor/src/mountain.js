import { Quaternion, Vector3 } from 'three'
import { BLOCK, GAP, WIDTH, surface } from './contact.js'
import { accumulate, blankMargin, margin, materials, solvePair } from './collision.js'
import { area, clamp, lerp, R } from './sphere.js'

// Time in Myr. The input speeds (mm/yr = km/Myr) are relative rates.
// The moving contact traverses at most one material row per substep.
export const END_TIME = 120
export const ROW = 5
// Leave space beyond the moving obstacle. A nearby free end otherwise
// changes the strain and clips the tip of the belt late in the experiment.
export const HALF = 3000
export const ACROSS = 1800
// Keep the tracked points off the central transect even in a frontal run.
export const MARKER_Y = -240
export const initialRock = {materialA:'normal',materialB:'hard',dip:'none',spread:true}
const FRACTION = 0.30
export const LIMIT = 0.10
export const initialMotion = { time:0, approach:12, slide:10, erosion:2 }

// These controls prescribe relative motion only. All three examples use
// the same contact solver and start with no irreversible deformation.
const firstContact=GAP/initialMotion.approach
export const examples={
  oblique:[initialMotion],
  frontal:[{...initialMotion,slide:0}],
  tangent:[initialMotion,{...initialMotion,time:firstContact,approach:0}]
}

export function forcing(events, time) {
  return events.findLast(event => event.time<=time)
}

// Changing an input at t cannot move any material at t. Keep all earlier
// events. Rewinding and editing starts a new continuation of that history.
export function intervene(events, time, change) {
  const current=forcing(events,time)
  const next={...current,...change,time}
  // The last moving command may have been entered at this very instant.
  // Storing it with the halt keeps it across erosion edits and rewinds.
  if (next.approach || next.slide) delete next.resume
  else if (current.approach || current.slide) {
    next.resume={approach:current.approach,slide:current.slide}
  }
  return [...events.filter(e=>e.time<time),next]
}

export function toggleMotion(events,time) {
  const {approach,slide,resume}=forcing(events,time)
  const restored=resume ?? initialMotion
  return intervene(events,time,approach || slide ?
    {approach:0,slide:0} : {approach:restored.approach,slide:restored.slide})
}


function setup({materialA=initialRock.materialA,materialB=initialRock.materialB,dip='none',spread=true}) {
  if (!['a','b','none'].includes(dip) || typeof spread!=='boolean') throw new RangeError('Ungültiger Materialversuch.')
  return {
    a:margin(materialA,WIDTH,HALF,ROW,dip==='a'),
    b:margin(materialB,ACROSS,BLOCK,ROW,dip==='b'),spread
  }
}

function initialState(spec) {
  return {drive:0,shift:0,a:blankMargin(spec.a),b:blankMargin(spec.b)}
}

function advance(prev,rates,spec) {
  const {approach,slide,erosion}=rates
  const n=Math.max(1,Math.abs(slide)/ROW), dt=1/n
  let {a,b,drive,shift}=prev
  for (let j=0;j<n;j++) {
    drive+=approach*dt
    shift+=slide*dt
    if (drive<=GAP) continue
    const offset=(HALF+shift-BLOCK)/ROW
    const next=approach || slide ? solvePair(spec.a,spec.b,offset,drive-GAP,a,b) : {a,b}
    a=accumulate(spec.a,a,next.a,erosion,dt,spec.spread)
    b=accumulate(spec.b,b,next.b,erosion,dt,spec.spread)
  }
  const gain=(current,old)=>({...current,gain:current.p.map((p,i)=>p-old.p[i])})
  return {drive,shift,a:gain(a,prev.a),b:gain(b,prev.b)}
}

// All thicknesses are multiples of the initial crust. The elastic
// shortening is accommodated in the base, and the surviving plastic
// shortening supplies the cap. The basal tongue has its own budget.
export const taper=t=>0.5+0.5*Math.cos(Math.PI*clamp(t,0,1))

export function thickness(row,width) {
  const length=width-row.z
  // Once the cap is as thick as the original crust, broaden the zone
  // before thickening further. Saturation is possible on a short plate.
  const span=Math.min(length,Math.max(FRACTION*length,2*row.retained))
  const base=1+row.elastic/length, peak=2*row.retained/span
  return {length,span,base,peak,edge:row.edge??peak,edgeBase:base}
}

// t is distance inland divided by the span. Both the edge cosine and
// the inland sin² lobe integrate to 1/2. Their blend meets the other
// side without adding or removing rock from either specimen.
export function extraAt({edge,peak},t) {
  const f=taper(t)
  return f*(edge+4*(peak-edge)*(1-f))
}

// Match the bases at contact, including the step at the top of a basal
// tongue. Subtract the mean of the taper over the whole specimen, so
// that joining the profiles never changes a side's cross-sectional area.
export function baseAt({base,edgeBase,length,span},t) {
  const mean=span/(2*length)
  return base+(edgeBase-base)*(taper(t)-mean)/(1-mean)
}

// Invert the same profile to locate *both* edges of the mapped belt.
// A crest displaced inland can leave the contact below the threshold.
function beltBounds(row,threshold,width) {
  const {span,edge,peak}=thickness(row,width)
  const k=4*(peak-edge), m=k+edge
  const at=f=>span*Math.acos(clamp(2*f-1,-1,1))/Math.PI
  const f=k ? Math.min(1,m/(2*k)) : 1
  const crest=at(f), level=f*(m-k*f)-threshold
  if (level<=0) return {width:0,inset:crest,crest,level}
  const root=Math.sqrt(Math.max(0,m*m-4*k*threshold))
  const inset=edge>=threshold ? 0 : at((m+root)/(2*k))
  return {width:at(2*threshold/(m+root))-inset,inset,crest,level}
}

// u is the length of rest crust removed from the surface, in units of
// the original thickness. A tapered tongue with this same cross-sectional
// area, not another mountain, is drawn beneath the opposite plate.
export function basement(under,available) {
  if (!under) return {height:0,length:0}
  const height=Math.max(2*under/available,Math.min(0.65,Math.sqrt(under/300)))
  return {height,length:2*under/height}
}

// Interpolate the threshold crossing between rows. Split colours halfway
// between active/inactive neighbours. The map and area use the same polygons.
export function beltSections(rows,threshold=LIMIT,width=WIDTH) {
  const sections=[]
  const between=(a,b,t,width)=>({y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),width,
    inset:width ? lerp(a.inset,b.inset,t) : lerp(a.crest,b.crest,t)})
  const edge=(a,b)=>between(a,b,a.level/(a.level-b.level),0)
  let prev, profile
  for (const row of rows) {
    const r=threshold===LIMIT && row.level!==undefined ? row : {...row,...beltBounds(row,threshold,width)}
    if (r.width>0) {
      // Include the midpoint regardless of colour. Halting the plates
      // must not change the spherical boundary when the colours merge.
      const start=profile ? between(prev,r,0.5,(prev.width+r.width)/2) : prev && edge(prev,r)
      if (profile) profile.push(start)
      if (!profile || r.growing!==prev.growing) {
        profile=start ? [start] : []
        sections.push({growing:r.growing,profile})
      }
      profile.push(r)
    } else if (profile) {
      profile.push(edge(prev,r))
      profile=null
    }
    prev=r
  }
  return sections
}
// Both rigid reference frames still rotate on the sphere. The facing
// meridians coincide at x=0. Apply B's extra shortening about A's local
// north axis, so paired fronts meet exactly at x=zB=D-zA also during slip.
const northAxis=new Vector3(0,1,0), xAxis=new Vector3(1,0,0)
export function placement(drive,shift) {
  const frame=new Quaternion().setFromAxisAngle(northAxis,(GAP-drive)/(2*R))
  const a=frame.clone().multiply(new Quaternion().setFromAxisAngle(xAxis,shift/(2*R)))
  const b=frame.clone().multiply(new Quaternion().setFromAxisAngle(xAxis,-shift/(2*R)))
  const localNorth=northAxis.clone().applyQuaternion(a)
  return {
    left:(row,fraction=1)=>surface(drive-GAP-WIDTH+fraction*(WIDTH-row.z),row.y).applyQuaternion(a),
    right:(x,y,z=0)=>surface(x,y).applyQuaternion(b).applyAxisAngle(localNorth,(1-x/ACROSS)*z/R)
  }
}

// Convert cumulative flow past the two sides of a cell to a mean lateral
// excursion of its upper crust. The parabolic profile in the normal direction
// vanishes at the two margins. Its integral is 2/3 of the remaining width.
function lateral(spec,state,i) {
  if (i===0 || i===spec.n-1) return 0
  const y=i*spec.step-spec.half
  const flux=(state.flux[i]+state.flux[i-1])/2
  return 1.5*flux/((spec.width-state.z[i])*Math.cos(y/R))
}

function interpolate(spec,values,y) {
  const t=clamp((y+spec.half)/ROW,0,spec.n-1)
  const i=Math.min(Math.floor(t),spec.n-2)
  return lerp(values[i],values[i+1],t-i)
}

// Grids and white markers follow the transported material, while the
// contact constraint is imposed on the two facing boundaries.
function materialRow(spec,state,i,f) {
  const y=i*ROW-spec.half+4*f*(1-f)*lateral(spec,state,i)
  return {y,z:interpolate(spec,state.z,y)}
}

function markerRows(spec,state) {
  return {
    a:materialRow(spec.a,state.a,(HALF+MARKER_Y)/ROW,0.25),
    b:materialRow(spec.b,state.b,(BLOCK+MARKER_Y)/ROW,1-920/ACROSS)
  }
}

export function ribbon(plate,profile) {
  const edge=profile.map(row=>plate.point(row,1-row.inset/(plate.width-row.z)))
  const inland=profile.map(row=>plate.point(row,1-(row.inset+row.width)/(plate.width-row.z)))
  return [...edge,...inland.reverse()]
}

function plateSnapshot(spec,state,point,moving) {
  const rows=Array.from(state.p,(p,i)=>{
    const y=i*ROW-spec.half, under=state.under[i]
    const row={y,p,under,z:state.z[i],retained:state.retained[i],loss:state.loss[i],
      offset:lateral(spec,state,i),growing:moving && state.gain[i]>1e-7}
    row.elastic=row.z-p-under
    return row
  })
  return {...spec,rows,point,
    at:y=>rows[(y+spec.half)/ROW],
    materialPoint:(row,f)=>point(materialRow(spec,state,(row.y+spec.half)/ROW,f),f)}
}

function mapBelts(plate) {
  for (const row of plate.rows) Object.assign(row,beltBounds(row,LIMIT,plate.width))
  plate.sections=beltSections(plate.rows,LIMIT,plate.width)
  plate.growing=plate.sections.some(s=>s.growing)
  // Use the spherical polygons drawn on the map. A closed pair shares
  // only its edge, so neither surface is counted twice.
  plate.area=plate.sections.reduce((sum,s)=>sum+Math.abs(area(ribbon(plate,s.profile))),0)
}

// Round at the shared boundary first. This keeps the displayed contributions
// additive, even when a kilometre is split between three mechanisms.
function kilometres({a,b}) {
  const part=(row,z)=>{
    const shortening=z-Math.round(row.under)
    const permanent=Math.min(shortening,Math.round(row.p))
    return {shortening,permanent,elastic:shortening-permanent}
  }
  const left=Math.round(a.z), total=Math.round(a.z+b.z)
  return {a:part(a,left),b:part(b,total-left),under:Math.round(a.under+b.under)}
}

function snapshot(spec,state,rates,transect) {
  const {drive,shift}=state
  const moving=Boolean(rates.approach || rates.slide)
  const pose=placement(drive,shift)
  const a=plateSnapshot(spec.a,state.a,pose.left,moving)
  const b=plateSnapshot(spec.b,state.b,(r,f)=>pose.right((1-f)*ACROSS,r.y,r.z),moving)
  const right=(x,y)=>pose.right(x,y,interpolate(spec.b,state.b.z,y))
  const pairs=b.rows.map(row=>{
    const other=a.at(shift+row.y)
    const gap=Math.max(0,GAP-drive+other.z+row.z)
    const closed=gap<1e-6
    if (closed) {
      const shared=Math.min(thickness(other,a.width).peak,thickness(row,b.width).peak)
      other.edge=row.edge=shared
    }
    return {a:other,b:row,gap,closed}
  })
  // Continue the shape past each corner of B, fading into the free
  // shoulder of A instead of switching profile in a single 5 km row.
  for (const end of [pairs[0],pairs.at(-1)]) {
    if (!end.closed) continue
    const peak=thickness(end.a,a.width).peak
    if (!peak || peak===end.a.edge) continue
    const direction=Math.sign(end.b.y), reach=materials[a.material].coupling
    for (let d=ROW;d<reach;d+=ROW) {
      const r=a.at(end.a.y+direction*d)
      if (!r) break
      r.edge=thickness(r,a.width).peak*(1-(1-end.a.edge/peak)*taper(d/reach))
    }
  }
  mapBelts(a)
  mapBelts(b)
  const cut=pairs[(transect+BLOCK)/ROW]
  if (!cut) throw new RangeError('Querschnitt außerhalb der Kontaktfläche.')
  cut.km=kilometres(cut)
  cut.profileA=thickness(cut.a,spec.a.width)
  cut.profileB=thickness(cut.b,spec.b.width)
  cut.basal=basement(cut.a.under+cut.b.under,cut.a.under ? cut.profileB.length : cut.profileA.length)
  if (cut.closed) {
    const base=Math.min(cut.profileA.base,cut.profileB.base)
    cut.profileA.edgeBase=base+(cut.a.under ? cut.basal.height : 0)
    cut.profileB.edgeBase=base+(cut.b.under ? cut.basal.height : 0)
  }
  return {a,b,pairs,cut,area:a.area+b.area,growing:a.growing || b.growing,drive,shift,rates,
    gap:Math.max(0,GAP-drive),contact:pairs.some(pair=>pair.closed),
    low:shift-BLOCK,high:shift+BLOCK,left:pose.left,right,
    markers:markerRows(spec,state)}
}

function tracePoint(spec,state) {
  const pose=placement(state.drive,state.shift),{a,b}=markerRows(spec,state)
  return {a:pose.left(a,0.25),b:pose.right(920,b.y,b.z)}
}
// The timeline cache is local to this study. Reuse an unchanged prefix when
// the user edits a rate or scrubs back and forth. Never edit a stored state.
export function createMountainRun() {
  const states=[]
  let spec,materialKey
  let previous=[]
  return config=>{
    const {time,events,transect=0}=config
    const key=[config.materialA,config.materialB,config.dip,config.spread].join('/')
    // Rock properties are initial conditions. Editing them replays all
    // motion commands, including earlier stops, with the new specimens.
    if (key!==materialKey) {
      spec=setup(config)
      materialKey=key
      states.length=0
      states.push(initialState(spec))
    }
    if (!Number.isInteger(time) || time<0 || time>END_TIME || events[0]?.time!==0 ||
        events.some((e,i)=>!Number.isInteger(e.time) || e.time>END_TIME || i>0 && events[i-1].time>=e.time ||
          !Number.isInteger(e.approach) || e.approach<0 || e.approach>12 ||
          !Number.isInteger(e.slide/ROW) || Math.abs(e.slide)>10 ||
          !Number.isFinite(e.erosion) || e.erosion<0 || e.erosion>=100)) {
      throw new RangeError('Ungültiger Verlauf der Plattenbewegung.')
    }
    for (let i=0;i<Math.max(previous.length,events.length);i++) {
      const a=previous[i], b=events[i]
      if (!a || !b || a.time!==b.time || a.approach!==b.approach || a.slide!==b.slide || a.erosion!==b.erosion) {
        states.length=Math.min(states.length,1+Math.min(a?.time??Infinity,b?.time??Infinity))
        break
      }
    }
    previous=events.map(e=>({...e}))
    while (states.length<=time) {
      states.push(advance(states.at(-1),forcing(events,states.length-1),spec))
    }
    const trace=states.slice(0,time+1).map(s=>tracePoint(spec,s))
    return {...snapshot(spec,states[time],forcing(events,time),transect),trace}
  }
}
