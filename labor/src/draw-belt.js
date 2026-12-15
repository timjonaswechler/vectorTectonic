import { beltPoint, centre, EXTENT, SPLIT } from './belt.js'
import { lerp, samples } from './sphere.js'

// A pair of successive zero-width rows is a gap, never a line joining
// two fragments. Densify only to follow the curved measuring axis.
function ribbons(g, profile, point, fill, extra) {
  let d='', run=[]
  function close() {
    d+=g.polygon([...run.map(({y,w})=>point(centre(y)-w/2,y)),
      ...run.reverse().map(({y,w})=>point(centre(y)+w/2,y))],fill,extra)
    run=[]
  }
  for (let i=1;i<profile.length;i++) {
    const a=profile[i-1], b=profile[i]
    if (a.w===0 && b.w===0) continue
    if (!run.length) run.push(a)
    const n=Math.ceil((b.y-a.y)/10)
    for (let j=1;j<n;j++) run.push({y:lerp(a.y,b.y,j/n),w:lerp(a.w,b.w,j/n)})
    run.push(b)
    if (b.w===0) close()
  }
  if (run.length) close()
  return d
}

export function drawBelt(g,s,detail,config) {
  const pos=(x,y)=>beltPoint(x,y,config.time)
  const across=(x1,x2,y)=>samples(24,t=>pos(lerp(x1,x2,t),y))
  const side=(x,y1,y2)=>samples(36,t=>pos(x,lerp(y1,y2,t)))
  const w=550
  let d=g.polygon([...across(-w,w,-EXTENT),...side(w,-EXTENT,EXTENT),
    ...across(w,-w,EXTENT),...side(-w,EXTENT,-EXTENT)],'#236372','stroke="#67a6ac" stroke-width="1.5"')
  const active='#eaa661', old='#f6e2ae'
  d+=ribbons(g,s.upper.curve,pos,active,'') + ribbons(g,s.lower.curve,pos,s.inactive?old:active,'')
  if (config.coarse) {
    for (const {y} of s.samples.slice(1,-1)) {
      d+=g.stroke(across(-w,w,y),'#c4ebde',1,'opacity=".27"')
    }
    for (const {kind,rows} of s.comparison.pieces) {
      for (const side of [-1,1]) {
        const outer=rows.map(({y,outer})=>pos(centre(y)+side*outer/2,y))
        const inner=rows.map(({y,inner})=>pos(centre(y)+side*inner/2,y))
        d+=g.polygon([...outer,...inner.reverse()],kind==='extra'?'url(#excess)':'url(#missed)')
      }
    }
    d+=ribbons(g,s.samples,pos,'none','stroke="#ffdfd3" stroke-width="1.4" stroke-dasharray="5 4"')
    if (detail) for (const {y,w} of s.samples) {
      for (const sign of w>0 ? [-1,1] : [0]) {
        d+=g.dot(pos(centre(y)+sign*w/2,y),'#fff2df',3.1,'#244553',1.3)
      }
    }
  }
  d+=g.stroke(across(-w,w,SPLIT),'#cbf3ed',1.3,'stroke-dasharray="3 4"')
  if (detail && g.width>264) {
    d+=g.label(pos(-w+35, SPLIT),'Messgrenze',{dy:13,anchor:'start',size:12})
    d+=g.label(pos(-w+35, 715),'Nord',{anchor:'start',size:12})
    d+=g.label(pos(-w+35,-715),'Süd',{anchor:'start',size:12})
  }
  return d
}
