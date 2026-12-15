import { GAP } from './contact.js'
import { materials } from './collision.js'
import { arrow } from './globe.js'
import { columnAt } from './mountain.js'
import { INTERVAL } from './localization.js'
import { samples } from './sphere.js'

const fmt=v=>Number(v.toFixed(2))
const text=(x,y,label,size=13,color='#f5fbf8',anchor='middle',weight=500)=>
  `<text x="${fmt(x)}" y="${fmt(y)}" font-size="${size}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${label}</text>`
const path=points=>points.map(([x,y],i)=>(i?'L':'M')+fmt(x)+','+fmt(y)).join('')
const shape=(points,fill,stroke,more='')=>
  `<path d="${path(points)}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.25" ${more}/>`
const line=(points,stroke,width=1,more='')=>
  `<path d="${path(points)}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more}/>`

// Sample the contact zone, the permanent cap and any basal sheet at their
// own scales. A short zone at first contact must not span a whole grid cell.
function sectionPoints(profile,basalLength,intervals) {
  const values=new Set([0,profile.length,...intervals.map(i=>i.far)])
  for(const end of [profile.reach,profile.span,basalLength]) {
    if (end) for(const d of samples(48,t=>end*t)) values.add(d)
  }
  return [...values].sort((a,b)=>a-b)
}

export function sampleText(strip,number) {
  const strain=100*(strip.length/INTERVAL-1)
  return `${strip.key.toUpperCase()} · ${INTERVAL} → ${number(strip.length)} km · ${number(strain,1)} %`
}

