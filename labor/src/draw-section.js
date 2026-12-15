import { GAP } from './contact.js'
import { materials } from './collision.js'
import { arrow } from './globe.js'
import { baseAt, extraAt, taper } from './mountain.js'
import { samples } from './sphere.js'

const fmt=v=>Number(v.toFixed(2))
const text=(x,y,label,size=13,color='#f5fbf8',anchor='middle',weight=500)=>
  `<text x="${fmt(x)}" y="${fmt(y)}" font-size="${size}" text-anchor="${anchor}" fill="${color}" font-weight="${weight}">${label}</text>`
const path=points=>points.map(([x,y],i)=>(i?'L':'M')+fmt(x)+','+fmt(y)).join('')
const shape=(points,fill,stroke,more='')=>
  `<path d="${path(points)}Z" fill="${fill}" stroke="${stroke}" stroke-width="1.25" ${more}/>`
const line=(points,stroke,width=1,more='')=>
  `<path d="${path(points)}" fill="none" stroke="${stroke}" stroke-width="${width}" ${more}/>`

// The selected pair of rows, including the initial gap, has one horizontal
// scale. Shearing the columns vertically leaves their areas unchanged.
export function drawSection(width,height,s,number) {
  const {a,b,profileA,profileB,basal,km}=s.cut
  const small=width<530 || height<410
  const pad=small?16:Math.min(50,width*0.055)
  const scale=(width-2*pad)/(s.a.width+s.b.width+GAP)
  const top=small?65:86, floor=height-(small?114:150)
  const maxDepth=Math.max(2.1,profileA.base+profileA.peak,profileB.base+profileB.peak)
  const unit=Math.min(66,(floor-top)/(maxDepth+1))
  const datum=(top+floor+(maxDepth-1)*unit)/2
  const under=a.under+b.under
  const rise=s.b.rigid ? 0 : 0.4*basal.height
  const floorAt=(profile,row,dist)=>datum+unit*(row.under ? basal.height-rise : -rise)*taper(dist/profile.span)
  const inks=['#79ded0','#a4ccff']
  const words=small?12:14
  let d=`<rect width="${width}" height="${height}" fill="#143445"/>`
  for (let i=0;i<2;i++) {
    const row=i?b:a, plate=i?s.b:s.a, profile=i?profileB:profileA
    const amount=i?km.b:km.a
    const name=i?'B':'A', direction=i?-1:1, color=inks[i]
    const start=i?width-pad:pad
    const rear=start+direction*s.drive*scale/2
    const front=rear+direction*profile.length*scale
    const base=unit*baseAt(profile,1)
    const side=samples(32,t=>{
      const dist=(1-t)*profile.span
      return [front-direction*dist*scale,floorAt(profile,row,dist)]
    })
    const baseLine=[[rear,datum],...side]
    const layerAt=f=>baseLine.map(([x,y],j)=>[x,y-f*(j===0 ? base : unit*baseAt(profile,1-(j-1)/32))])
    const topLine=layerAt(1)
    const outer=front-direction*0.66*profile.length*scale
    d+=`<g data-section="${name}">`
    d+=shape([...topLine,...baseLine.slice().reverse()],i?'#436e9f':'#257e79',color)
    for (const fraction of [0.33,0.66]) {
      d+=line(layerAt(fraction),color,1,'opacity=".45"')
    }
    if (profile.peak>0) {
      const active=row.growing
      const cap=side.map(([x],j)=>[x,topLine[j+1][1]-unit*extraAt(profile,1-j/32)])
      d+=shape([...cap,...topLine.slice(1).reverse()],
        active?'#ea8d4a':'#d5b68b',active?'#ffcd89':'#f6dfb4','data-layer="thickening"')
    }
    if (row.under>0) {
      const other=i?profileA:profileB
      const layer=f=>samples(36,t=>{
        const dist=t*basal.length
        const y=floorAt(other,i?a:b,dist)+unit*f*basal.height*taper(t)
        return [front+direction*dist*scale,y]
      })
      d+=shape([...layer(0),...layer(1).reverse()],i?'#436e9f':'#257e79','#ffe09c','data-layer="under"')
      d+=line(layer(0.52),color,1)
    }
    if (s.rates.approach) {
      const len=Math.min(58,profile.length*scale*0.35)*s.rates.approach/12
      const y=Math.min(...topLine.map(p=>p[1]),datum-base-unit*profile.peak)-14
      d+=arrow({x:rear,y,z:1},{x:rear+direction*len,y,z:1},'#ffe09c')
    }
    if (s.drive) d+=line([[start,datum-unit-3],[start,datum+5]],'#b2c9d1',1.5,'stroke-dasharray="3 4"')
    d+=text(outer,datum-base/2+5,name,small?12:16,'#fff','middle',700)
    const x=i?width-pad:pad,anchor=i?'end':'start', y=height-(small?87:113)
    d+=text(x,y,`${small?'':'Platte '}${name} · ${materials[plate.material].label}`,small?13:16,color,anchor,650)
    d+=text(x,y+(small?19:25),number(amount.elastic)+' km elastisch',words,'#d7e5ea',anchor)
    d+=text(x,y+(small?36:46),number(amount.permanent)+' km bleibend',words,'#d7e5ea',anchor)
    d+='</g>'
  }
  if (under>0) {
    const x=pad+scale*(s.drive/2+profileA.length)
    const label=(a.under?'A unter B':'B unter A')+' · '+(km.under?number(km.under):'&lt;1')+' km'
    const at=Math.min(width-pad-50,Math.max(pad+50,x))
    d+=text(at,Math.min(floor+12,datum+unit*basal.height+18),label,small?11:13,'#ffe09c')
  }
  d+=text(pad,height-19,'Dicke überhöht',small?11:12,'#bfd0d4','start')
  return d
}
