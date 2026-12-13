import { area, contains, cut } from './geometry.js'
import { chart, paleoFloor } from './scenario.js'

// All margins and isochrons in this scenario are piecewise linear in
// (longitude, sin Euler latitude). Express each side as positive angular
// distances from the original trench. This shear preserves polygon areas
// and makes the advancing cutting line a constant distance on every row.
const EPS=1e-12
const lerp=(a,b,f)=>a+(b-a)*f

function polygon(rows,side) {
  const ring=rows.map(({u,front,lo})=>[front+side*lo,u])
  for (let i=rows.length-1;i>=0;i--) {
    const {front,u,lo,hi}=rows[i]
    if (hi>lo) ring.push([front+side*hi,u])
  }
  return {rows,ring,area:area(ring)}
}

// Compile a closed strip between arbitrary monotone boundary chains with
// a common latitude range. Insert every bend of the cutting trench too.
// Each interval is then exactly linear, including at the two Euler poles.
export function crustPolygon({id,side,trench,near,far,older=null,younger=null,sector=null,index=null}) {
  const south=near[0][1], north=near.at(-1)[1]
  if (south!==far[0][1] || north!==far.at(-1)[1] || north<=south) {
    throw new RangeError('Ungleiche Grenzen des Krustenpolygons '+id)
  }
  const levels=[...new Set([...near,...far,...trench].map(p=>p[1]))]
    .filter(u=>u>=south && u<=north).sort((a,b)=>a-b)
  const rows=levels.map(u=>{
    const front=cut(trench,u).lon
    const lo=side*(cut(near,u).lon-front), hi=side*(cut(far,u).lon-front)
    if (lo < -EPS || hi<=lo) throw new RangeError('Überkreuzte Krustengrenzen '+id)
    return {u,front,lo:Math.max(0,lo),hi}
  })
  return material({id,side,sector,index,older,younger,near,far},rows)
}

function material(meta,rows,cutRows=rows) {
  const {id,side}=meta
  const south=rows[0].u,north=rows.at(-1).u
  const original={...polygon(rows,side),id,parent:null,separatedAt:null}
  // A complete strip keeps its simple original outline until a real cut.
  // Additional bends needed to intersect a future trench belong to the
  // cutter, not to the visible isochron. Newly cut parts use a single grid.
  if (cutRows!==rows) original.cutRows=cutRows
  const first=Math.min(...cutRows.map(r=>r.lo)), last=Math.max(...cutRows.map(r=>r.hi))
  const source={...meta,south,north,original,first,last,splits:splitDistances(cutRows)}
  const history=!meta.shielded && first<=EPS ? [{t:0,type:'contact',id}] : []
  return {source,parts:[original],retired:[],history,remainingArea:original.area,consumedArea:0}
}

// Construct consecutive material faces that cover the entire outer plate.
// Adjacent dated strips share exactly the same isochron. The inner gap and
// the far ocean across the date line have no assigned formation age.
export function initialCrust(fragment,block=null) {
  const {side,trench}=fragment
  const {oldest,interval,count,width,west,east}=paleoFloor
  const result=[]
  const span=(path,a,b)=>[[cut(path,a).lon,a],...path.filter(p=>p[1]>a && p[1]<b),[cut(path,b).lon,b]]
  const sectors=(side<0 ? west : east).map((vertices,sector)=>({
    sector,axis:vertices.map(v=>chart(...v)),prefix:(side<0?'W':'O')+(sector+1)
  }))
  if (block) {
    // Split the northern sector at the actual ends of the fragment.
    // Only ocean in front of it can reach this trench. No ocean polygon
    // passes underneath the continental polygon, even at time zero.
    const sector=sectors.find(s=>s.axis[0][1]<block.south && s.axis.at(-1)[1]>block.north)
    const {axis}=sector
    sector.axis=span(axis,axis[0][1],block.south)
    const middle=span(axis,block.south,block.north)
    sectors.push({sector:4,prefix:'WK',axis:middle,mask:block.near},
      {sector:5,prefix:'WR',axis:middle,mask:block.far,shielded:true},
      {sector:3,prefix:'W4',axis:span(axis,block.north,axis.at(-1)[1])})
  }
  for (const {sector,axis,prefix,mask,shielded} of sectors) {
    const south=axis[0][1],north=axis.at(-1)[1]
    let near=span(trench,south,north)
    function add(label,far,dates={}) {
      const item=crustPolygon({id:prefix+'-'+label,side,trench,sector,near,far,...dates})
      if (mask) result.push(...besideBlock(item,mask,trench,!!shielded))
      else result.push(item)
      near=far
    }
    add('A',axis)
    for (let index=1;index<=count;index++) {
      const older=-oldest+(index-1)*interval
      const far=axis.map(([lon,u])=>[lon+side*index*width,u])
      add(String(index).padStart(2,'0'),far,{index,older,younger:older+interval})
    }
    add('B',[[side*Math.PI,south],[side*Math.PI,north]])
  }
  return result
}

