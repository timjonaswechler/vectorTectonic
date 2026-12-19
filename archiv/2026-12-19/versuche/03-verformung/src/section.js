import { adjacent } from './experiment.js'
import { fmt, tags } from './field.js'
import { THICKNESS, DEPTH } from './setup.js'

export function transect(run, probe) {
  return run.sides.map((s, k) =>
    Array.from({ length: s.body.nz }, (_, j) => {
      const { cell } = adjacent(s, probe.values[k].i, j, run.model.config.shape === 'right')
      return (cell.thickness - THICKNESS) * 1000
    }),
  )
}

export function section(plot, run, selected) {
  const w = plot.clientWidth,
    h = plot.clientHeight
  if (!w || !h) return
  const p = run.probes[selected],
    values = transect(run, p)
  const low = Math.min(-10, ...values.flat()),
    high = Math.max(100, ...values.flat())
  const step = Math.ceil((high - low) / 5 / 20) * 20
  const bottom = Math.floor(low / step) * step,
    top = Math.ceil(high / step) * step
  const y = (v) => h - 34 - ((v - bottom) / (top - bottom)) * (h - 70)
  const left = w < 450 ? 35 : 48,
    right = w - 12,
    middle = (left + right) / 2
  const span = (right - left) / 2 - 8
  const out = []
  const ink = '#a5b7ca'
  function text(x, y, label, color = ink, anchor = 'middle') {
    out.push(
      '<text x="' +
        x +
        '" y="' +
        y +
        '" text-anchor="' +
        anchor +
        '" fill="' +
        color +
        '">' +
        label +
        '</text>',
    )
  }
  function line(d, color, width = 1, opacity = 1) {
    out.push(
      '<path d="' +
        d +
        '" stroke="' +
        color +
        '" stroke-width="' +
        width +
        '" opacity="' +
        opacity +
        '" fill="none"/>',
    )
  }
  text(left - 7, 17, 'mm', ink, 'end')
  for (let v = bottom; v <= top; v += step) {
    text(left - 7, y(v) + 4, fmt(v, 0), ink, 'end')
    line('M' + left + ' ' + y(v) + 'H' + right, v === 0 ? '#889cb0' : '#25374b')
  }
  for (const [k, s] of run.sides.entries()) {
    const color = tags[k],
      n = s.body.nz,
      probe = p.values[k]
    const x = (t) => middle + s.body.side * (8 + (span * t) / n)
    text(x(n / 2), 17, (k ? 'B' : 'A') + ' · ' + fmt(values[k][probe.j], 1, true) + ' mm', color)
    const length = n / 6
    const a = Math.min(x(probe.j), x(probe.j + length))
    out.push(
      '<rect x="' +
        a +
        '" y="30" height="' +
        (h - 59) +
        '" width="' +
        span / 6 +
        '" fill="' +
        color +
        '" opacity=".12"/>',
    )
    const edge = 'M' + x(0) + ' ' + y(0) + values[k].map((v, j) => 'V' + y(v) + 'H' + x(j + 1)).join('')
    out.push('<path d="' + edge + 'V' + y(0) + 'Z" fill="' + color + '" opacity=".16"/>')
    line(edge, color, 2)
    const i = probe.j
    out.push(
      '<circle data-cell="' +
        k +
        '" cx="' +
        x(i + 0.5) +
        '" cy="' +
        y(values[k][i]) +
        '" r="4" fill="white" stroke="#142231"/>',
    )
    for (let d = 1; d <= DEPTH / 1000; d++) text(x((d * n) / (DEPTH / 1000)), h - 12, d === 3 ? '3 km' : d)
  }
  text(middle, h - 12, 'Rand')
  plot.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
  plot.setAttribute(
    'aria-label',
    'Änderung der Dicke in mm gegenüber ' + THICKNESS + ' m. Schnitt bei ' + p.label + '.',
  )
  plot.innerHTML = out.join('')
  const x =
    p.x === 0
      ? 'in der Mitte'
      : fmt(Math.abs(p.x) / 1000, 1) + ' km ' + (p.x < 0 ? 'links' : 'rechts') + ' der Mitte'
  document.getElementById('cross-caption').textContent =
    'Schnitt ' + x + ' · Ausgangsdicke ' + THICKNESS + ' m. Beide Profile beginnen am jeweiligen Rand.'
  document.getElementById('cross-note').textContent =
    'Das helle Band markiert die Messstrecke. Der weiße Punkt zeigt das erste Dreieck daran. Die Stufen entsprechen den Netzzellen. Die horizontale Achse zeigt den Abstand vom Rand im Ausgangsnetz.'
}
