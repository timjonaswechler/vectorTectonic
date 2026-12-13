import { DEG, RADIUS, fragments, microcontinent as rock } from './scenario.js'
import { area, contains, cut } from './geometry.js'
import { beyondEdge, crustPolygon, initialCrust } from './subduction.js'
import { contours } from './orogeny.js'
import { advanceAttached, transferLimits } from './accretion.js'

const EPS=1e-12
const scale=u=>RADIUS*Math.sqrt(1-u*u)
const mix=(x,y,f)=>x+(y-x)*f
const west=fragments[0]

// Keep the edge monotone in sin(latitude). Only the material outline is
// specified at start. The first point to strike either margin is unknown.
function coastline(anchors,offset) {
  const vertices=[]
  for (let i=1;i<anchors.length;i++) {
    const [lon,u]=anchors[i-1], [end,v]=anchors[i]
    const n=Math.ceil(Math.hypot(end-lon,v-u)*10)
    for (let j=0;j<n;j++) {
      const t=j/n
      const rough=Math.min(.035,.18*Math.min(t,1-t))*
        (Math.sin(j*4.3+lon)+.83*Math.sin(j*.47)+.4*Math.cos(j*2.7+end))
      vertices.push([DEG*(mix(lon,end,t)+rough-offset),mix(Math.sin(u*DEG),Math.sin(v*DEG),t)])
    }
  }
  const [x,y]=anchors.at(-1)
  return [...vertices,[(x-offset)*DEG,Math.sin(y*DEG)]]
}

// The affected section of Noria's ocean-facing rim is monotone. Keep its
// bracketing vertices by reference for inserting deformed edges into rings.
function bracket(path,south,north) {
  const first=path.findIndex(q=>q[1]>=south)-1
  const last=path.findIndex(q=>q[1]>north)
  const chain=path.slice(first,last+1)
  if (chain.length<2 || chain.some((q,i)=>i && q[1]<=chain[i-1][1])) {
    throw new RangeError('Mehrdeutiger Rand im Kollisionsabschnitt')
  }
  return chain
}

function replaceEdge(path,chain,replacement) {
  const a=path.indexOf(chain[0]),b=path.indexOf(chain.at(-1))
  if (a<0 || b<0) throw new RangeError('Rand fehlt im Krustenpolygon')
  if (a>b) return [...path.slice(0,b+1),...replacement.slice().reverse(),...path.slice(a)]
  return [...path.slice(0,a+1),...replacement,...path.slice(b)]
}

// x is longitude in the fixed exterior. Advance d is positive to the west.
// The original trench T and continental rim C approach the near edge B.
// The old forearc width C-T is independent of the block's initial location.
export function sectionAt(block,u) {
  const T=cut(block.trench,u).lon, C=cut(block.rim,u).lon
  const B=cut(block.near,u).lon, F=cut(block.far,u).lon
  return {u,T,C,B,F,touch:T-B,land:C-B}
}

export function prepareBlock(offset,material=null) {
  if (!Number.isFinite(offset) || offset<rock.offsetMin || offset>rock.offsetMax) {
    throw new RangeError('Ungültige Lage des Mikrokontinents')
  }
  const {source}=crustPolygon({id:rock.id,side:-1,trench:west.trench,
    near:coastline(rock.near,offset),far:coastline(rock.far,offset)})
  const {south,north}=source
  const rim=bracket(west.coast,south,north)
  const trench=bracket(west.trench,south,north)
  // End the deformation field before the next coast, including where a
  // parallel cuts Noria several times through the bay behind this rim.
  const others=west.ring.filter(p=>!rim.includes(p) && p[1]>=south && p[1]<=north)
  const interior=Math.min(...others.map(p=>p[0]))-2*DEG
  const block={...source,offset,rim,trench,interior}
  const levels=new Set([...rim,...trench,...block.near,...block.far].map(q=>q[1]))
  const rows=[...levels].filter(u=>u>=south && u<=north).sort((a,b)=>a-b).map(u=>sectionAt(block,u))
  if (rows.some(q=>q.touch<=0 || q.C<=q.T || q.C>=interior) || !Number.isFinite(interior)) {
    throw new RangeError('Ungeeigneter Querschnitt für die Kollision')
  }
  function event(type,key,last=false) {
    const first=rows.reduce((a,b)=>(last ? b[key]>a[key] : b[key]<a[key]) ? b : a)
    return {type,distance:first[key],u:first.u,x:first.B,side:-1}
  }
  const thresholds=[event('contact','touch'),event('blocked','touch',true),
    event('collision','land'),event('joinedRims','land',true)].sort((a,b)=>a.distance-b.distance)
  const lock=thresholds.find(e=>e.type==='joinedRims').distance
  return {...block,rows,thresholds,lock,...transferLimits(block,rows,lock,material),
    incoming:initialCrust(west,block)}
}