// Insert exact intersections with both edges. A cut can cross a broad
// strip between two adjacent vertices without hitting either endpoint.
function intersections(a,b,d) {
  const insert=[]
  for (const key of ['lo','hi']) {
    const x=a[key]-d,y=b[key]-d
    if (x*y>=0 || Math.abs(x)<=EPS || Math.abs(y)<=EPS) continue
    const f=x/(x-y)
    const row={u:lerp(a.u,b.u,f),front:lerp(a.front,b.front,f),
      lo:lerp(a.lo,b.lo,f),hi:lerp(a.hi,b.hi,f)}
    row[key]=d
    insert.push(row)
  }
  return insert.sort((a,b)=>a.u-b.u)
}

// Output separate positive-width components. A zero-width contact ends
// one polygon and starts the next. Never draw a bridge across a lost lobe.
function components(rows,side) {
  const result=[]
  let open=[]
  for (let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i]
    if (a.hi>a.lo || b.hi>b.lo) {
      if (!open.length) open.push(a)
      open.push(b)
    }
    if (open.length && (b.hi===b.lo || i===rows.length-1)) {
      result.push(polygon(open,side))
      open=[]
    }
  }
  return result
}

function clip(part,side,d) {
  const keep=[],lost=[]
  function append(row) {
    const {u,front,lo,hi}=row
    const edge=d<=lo+EPS ? lo : d>=hi-EPS ? hi : d
    keep.push({u,front,lo:edge,hi})
    lost.push({u,front,lo,hi:edge})
  }
  const rows=part.cutRows??part.rows
  append(rows[0])
  for (let i=1;i<rows.length;i++) {
    for (const row of intersections(rows[i-1],rows[i],d)) append(row)
    append(rows[i])
  }
  return {keep:components(keep,side),lost:components(lost,side)}
}

// Also used to remove the overlap between a growing collision belt and
// an earlier arc. Rows store signed distances relative to the moving edge.
export function beyondEdge(rows) {
  return clip({rows},1,0).keep
}

// Clip a pre-existing strip to one side of the block. The same cutter
// used for subduction can follow a ragged coast if distances are measured
// from that coast. Behind M1 this is also the future trench position.
// Preserve the original isochrons for age interpolation across partial strips.
function besideBlock(item,edge,trench,shielded) {
  const {source:s}=item
  const {side,near,far}=s
  const levels=new Set([...s.original.rows.map(r=>r.u),...edge.map(p=>p[1])])
  const rows=[...levels].sort((a,b)=>a-b).map(u=>{
    const front=cut(edge,u).lon
    return {u,front,lo:side*(cut(near,u).lon-front),hi:side*(cut(far,u).lon-front)}
  })
  if (rows.every(r=>shielded ? r.hi<=0 : r.lo>=0)) return []
  if (!shielded && rows.every(r=>r.hi<=0)) return [item]
  const meta={side,shielded,rear:shielded,sector:s.sector,index:s.index,older:s.older,younger:s.younger}
  if (shielded && rows.every(r=>r.lo>=0)) {
    return [material({...meta,id:s.id,near,far},s.original.rows,rows)]
  }
  const pieces=clip({rows},side,0)[shielded?'keep':'lost']
  return pieces.map((piece,i)=>{
    const restored=shielded ? piece.rows : piece.rows.map(r=>{
      const front=cut(trench,r.u).lon,offset=side*(r.front-front)
      return {front,u:r.u,lo:Math.max(0,r.lo+offset),hi:r.hi+offset}
    })
    const boundary=key=>restored.map(r=>[r.front+side*r[key],r.u])
    const id=s.id+(pieces.length>1 ? String.fromCharCode(97+i) : '')
    return material({...meta,id,
      near:boundary('lo'),far:boundary('hi'),isochrons:{near,far}},restored)
  })
}

// Activation changes the boundary, not the age, area or identity of any
// strip. Record a first contact now only where the new trench actually lies.
export function openRear(crust,t,offset) {
  return crust.map(item=>{
    const {source}=item
    if (!source.shielded) return item
    const history=source.first<=EPS ? [{t,type:'contact',id:source.id}] : []
    return {...item,source:{...source,shielded:false,offset,openedAt:t},history}
  })
}

