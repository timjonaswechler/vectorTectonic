import {
  DEG,
  EPS,
  CAP,
  angleAt,
  circlePoint,
  measure,
  coverage,
  advect,
  margin,
  coastline,
  marker,
} from './motion.js'
import { createSurface } from './surface.js'
import { colors, sense, occupancy, siteName } from './format.js'
import { navigation } from './navigation.js'

const TAU = 2 * Math.PI
const cardinal = [0, 90, 180, 270].map((x) => x * DEG)
const id = (name) => document.getElementById(name)
const same = (a, b) => Math.cos(a - b) > 1 - 1e-8

export function createGlobe(state, select, step) {
  const globe = createSurface(id('surface'))
  if (!globe) id('problem').hidden = false
  const canvas = id('map')
  const ctx = canvas.getContext('2d')
  const labels = new Map()
  let queued = false

  function invalidate() {
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      paint()
    })
  }
  function resize(w, h, dpr) {
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    globe?.resize(w, h, dpr)
  }

  function target(p) {
    if (!p || state.counter) return null
    const theta = angleAt(state.frame, p)
    const radius = p.angleTo(state.frame.center)
    if (radius < margin(theta) + 0.022) return { interior: true }
    if (Math.abs(radius - CAP) > Math.max(0.15, 26 / view.radius)) return null
    const snap = Math.round(theta / (DEG * 45)) * DEG * 45
    return { angle: Math.abs(theta - snap) < 0.04 ? snap : theta }
  }
  const { view, home, reveal } = navigation(canvas, resize, invalidate, select, target, step)

  function project(p) {
    const v = p.clone().applyQuaternion(view.rotation)
    return { x: view.width / 2 + view.radius * v.x, y: view.height / 2 - view.radius * v.y, z: v.z }
  }
  function line(a, b, color, width = 1) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  function dot(p, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(p.x, p.y, r, 0, TAU)
    ctx.fill()
  }

  function label(key, position, kind, title, color, action, small = '') {
    if (position.z < 0) return
    let node = labels.get(key)
    if (!node) {
      node = document.createElement(action ? 'button' : 'span')
      if (action) node.addEventListener('click', action)
      labels.set(key, node)
      id('labels').append(node)
    }
    node.hidden = false
    node.className = 'tag ' + kind
    if (action) node.disabled = state.counter
    node.style.color = color
    const text = small ? '<b>' + small + '</b>' + title : title
    if (node.innerHTML !== text) node.innerHTML = text
    node.style.left = position.x + 'px'
    node.style.top = position.y + 'px'
  }

  function outline(sample, color, lineWidth, dash = []) {
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.setLineDash(dash)
    ctx.beginPath()
    let last = false
    for (let i = 0; i <= 384; i++) {
      const p = project(sample((TAU * i) / 384))
      if (p.z >= 0) {
        if (last) ctx.lineTo(p.x, p.y)
        else ctx.moveTo(p.x, p.y)
      }
      last = p.z >= 0
    }
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Draw the projected tangent, not a velocity in screen coordinates. The
  // arrow is a glyph, not a finite step of the plate motion.
  function arrow(m, selected) {
    if (m.relative.length() < EPS) return
    const from = project(m.point)
    if (from.z < 0.1) return
    const pixelsPerUnit = Math.min(view.radius * (state.central ? 0.005 : 0.0075), 3.6)
    const v = m.relative.clone().applyQuaternion(view.rotation)
    const norm = Math.hypot(v.x, v.y)
    if (norm < 0.05) return
    const dx = v.x / norm,
      dy = -v.y / norm
    const length = Math.max(7, norm * pixelsPerUnit)
    const tip = { x: from.x + dx * length, y: from.y + dy * length }
    const head = Math.min(length * 0.46, selected ? 9 : 6)
    const wide = head * 0.69
    const tailOffset = selected ? Math.min(5, length / 3) : 1
    ctx.beginPath()
    ctx.moveTo(from.x + dx * tailOffset, from.y + dy * tailOffset)
    ctx.lineTo(tip.x, tip.y)
    ctx.moveTo(tip.x - head * dx + wide * dy, tip.y - head * dy - wide * dx)
    ctx.lineTo(tip.x, tip.y)
    ctx.lineTo(tip.x - head * dx - wide * dy, tip.y - head * dy + wide * dx)
    ctx.strokeStyle = '#0a1a28cc'
    ctx.lineWidth = selected ? 5.8 : 4
    ctx.stroke()
    ctx.strokeStyle = selected ? 'white' : '#ecf8ffe3'
    ctx.lineWidth = selected ? 2.8 : 1.75
    ctx.stroke()
  }

  function border() {
    const frame = state.frame
    const thick = view.radius < 215 ? 3.5 : 5
    outline((t) => circlePoint(frame, t), '#06172799', thick + 3)
    let prev = project(circlePoint(frame, 0))
    for (let i = 1; i <= 360; i++) {
      const m = measure(frame, i * DEG)
      const end = project(m.point)
      if (end.z >= 0 && prev.z >= 0) {
        const { across, along } = m
        const base = across > 0 ? colors.open : colors.close
        const w = (Math.atan2(Math.abs(along), Math.abs(across)) * 2) / Math.PI
        line(prev, end, state.speed === 0 ? colors.still : mix(base, colors.slide, w), thick)
      }
      prev = end
    }
    for (let i = 0; i < 24; i++) {
      const angle = (i * TAU) / 24
      if (!state.interior && Math.cos(angle - state.angle) > 0.983) continue
      arrow(measure(frame, angle), false)
    }
    if (!state.interior) {
      const m = measure(frame, state.angle)
      const pos = project(m.point)
      if (pos.z >= 0) {
        arrow(m, true)
        dot(pos, 13, '#fff3')
        dot(pos, 8, '#0a1a28')
        dot(pos, 6.5, 'white')
        dot(pos, 3.8, sense(m).color)
      }
    }
  }

  function poleLabels(actual, display) {
    for (const angle of cardinal) {
      const horizontal = angle === 0 || angle === Math.PI
      if (state.counter && !horizontal) continue
      const m = measure(state.frame, angle)
      const info = state.counter ? occupancy(angle === 0 ? actual.east : actual.west) : sense(m)
      const original = state.counter ? (angle === 0 ? display.east : display.west).midpoint : m.point
      const p = project(original)
      if (p.z < 0.1) continue
      // At the home view, labels sit just outside the globe. When rotated
      // away, omit them rather than label the wrong side of the planet.
      const ax = (p.x - view.width / 2) / view.radius,
        ay = (p.y - view.height / 2) / view.radius
      const rho = Math.hypot(ax, ay)
      if (rho < 0.64) continue
      const dx = ax / rho,
        dy = ay / rho
      const mobile = view.width < 540
      const extension = horizontal ? (mobile ? 37 : 61) : mobile ? 17 : 29
      const side = mobile ? 42 : 66
      const x = Math.min(view.width - side, Math.max(side, view.width / 2 + dx * (view.radius + extension)))
      const y = Math.min(view.height - 28, Math.max(28, view.height / 2 + dy * (view.radius + extension)))
      const nearTop = mobile ? y < 57 : y < 62 && x < 329
      const nearBottom = mobile
        ? y > view.height - 49
        : y > view.height - 54 && (x > view.width - 145 || x < 285)
      if (nearTop || nearBottom) continue
      if (Math.hypot(x - p.x, y - p.y) > 130) continue
      if (Math.hypot(x - p.x, y - p.y) > 38) {
        const offset = horizontal ? (info.label.length > 8 ? 49 : 34) : 21
        line(
          { x: p.x + dx * 10, y: p.y + dy * 10 },
          { x: x - dx * offset, y: y - dy * offset },
          info.color + '85',
        )
      }
      const chosen = !state.counter && !state.interior && same(state.angle, angle)
      const pole = horizontal ? 'pole' : angle === 90 * DEG ? 'pole upper' : 'pole lower'
      label(
        angle,
        { x, y },
        pole + (chosen ? ' selected' : ''),
        info.label,
        info.color,
        () => select({ angle }),
        siteName(angle),
      )
    }
  }

  function drawMarker(frame, displayTime) {
    const mark = marker(frame, displayTime)
    const origin = project(mark.start)
    if (mark.path > 0) {
      if (origin.z > 0) dot(origin, 3, '#ecf6ffab')
      let prev = origin
      for (let i = 1; i <= 20; i++) {
        const to = project(advect(mark.start, frame.b, (displayTime * i) / 20))
        if (prev.z > 0 && to.z > 0) line(prev, to, '#fff', 1.8)
        prev = to
      }
    }
    const vertices = mark.vertices.map(project)
    if (vertices.every((p) => p.z > 0)) {
      ctx.beginPath()
      vertices.forEach((p) => ctx.lineTo(p.x, p.y))
      ctx.closePath()
      ctx.fillStyle = '#cee7ff50'
      ctx.strokeStyle = '#e3f2ff'
      ctx.lineWidth = 1.2
      ctx.fill()
      ctx.stroke()
    }
    const b = project(mark.point)
    if (b.z <= 0.07) return
    dot(b, 2.1, '#fff')
    const small = view.width < 540
    const end = { x: b.x - (small ? 22 : 47), y: b.y + (small ? 17 : 31) }
    if (end.y < view.height - 51 && end.x > 66) {
      line(b, end, '#bcd6ed9c')
      label('b', { x: end.x - (small ? 22 : 32), y: end.y + 6 }, 'plate', 'Platte B', '')
    }
  }

  function paint() {
    const { frame, counter, time, magnify } = state
    const displayTime = counter ? time * (magnify ? 60 : 1) : 0
    const actual = coverage(frame, time)
    const display = coverage(frame, displayTime)
    globe?.paint(view, state, display.b)
    ctx.clearRect(0, 0, view.width, view.height)
    ctx.lineCap = ctx.lineJoin = 'round'
    labels.forEach((tag) => (tag.hidden = true))
    const interior = state.interior && !counter
    outline(
      (t) => circlePoint(frame, t, margin(t)),
      interior ? '#fff' : '#c3edeabe',
      interior ? 2.3 : 1.25,
      [5, 4],
    )
    outline((t) => circlePoint(frame, t, coastline(t, state.high)), '#fff0bb', interior ? 2 : 1.1)

    if (!counter) border()
    else {
      outline((t) => circlePoint(frame, t), '#fff', 1.8)
      outline((t) => advect(circlePoint(frame, t), frame.b, displayTime), '#bcd6ed', 1.6, [5, 4])
    }
    const mid = project(frame.center)
    if (mid.z > 0.64) label('continent', mid, 'inland', 'Kontinent', '', () => select({ interior: true }))
    const a = project(circlePoint(frame, -Math.PI / 2, 40 * DEG))
    if (a.z > 0.35) label('a', a, 'plate', 'Platte A', '')
    drawMarker(frame, displayTime)
    poleLabels(actual, display)
  }

  function showPoint() {
    reveal(state.interior ? state.frame.center : circlePoint(state.frame, state.angle))
    invalidate()
  }
  return { invalidate, home, showPoint }
}

function mix(a, b, t) {
  const channel = (i) =>
    Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
  return 'rgb(' + [channel(1), channel(3), channel(5)].join(',') + ')'
}
