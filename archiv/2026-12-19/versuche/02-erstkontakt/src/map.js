import { Matrix4, Quaternion, Vector3 } from 'three'
import { RADIUS, advect } from '../../gemeinsam/sphere.mjs'
import { local, minimumGap, rimPoint } from './geometry.js'
import { createSurface } from './surface.js'
import { id, text, press, number, length, tone } from './format.js'

const TAU = Math.PI * 2
const fmt = (n) => n.toFixed(2)
const xy = (p) => fmt(p.x) + ',' + fmt(p.y)
const svgLine = (a, b, color, width = 1, extra = '') =>
  `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${color}" stroke-width="${width}" ${extra}/>`
const dot = (p, r, fill, outline = '', stroke = 1) =>
  `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}" stroke="${outline || 'none'}" stroke-width="${stroke}"/>`
const label = (x, y, s, size = 12, color = tone.white, weight = 550, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-weight="${weight}" font-size="${size}" fill="${color}">${s}</text>`

function tag(x, y, value, color, small = false) {
  const w = value.length * (small ? 6.2 : 7.4) + 22
  return (
    `<rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="28" rx="7" stroke="${color}" stroke-opacity=".34" fill="#0b1725" fill-opacity=".98"/>` +
    label(x, y + 4, value, small ? 11 : 12.5, color, 600)
  )
}

function arrow(cx, cy, speed, color, r) {
  const sign = Math.sign(speed)
  const span = (Math.min(1.24 * r, 136) * Math.abs(speed)) / 40
  if (span < 1) return ''
  const head = Math.min(6, span * 0.22)
  return `<g transform="translate(${cx} ${cy}) scale(${sign} 1)" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M${-span / 2} 0H${span / 2}m${-head} -${head}l${head} ${head}l${-head} ${head}"/></g>`
}

function limits(run) {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity
  for (const body of run.scene.bodies) {
    for (const t of [0, run.until]) {
      const { x, y } = local(run.scene.frame, advect(body.center, body.omega, t))
      minX = Math.min(minX, x - body.radius)
      maxX = Math.max(maxX, x + body.radius)
      minY = Math.min(minY, y - body.radius)
      maxY = Math.max(maxY, y + body.radius)
    }
  }
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, width: maxX - minX, height: maxY - minY }
}

function prepare(scene) {
  return scene.bodies.map((body, i) => {
    const ring = body.vertices ?? Array.from({ length: 192 }, (_, k) => rimPoint(body, (k * TAU) / 192))
    const color = i === 0 ? tone.left : i === scene.bodies.length - 1 ? tone.right : tone.middle
    return { body, ring, color, spin: new Quaternion() }
  })
}

