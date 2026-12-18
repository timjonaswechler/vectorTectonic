import { DEG, EPS, GLOBE_AREA, setup, measure, coverage, latLon, passiveMotion, marker } from './motion.js'
import { checkSetup } from './checks.js'
import { createGlobe } from './globe.js'
import { vectorDiagram, transect, report } from './diagrams.js'
import { colors, sense, number, bearing, siteName } from './format.js'

const id = (name) => document.getElementById(name)
const show = (name, on) => {
  id(name).hidden = !on
}
const text = (name, value) => {
  id(name).textContent = value
}
const press = (name, value) => id(name).setAttribute('aria-pressed', String(value))
const initial = {
  speed: 20,
  central: false,
  angle: 45 * DEG,
  counter: false,
  interior: false,
  high: false,
  time: 1,
  magnify: true,
}
const state = { ...initial, frame: setup() }
const globe = createGlobe(state, choose, step)
let animation = 0

function range(name, value) {
  const el = id(name)
  el.value = value
  const p = (val) => (100 * (val - Number(el.min))) / (el.max - el.min) + '%'
  el.style.setProperty('--lo', p(Math.min(value, 0)))
  el.style.setProperty('--hi', p(Math.max(value, 0)))
}

function choose(item) {
  if (!item) return
  stop()
  state.interior = Boolean(item.interior)
  if (item.angle != null) state.angle = item.angle
  state.counter = false
  globe.showPoint()
  update()
}

function step(sign) {
  if (state.counter) return
  choose({ angle: state.angle + sign * DEG })
}

function nextSite(sign) {
  const pos = bearing(state.angle) / 45
  const n = sign > 0 ? Math.floor(pos + 1e-8) + 1 : Math.ceil(pos - 1e-8) - 1
  choose({ angle: n * 45 * DEG })
}

function measurePoint() {
  const { angle, frame, interior, high } = state
  show('local', !interior)
  show('interior', interior)
  press('low', !high)
  press('high', high)
  if (interior) {
    text('site', 'Kontinentalrand')
    text('where', 'Innerhalb von Platte A')
    text('passive-speed', number(passiveMotion(frame, angle).relative.length()))
    return
  }

  const m = measure(frame, angle)
  const { across, along } = m
  const { lat, lon } = latLon(m.point)
  const coord = (value, positive, negative) =>
    number(Math.abs(value), 1) + '°' + (Math.abs(value) < 0.05 ? '' : ' ' + (value > 0 ? positive : negative))
  text('site', siteName(angle))
  text('where', coord(lat, 'N', 'S') + '  ·  ' + coord(lon, 'O', 'W') + '  ·  B relativ zu A')
  text('across', number(Math.abs(across)))
  text('along', number(Math.abs(along)))
  const hasAcross = Math.abs(across) > EPS
  const hasAlong = Math.abs(along) > EPS
  text('across-name', hasAcross ? sense(m).label : 'Keine Querbewegung')
  id('across-dot').style.background = hasAcross ? sense(m).color : colors.still
  id('diagram').innerHTML = vectorDiagram(m)

  const normal = across > 0 ? 'entfernt sich von A' : 'bewegt sich auf A zu'
  const direction = along > 0 ? 'gegen den Uhrzeigersinn' : 'im Uhrzeigersinn'
  let explanation
  if (hasAlong && hasAcross) {
    explanation =
      'B ' + normal + ' und gleitet zugleich am Rand entlang. Der weiße Pfeil zeigt beides zusammen.'
  } else if (hasAcross) {
    explanation = 'B ' + normal + '. Die Bewegung verläuft hier genau quer zum Rand.'
  } else if (hasAlong) {
    explanation = 'B gleitet ' + direction + ' an A vorbei. Der Abstand quer zum Rand bleibt gleich.'
  } else {
    explanation = 'Beide Platten und die Grenze ruhen. Verändere oben das Tempo von B.'
  }
  text('meaning', explanation)
}

