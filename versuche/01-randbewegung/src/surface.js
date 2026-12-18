import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'
import { CAP, circlePoint, setup, DEG, margin, coastline } from './motion.js'

const base = setup()
const segments = 384

// The fan is subdivided radially so the triangles follow the globe. Each
// shoreline can be picked in spherical coordinates at any render resolution.
function patch(radius) {
  const pos = []
  const indices = []
  const rings = 32
  for (let k = 0; k <= rings; k++) {
    for (let i = 0; i < segments; i++) {
      const t = (i * 2 * Math.PI) / segments
      const p = circlePoint(base, t, (radius(t) * k) / rings)
      pos.push(...p.toArray())
      if (k === rings) continue
      const a = k * segments + i
      const b = k * segments + ((i + 1) % segments)
      indices.push(a, a + segments, b + segments)
      if (k) indices.push(a, b + segments, b)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  return geo
}

const vertexShader = `
  varying vec3 vSurface, vView;
  void main() {
    vSurface = position;
    vView = normalMatrix * position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`

// A and the complement of A share their complete edge. In the counterexample
// colour the four possible ownership states on this same reference surface.
// Drawing two independently rotated meshes here would hide the overlap.
const fragmentShader = `
  uniform float layer;
  uniform bool showCoverage;
  uniform vec3 bCenter;
  uniform float capLimit;
  varying vec3 vSurface, vView;
  float gridLine(float x) {
    return 1.0-smoothstep(0.,max(.00001,fwidth(x))*.8,abs(x));
  }
  void main() {
    vec3 p = normalize(vSurface);
    vec3 eye = normalize(vView);
    if (eye.z < 0.) discard;
    float face = clamp(eye.z,0.,1.);
    float sun = dot(eye, normalize(vec3(-.32,.56,.78)));
    vec3 waterA = vec3(.105,.314,.427);
    vec3 waterB = vec3(.084,.191,.32);
    vec3 base = layer == 0. ? waterA : waterB;
    float ink = .18;
    bool fault = false;
    if (showCoverage && layer < 2.) {
      bool a = layer == 0.;
      bool b = dot(bCenter,p) < capLimit;
      if (a == b) {
        fault = true;
        float stripe = step(.58,fract((gl_FragCoord.x+gl_FragCoord.y)*.068));
        base = a ? vec3(.92,.34,.23) + stripe*.10 : vec3(.07,.77,.71) - stripe*.1;
        ink = .08;
      }
    }
    if (layer == 2.) base = vec3(.205,.492,.54);
    if (layer == 3.) { base = vec3(.81,.758,.55); ink = .115; }
    base *= .93 + .22 * sun + .05 * eye.y;
    float rim = pow(1.-face, 3.);
    vec3 color = base*(.82 + .18*face) + vec3(.08,.18,.27)*rim;
    color += vec3(.22,.37,.45)*pow(1.-face,13.);
    float lon = atan(p.x,p.z);
    float lat = asin(clamp(p.y,-1.,1.));
    float grid = max(gridLine(sin(lon*12.)),gridLine(sin(lat*12.)));
    float equator = gridLine(p.y);
    vec3 gridColor = layer == 3. ? vec3(.32,.33,.23) : vec3(.72,.86,.92);
    color = mix(color, gridColor, max(ink*grid,1.35*ink*equator)*smoothstep(0.,.26,face));
    if (fault) color = mix(color,base,.69);
    gl_FragColor = vec4(color,1.);
  }
`

export function createSurface(canvas) {
  const options = { antialias: true, alpha: true, powerPreference: 'low-power' }
  const context = canvas.getContext('webgl2', options)
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, ...options })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
  camera.position.z = 3
  const bCenter = { value: new Vector3(0, 0, 1) }
  const showCoverage = { value: false }

  function add(shape, layer) {
    // The shelf and shore are surface attributes at the same elevation.
    // Composite the front-facing patches in order, without competing for depth.
    const mesh = new Mesh(
      shape,
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        depthWrite: layer < 2,
        depthTest: layer < 2,
        side: layer < 2 ? FrontSide : DoubleSide,
        uniforms: { layer: { value: layer }, capLimit: { value: Math.cos(CAP) }, bCenter, showCoverage },
      }),
    )
    mesh.renderOrder = layer
    scene.add(mesh)
    return mesh
  }
  const shell = (start, end) =>
    new SphereGeometry(
      1,
      segments,
      Math.round((end - start) / DEG),
      0,
      Math.PI * 2,
      start,
      end - start,
    ).rotateX(Math.PI / 2)
  add(shell(0, CAP), 0)
  add(shell(CAP, Math.PI), 1)
  add(patch(margin), 2)
  const land = [false, true].map((high) =>
    add(
      patch((t) => coastline(t, high)),
      3,
    ),
  )

  return {
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
    },
    paint({ width, height, radius, rotation }, state, center) {
      const halfW = width / (2 * radius),
        halfH = height / (2 * radius)
      Object.assign(camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH })
      camera.updateProjectionMatrix()
      scene.quaternion.copy(rotation)
      showCoverage.value = state.counter
      bCenter.value.copy(center)
      land[0].visible = !state.high
      land[1].visible = state.high
      renderer.render(scene, camera)
    },
  }
}
