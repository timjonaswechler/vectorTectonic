import { DEG, lerp, point, samples } from './sphere.js'
import { specimen } from './rigid.js'
import { LIMIT } from './motion.js'
import { arrow, line } from './globe.js'

const ivory = '#fff6db', green = '#8cebd3', gold = '#ffcb77'
const mesh = '#0c3a45'
const parallel = (a,b,lat) => samples(28,x => point(lerp(a,b,x),lat))

function patch(g, at, fill, outline, nx = 6, ny = 6) {
  const edge = [
    ...samples(40,t=>at(t,0)), ...samples(40,t=>at(1,t)),
    ...samples(40,t=>at(1-t,1)), ...samples(40,t=>at(0,1-t))
  ]
  let d = ''
  for (let i=1; i<nx; i++) d += g.path(samples(40,t=>at(i/nx,t)))
  for (let i=1; i<ny; i++) d += g.path(samples(40,t=>at(t,i/ny)))
  return g.polygon(edge,fill,outline) + line(d,mesh,1,'opacity=".36"')
}

export function drawRigid(g, s) {
  const start = patch(g, specimen, '#76dcc2', 'fill-opacity=".08" stroke="#bae4dc" stroke-width="1.7" stroke-dasharray="5 6"', 1,1)
  const plate = patch(g,s.material,'#4ab6a8','stroke="#a6efdb" stroke-width="1.8"')
  const track = g.stroke(s.track, '#132e39',4) + g.stroke(s.track, gold,2)
  const a = s.track[0], b = s.track.at(-1)
  const pole = s.pole
  return start + plate + track + g.dot(a,'#193d4a',4,ivory) + g.dot(b,gold,5)
    + g.label(b,'Probe',{dy:18})
    + g.dot(pole,'none',9,gold,1.3) + g.dot(pole,gold,4)
    + g.label(pole,'Eulerpol',{dy:-21,color:gold})
}

export const motionColors = { open:'#ff8974', close:'#79c6ff', slide:'#9ee6ad', rest:'#cbd7df' }
export function mode(q) {
  if (q.relative.length()<1e-8) return 'rest'
  return Math.abs(q.opening)<1e-8 ? 'slide' : q.opening>0 ? 'open' : 'close'
}

export function drawMotion(g, s, detail) {
  const side = 30*DEG
  const west = [...s.edge.map(q=>q.p), ...parallel(0,-side,LIMIT),
    ...samples(30,y=>point(-side,lerp(LIMIT,-LIMIT,y))), ...parallel(-side,0,-LIMIT)]
  const east = [...s.edge.map(q=>q.p), ...parallel(0,side,LIMIT),
    ...samples(30,y=>point(side,lerp(LIMIT,-LIMIT,y))), ...parallel(side,0,-LIMIT)]
  let d = g.polygon(west,'#287780','stroke="#76bdb8" stroke-width="1.2"')
    + g.polygon(east,'#726442','stroke="#ccb581" stroke-width="1.2"')
  for (const sign of [-1,1]) {
    const axis = sign < 0 ? s.axisA : s.axisB
    for (const q of [-0.60,0,0.60]) {
      const lon = lerp(s.lonAt(q),side*sign,0.5)
      const p = point(lon,q*LIMIT), v = axis.clone().cross(p)
      const tip = p.clone().addScaledVector(v,0.00145).normalize()
      const tail = p.clone().addScaledVector(v,-0.00145).normalize()
      d += arrow(g.project(tail),g.project(tip),ivory,2.4)
    }
    if (detail) {
      const id = sign<0 ? 'A' : 'B'
      d += g.width<560 || g.height<390
        ? g.label(point(26*DEG*sign,0.84*LIMIT),id,{size:12})
        : g.label(point(side*sign*0.55,LIMIT),'Platte '+id,{dy:-15})
    }
  }
  d += g.stroke(s.edge.map(q=>q.p),'#112c3b',7)
  const segments = {}
  for (let i=1; i<s.edge.length; i++) {
    const a = s.edge[i-1], b = s.edge[i], color = motionColors[mode(s.station((a.q+b.q)/2))]
    segments[color] = (segments[color] ?? '') + g.path([a.p,b.p])
  }
  for (const [color,path] of Object.entries(segments)) d += line(path,color,4)
  const q = s.here
  if (detail) {
    d += g.stroke(parallel(-side,side,q.lat),ivory,1,'opacity=".58" stroke-dasharray="3 5"')
    const scale = Math.min(0.0024,0.135/q.relative.length())
    const project = v => g.project(q.p.clone().addScaledVector(v,scale).normalize())
    const across = q.normal.clone().multiplyScalar(q.opening)
    const along = q.tangent.clone().multiplyScalar(q.slip)
    const tip = project(q.relative)
    if (Math.abs(q.opening*q.slip)>1e-6) {
      d += arrow(g.project(q.p),project(across),motionColors[mode(q)],2)
      d += arrow(project(across),tip,motionColors.slide,2)
    }
    d += arrow(g.project(q.p),tip,ivory,2.3)
  }
  const marker = g.dot(q.p,ivory,5.5) + g.dot(q.p,'none',10,ivory,1.3)
  return d + (detail ? '<g data-grab="probe">'+g.dot(q.p,'transparent',17,'none')+marker+'</g>' : marker)
}