export function collisionDates(block,run) {
  return block.thresholds.map(e=>({...e,t:run.reached(-1,e.distance)}))
}

export function inBlock(block,u) {
  return block && block.south<=u && u<block.north
}

// A drive interval adds shortening at every cross-section whose threshold
// is passed. At rest the exposed relief decays, the structural shortening
// and the attachment to the exterior plate remain. No animation samples.
export function advanceContact(contact,d0,d1,from,to,events,drive=0) {
  if (!contact) return null
  if (contact.attachedAt!=null) return advanceAttached(contact,to-from,drive,d1-d0)
  const {block,loads}=contact
  if (d1<block.first-EPS) return contact
  if (d1===d0) {
    const decay=Math.exp(-(to-from)/rock.decay)
    return {...contact,loads:loads.map(s=>({...s,weight:s.weight*decay}))}
  }
  for (const e of block.thresholds) {
    if (e.distance<=d0+EPS || e.distance>d1+EPS) continue
    const t=Math.min(to,from+(to-from)*(e.distance-d0)/(d1-d0))
    events.push({...e,t})
  }
  if (d1<=block.first+EPS) return contact
  const start=Math.max(block.first,d0),last=loads.at(-1)
  // A change on Talas, or in drive magnitude, does not rearrange a
  // continuous history of shortening. Only erosion separates increments.
  const prev=last?.weight===1 ? loads.slice(0,-1) : loads
  return {...contact,loads:[...prev,{from:last?.weight===1 ? last.from : start,to:d1,weight:1}]}
}

// At a given latitude a rigid, buoyant fragment arrests the local trench.
// Until the forearc closes it absorbs the displacement. Then the deformable
// continental margin shortens. Interior coordinates stay attached to Noria.
export function crossSection(block,u,d) {
  const q=sectionAt(block,u)
  // After transfer, M1 and the shortened rim rotate together. The former
  // front follows the suture. F is now the external edge of the plate.
  const shift=Math.max(0,d-block.detach)
  const {T,C}=q,B=q.B-shift,F=q.F-shift
  const front=Math.max(B,T-d),coast=Math.max(B,C-d)
  return {...q,B,F,shift,front,coast,phase:d<q.touch-EPS?'ocean':d<q.land-EPS?'forearc':'continent',
    distance:Math.max(0,T-d-B)*scale(u),gap:Math.max(0,coast-front)*scale(u),
    shortening:Math.max(0,d-shift-q.touch)*scale(u),crustal:Math.max(0,d-shift-q.land)*scale(u)}
}

// Inverse maps between initial material coordinates and current longitude.
// A fully closed forearc no longer has a surface area or selectable points.
export function moveMargin(block,u,x,d,inverse=false) {
  if (!inBlock(block,u) || x>=(inverse?block.interior-d:block.interior)) return inverse?x+d:x-d
  const {T,C,front,coast}=crossSection(block,u,d)
  const end=block.interior
  if (inverse) {
    if (x>=coast) return mix(C,end,(x-coast)/(end-d-coast))
    return mix(T,C,(x-front)/(coast-front))
  }
  if (x>=C) return mix(coast,end-d,(x-C)/(end-C))
  if (coast<=front+EPS) return null
  return mix(front,coast,(x-T)/(C-T))
}

// Insert the actual moving tips, even if a single input interval passes
// over both the contact with the trench and the later contact with land.
function sections(block,d) {
  const result=[]
  const rows=block.rows
  for (let i=0;i<rows.length;i++) {
    const q=rows[i]
    if (i) {
      const a=rows[i-1],inside=[]
      for (const key of ['touch','land']) {
        const x=d-a[key],y=d-q[key]
        if (x*y<0 && Math.min(Math.abs(x),Math.abs(y))>EPS) inside.push(mix(a.u,q.u,x/(x-y)))
      }
      for (const u of inside.sort((x,y)=>x-y)) result.push(crossSection(block,u,d))
    }
    result.push(crossSection(block,q.u,d))
  }
  return result
}