// Only the surviving polygons from the preceding checkpoint can reach the
// trench. Retired rings remain in the archive and never change owner. Times
// here delimit the actual sweep of each removed polygon, not the frame rate.
export function subduct(crust,advance,speed,from,to) {
  if (!speed || from===to) return crust
  return crust.map(item=>{
    const {source}=item
    const distance=advance-(source.offset??0),end=distance+speed*(to-from)
    if (source.shielded || !item.parts.length || end<source.first-EPS) return item
    const timeAt=x=>Math.min(to,Math.max(from,from+(x-distance)/speed))
    const history=item.history.slice()
    if (!history.length) history.push({t:timeAt(source.first),type:'contact',id:source.id})
    // At first contact the surface is intact. A pause right here must
    // preserve that contact date without retiring any material.
    if (end<=source.first+EPS) return {...item,history}
    const retired=item.retired.slice()
    let consumedArea=item.consumedArea,parts=item.parts
    // Split at every topology change, even during a single large seek.
    // Number siblings once, south to north. A remaining northern sibling
    // must keep its ID when its southern neighbour disappears.
    const cuts=source.splits.filter(d=>d>distance+EPS && d<end-EPS)
    for (const d of [...cuts,end]) {
      const survivors=[]
      for (const part of parts) {
        const {keep,lost}=clip(part,source.side,d)
        let until=from
        for (const {ring,area,rows} of lost) {
          const first=Math.min(...rows.map(r=>r.lo)),last=Math.max(...rows.map(r=>r.hi))
          retired.push({id:part.id,parent:part.parent,separatedAt:part.separatedAt,
            ring,area,from:timeAt(first),to:timeAt(last)})
          until=Math.max(until,timeAt(last))
          consumedArea+=area
        }
        if (!keep.length) {
          history.push({t:until,type:'consumed',id:part.id})
        } else if (keep.length===1) {
          survivors.push({...keep[0],id:part.id,parent:part.parent,separatedAt:part.separatedAt})
        } else {
          const children=keep.map((_,i)=>part.id+'.'+(i+1))
          const t=timeAt(d)
          history.push({t,type:'split',id:part.id,children})
          keep.forEach((p,i)=>survivors.push({...p,id:children[i],parent:part.id,separatedAt:t}))
        }
      }
      parts=survivors
    }
    history.sort((a,b)=>a.t-b.t)
    const remainingArea=parts.reduce((sum,p)=>sum+p.area,0)
    return {source,parts,retired,history,remainingArea,consumedArea}
  })
}

// Find the active material, including the shared seam at +/-π. Half-open
// northern edges give a unique owner where adjacent sectors meet.
export function incomingAt(incoming,lon,u) {
  const x=Math.abs(lon)===Math.PI ? Math.sign(lon)*(Math.PI-EPS) : lon
  for (const {source,parts} of incoming) {
    if (u<source.south || u>=source.north) continue
    const part=parts.find(p=>contains(p.ring,x,u))
    if (!part) continue
    let formed=null
    if (source.older!==null) {
      const {near,far}=source.isochrons??source
      const a=cut(near,u).lon,b=cut(far,u).lon
      formed=lerp(source.older,source.younger,Math.max(0,Math.min(1,(x-a)/(b-a))))
    }
    return {id:source.id,partId:part.id,formed}
  }
  return null
}

// These events belong to the material being followed. A split is a local
// minimum on its far edge: the cut meets both sides there while material
// on either side of the contact remains on the surface.
function splitDistances(rows) {
  const splits=[]
  for (let i=1;i<rows.length-1;i++) {
    const d=rows[i].hi
    if (rows[i-1].hi<=d+EPS) continue
    while (i+1<rows.length && Math.abs(rows[i+1].hi-d)<=EPS) i++
    if (rows[i+1]?.hi>d+EPS) splits.push(d)
  }
  splits.sort((a,b)=>a-b)
  return splits.filter((d,i)=>!i || d-splits[i-1]>EPS)
}

export function milestones(source,run) {
  const {side,first,last,splits}=source
  const events=[{type:'contact',distance:first},...splits.map(distance=>({type:'split',distance})),
    {type:'consumed',distance:last}]
  return events.map(e=>({...e,
    t:source.rear ? run.rearReached(e.distance) : e.distance===0 ? 0 : run.reached(side,e.distance)}))
}
