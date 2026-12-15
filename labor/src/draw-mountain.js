import { BLOCK } from './contact.js'
import { lerp, samples } from './sphere.js'
import { arrow, line } from './globe.js'
import { ACROSS, beltSections, LIMIT, placement, ribbon } from './mountain.js'

const normalColor='#ffe09c', tangentColor='#8df3ef'

function contours(g,plate) {
  let d=''
  for (const [threshold,live,old] of [[LIMIT,'#ffc06e','#ecd9ab'],[0.35,'#eb884b','#d3ac83'],[0.7,'#b95635','#a98068']]) {
    const sections=threshold===LIMIT ? plate.sections : beltSections(plate.rows,threshold,plate.width)
    for (const {profile,growing} of sections) {
      d+=g.polygon(ribbon(plate,profile),growing?live:old)
    }
  }
  return d
}

function drawPlate(g,plate,key,columns,lines,fill,outline) {
  const edge=(row,f0,f1)=>samples(32,t=>plate.point(row,lerp(f0,f1,t)))
  const thin=plate.rows.filter((_,i)=>i%6===0)
  const shape=[...edge(plate.rows[0],0,1),...plate.rows.map(row=>plate.point(row,1)),
    ...edge(plate.rows.at(-1),1,0),...thin.map(row=>plate.point(row,0)).reverse()]
  let grid=''
  for (let i=1;i<columns;i++) grid+=g.path(thin.map(row=>plate.materialPoint(row,i/columns)))
  for (let i=1;i<lines;i++) {
    const row=plate.at(2*plate.half*i/lines-plate.half)
    grid+=g.path(samples(36,t=>plate.materialPoint(row,t)))
  }
  return `<g data-plate="${key}">`
    +g.polygon(shape,fill,`stroke="${outline}" stroke-width="1.8"`)
    +line(grid,'#0c3045',1,'opacity=".5"')
    +`<g data-belt="${key}">`+contours(g,plate)+'</g></g>'
}

function contact(g,s,detail) {
  let d='',front=[]
  function close() {
    if (front.length>1) d+=g.stroke(front,'#fff0c8',detail?2.3:1.2)
    front=[]
  }
  for(const pair of s.pairs) {
    if (pair.closed) front.push(s.a.point(pair.a,1))
    else close()
  }
  close()
  return d
}

function cutLine(g,s) {
  const piece=(plate,row)=>samples(28,t=>plate.point(row,1-t))
  const path=piece(s.a,s.cut.a).reverse().concat(piece(s.b,s.cut.b))
  let d=g.stroke(path,'#142d39',2.5,'opacity=".6"')+g.stroke(path,'#f6ffff',1,'opacity=".85"')
  for (const end of [path[0],path.at(-1)]) d+=g.dot(end,'#e1f4ef',2.6,'#133140',1.2)
  return `<g data-cut="${s.cut.b.y}">${d}</g>`
}

function vector(g,origin,direction,length,color) {
  const a=g.project(origin), b=g.project(direction)
  const dx=b.x-a.x,dy=b.y-a.y
  if (a.z<0.08 || !length || Math.hypot(dx,dy)<1e-8) return ''
  const scale=length/Math.hypot(dx,dy)
  return arrow(a,{x:a.x+dx*scale,y:a.y+dy*scale,z:a.z},color,2.4)
}

function movement(g,s,marker,key) {
  const track=s.trace.map(pair=>pair[key])
  const p=track.at(-1)
  let d=''
  if (s.trace.length>1) {
    d+=g.stroke(track,'#183446',3.3) + g.stroke(track,'#f5f1de',1.45)
    d+=g.dot(track[0],'#193949',4.3,'#f5f1de',1.7)
  }
  // Directions are projected 3D tangents of the two imposed rotations.
  // The tracks above include the plate's internal deformation as well.
  const length=Math.min(61,g.width*0.095,g.height*0.09)/12
  const {approach,slide}=s.rates
  const east=marker(placement(s.drive+1,s.shift))
  const north=marker(placement(s.drive,s.shift+1))
  d+=vector(g,p,east,length*approach,normalColor)
  d+=vector(g,p,north,length*slide,tangentColor)
  return d+g.dot(p,'#fffff0',4.8)
}

export function drawMountain(g,s,detail,c) {
  let d=drawPlate(g,s.a,'A',12,20,'#2b8a89','#92d7ca') +
    drawPlate(g,s.b,'B',6,4,'#466c9b','#a9caef') + contact(g,s,detail)
  if (detail && c.trails && (s.drive || s.shift)) {
    const start=placement(0,0)
    for(const [plate,point] of [[s.a,(f,y)=>start.left({y,z:0},f)],[s.b,(f,y)=>start.right((1-f)*ACROSS,y)]]) {
      const h=plate.half
      const shape=[...samples(28,t=>point(t,-h)),...samples(46,t=>point(1,(2*t-1)*h)),
        ...samples(28,t=>point(1-t,h)),...samples(46,t=>point(0,(1-2*t)*h))]
      d+=g.polygon(shape,'none','stroke="#cde3e2" stroke-width="1.5" stroke-dasharray="5 6" opacity=".8"')
    }
  }
  if (!detail) return d
  const short=g.width<540 || g.height<390
  d+=cutLine(g,s)
  d+=g.label(s.a.materialPoint(s.a.at(2130),0.38),short?'A':'Platte A',{size:short?12:14})
  d+=g.label(s.b.materialPoint(s.b.at(BLOCK),0.44),short?'B':'Platte B',{dy:-23,size:short?12:14})
  d+=movement(g,s,t=>t.left(s.markers.a,s.markers.a.f),'a')
  d+=movement(g,s,t=>t.right((1-s.markers.b.f)*ACROSS,s.markers.b.y,s.markers.b.z),'b')
  return d
}