function replaceMargin(block,rows,d,attached) {
  // Adjacent sectors still subduct. Differences in advance are taken up
  // on the two bounding small circles as strike-slip offsets.
  const splice=(original,current)=>{
    const chain=rows.map(r=>[r[current]+d,r.u])
    const ends=[]
    for (const r of [rows[0],rows.at(-1)]) {
      if (r[current]+d-r[original]<=EPS) continue
      const p=[r[original],r.u]
      if (r===rows[0]) chain.unshift(p)
      else chain.push(p)
      ends.push([[r[original]-d,r.u],[r[current],r.u]])
    }
    return {chain,ends}
  }
  const trench=splice('T','front'),rim=splice('C','coast')
  const insertRim=path=>replaceEdge(path,block.rim,rim.chain)
  const insertTrench=path=>replaceEdge(path,block.trench,trench.chain)
  const surface={ring:insertRim(west.ring),inherited:insertTrench(insertRim(west.inherited))}
  // M1 occupies the space between suture and rear margin. Only the outer
  // plate boundary moves to F. Extending the forearc would duplicate M1.
  const outer=attached?splice('T','F'):trench
  const front=replaceEdge(west.trench,block.trench,outer.chain).map(([x,u])=>[x-d,u])
  return {surface,front,offsets:outer.ends}
}

function boundaries(block,rows,d,attached) {
  const lines={ocean:[],forearc:[],continent:[],suture:[],rear:[]}
  const flank=west.trench.map(([x,u])=>[x-d,u])
  lines.ocean.push([...flank.filter(p=>p[1]<block.south),[rows[0].T-d,block.south]],
    [[rows.at(-1).T-d,block.north],...flank.filter(p=>p[1]>block.north)])
  if (attached) {
    lines.suture.push(rows.map(q=>[q.B,q.u]))
    lines.rear.push(rows.map(q=>[q.F,q.u]))
    return lines
  }
  let previous=null
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i]
    const phase=d<(a.touch+b.touch)/2-EPS?'ocean':d<(a.land+b.land)/2-EPS?'forearc':'continent'
    if (phase!==previous) lines[phase].push([[a.front,a.u]])
    lines[phase].at(-1).push([b.front,b.u])
    previous=phase
  }
  return lines
}

// Integrate exposed deformation separately on each side of the contact.
// The nearer side of M1 starts loading at the trench, Noria's continental
// belt only once its own rim arrives. Colour levels are nested contours.
function belts(rows,loads,land,limitX) {
  return contoursFor(rows.map(r=>{
    const limit=land?r.land:r.touch
    const length=loads.reduce((v,s)=>v+s.weight*Math.max(0,s.to-Math.max(s.from,limit)),0)*scale(r.u)
    const capacity=land?Math.min(rock.landWidth/scale(r.u),.88*(limitX-r.B)):.78*(r.B-r.F)
    const strength=length<1e-8?0:-Math.expm1(-length/(land?rock.landScale:rock.blockScale))
    return {x:r.B,u:r.u,capacity,strength}
  }),land?'land':'block')
}

// The old collision belt retreats inland from the new trench. Only the
// exposed space on M1 can accommodate an arc at its newly active edge.
function rearArc(rows,load,blockBelts) {
  if (!load) return []
  const old=blockBelts.filter(r=>!r.level).map(r=>r.ring.slice(r.ring.length/2).reverse())
  return contoursFor(rows.map(r=>{
    const limit=old.find(p=>p[0][1]<=r.u && r.u<=p.at(-1)[1])
    const capacity=(limit?cut(limit,r.u).lon:r.B)-r.F
    return {x:r.F,u:r.u,capacity,strength:-Math.expm1(-load*scale(r.u)/rock.blockScale)}
  }),'rear')
}

function contoursFor(sections,side) {
  const ranges=[]
  for (const level of contours) {
    let line=[],edge=[]
    const append=(x,u,width)=>{
      line.push([x,u])
      edge.push([x+(side==='block'?-1:1)*width,u])
    }
    function finish() {
      if (line.length>1) {
        const ring=[...line,...edge.reverse()]
        const size=area(ring)
        if (size>1e-8) ranges.push({level,ring,area:size,side})
      }
      line=[]; edge=[]
    }
    for (let i=0;i<sections.length;i++) {
      const b=sections[i],a=sections[i-1]
      const x=b.strength-level
      if (a && (a.strength>level)!==(x>0)) {
        const f=(level-a.strength)/(b.strength-a.strength)
        append(mix(a.x,b.x,f),mix(a.u,b.u,f),0)
        if (x<=0) finish()
      }
      if (x>0) append(b.x,b.u,b.capacity*x)
    }
    finish()
  }
  return ranges
}