export function drawSection(width,height,s,number,selection=null) {
  const {a,b,profileA,profileB,basal,km}=s.cut
  const small=width<530 || height<410
  const pad=small?16:Math.min(50,width*0.055)
  const scale=(width-2*pad)/(s.a.width+s.b.width+GAP)
  // Fix both the reference surface and vertical scale as the clock runs.
  const top=small?56:77, foot=height-(small?116:150)
  const unit=Math.min(78,(foot-top)/3.6)
  const datum=(top+foot)/2-1.2*unit
  const under=a.under+b.under
  const words=small?12:14
  let d=`<rect width="${width}" height="${height}" fill="#143445"/>`
  d+=line([[pad,datum],[width-pad,datum]],'#b2c9d1',1,'stroke-dasharray="3 5" opacity=".58"')
  if (width>520 && selection===null) d+=text(width-pad,42,'Ausgangsabstand der Striche · 300 km',12,'#bed2da','end')
  let deepest=0, rootX=width/2
  for (const key of ['a','b']) {
    const right=key==='b', plate=s[key], row=s.cut[key], profile=right?profileB:profileA
    const amount=km[key], name=key.toUpperCase(), direction=right?-1:1
    const color=right?'#a4ccff':'#79ded0', fill=right?'#436e9f':'#257e79'
    const start=right?width-pad:pad
    const rear=start+direction*s.drive*scale/2
    const front=rear+direction*profile.length*scale
    const strips=s.cut.intervals.filter(i=>i.key===key)
    const at=dist=>({dist,x:front-direction*dist*scale,...columnAt(s.cut,key,dist)})
    const cells=sectionPoints(profile,row.under?0:basal.length,strips).map(at)
    const layer=f=>cells.map(c=>[c.x,datum+unit*(c.bottom-f*c.base)])
    const baseLine=layer(0), capLine=layer(1)
    const surface=cells.map(c=>[c.x,datum-unit*c.rise])
    for (const c of cells) if (c.bottom+c.tongue>deepest) {
      deepest=c.bottom+c.tongue
      rootX=c.x
    }
    d+=`<g data-section="${name}">`
    d+=shape([...capLine,...baseLine.slice().reverse()],fill,color)
    for (const fraction of [0.33,0.66]) d+=line(layer(fraction),color,1,'opacity=".36"')
    if (profile.peak>0) {
      const active=row.growing
      const end=cells.findIndex(c=>Math.abs(front-c.x)>=profile.span*scale-1e-8)+1
      d+=shape([...surface.slice(0,end),...capLine.slice(0,end).reverse()],
        active?'#ea8d4a':'#d5b68b',active?'#ffcd89':'#f6dfb4','data-layer="thickening"')
    }
    if (row.under) {
      const other=right?'a':'b'
      const sheet=f=>samples(48,t=>{
        const dist=t*basal.length
        const c=columnAt(s.cut,other,dist)
        return [front+direction*dist*scale,datum+unit*(c.bottom+f*c.tongue)]
      })
      d+=shape([...sheet(0),...sheet(1).reverse()],fill,'#ffe09c','data-layer="under"')
      d+=line(sheet(0.52),color,1)
    }
    // Same undeformed 300 km intervals as on the map. The two end
    // intervals diagnose whether shortening reaches the back of a plate.
    d+='<g data-layer="spacing">'
    for (const strip of strips) {
      if (strip.near===0) continue
      const c=at(strip.near)
      d+=line([[c.x,datum-unit*c.rise],[c.x,datum+unit*c.bottom]],'#e0f6f7',1,'opacity=".57"')
    }
    d+='</g>'
    if (selection!==null) for (const strip of strips) {
      const index=s.cut.intervals.indexOf(strip), selected=selection===index
      const points=cells.filter(c=>c.dist>=strip.near && c.dist<=strip.far)
      const outline=[...points.map(c=>[c.x,datum-unit*c.rise]),...points.reverse().map(c=>[c.x,datum+unit*c.bottom])]
      d+=shape(outline,'#ffecaa',selected?'#fff1a4':'none',
        `data-sample="${index}" fill-opacity="${selected?'.22':'0'}"`)
      if (selected) {
        const c=at((strip.near+strip.far)/2)
        const y=datum-unit*c.rise-4
        d+=shape([[c.x,y],[c.x-4,y-6],[c.x+4,y-6]],'#ffecaa','none','pointer-events="none"')
      }
    }
    if (s.rates.approach) {
      const len=Math.min(58,profile.length*scale*0.35)*s.rates.approach/12
      const y=Math.min(...surface.map(p=>p[1]))-15
      d+=arrow({x:rear,y,z:1},{x:rear+direction*len,y,z:1},'#ffe09c')
    }
    if (s.drive) d+=line([[start,datum-3],[start,datum+unit+5]],'#b2c9d1',1.5,'stroke-dasharray="3 4"')
    const x=right?width-pad:pad,anchor=right?'end':'start', y=height-(small?97:125)
    const back=right ? strips.at(-1).length : strips[0].length
    const frontLength=right ? strips[0].length : strips.at(-1).length
    d+=text(x,y,`${small?'':'Platte '}${name} · ${materials[plate.material].label}`,small?13:16,color,anchor,650)
    d+=text(x,y+(small?18:24),number(amount.elastic)+' km elastisch',words,'#d7e5ea',anchor)
    d+=text(x,y+(small?34:44),number(amount.permanent)+' km bleibend',words,'#d7e5ea',anchor)
    const local=small?`Innen ${number(back)} · Rand ${number(frontLength)} km`:
      `Innen ${number(back)} km · am Kontakt ${number(frontLength)} km`
    d+=text(x,y+(small?51:68),local,small?11:13,color,anchor,600)
    d+='</g>'
  }
  if (under>0) {
    const x=pad+scale*(s.drive/2+profileA.length)
    const label=(a.under?'A unter B':'B unter A')+' · '+(km.under?number(km.under):'&lt;1')+' km'
    const at=Math.min(width-pad-50,Math.max(pad+50,x))
    d+=text(at,Math.min(foot+8,datum+unit*deepest+18),label,small?11:13,'#ffe09c')
  } else if (deepest>1.16 && (a.retained || b.retained)) {
    const y=datum+unit*deepest
    const end=Math.min(foot+6,y+(small?24:35))
    if (end>y+18) d+=line([[rootX,y+3],[rootX,end-13]],'#9fbec9',1)
    d+=text(rootX,end,'Krustenwurzel',small?11:13,'#d7e5ea')
  }
  d+=text(pad,height-19,width>520?'Krustendicke überhöht':'Start je 300 km · Dicke überhöht',small?11:12,'#bfd0d4','start')
  return d
}
