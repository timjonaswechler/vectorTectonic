import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RADIUS } from '../../gemeinsam/sphere.mjs'
import { onGlobe, WIDTH, DEPTH, displayZ } from './setup.js'
import { paintCells, tags } from './field.js'
import { drawOverlay } from './marks.js'

// Surface coordinates on the sphere, in a frame looking at the sample. At
// factor 1 all vertices coincide with the measured material points. Only
// the normal offsets from two flat reference strips are exaggerated.
function patch(run, s, field, factor) {
  const f = run.model.geometry.f
  function vector(p) {
    return new Vector3(-p.dot(f.pole), p.dot(f.east), p.dot(f.origin) - 1).multiplyScalar(RADIUS * 1000)
  }
  const { body } = s
  const { nx, nz, index } = body
  const vertex = (id, p, { x, z }) => vector(factor === 1 ? p : onGlobe(f, x, displayZ(body, id, z, factor)))
  const vertices = s.points.map((p, id) => vertex(id, p, s.flat[id]))
  const edge = []
  for (let i = 0; i < nx; i++) edge.push(index(i, 0))
  for (let j = 0; j < nz; j++) edge.push(index(nx, j))
  for (let i = nx; i > 0; i--) edge.push(index(i, nz))
  for (let j = nz; j > 0; j--) edge.push(index(0, j))
  const reference = edge.map((i) => vertex(i, body.reference[i], body.nodes[i]))
  return { vertices, body, edge, reference, ...paintCells(s, field) }
}

function rendererFor(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 50000)
  camera.position.z = 20000
  const mesh = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
  mesh.frustumCulled = false
  scene.add(mesh)
  let geometry = mesh.geometry

  function update(patches) {
    const count = patches.reduce((n, p) => n + 3 * p.body.triangles.length + 6 * p.edge.length, 0)
    if (!geometry.attributes.position || geometry.attributes.position.count < count) {
      geometry.dispose()
      geometry = new BufferGeometry()
      mesh.geometry = geometry
      for (const field of ['position', 'color'])
        geometry.setAttribute(field, new BufferAttribute(new Float32Array(count * 3), 3))
    }
    const { position, color } = geometry.attributes
    let pos = 0
    function add(p, c) {
      position.setXYZ(pos, p.x, p.y, p.z)
      color.setXYZ(pos, c.r, c.g, c.b)
      pos++
    }
    for (const [k, p] of patches.entries()) {
      for (const [i, t] of p.body.triangles.entries()) {
        for (const v of t.ids) add(p.vertices[v], p.color[p.shaded ? v : i])
      }
      // The top follows the reference sphere, thickness extends inward.
      // Shared boundary vertices use the same mean as the colour field.
      const wall = new Color(tags[k]).multiplyScalar(0.22)
      const bottom = (v) => p.vertices[v].clone().add(new Vector3(0, 0, -p.thickness[v]))
      for (const [j, l] of p.edge.entries()) {
        const r = p.edge[(j + 1) % p.edge.length]
        const a = p.vertices[l],
          b = p.vertices[r],
          c = bottom(r),
          d = bottom(l)
        add(a, wall)
        add(b, wall)
        add(c, wall)
        add(a, wall)
        add(c, wall)
        add(d, wall)
      }
    }
    position.needsUpdate = color.needsUpdate = true
    geometry.setDrawRange(0, pos)
  }

  function draw(q, width, height, scale) {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio))
      renderer.setSize(width, height, false)
    mesh.quaternion.copy(q)
    camera.left = -(camera.right = width / (2 * scale))
    camera.bottom = -(camera.top = height / (2 * scale))
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  return { update, draw }
}

const rotX = new Vector3(1, 0, 0),
  rotZ = new Vector3(0, 0, 1)

export function createSurface(viewport, canvas, map, onSelect) {
  const renderer = rendererFor(canvas)
  let tilt,
    heading,
    drag = null,
    run,
    options,
    patches,
    field,
    factor
  function reset() {
    tilt = 0.82
    heading = 0.27
  }
  reset()
  function draw(value, view) {
    if (!value || view.view === 'profile') return
    const { clientWidth: w, clientHeight: h } = viewport
    if (!w || !h) return
    if (value !== run || field !== view.field || factor !== view.factor) {
      run = value
      field = view.field
      factor = view.factor
      patches = run.sides.map((s) => patch(run, s, field, factor))
      renderer?.update(patches)
    }
    options = view
    const oblique = options.view === 'tilt' && !!renderer
    viewport.classList.toggle('tilt', oblique)
    const q = new Quaternion()
    if (oblique) q.setFromAxisAngle(rotX, -tilt).multiply(new Quaternion().setFromAxisAngle(rotZ, heading))
    const half = new Vector3()
    for (const x of [-WIDTH / 2, WIDTH / 2])
      for (const y of [-DEPTH, DEPTH]) {
        const corner = new Vector3(x, y, 0).applyQuaternion(q)
        half.x = Math.max(half.x, Math.abs(corner.x))
        half.y = Math.max(half.y, Math.abs(corner.y))
      }
    const padX = w > 600 ? 58 : w > 420 ? 41 : 24
    const padY = h > 350 ? 32 : 21
    const scale = Math.min((w / 2 - padX) / half.x, (h / 2 - padY) / half.y)
    const project = (p) => {
      const r = p.clone().applyQuaternion(q)
      return [w / 2 + scale * r.x, h / 2 - scale * r.y]
    }
    renderer?.draw(q, w, h, scale)
    map.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
    const outlines = patches.map((p) => {
      const xy = p.vertices.map(project)
      const reference = options.reference ? p.reference.map(project) : null
      return { ...p, xy, reference }
    })
    drawOverlay(map, w, h, outlines, run, options, scale, !renderer, oblique)
  }
  viewport.addEventListener('click', (e) => {
    const probe = e.target.closest('[data-probe]')
    if (probe) onSelect(+probe.dataset.probe)
  })
  viewport.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('[data-probe]')) return
    if (options?.view !== 'tilt' || e.target.closest('button')) return
    viewport.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, h: heading, t: tilt }
  })
  viewport.addEventListener('pointermove', (e) => {
    if (!drag || !viewport.hasPointerCapture(e.pointerId)) return
    heading = drag.h + (e.clientX - drag.x) * 0.006
    tilt = Math.max(0.15, Math.min(1.13, drag.t + (e.clientY - drag.y) * 0.006))
    draw(run, options)
  })
  viewport.addEventListener('lostpointercapture', () => {
    drag = null
  })
  viewport.addEventListener('keydown', (e) => {
    if (options?.view !== 'tilt') return
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    heading += (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')) * 0.12
    tilt = Math.max(
      0.15,
      Math.min(1.13, tilt + (Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')) * 0.1),
    )
    draw(run, options)
  })
  return { draw, reset, webgl: !!renderer }
}
