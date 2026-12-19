import { id, number, years, text, show, tone } from './format.js'
import { minimumGap } from './geometry.js'

function chartLabel(x, y, label, color = '#a5b6c8', align = 'middle') {
  return `<text x="${x}" y="${y}" text-anchor="${align}" fill="${color}" font-size="10.5">${label}</text>`
}

const coord = (n) => n.toFixed(2)
const point = (x, y) => coord(x) + ',' + coord(y)
const path = (points) => 'M' + points.join('L')

// The dashed comparison extrapolates the input motion. It never advances
// the simulated state. Include the exact event, even between plot samples.
function sample(run) {
  const times = Array.from({ length: 161 }, (_, i) => (run.scene.duration * i) / 160)
  times.push(run.until)
  if (run.pass) times.push(run.pass.time)
  return [...new Set(times)]
    .sort((a, b) => a - b)
    .map((time) => {
      const d = minimumGap(run.scene, time)
      return { time, d: Math.abs(d) < 1e-8 ? 0 : d }
    })
}

export function createTimeline(seek) {
  const plot = id('plot')
  const control = id('seek')
  let run,
    values,
    time = 0,
    x,
    y,
    left,
    right

  function paint() {
    if (!run) return
    const { width: w, height: h } = plot.getBoundingClientRect()
    if (!w) return
    const small = w < 480
    const { scene, until, result } = run
    const { duration } = scene
    const top = 13,
      base = h - 24
    left = small ? 32 : 42
    right = w - (small ? 21 : 39)
    const high = Math.max(1, ...values.map((v) => v.d))
    const low = Math.min(0, ...values.map((v) => v.d))
    x = (t) => left + ((right - left) * t) / duration
    y = (d) => top + ((base - top) * (high - d)) / (high - low)
    const zero = y(0)
    const asPoint = (v) => point(x(v.time), y(v.d))
    const valid = values.filter((v) => v.time <= until).map(asPoint)
    const past = values.filter((v) => v.time >= until).map(asPoint)
    let html = `<defs>
      <linearGradient id="below" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#5ee8cf" stop-opacity=".20"/><stop offset="1" stop-color="#5ee8cf" stop-opacity=".02"/>
      </linearGradient>
      <pattern id="bands" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V7" stroke="#f88f78" stroke-width="2" opacity=".45"/>
      </pattern>
      <clipPath id="negative"><rect x="${left}" y="${zero}" width="${right - left}" height="${base - zero}"/></clipPath>
    </defs>`
    if (low < 0) {
      html += `<path d="${path(past)}L${point(right, zero)}Z" clip-path="url(#negative)" fill="url(#bands)"/>`
    }
    const levels = low < 0 ? [high, 0, low] : [high, high / 2, 0]
    for (const d of levels) {
      if (d !== 0 && Math.abs(y(d) - zero) < 13) continue
      html += `<path d="M${left} ${y(d)}H${right}" fill="none" stroke="${d === 0 ? '#687c91' : '#324357'}" stroke-dasharray="${d === 0 ? 'none' : '3 5'}"/>`
      const digits = Math.abs(Math.round(d) - d) > 0.0001 ? 1 : 0
      html += chartLabel(left - 9, y(d) + 3.6, number(d, digits), d < 0 ? '#ffab98' : '#a9bbcc', 'end')
    }
    const ticks = duration === 3 ? 3 : small ? 2 : 4
    for (let i = 0; i <= ticks; i++) {
      const t = (duration * i) / ticks,
        px = x(t)
      const title =
        t === duration ? number(duration, 0) + ' Mio. J.' : t >= 1 ? number(t, 0) + ' Mio.' : years(t)
      html += `<path d="M${px} ${top}V${base + 4}" stroke="#435367" stroke-opacity=".58" stroke-dasharray="2 4"/>`
      html += chartLabel(px, base + 18, title, '#a5b6c8', small && i === ticks ? 'end' : 'middle')
    }
    html += `<path d="${path(valid)}L${point(x(until), zero)}L${point(left, zero)}Z" fill="url(#below)"/>
      <path d="${path(valid)}" fill="none" stroke="${tone.left}" stroke-width="2.4" stroke-linecap="round"/>`
    if (result || run.pass) {
      const stamp = run.pass?.time ?? until
      const name = result ? 'Kontakt' : 'Engste Stelle'
      const px = x(stamp)
      const align = px > right - 160 ? 'end' : 'start'
      const dx = align === 'end' ? -8 : 8
      if (result)
        html += `<path d="${path(past)}" fill="none" stroke="#a8b7c8" stroke-dasharray="5 5" stroke-width="1.8"/>`
      html += `<path d="M${px} ${top - 4}V${base + 3}" stroke="${tone.contact}" stroke-width="1.25" stroke-dasharray="3 3"/>
        <circle cx="${px}" cy="${y(run.pass?.gap ?? 0)}" r="4.3" stroke="#0c1521" stroke-width="1.5" fill="${tone.contact}"/>`
      html += chartLabel(
        px + dx,
        top + 6,
        small ? name : name + ' · ' + years(stamp) + ' J.',
        tone.contact,
        align,
      )
    }
    html += `<g id="cursor"><line y1="${top - 4}" y2="${base + 3}" stroke="#f2faff" stroke-width="1.25"/><circle r="5" stroke="#122031" stroke-width="2" fill="white"/></g>`
    plot.innerHTML = html
    mark()
  }

  function mark() {
    if (!x || !id('cursor')) return
    const cursor = id('cursor')
    cursor.setAttribute('transform', 'translate(' + x(time) + ' 0)')
    const dot = cursor.querySelector('circle')
    dot.setAttribute('cy', y(minimumGap(run.scene, time)))
    dot.setAttribute('fill', run.result && time === run.until ? tone.contact : 'white')
  }
  function drag(e) {
    if (!run || !x) return
    const f = (e.clientX - plot.getBoundingClientRect().left - left) / (right - left)
    seek(f * run.scene.duration)
  }
  plot.onpointerdown = (e) => {
    if (e.button !== 0) return
    // Keep keyboard focus on the slider after a click on the SVG graph.
    e.preventDefault()
    plot.setPointerCapture(e.pointerId)
    drag(e)
    control.focus({ preventScroll: true })
  }
  plot.onpointermove = (e) => {
    if (plot.hasPointerCapture(e.pointerId)) drag(e)
  }
  control.oninput = () => seek(Number(control.value))
  new ResizeObserver(paint).observe(plot)
  return {
    load(next) {
      run = next
      time = 0
      control.max = run.until
      values = sample(run)
      text('gap-label', (run.scene.bodies.length === 3 ? 'Kleinster Abstand' : 'Randabstand') + ' in km')
      show('extrapolation', Boolean(run.result && run.until < run.scene.duration - 1e-9))
      show(
        'overlap',
        values.some((v) => v.d < 0),
      )
      id('jump').querySelector('span').textContent = run.result
        ? 'Zum Kontakt'
        : run.pass
          ? 'Engste Stelle'
          : 'Zum Ende'
      paint()
    },
    show(t) {
      time = t
      text('now', years(time) + (years(time) === '1' ? ' Jahr' : ' Jahre'))
      control.value = time
      control.setAttribute('aria-valuetext', id('now').textContent)
      mark()
    },
  }
}