export function collisionAt(contact,d) {
  const {block,loads,attachedAt,openedAt,deficit,rearLoad}=contact
  const attached=attachedAt!=null,opened=openedAt!=null
  const shortening=attached?block.detach:d
  const shift=Math.max(0,d-shortening)
  const rows=sections(block,d)
  const blockBelts=belts(rows,loads,false), landBelts=belts(rows,loads,true,block.interior-d)
  const surfaceArea=ranges=>ranges.reduce((a,r)=>a+(r.level?0:r.area),0)
  const rearBelts=rearArc(rows,rearLoad,blockBelts)
  const geometry=replaceMargin(block,rows,d,attached)
  const lines=boundaries(block,rows,d,attached)
  const ring=shift?block.original.ring.map(([x,u])=>[x-shift,u]):block.original.ring
  // The jump sweeps no material. Measure the two disjoint ocean domains
  // separately so the transferred continent never counts as consumption.
  const sweptFront=attached?[...lines.ocean[0],...block.near,...lines.ocean[1]]:geometry.front
  const rearSweep=shift>EPS?[...block.far,...lines.rear[0].slice().reverse()]:[]
  const first=rows[0],last=rows.at(-1)
  let forearc=0,continental=0,connected=0,touching=0
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i]
    const distance=RADIUS*(Math.asin(b.u)-Math.asin(a.u))
    const strip=RADIUS**2*(b.u-a.u)/2
    const land=Math.max(0,shortening-a.land)+Math.max(0,shortening-b.land)
    const all=Math.max(0,shortening-a.touch)+Math.max(0,shortening-b.touch)
    forearc+=(all-land)*strip
    continental+=land*strip
    if (d>=(a.land+b.land)/2-EPS) connected+=distance
    if (d>=(a.touch+b.touch)/2-EPS) touching+=distance
  }
  return {...geometry,block,ring,rows,lines,blockBelts,landBelts,rearBelts,forearc,continental,connected,touching,
    shift,attached,opened,attachedAt,openedAt,deficit,sweptFront,rearSweep,rearArea:surfaceArea(rearBelts),
    owner:attached?west.name:'exterior',
    span:RADIUS*(Math.asin(last.u)-Math.asin(first.u)),shortenedArea:forearc+continental,
    blockArea:surfaceArea(blockBelts),landArea:surfaceArea(landBelts)}
}

// Move a pre-existing arc with the continental rock beneath it. Split at
// the limits of the pinned sections and clip to the inland edge of the
// collision belt. Every exposed footprint then counts exactly once.
export function exposedArcs(ranges,impact,d) {
  if (!impact?.touching) return ranges
  const {block,lines,rows,landBelts}=impact
  const pins=[...lines.forearc,...lines.continent,...lines.suture]
  const ends=new Set(pins.flatMap(line=>[line[0][1],line.at(-1)[1]]))
  const inland=landBelts.filter(r=>!r.level).map(r=>r.ring.slice(r.ring.length/2).reverse())
  return ranges.flatMap(range=>{
    const {ring}=range,half=ring.length/2
    const west=ring.slice(0,half+1),east=[ring[0],...ring.slice(half).reverse()]
    const bottom=west[0][1],top=west.at(-1)[1]
    if (bottom>=block.north || top<=block.south) return [range]
    const breaks=[bottom,...[...ends].filter(u=>u>bottom && u<top).sort((a,b)=>a-b),top]
    const pieces=[]
    for (let i=1;i<breaks.length;i++) {
      const start=breaks[i-1],end=breaks[i],mid=(start+end)/2
      if (end-start<EPS) continue
      const pinned=pins.some(line=>line[0][1]<mid && mid<line.at(-1)[1])
      const levels=new Set([start,end,...west.map(p=>p[1])])
      if (pinned) for (const q of rows) levels.add(q.u)
      const strip=[...levels].filter(u=>u>=start && u<=end).sort((a,b)=>a-b).map(u=>{
        let a=cut(west,u).lon,b=cut(east,u).lon,front=-Math.PI
        if (pinned) {
          const q=crossSection(block,u,d)
          const edge=inland.find(p=>p[0][1]<=u && u<=p.at(-1)[1])
          front=(edge?cut(edge,u).lon:q.coast)+d
          const shorten=x=>mix(q.coast+d,block.interior,(x-q.C)/(block.interior-q.C))
          a=shorten(a)
          b=shorten(b)
        }
        return {u,front,lo:a-front,hi:b-front}
      })
      for (const p of beyondEdge(strip)) if (p.area>1e-8) pieces.push({...range,pinned,ring:p.ring})
    }
    return pieces
  })
}

export function collisionBelt(impact,lon,u,land=false) {
  if (!impact || !inBlock(impact.block,u)) return null
  const ranges=land?impact.landBelts:[...impact.blockBelts,...impact.rearBelts]
  return ranges.find(r=>!r.level && contains(r.ring,lon,u))??null
}
