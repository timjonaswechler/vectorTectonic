// Orthographic projection of 3D vectors. SVG contains the projected paths,
// never a texture. A hidden run of a filled polygon closes along the limb.
import { DEG, east, north, point, samples } from './sphere.js'

const fmt = n => Number(n.toFixed(2))
const xy = p => `${fmt(p.x)},${fmt(p.y)}`

export function camera({width, height, lon, lat, radius}) {
  const centre = point(lon,lat), right = east(lon), up = north(lon,lat)
  function project(p) {
    return { x:width/2 + radius*p.dot(right), y:height/2 - radius*p.dot(up), z:p.dot(centre) }
  }
  function unproject(x,y) {
    const u = (x-width/2)/radius, v = (height/2-y)/radius
    const z2 = 1-u*u-v*v
    if (z2 < -1e-12) return null
    return centre.clone().multiplyScalar(Math.sqrt(Math.max(0,z2)))
      .addScaledVector(right,u).addScaledVector(up,v)
  }
  function limb(a, b) {
    const t = a.z / (a.z-b.z)
    const x = a.x+(b.x-a.x)*t - width/2, y = a.y+(b.y-a.y)*t - height/2
    const scale = radius / Math.hypot(x,y)
    return { x:width/2+x*scale, y:height/2+y*scale, z:0 }
  }
  function path(points, closed = false) {
    const vertices = points.map(project)
    const first = vertices.findIndex(p => p.z >= 0)
    if (first === -1) return ''
    let prev = vertices[first], d = 'M'+xy(prev), exit
    const count = closed ? vertices.length+1 : vertices.length-first
    for (let i=1; i<count; i++) {
      const current = vertices[(i+first)%vertices.length]
      if (current.z < 0 && prev.z >= 0) {
        exit = limb(prev,current)
        d += 'L'+xy(exit)
      } else if (current.z >= 0) {
        if (prev.z < 0) {
          const entry = limb(prev,current)
          if (closed) {
            const sweep = (exit.x-width/2)*(entry.y-height/2) > (exit.y-height/2)*(entry.x-width/2)
            d += `A${radius} ${radius} 0 0 ${Number(sweep)} ${xy(entry)}`
          } else d += 'M'+xy(entry)
        }
        d += 'L'+xy(current)
      }
      prev = current
    }
    return closed ? d+'Z' : d
  }
  return { project, unproject, path, width, height, radius, lon, lat }
}

const defs = `<defs>
  <radialGradient id="water" cx="39%" cy="36%" r="66%">
    <stop stop-color="#214554"/><stop offset=".72" stop-color="#153444"/><stop offset=".93" stop-color="#102c3b"/><stop offset="1" stop-color="#254759"/>
  </radialGradient>
  <pattern id="rock" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
    <rect width="8" height="8" fill="#ecbb74"/><path d="M1 0V8" stroke="#a26739" stroke-width="1" opacity=".37"/>
  </pattern>
  <pattern id="excess" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="6" height="6" fill="#934539"/><path d="M0 0V6" stroke="#ffac94" stroke-width="2"/>
  </pattern>
  <pattern id="missed" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
    <rect width="6" height="6" fill="#64518f"/><path d="M0 0V6" stroke="#d4c2ff" stroke-width="2"/>
  </pattern>
</defs>`

export const line = (d, stroke, weight=1, extra='') => d ?
  `<path d="${d}" stroke="${stroke}" stroke-width="${weight}" fill="none" ${extra}/>` : ''

export function arrow(start, end, color, weight=2) {
  const dx = end.x-start.x, dy = end.y-start.y, length = Math.hypot(dx,dy)
  if (length < 3 || start.z < 0 || end.z < 0) return ''
  const ux = dx/length, uy = dy/length, head = Math.min(7,length*0.4)
  const tip = side => xy({x:end.x-head*(ux+side*0.63*uy), y:end.y-head*(uy-side*0.63*ux)})
  const d = `M${xy(start)}L${xy(end)}M${tip(1)}L${xy(end)}L${tip(-1)}`
  return line(d,'#0c2330',weight+2.6,'opacity=".72"') + line(d,color,weight)
}

export function paint(cam) {
  const { project, path } = cam
  function stroke(points, color, weight=1, extra='') {
    return line(path(points), color, weight, extra)
  }
  function polygon(points, fill, extra='') {
    const d = path(points,true)
    return d ? `<path d="${d}" fill="${fill}" ${extra}/>` : ''
  }
  function dot(p, color, radius=4, outline='#112c36', weight=1.8) {
    const {x,y,z} = project(p)
    return z < 0 ? '' : `<circle cx="${fmt(x)}" cy="${fmt(y)}" r="${radius}" fill="${color}" stroke="${outline}" stroke-width="${weight}"/>`
  }
  function label(p, text, {dx=0,dy=0,anchor='middle',color='#f8f6e8',halo='#142e3d',size=13}={}) {
    const {x,y,z} = project(p)
    return z < 0.02 ? '' : `<text x="${fmt(x+dx)}" y="${fmt(y+dy)}" font-size="${size}" font-weight="600" text-anchor="${anchor}" dominant-baseline="central" fill="${color}" stroke="${halo}" stroke-width="3.5" paint-order="stroke">${text}</text>`
  }
  return { ...cam, stroke, polygon, label, dot }
}

export function background(cam, step) {
  const {width:w, height:h, radius:r, path} = cam
  const lines = ['', '', '']
  // Skip graticules outside a cap enclosing the viewport.
  const extent = Math.asin(Math.min(1, Math.hypot(w,h)/(2*r))) + 0.04
  const maxLat = Math.min(Math.PI/2, Math.abs(cam.lat)+extent)
  const span = maxLat >= Math.PI/2 ? Math.PI : Math.min(Math.PI,extent/Math.cos(maxLat))
  const dy = step*DEG
  const y0 = Math.max(-Math.PI/2,cam.lat-extent), y1 = Math.min(Math.PI/2,cam.lat+extent)
  const x0 = cam.lon-span, x1 = cam.lon+span
  for (let j = Math.ceil(y0/dy); j*dy <= y1; j++) {
    lines[j===0?2:j%3===0?1:0] += path(samples(Math.ceil((x1-x0)*35), t=>point(x0+t*(x1-x0),j*dy)))
  }
  for (let i = Math.ceil(x0/dy); i*dy <= x1; i++) {
    lines[i%3===0?1:0] += path(samples(Math.ceil((y1-y0)*35), t=>point(i*dy,y0+t*(y1-y0))))
  }
  return defs + `<rect width="100%" height="100%" fill="#102532"/>
    <circle cx="${w/2}" cy="${h/2}" r="${r}" fill="url(#water)" stroke="#668491" stroke-width="1.2"/>`
    + lines.map((d,i)=>line(d,'#96c0d0',i===2?1.2:0.85,`opacity="${[0.14,0.22,0.32][i]}"`)).join('')
}
