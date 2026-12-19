import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RADIUS } from '../../gemeinsam/sphere.mjs'

const vertexShader = `
  attribute float fraction;
  varying vec3 vSphere, vView;
  varying float vFraction;
  void main() {
    vSphere = position;
    vView = normalMatrix * position;
    vFraction = fraction;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`

const fragmentShader = `
  uniform vec3 tone;
  uniform bool ocean, overview;
  uniform float grid;
  varying vec3 vSphere, vView;
  varying float vFraction;
  float fineLine(float v) {
    return 1.0-smoothstep(0.,max(0.00001,fwidth(v))*.85,abs(v));
  }
  void main() {
    vec3 n=normalize(vView);
    if (n.z <= 0.) discard;
    vec3 p=normalize(vSphere);
    float sun=dot(n,normalize(vec3(-.44,.55,.72)));
    float rim=1.-n.z;
    vec3 base;
    if (overview) {
      float lon=atan(p.x,p.z);
      float lat=asin(clamp(p.y,-1.,1.));
      float ink=max(fineLine(sin(lon*12.)),fineLine(sin(lat*12.)));
      float axis=max(fineLine(p.y),fineLine(p.x));
      base=vec3(.09,.27,.39)*(.75+.34*sun);
      base+=vec3(.10,.19,.28)*pow(rim,2.)+vec3(.33,.51,.63)*pow(rim,11.);
      base=mix(base,vec3(.71,.86,.96),(.22*ink+.25*axis)*smoothstep(0.,.20,n.z));
      if (!ocean) base=tone;
    } else {
      vec2 xy=n.xy*grid;
      vec2 cell=abs(fract(xy+.5)-.5);
      float line=max(fineLine(cell.x),fineLine(cell.y));
      float axis=max(fineLine(xy.x),fineLine(xy.y));
      float crosshair=fineLine(cell.x)*fineLine(cell.y);
      base=mix(vec3(.045,.089,.147),vec3(.078,.158,.218),exp(-dot(xy,xy)*.06));
      base+=vec3(.25,.43,.54)*(.12*line+.13*axis+.27*crosshair);
      if (!ocean) {
        float glow=.34+.14*(1.-vFraction)+.13*pow(vFraction,9.);
        base=mix(base,tone,glow);
        base+=tone*.18*pow(vFraction,40.);
      }
    }
    gl_FragColor=vec4(base,1.);
  }`

function bodyShape(center, ring) {
  // All the experimental contours are star-shaped about their own centre.
  const geometry = new BufferGeometry()
  const positions = [...center.toArray()]
  const fractions = [0]
  const indices = []
  ring.forEach((p, i) => {
    positions.push(...p.toArray())
    fractions.push(1)
    indices.push(0, 1 + i, 1 + ((i + 1) % ring.length))
  })
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('fraction', new Float32BufferAttribute(fractions, 1))
  geometry.setIndex(indices)
  return geometry
}

export function createSurface(canvas) {
  const options = { antialias: true, alpha: true, powerPreference: 'low-power' }
  const context = canvas.getContext('webgl2', options)
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, ...options })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 3
  const overview = { value: false },
    grid = { value: 1 }
  function add(shape, color, ocean) {
    const tone = new Vector3(...[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255))
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
      side: DoubleSide,
      uniforms: { tone: { value: tone }, ocean: { value: ocean }, overview, grid },
    })
    const mesh = new Mesh(shape, material)
    mesh.renderOrder = ocean ? 0 : 1
    scene.add(mesh)
    return mesh
  }
  const sphere = new SphereGeometry(1, 192, 96)
  sphere.setAttribute(
    'fraction',
    new Float32BufferAttribute(new Float32Array(sphere.attributes.position.count), 1),
  )
  add(sphere, '#000000', true)
  let shapes = []
  return {
    load(pieces) {
      for (const mesh of shapes) {
        scene.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      shapes = pieces.map(({ body, ring, color }) => add(bodyShape(body.center, ring), color, false))
    },
    resize(w, h) {
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      renderer.setSize(w, h, false)
    },
    draw(view, pieces) {
      const { scale, cx, cy, w, h, rotation, step, wide } = view
      Object.assign(camera, {
        left: -cx / scale,
        right: (w - cx) / scale,
        top: cy / scale,
        bottom: (cy - h) / scale,
      })
      camera.updateProjectionMatrix()
      scene.quaternion.copy(rotation)
      shapes.forEach((mesh, i) => mesh.quaternion.copy(pieces[i].spin))
      overview.value = wide
      grid.value = RADIUS / step
      renderer.render(scene, camera)
    },
  }
}