export function createMap() {
  const map = id('map')
  const surface = createSurface(id('surface'))
  const view = { w: 1, h: 1, scale: 1, cx: 0, cy: 0, step: 5, rotation: new Quaternion(), wide: false }
  let run,
    pieces,
    bounds,
    time = 0,
    zoom = 1,
    panX = 0,
    panY = 0,
    pending = false
  const fingers = new Map()
  function project(p, spin) {
    const q = p.clone()
    if (spin) q.applyQuaternion(spin)
    q.applyQuaternion(view.rotation)
    return { x: view.cx + view.scale * q.x, y: view.cy - view.scale * q.y, z: q.z }
  }
  function fit() {
    if (!run) return
    const f = run.scene.frame
    view.rotation.setFromRotationMatrix(new Matrix4().makeBasis(f.east, f.pole, f.origin)).invert()
    if (view.wide) view.rotation.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -0.35))
    panX = panY = 0
    zoom = 1
    request()
  }
  function size() {
    const { width: w, height: h } = map.getBoundingClientRect()
    if (!w || !h) return
    view.w = w
    view.h = h
    map.setAttribute('viewBox', `0 0 ${w} ${h}`)
    surface?.resize(w, h)
    request()
  }
  function updateProjection() {
    const { w, h, wide } = view
    const px = Math.min((w - 32) / (bounds.width * 1.12), (h - 142) / (bounds.height * 1.11)) * zoom
    view.scale = wide ? Math.min(w - 72, h - 86) * 0.5 * zoom : px * RADIUS
    view.cx = w / 2 + (wide ? 0 : panX - px * bounds.x)
    view.cy = h / 2 + (wide ? 0 : panY + px * bounds.y)
    view.step = run.scene.bodies[0].radius
  }
  function pieceSVG(piece) {
    const { color, body, spin, ring } = piece
    const p = project(body.center, spin)
    const r = (body.radius * view.scale) / RADIUS
    const points = ring.map((q) => project(q, spin))
    const path = 'M' + points.map(xy).join('L') + 'Z'
    const fill = surface ? 'none' : color
    let html = `<path data-piece="${body.id}" d="${path}" fill="${fill}" fill-opacity=".35" stroke="${color}" stroke-linejoin="round" stroke-width="${r > 80 ? 2 : 1.55}"/>`
    if (body.vertices && points.length <= 96) {
      for (const pt of points) html += dot(pt, points.length <= 48 ? 2.45 : 1.6, color, '#142839', 0.65)
    }
    const size = Math.min(28, Math.max(13, 0.32 * r))
    if (r < 19) return html + label(p.x, p.y + 4, body.id, 11, tone.white)
    const dy = body.speed ? Math.min(Math.max(9, r * 0.2), 16) : 0
    html += label(p.x, p.y + size * 0.35 - dy, body.id, size, tone.white, 640)
    if (body.speed) html += arrow(p.x, p.y + dy * 0.75, body.speed, tone.white, r)
    if (r > 72)
      html += label(
        p.x,
        p.y + 37,
        body.speed ? number(Math.abs(body.speed), 1).replace(',0', '') + ' mm/Jahr' : 'ruht',
        12,
        tone.white,
        500,
      )
    return html
  }
  // Between two passing disks, show the current shortest separation along
  // the great circle through the two centres, with a tick at either rim.
  function separation() {
    const [a, b] = pieces
    const p = a.body.center.clone().applyQuaternion(a.spin)
    const q = b.body.center.clone().applyQuaternion(b.spin)
    const axis = p.clone().cross(q).normalize()
    const start = project(p.applyAxisAngle(axis, a.body.radius / RADIUS))
    const end = project(q.applyAxisAngle(axis, -b.body.radius / RADIUS))
    const angle = Math.atan2(end.y - start.y, end.x - start.x)
    const dx = 4 * Math.sin(angle),
      dy = 4 * Math.cos(angle)
    const tick = (pt) =>
      svgLine({ x: pt.x - dx, y: pt.y + dy }, { x: pt.x + dx, y: pt.y - dy }, tone.white, 1.6)
    return svgLine(start, end, '#ceddec', 1.25) + tick(start) + tick(end)
  }
  function marks() {
    const { result } = run
    if (run.pass) return separation()
    if (!result) return ''
    let html = ''
    for (const hit of result.contacts) {
      const target = project(hit.point)
      const reached = time >= run.until - 1e-10
      for (const m of hit.material) {
        const { body, color } = pieces.find((q) => q.body.id === m.id)
        const start = project(m.start)
        const now = project(advect(m.start, body.omega, time))
        if (time > 0 && Math.hypot(now.x - start.x, now.y - start.y) > 6) {
          html += svgLine(start, now, color, 1.65, 'opacity=".72"')
          html += dot(start, 2.1, color)
        }
        if (!reached) {
          html += svgLine(now, target, '#f3fcffac', 1.45, 'stroke-dasharray="4 5"')
          html += dot(now, 4.6, '#0e1e2d', color, 2.3)
        }
      }
      if (reached) {
        const radius = Math.min(14, Math.max(7, ((view.step * view.scale) / RADIUS) * 0.35))
        html += dot(target, radius, '#fff2a326', tone.contact, 1.6)
        html += dot(target, Math.min(5, radius * 0.42), tone.contact, '#19202a', 1.5)
      } else {
        html += dot(target, 3.8, '#0c1826', tone.contact, 1.6)
      }
    }
    return html
  }
  function detail() {
    const { w, h, scale } = view
    const { scene, result, until } = run
    const gap = minimumGap(scene, time)
    const atContact = result && time >= until - 1e-10
    const tight = w < 520
    let html = pieces.map(pieceSVG).join('') + marks()
    const caption = atContact
      ? result.contacts.length > 1
        ? 'Zwei Kontakte'
        : result.contacts[0].kind === 'graze'
          ? 'Streifkontakt'
          : 'Kontakt'
      : (scene.bodies.length > 2 ? 'Kleinste Lücke ' : 'Lücke ') + length(Math.max(0, gap))
    const top = view.cy - ((bounds.y + bounds.height / 2) * scale) / RADIUS
    const y = Math.max(65, Math.min(top - 23, h / 2 - 55))
    map.setAttribute(
      'aria-label',
      'Krustenstücke in der Nahansicht. ' + caption + '. Ziehen zum Verschieben, Mausrad zum Zoomen.',
    )
    html += tag(w / 2, y, caption, atContact ? tone.contact : tone.white, tight)
    const bar =
      [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]
        .filter((d) => (d * scale) / RADIUS < (tight ? 65 : 100))
        .at(-1) ?? 0.1
    const pixels = (bar * scale) / RADIUS
    const x = w - (tight ? 14 : 22) - pixels,
      base = h - 66
    html += `<path d="M${x} ${base - 4}v4h${pixels}v-4" stroke="#b6cee0" stroke-width="1.5" fill="none"/>`
    html += label(x + pixels / 2, base - 9, number(bar, bar < 1 ? 1 : 0) + ' km', 10.5, '#c6daea')
    const hint = result
      ? tight
        ? 'Ringe zeigen Materialpunkte'
        : 'Ringe zeigen Materialpunkte · gestrichelt bis zum Kontakt'
      : run.pass
        ? 'Die helle Linie misst die Lücke'
        : 'Ziehen verschiebt den Ausschnitt'
    text('map-hint', atContact ? 'Erste Berührung erreicht' : hint)
    return html
  }

  function globe() {
    const { w, h, cx, cy, scale } = view
    const target = project(run.scene.frame.origin)
    map.setAttribute(
      'aria-label',
      'Lage des Ausschnitts auf der Kugel. Ziehen zum Drehen, Mausrad zum Zoomen.',
    )
    let html = dot({ x: cx, y: cy }, scale, surface ? 'none' : '#18394e', '#5b829f', 1)
    if (target.z >= 0) {
      const left = target.x > w * 0.55
      const dir = left ? -1 : 1
      const end = { x: target.x + dir * (w < 480 ? 38 : 64), y: target.y - 42 }
      html += dot(target, 9, '#5ee8cf27', tone.left, 1.5) + dot(target, 3.3, tone.white)
      html += svgLine(target, end, tone.white, 1)
      const { origin } = run.scene.frame
      const site = origin.y > 0.99 ? 'Nordpol' : origin.z < 0 ? '180° Länge' : 'Äquator · 0°'
      html += tag(end.x + dir * 27, end.y - 6, site, tone.white, true)
    }
    text(
      'map-hint',
      target.z < 0 ? 'Ausschnitt auf der Rückseite' : 'Kugel drehen · Doppelklick zum Zentrieren',
    )
    return html
  }
  function draw() {
    pending = false
    if (!run || view.w < 2) return
    updateProjection()
    for (const { body, spin } of pieces)
      spin.setFromAxisAngle(run.scene.frame.pole, (body.speed * time) / RADIUS)
    surface?.draw(view, pieces)
    map.innerHTML = view.wide ? globe() : detail()
  }
  function request() {
    if (!pending) {
      pending = true
      requestAnimationFrame(draw)
    }
  }
  function mode(wide) {
    view.wide = wide
    press('overview', wide)
    press('detail', !wide)
    fit()
  }
  function zoomBy(factor) {
    const next = Math.max(0.65, Math.min(4, zoom * factor))
    panX *= next / zoom
    panY *= next / zoom
    zoom = next
    request()
  }
  function move(dx, dy) {
    if (view.wide) {
      const axis = new Vector3(dy, dx, 0)
      const angle = axis.length() / view.scale
      if (angle)
        view.rotation.premultiply(new Quaternion().setFromAxisAngle(axis.normalize(), angle)).normalize()
    } else {
      panX += dx
      panY += dy
    }
    request()
  }
  map.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    map.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
  })
  map.addEventListener('pointermove', (e) => {
    const last = fingers.get(e.pointerId)
    if (!last) return
    fingers.set(e.pointerId, e)
    if (fingers.size > 1) {
      const other = [...fingers.values()].find((p) => p.pointerId !== e.pointerId)
      const d = (p) => Math.max(1, Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY))
      zoomBy(d(e) / d(last))
    } else move(e.clientX - last.clientX, e.clientY - last.clientY)
  })
  map.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId))
  map.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoomBy(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.003))
    },
    { passive: false },
  )
  map.addEventListener('keydown', (e) => {
    if (e.key === 'Home') fit()
    else if (e.key === '+' || e.key === '=') zoomBy(1.2)
    else if (e.key === '-') zoomBy(1 / 1.2)
    else if (e.key === 'ArrowRight') move(25, 0)
    else if (e.key === 'ArrowLeft') move(-25, 0)
    else if (e.key === 'ArrowUp') move(0, -25)
    else if (e.key === 'ArrowDown') move(0, 25)
    else return
    e.preventDefault()
  })
  id('detail').onclick = () => mode(false)
  id('overview').onclick = () => mode(true)
  if (!surface) {
    id('overview').disabled = true
    id('overview').title = 'Die 3D-Ansicht erfordert WebGL 2. Die Nahansicht funktioniert auch ohne WebGL.'
  }
  id('plus').onclick = () => zoomBy(1.25)
  id('minus').onclick = () => zoomBy(0.8)
  id('fit').onclick = map.ondblclick = fit
  new ResizeObserver(size).observe(map)
  size()

  return {
    load(next) {
      run = next
      pieces = prepare(next.scene)
      surface?.load(pieces)
      bounds = limits(run)
      fit()
    },
    show(t) {
      time = t
      request()
    },
    detail() {
      if (view.wide) mode(false)
    },
  }
}
