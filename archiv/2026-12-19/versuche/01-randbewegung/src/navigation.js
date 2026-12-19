import { Quaternion, Vector3 } from 'three'

// Orthographic projection and its inverse. This quaternion belongs to the
// view only. It never enters the kinematic model.
export function navigation(canvas, resize, invalidate, select, target, step) {
  const view = { width: 0, height: 0, radius: 1, rotation: new Quaternion() }
  const pointers = new Map()
  let zoom = 1,
    start = null,
    moved = false

  function size() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    const base =
      width < 540
        ? Math.min(width * 0.416, (height - 160) / 2)
        : Math.min((width - 177) / 2, (height - 132) / 2, height * 0.402)
    view.width = width
    view.height = height
    view.radius = base * zoom
    canvas.parentElement.style.setProperty('--size', view.radius * 2 + 'px')
    resize(width, height, Math.min(window.devicePixelRatio || 1, 2))
    invalidate()
  }
  function home() {
    zoom = 1
    view.rotation.identity()
    size()
  }
  function zoomBy(factor) {
    zoom = Math.max(0.65, Math.min(3.5, zoom * factor))
    size()
  }
  function point(event) {
    const bounds = canvas.getBoundingClientRect()
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
  }
  function globe({ x, y }) {
    const u = (x - view.width / 2) / view.radius,
      v = (view.height / 2 - y) / view.radius
    if (u * u + v * v > 1) return null
    return new Vector3(u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))).applyQuaternion(
      view.rotation.clone().invert(),
    )
  }
  // Drag outside the globe rotates it too. Two pointers change only zoom.
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, point(e))
    start = point(e)
    moved = pointers.size > 1
  })
  canvas.addEventListener('pointermove', (e) => {
    const current = point(e),
      prev = pointers.get(e.pointerId)
    if (!prev) {
      canvas.style.cursor = target(globe(current)) ? 'pointer' : 'grab'
      return
    }
    if (!moved && Math.hypot(current.x - start.x, current.y - start.y) < 4) return
    moved = true
    pointers.set(e.pointerId, current)
    if (pointers.size > 1) {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1]
      const dist = (p) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y))
      zoomBy(dist(current) / dist(prev))
      return
    }
    canvas.style.cursor = 'grabbing'
    const axis = new Vector3(current.y - prev.y, current.x - prev.x, 0)
    const length = axis.length()
    if (length > 0) {
      const q = new Quaternion().setFromAxisAngle(axis.normalize(), (length / view.radius) * 1.35)
      view.rotation.premultiply(q).normalize()
      invalidate()
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (pointers.has(e.pointerId) && !moved) select(target(globe(point(e))))
    pointers.delete(e.pointerId)
    canvas.style.cursor = 'grab'
  })
  canvas.addEventListener('lostpointercapture', (e) => pointers.delete(e.pointerId))
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomBy(Math.exp(-Math.min(100, Math.max(-100, e.deltaY)) * 0.003))
    },
    { passive: false },
  )
  canvas.addEventListener('dblclick', home)
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Home') home()
    else if (e.key === '+' || e.key === '=') zoomBy(1.2)
    else if (e.key === '-') zoomBy(1 / 1.2)
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(-1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(1)
    else return
    e.preventDefault()
  })
  new ResizeObserver(size).observe(canvas)
  window.addEventListener('resize', size)
  document.querySelector('#fit').onclick = home
  document.querySelector('#zoom-in').onclick = () => zoomBy(1.22)
  document.querySelector('#zoom-out').onclick = () => zoomBy(1 / 1.22)
  size()

  function reveal(p) {
    const pos = p.clone().applyQuaternion(view.rotation)
    if (
      pos.z < 0.1 ||
      Math.abs(pos.x) * view.radius > view.width / 2 - 20 ||
      Math.abs(pos.y) * view.radius > view.height / 2 - 45
    ) {
      view.rotation.premultiply(new Quaternion().setFromUnitVectors(pos, new Vector3(0, 0, 1))).normalize()
      invalidate()
    }
  }

  return { view, home, reveal }
}