function diagnostic() {
  const { frame, time, magnify } = state
  const { west, east, totalArea } = coverage(frame, time)
  range('time', time)
  text('years', number(time))
  id('sections').innerHTML = transect('Westrand', west, 'w') + transect('Ostrand', east, 'e')
  const travel = marker(frame, time).path
  text('travel', number(travel) + ' km')
  id('magnify').checked = magnify
  text('mag', magnify ? 'Versatz ×60 · nur Ansicht' : 'Versatz maßstäblich')
  const result =
    east.count === 1
      ? travel > 0
        ? 'Die Marke wandert, während die beiden Kreisränder bündig bleiben.'
        : 'Die Ränder schließen lückenlos aneinander an. Beide Streifen zeigen je 100 km am Äquator.'
      : 'Ein Streifen fehlt, ein anderer ist doppelt belegt. Das zeigt den Fehler der starren Fortschreibung.'
  text('result', 'Flächensumme ' + number((totalArea / GLOBE_AREA) * 100, 0) + ' %. ' + result)
}

function update() {
  const { counter, speed, central } = state
  state.frame = setup(speed, central)
  range('speed', speed)
  text('speed-value', Math.abs(speed))
  const direction =
    speed === 0 ? 'Ruhe' : central ? (speed > 0 ? 'linksherum' : 'rechtsherum') : speed > 0 ? 'Ost' : 'West'
  text('direction', direction)
  text('negative', central ? 'Rechtsherum' : 'West')
  text('positive', central ? 'Linksherum' : 'Ost')
  id('speed').setAttribute('aria-valuetext', Math.abs(speed) + ' Millimeter pro Jahr · ' + direction)
  id('reverse').disabled = !speed
  press('polar', !central)
  press('central', central)
  press('instant', !counter)
  press('coverage', counter)
  const axis = central ? 'Achse durch die Mitte von A.' : 'Tempo am Äquator.'
  text(
    'axis-info',
    !speed
      ? 'Beide Platten ruhen. Verschiebe den Regler, um B zu bewegen.'
      : counter
        ? axis + ' A bleibt fest. Umriss und Marke von B drehen sich mit.'
        : axis + ' A und der Rand ruhen. Die Pfeile zeigen die Bewegung von B.',
  )
  show('counter', counter)
  show('measurement', !counter)
  show('mag', counter)
  show('pick-hint', !counter)
  if (counter) diagnostic()
  else measurePoint()
  globe.invalidate()
}

function stop() {
  cancelAnimationFrame(animation)
  animation = 0
  id('play').setAttribute('aria-label', 'Gegenprobe abspielen')
  id('play').querySelector('use').setAttribute('href', '#i-play')
}

function play() {
  if (animation) return stop()
  if (state.time >= 1) state.time = 0
  const start = performance.now() - state.time * 6000
  id('play').setAttribute('aria-label', 'Gegenprobe pausieren')
  id('play').querySelector('use').setAttribute('href', '#i-pause')
  function frame(now) {
    const t = Math.max(0, Math.min(1, Math.floor((now - start) / 60) / 100))
    if (t !== state.time) {
      state.time = t
      diagnostic()
      globe.invalidate()
    }
    if (t < 1) animation = requestAnimationFrame(frame)
    else stop()
  }
  diagnostic()
  globe.invalidate()
  animation = requestAnimationFrame(frame)
}

function change(patch, home = false) {
  stop()
  Object.assign(state, patch)
  if (home) globe.home()
  update()
}

id('prev').onclick = () => nextSite(1)
id('next').onclick = () => nextSite(-1)
id('speed').oninput = (e) => change({ speed: Number(e.target.value) })
id('reverse').onclick = () => change({ speed: -state.speed })
id('time').oninput = (e) => change({ time: Number(e.target.value) })
id('play').onclick = play
id('polar').onclick = () => change({ central: false })
id('central').onclick = () => change({ central: true })
id('magnify').onchange = (e) => {
  state.magnify = e.target.checked
  diagnostic()
  globe.invalidate()
}
id('high').onclick = () => change({ high: true })
id('low').onclick = () => change({ high: false })
id('to-interior').onclick = () => choose({ interior: true })
id('to-edge').onclick = () => choose({ angle: state.angle })
id('instant').onclick = id('to-motion').onclick = () => change({ counter: false, interior: false })
id('coverage').onclick = () => change({ counter: true, interior: false }, true)
id('reset').onclick = () => change(initial, true)
id('checks').onclick = () => {
  stop()
  const check = checkSetup(state.speed, state.central)
  id('check-content').innerHTML = report(check, state.speed, state.central)
  text('report-title', check.ok ? 'Alle Prüfwerte stimmen' : 'Abweichung erkannt')
  id('report').showModal()
}
id('close').onclick = () => id('report').close()
id('report').onclick = (e) => {
  const rect = e.currentTarget.getBoundingClientRect()
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
    e.currentTarget.close()
  }
}

update()
