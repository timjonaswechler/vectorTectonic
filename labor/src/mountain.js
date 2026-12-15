import { Quaternion, Vector3 } from 'three'
import { BLOCK, GAP, WIDTH, surface } from './contact.js'
import { accumulate, blankMargin, margin, materials, solvePair } from './collision.js'
import { baseAt, distanceInland, extraAt, reachFor, sectionIntervals, taper, thickness } from './localization.js'
import { area, clamp, lerp, R } from './sphere.js'

export { baseAt, extraAt, taper, thickness }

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

// Heights are fractions of the undeformed crustal thickness, with the
// original surface at zero. In a simple Airy column most of the additional
// thickness is a root. Only the upper side carries a separate basal tongue.
export function columnAt(cut,key,d) {
  const row=cut[key], p=key==='a' ? cut.profileA : cut.profileB
  const t=d/p.span, base=baseAt(p,t), cap=extraAt(p,t)
  const {height,length}=cut.basal
  const tongue=length && !row.under ? height*taper(d/length) : 0
  let rise=(base-1+cap+tongue)/7
  if (cut.rigidB) {
    if (key==='b') rise=0
    else if (row.under) rise*=1-taper(d/p.reach)
  }
  const bottom=base+cap-rise
  return {rise,base,cap,bottom,tongue}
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

// Lateral flow also tapers to zero at the inland end of the loaded
// zone. Transported material can enter a neighbouring uncompressed row,
// so the transport width has a lower limit of one coupling length.
function transportWidth(spec,z) {
  return Math.max(materials[spec.material].coupling??0,reachFor(spec.width,z,spec.transfer))
}
function lateral(spec,state,i) {
  if (i===0 || i===spec.n-1 || spec.rigid) return 0
  const y=i*spec.step-spec.half
  const flux=(state.flux[i]+state.flux[i-1])/2
  return 1.5*flux/(transportWidth(spec,state.z[i])*Math.cos(y/R))
}

// The same local profiles give both the positions of the original
// material grid and the visible thickness. Keep the pre-erosion profile
// separate, so that erosion alone can never move a marker.
function rowAt(spec,state,i,moving) {
  const y=i*ROW-spec.half, under=state.under[i],p=state.p[i],z=state.z[i]
  const row={y,p,under,z,elastic:z-p-under,retained:state.retained[i],loss:state.loss[i],
    reach:reachFor(spec.width,z,spec.transfer),offset:lateral(spec,state,i),
    growing:moving && state.gain[i]>1e-7}
  row.source=thickness({...row,retained:p},spec.width)
  return row
}

// When replaying a trace only its two material rows and their neighbours
// are needed. Build the full set of rows only for the current snapshot.
function rowAccess(spec,state,moving=false) {
  const offset=(HALF+state.shift-BLOCK)/ROW
  const pairs=[], wings=[]
  function pair(j) {
    if (pairs[j]) return pairs[j]
    const a=rowAt(spec.a,state.a,offset+j,moving)
    const b=rowAt(spec.b,state.b,j,moving)
    const gap=Math.max(0,GAP-state.drive+a.z+b.z)
    const closed=gap<1e-6
    const basal=basement(a.under+b.under,a.under ? b.source.length : a.source.length)
    if (closed) {
      // The lower edge meets the base of the tongue. Limit the edge
      // value so that the inland profile stays nonnegative.
      const lower=a.under ? a.source : b.source
      const shared=Math.min(a.source.compression,b.source.compression,4/3*lower.compression-basal.height)
      a.source.edgeBase=1+shared+(a.under ? basal.height : 0)
      b.source.edgeBase=1+shared+(b.under ? basal.height : 0)
      a.source.edge=b.source.edge=Math.min(a.source.peak,b.source.peak)
      a.edge=b.edge=Math.min(thickness(a,spec.a.width).peak,thickness(b,spec.b.width).peak)
    }
    return pairs[j]={a,b,gap,closed,basal}
  }

  function left(i) {
    const j=i-offset
    if (j>=0 && j<spec.b.n) return pair(j).a
    if (wings[i]) return wings[i]
    const row=rowAt(spec.a,state.a,i,moving)
    // Fade the edge correction beyond the two corners of B. A sudden
    // switch here would distort a single 5 km strip in the grid.
    const tip=clamp(j,0,spec.b.n-1),d=Math.abs(j-tip)*ROW
    const length=materials[spec.a.material].coupling
    if (d<length && pair(tip).closed) {
      const end=pair(tip).a, fade=taper(d/length)
      const shoulder=(value,peak,edge)=>peak ? value*(1-(1-edge/peak)*fade) : value
      row.source.edgeBase=1+shoulder(row.source.compression,end.source.compression,end.source.edgeBase-1)
      row.source.edge=shoulder(row.source.peak,end.source.peak,end.source.edge)
      row.edge=shoulder(thickness(row,spec.a.width).peak,thickness(end,spec.a.width).peak,end.edge)
    }
    return wings[i]=row
  }
  return {a:left,b:j=>pair(j).b,pair}
}

function materialRow(spec,get,i,f) {
  const row=get(i), rest=(1-f)*spec.width
  const here=distanceInland(rest,row)
  let y=row.y,z=row.z,d=here
  if (row.offset && f>0 && f<1) {
    const x=Math.min(1,here/transportWidth(spec,z))
    y+=4*x*(1-x)*row.offset
    if (y!==row.y) {
      const t=clamp((y+spec.half)/ROW,0,spec.n-1)
      const j=Math.min(Math.floor(t),spec.n-2)
      const lo=get(j),hi=get(j+1)
      z=lerp(lo.z,hi.z,t-j)
      d=lerp(distanceInland(rest,lo),distanceInland(rest,hi),t-j)
    }
  }
  return {y,z,f:f===0 || f===1 ? f : 1-d/(spec.width-z)}
}

function withMarkers(spec,state) {
  const get=rowAccess(spec,state)
  state.markers={
    a:materialRow(spec.a,get.a,(HALF+MARKER_Y)/ROW,0.25),
    b:materialRow(spec.b,get.b,(BLOCK+MARKER_Y)/ROW,1-920/ACROSS)
  }
  return state
}

export function ribbon(plate,profile) {
  const edge=profile.map(row=>plate.point(row,1-row.inset/(plate.width-row.z)))
  const inland=profile.map(row=>plate.point(row,1-(row.inset+row.width)/(plate.width-row.z)))
  return [...edge,...inland.reverse()]
}

function plateSnapshot(spec,get,point) {
  return {...spec,rows:Array.from({length:spec.n},(_,i)=>get(i)),point,
    at:y=>get((y+spec.half)/ROW),
    materialPoint(row,f) {
      const current=materialRow(spec,get,(row.y+spec.half)/ROW,f)
      return point(current,current.f)
    }}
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
  const get=rowAccess(spec,state,moving)
  const a=plateSnapshot(spec.a,get.a,pose.left)
  const b=plateSnapshot(spec.b,get.b,(r,f)=>pose.right((1-f)*ACROSS,r.y,r.z))
  const left=(row,f=1)=>a.materialPoint(row,f)
  const right=(x,y)=>b.materialPoint(b.at(y),1-x/ACROSS)
  const pairs=b.rows.map((_,j)=>get.pair(j))
  mapBelts(a)
  mapBelts(b)
  const cut=pairs[(transect+BLOCK)/ROW]
  if (!cut) throw new RangeError('Querschnitt außerhalb der Kontaktfläche.')
  cut.rigidB=b.rigid
  cut.km=kilometres(cut)
  cut.intervals=sectionIntervals(cut.a,cut.b)
  cut.profileA=thickness(cut.a,spec.a.width)
  cut.profileB=thickness(cut.b,spec.b.width)
  return {a,b,pairs,cut,area:a.area+b.area,growing:a.growing || b.growing,drive,shift,rates,
    gap:Math.max(0,GAP-drive),contact:pairs.some(pair=>pair.closed),
    low:shift-BLOCK,high:shift+BLOCK,left,right,markers:state.markers}
}

function tracePoint(state) {
  const pose=placement(state.drive,state.shift),{a,b}=state.markers
  return {a:pose.left(a,a.f),b:pose.right((1-b.f)*ACROSS,b.y,b.z)}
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
      states.push(withMarkers(spec,initialState(spec)))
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
      states.push(withMarkers(spec,advance(states.at(-1),forcing(events,states.length-1),spec)))
    }
    const trace=states.slice(0,time+1).map(tracePoint)
    return {...snapshot(spec,states[time],forcing(events,time),transect),trace}
  }
}
