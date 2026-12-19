import { tags } from './field.js'

const point = ([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)
const line = (points) => 'M' + points.map(point).join('L')
const path = (d, stroke, width = 1, opacity = 1) =>
  '<path d="' +
  d +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  width +
  '" fill="none" stroke-opacity="' +
  opacity +
  '" stroke-linecap="round" stroke-linejoin="round"/>'
const circle = (p, r, fill, stroke, width = 1) =>
  '<circle cx="' +
  p[0] +
  '" cy="' +
  p[1] +
  '" r="' +
  r +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  width +
  '"/>'
const between = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
const offset = (a, d, x = 0) => [a[0] + x, a[1] + d]
const label = ([x, y], text, fill, size = 12) =>
  '<text x="' +
  x +
  '" y="' +
  (y + size * 0.35) +
  '" fill="' +
  fill +
  '" style="font-size:' +
  size +
  'px;font-weight:680" text-anchor="middle">' +
  text +
  '</text>'

function shadeSvg(p) {
  const paths = []
  for (const [k, t] of p.body.triangles.entries()) {
    const [i, j, l] = t.ids
    const paint = p.shaded
      ? p.color[i]
          .clone()
          .add(p.color[j])
          .add(p.color[l])
          .multiplyScalar(1 / 3)
      : p.color[k]
    const hex = '#' + paint.getHexString()
    paths.push(
      '<path d="' +
        line([p.xy[i], p.xy[j], p.xy[l]]) +
        'Z" fill="' +
        hex +
        '" stroke="' +
        hex +
        '" stroke-width=".65"/>',
    )
  }
  return paths.join('')
}

// Linear interpolation on the same triangles that supply the display field.
function contours(p) {
  let d = ''
  for (const { ids } of p.body.triangles) {
    const [a, b, c] = ids
    const low = Math.min(p.values[a], p.values[b], p.values[c])
    const high = Math.max(p.values[a], p.values[b], p.values[c])
    if (high - low < 1e-6) continue
    for (const level of p.levels) {
      if (level <= low || level > high) continue
      const points = []
      for (let j = 0; j < 3; j++) {
        const i = ids[j],
          k = ids[(j + 1) % 3]
        const u = p.values[i],
          v = p.values[k]
        if (u < level !== v < level) points.push(between(p.xy[i], p.xy[k], (level - u) / (v - u)))
      }
      if (points.length === 2) d += line(points)
    }
  }
  return d ? path(d, '#d4f5ff', 0.85, 0.29) : ''
}

function outline(p, k, mesh) {
  let result = ''
  if (mesh) {
    const d = p.body.triangles.map((t) => line(t.ids.map((v) => p.xy[v])) + 'Z').join('')
    result += path(d, '#061725', 0.64, 0.52)
  } else result += contours(p)
  result += path(line(p.edge.map((i) => p.xy[i])) + 'Z', tags[k], 1.45, 0.95)
  return result
}

function ruler(p, value, selected, k, small) {
  const a = p.xy[value.first],
    b = p.xy[value.second],
    color = tags[k]
  const points = value.triangle.ids.map((i) => p.xy[i])
  let shape = ''
  if (selected) shape += '<path d="' + line(points) + 'Z" stroke="#fff" stroke-width="1" fill="#ffffff70"/>'
  shape += path(line([a, b]), '#061321', selected ? 5 : 3, 0.9)
  shape += path(line([a, b]), selected ? 'white' : color, selected ? 2.3 : 1.55)
  for (const node of [a, b]) {
    shape += circle(node, selected ? (small ? 3.4 : 4.5) : 2.5, selected ? 'white' : color, '#0c1826', 1.45)
  }
  return shape
}

function marker(p, selected, i, small) {
  const r = small ? 8.6 : 10.4
  return (
    circle(p, r + 4, 'transparent', 'none') +
    circle(p, r, selected ? 'white' : '#112437', selected ? '#172434' : '#cadde7', 1.15) +
    label(p, i + 1, selected ? '#122435' : 'white', small ? 10 : 12)
  )
}

function contact(patches, run) {
  const hits = [...run.hits].sort((a, b) => a.x - b.x)
  const knots = hits.map((hit) => patches[hit.side].xy[patches[hit.side].body.index(hit.i, 0)])
  let mark = ''
  for (let i = 0; i < hits.length; i++) {
    // Mark discrete sites. Never draw across an unloaded part of the rim.
    if (i > 0 && hits[i].x - hits[i - 1].x < 1.01 * (run.model.geometry.xs[1] - run.model.geometry.xs[0])) {
      const d = line([knots[i - 1], knots[i]])
      mark += path(d, '#061321', 6, 0.85) + path(d, 'white', 3)
    }
    mark += circle(knots[i], 2.7, 'white', '#ffffff')
  }
  return mark
}

function sideLabels(p, k, w, h, oblique) {
  const { nx, nz, index } = p.body
  const side = tags[k]
  const small = w < 470 || h < 300
  const x = small ? 8 : 11
  const left = p.xy[index(0, nz / 2)],
    right = p.xy[index(nx, nz / 2)]
  const size = Math.hypot(left[0] - right[0], left[1] - right[1])
  const xy = between(left, right, oblique ? 0.065 : -(small ? 13 : 24) / size)
  const name = k ? 'B' : 'A'
  const mark = circle(xy, x + 2, '#0e1a29', side, 1.3) + label(xy, name, side, small ? 11 : 13)
  return mark
}

function arrows(p, k, mode) {
  const { nx, nz, index } = p.body
  const color = tags[k]
  const state = mode === 'release' || mode === 'pull' ? -1 : 1
  let d = ''
  for (const i of [nx / 4, nx / 2, (3 * nx) / 4]) {
    const a = p.xy[index(i, nz)],
      b = p.xy[index(i, 0)]
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0])
    const x = Math.cos(ang),
      y = Math.sin(ang)
    const from = (t, n = 0) => [a[0] + x * t - y * n, a[1] + y * t + x * n]
    d += line([from(-13), from(12)]) + line([from(6 * state, -5), from(12 * state), from(6 * state, 5)])
  }
  return path(d, '#061325', 4.4) + path(d, color, 2)
}

