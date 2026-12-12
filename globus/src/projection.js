import { Matrix4, OrthographicCamera, Vector3 } from 'three'
import { basis } from './model.js'

const poleFrame = new Matrix4().makeRotationFromQuaternion(basis)
export const round = x => Math.round(x*100)/100

// Project the actual spherical geometry, not a texture. Keep z in sphere
// radii for visibility tests, x and y in CSS pixels relative to the centre.
export function projection({orientation, width, height, radius, cx, cy}) {
  const w = cx/radius, h = cy/radius
  const camera = new OrthographicCamera(-w,w,h,-h,.1,10)
  camera.position.z = 3
  camera.updateMatrixWorld()
  const transform = new Matrix4().makeScale(cx,-cy,(camera.near-camera.far)/2)
    .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    .multiply(new Matrix4().makeRotationFromQuaternion(orientation))
  const geo = transform.elements
  const local = transform.clone().multiply(poleFrame).elements
  function rotate(x,y,z,m) {
    return { x:m[0]*x + m[4]*y + m[8]*z, y:m[1]*x + m[5]*y + m[9]*z,
      z:m[2]*x + m[6]*y + m[10]*z }
  }
  function vector(v) {
    return rotate(v.x,v.y,v.z,geo)
  }
  function screen(v) {
    const p = vector(v)
    return { x:p.x+cx, y:p.y+cy, z:p.z }
  }
  function sample(lon,u,m) {
    const r = Math.sqrt(Math.max(0,1-u*u))
    return rotate(r*Math.sin(lon),u,r*Math.cos(lon),m)
  }
  function location([lon,u],shift=0) {
    const p = sample(lon+shift,u,local)
    return { x:p.x+cx, y:p.y+cy, z:p.z }
  }
  function spherePoint(x,y) {
    const p = new Vector3(x/cx-1,1-y/cy,0).unproject(camera)
    const d = p.x*p.x + p.y*p.y
    if (d>1) return null
    p.z = Math.sqrt(1-d)
    return p.applyQuaternion(orientation.clone().invert())
  }

  // Subdivide curved edges in the model's longitude/sin(latitude) chart.
  // Space samples in latitude even near a pole. Magnifying the globe also
  // refines the projected curves, while preserving all model vertices.
  const step = Math.min(.055,Math.sqrt(.65/radius))
  function samples(path,shift,closed,m) {
    const pts = []
    let [x,u] = path[0], phi = Math.asin(u)
    pts.push(sample(x+shift,u,m))
    for (let i=1; i<path.length+Number(closed); i++) {
      const [x1,u1] = path[i%path.length]
      const phi1 = Math.asin(u1)
      const dx = x1-x, dy = u1-u
      const count = Math.ceil(Math.max(Math.abs(dx),Math.abs(phi1-phi))/step)
      if (dy || Math.abs(u)<1) {
        for (let j=1; j<count; j++) {
          const v = dy ? Math.sin(phi+(phi1-phi)*j/count) : u
          const f = dy ? (v-u)/dy : j/count
          pts.push(sample(x+dx*f+shift,v,m))
        }
      }
      if (i<path.length) pts.push(sample(x1+shift,u1,m))
      x=x1
      u=u1
      phi=phi1
    }
    return pts
  }

  function horizon(a,b) {
    const t = a.z/(a.z-b.z)
    const x = a.x+(b.x-a.x)*t, y = a.y+(b.y-a.y)*t
    const scale = radius/Math.hypot(x,y)
    return {x:x*scale, y:y*scale}
  }
  const pair = p => round(cx+p.x)+' '+round(cy+p.y)
  const r = round(radius)
  // Each filled ring here fits within a longitude interval < 180°. Its
  // intersections with the horizon therefore lie on the same semicircle.
  // Close hidden runs along that arc. A straight chord would cut off land.
  function path(vertices,shift=0,closed=false,geographic=false) {
    if (!vertices.length) return ''
    const m = geographic ? geo : local
    const pts = samples(vertices,shift,closed,m)
    const start = closed ? pts.findIndex(p => p.z>0) : 0
    if (start<0) return ''
    let a = pts[start], exit
    let d = a.z>0 ? 'M'+pair(a) : ''
    for (let i=1; i<pts.length+Number(closed); i++) {
      const b = pts[(start+i)%pts.length]
      if (a.z>0 && b.z<=0) {
        exit = horizon(a,b)
        d += ' '+pair(exit)
      } else if (a.z<=0 && b.z>0) {
        const entry = horizon(a,b)
        if (closed) {
          let sweep = exit.x*entry.y - exit.y*entry.x
          // At an equatorial view both poles can be exactly on the limb.
          // Resolve the antipodal tie towards the occupied meridians.
          if (Math.abs(sweep) < radius*radius*1e-10 && exit.x*entry.x+exit.y*entry.y<0) {
            const middle = sample(vertices[0][0]+shift,0,m)
            sweep = exit.x*middle.y - exit.y*middle.x
          }
          d += 'A'+r+' '+r+' 0 0 '+(sweep>0 ? 1 : 0)+' '+pair(entry)+'L'
        } else d += 'M'+pair(entry)+' '
      }
      if (b.z>0) d += ' '+pair(b)
      a=b
    }
    return closed ? d+'Z' : d
  }
  const polyline = vertices => samples(vertices,0,false,local)
    .map(p => ({x:cx+p.x,y:cy+p.y,z:p.z}))
  return { width, height, radius, cx, cy, screen, vector, location, spherePoint, path, polyline }
}
