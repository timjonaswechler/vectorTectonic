import { lerp, samples } from './sphere.js'
import { BACK, contact, GAP, HALF, materialPoint, rowAt, surface, WIDTH } from './contact.js'
import { arrow, line } from './globe.js'

export const colors = ['#237d87','#319993','#4eb4a3','#74c9ab','#9cdbac','#bde3a1','#e0e69c']
const across = (x1,x2,y) => samples(28,t=>surface(lerp(x1,x2,t),y))
const face = (x,lo,hi) => samples(32,t=>surface(x,lerp(lo,hi,t)))

// Split the actual material into 5% strain intervals. The thresholds
// affect the fill only. Contours and measurement points use the solved z.
function bands(rows, drive) {
  const groups = []
  for (let i=1; i<rows.length; i++) {
    const a=rows[i-1], b=rows[i], cuts=[0,1]
    if (a.z!==b.z) for (let k=1; k<colors.length; k++) {
      const t = (k*WIDTH/20-a.z)/(b.z-a.z)
      if (t>0 && t<1) cuts.push(t)
    }
    cuts.sort((x,y)=>x-y)
    for (let j=1; j<cuts.length; j++) {
      const at = t => ({y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)})
      const first=at(cuts[j-1]), last=at(cuts[j])
      const color=colors[Math.floor((first.z+last.z)*10/WIDTH)]
      if (groups.at(-1)?.color === color) groups.at(-1).edge.push(last)
      else groups.push({color,edge:[first,last]})
    }
  }
  return groups.map(({color,edge}) => {
    const a = edge[0], b = edge.at(-1)
    return { color, points:[
      ...across(drive-WIDTH,drive-a.z,a.y),
      ...edge.map(r=>materialPoint(r,drive,1)),
      ...across(drive-b.z,drive-WIDTH,b.y),
      ...face(drive-WIDTH,b.y,a.y)
    ] }
  })
}

function outline(rows,drive) {
  return [
    ...across(drive-WIDTH,rows[0].front,rows[0].y),
    ...rows.map(r=>surface(r.front,r.y)),
    ...across(rows.at(-1).front,drive-WIDTH,rows.at(-1).y),
    ...face(drive-WIDTH,rows.at(-1).y,rows[0].y)
  ]
}

export function drawContact(g, s, detail, config) {
  const { drive, shift, coupling } = config
  let d=detail ? '<g data-grab="drive">' : ''
  for (const section of s.sections) {
    for (const {color,points} of bands(section,drive)) {
      d += g.polygon(points,color,`stroke="${color}" stroke-width="1"`)
    }
    let grid=''
    for (let i=1;i<12;i++) grid+=g.path(section.map(r=>materialPoint(r,drive,i/12)))
    for (let y=-HALF+300; y<HALF; y+=300) {
      if (y>section[0].y && y<section.at(-1).y) grid+=g.path(across(drive-WIDTH,rowAt(section,y).front,y))
    }
    d+=line(grid,'#0e404c',1,'opacity=".58"')
    d+=g.polygon(outline(section,drive),'none','stroke="#aeebd3" stroke-width="1.7"')
  }
  if (detail) d+='</g>'
  const block = [...across(GAP,BACK,s.lo), ...face(BACK,s.lo,s.hi),
    ...across(BACK,GAP,s.hi), ...face(GAP,s.hi,s.lo)]
  if (detail) d+='<g data-grab="shift">'
  d+=g.polygon(block,'url(#rock)','stroke="#ffe3a2" stroke-width="2"')
  if (detail) d+=g.label(surface((GAP+BACK)/2,shift),'Block',{color:'#563a1f',halo:'#ecc381'})+'</g>'

  if (config.control && coupling>0) {
    const control = contact({...config,coupling:0})
    const cut = control.sections.flatMap(section=>section.map(r=>surface(r.front,r.y)))
    if (control.rows.some(r=>r.z>0)) d+=g.stroke(cut,'#fff2d6',1.8,'stroke-dasharray="6 6"')
  }
  for (const patch of s.patches) {
    d+=patch.length===1 ? g.dot(surface(GAP,patch[0].y),'#ff8e72',3)
      : g.stroke(patch.map(r=>surface(GAP,r.y)),'#ff8e72',4)
  }
  if (!detail) return d
  const rear = drive-WIDTH
  if (drive>0) for (const y of [-1500,-750,0,750,1500]) {
    d+=arrow(g.project(surface(rear-60-drive*0.52,y)),g.project(surface(rear-60,y)),'#ffeec7',2.2)
  }
  for (const [name,r] of [['A',s.middle],['B',s.neighbour]]) {
    const p = surface(r.front,r.y)
    d+=g.dot(p,'#fffae7',4.5,'#102b36',2)
    d+=g.label(p,name,{dx:-13,anchor:'end',size:14})
  }
  return d
}