export function drawOverlay(map, w, h, patches, run, options, scale, fallback, oblique) {
  const { selected, mesh, drive } = options
  const small = w < 470 || h < 300
  const layers = []
  if (fallback) for (const p of patches) layers.push(shadeSvg(p))
  for (const [k, p] of patches.entries()) {
    layers.push(outline(p, k, mesh), sideLabels(p, k, w, h, oblique))
    if (p.reference) {
      const d = line(p.reference) + 'Z'
      layers.push(
        '<g stroke-dasharray="5 5">' + path(d, '#101824', 3, 0.8) + path(d, 'white', 1.25, 0.95) + '</g>',
      )
    }
    if (run.travel > 0 || drive) layers.push(arrows(p, k, drive))
  }
  layers.push(contact(patches, run))
  for (const [i, probe] of run.probes.entries()) {
    const active = selected === i
    const a = probe.values[0]
    const points = patches[0].xy
    const end = points[a.second],
      start = points[a.first]
    const length = Math.hypot(end[0] - start[0], end[1] - start[1])
    const pos = between(start, end, 1 + (small ? 13 : 16) / length)
    const content = patches.map((p, k) => ruler(p, probe.values[k], active, k, small)).join('')
    layers.push(
      '<g data-probe="' +
        i +
        '"><title>' +
        (i + 1) +
        ' · ' +
        probe.label +
        '</title>' +
        content +
        marker(pos, active, i, small) +
        '</g>',
    )
  }
  if (!oblique && !small) {
    const length = 1000 * scale
    const a = [20, h - 11],
      b = offset(a, 0, length)
    layers.push(
      path(line([offset(a, -4), a, b, offset(b, -4)]), '#8fa5bc', 1.3),
      label(offset(a, -15, 14), '1 km', '#a2b7c8', 10),
    )
  }
  if (oblique && w > 440) layers.push(label([w / 2, h - 8], 'Ziehen zum Drehen', '#adc3d6', 11))
  map.innerHTML = layers.join('')
  map.setAttribute(
    'aria-label',
    'A in Türkis, B in Orange. Weiße Linie am Druckkontakt. Gewählt ist ' + run.probes[selected].label + '.',
  )
}
