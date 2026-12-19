import { createScene, settings, presets } from './scenarios.js'
import { simulate } from './contact.js'
import { createMap } from './map.js'
import { createTimeline } from './timeline.js'
import { describe, verification, traces } from './report.js'
import { id, text, press, show, number, pictogram } from './format.js'

let config = settings()
let half = false,
  run,
  time = 0,
  animation = 0
const map = createMap()
const timeline = createTimeline((t) => {
  pause()
  setTime(t)
})
const trackCases = ['head', 'graze', 'miss']
for (const [key, { name }] of Object.entries(presets)) {
  const button = document.createElement('button')
  button.id = 'case-' + key
  button.innerHTML = pictogram(key) + name
  button.onclick = () => loadCase(key)
  id('cases').append(button)
}

function range(input, value) {
  input.value = value
  const toPercent = (v) => (100 * (v - Number(input.min))) / (input.max - input.min) + '%'
  input.style.setProperty('--lo', toPercent(Math.min(0, value)))
  input.style.setProperty('--hi', toPercent(Math.max(0, value)))
}

function rate(idKey, value, output) {
  const input = id(idKey)
  const max = half ? 20 : 40
  input.max = max
  input.min = -max
  input.step = half ? 0.5 : 1
  range(input, value)
  const direction = value === 0 ? 'Ruht' : value > 0 ? 'Nach rechts' : 'Nach links'
  const speed = number(Math.abs(value), Number.isInteger(value) ? 0 : 1) + ' mm/Jahr'
  text(idKey + '-direction', direction)
  text(output, speed)
  input.setAttribute('aria-valuetext', direction + ' · ' + speed)
}

function refresh({ keepTime = false } = {}) {
  pause()
  run = simulate(createScene(config))
  const hasTracks = trackCases.includes(config.preset)
  const active = hasTracks ? trackCases.find((key) => presets[key].offset === config.offset) : config.preset
  for (const key of Object.keys(presets)) press('case-' + key, key === active)
  id('location').value = config.location
  text('letter', config.preset === 'triple' ? 'C' : 'B')
  id('right').setAttribute(
    'aria-label',
    'Tempo von ' + id('letter').textContent + ' nach rechts in mm pro Jahr',
  )
  rate('left', config.a, 'speed-a')
  rate('right', config.b, 'speed-b')
  text('half', half ? 'Volles Tempo' : 'Halbes Tempo')
  show('tracks', hasTracks)
  show('contour', config.preset === 'nose')
  range(id('offset'), config.offset)
  id('samples').value = config.samples
  id('shift').checked = config.shift !== 0
  text('offset-value', number(config.offset, 1) + ' km')
  describe(run, config)
  map.load(run)
  timeline.load(run)
  setTime(keepTime ? time : 0)
}

function loadCase(key, home = false) {
  const location = home ? 'equator' : config.location
  config = { ...settings(key), location }
  half = false
  map.detail()
  refresh()
}

function setTime(t) {
  time = Math.max(0, Math.min(run.until, t))
  map.show(time)
  timeline.show(time)
  if (!animation) action(time === run.until ? 'Erneut abspielen' : 'Abspielen', false)
}

function action(title, playing) {
  const button = id('play')
  button.querySelector('use').setAttribute('href', playing ? '#i-pause' : '#i-play')
  button.title = title
  button.setAttribute('aria-label', title)
}

function pause() {
  cancelAnimationFrame(animation)
  animation = 0
  action(time === run?.until ? 'Erneut abspielen' : 'Abspielen', false)
}

function play() {
  if (animation) return pause()
  if (time >= run.until) setTime(0)
  map.detail()
  // Use one clock for every configuration. Halving the velocities must also
  // double the real playback time until contact.
  const myrPerMs = 0.1 / 1000
  const start = performance.now() - time / myrPerMs
  function frame(now) {
    setTime((now - start) * myrPerMs)
    if (time >= run.until) pause()
    else animation = requestAnimationFrame(frame)
  }
  action('Pausieren', true)
  animation = requestAnimationFrame(frame)
}

id('left').oninput = (e) => {
  config.a = Number(e.target.value)
  refresh()
}
id('right').oninput = (e) => {
  config.b = Number(e.target.value)
  refresh()
}
id('half').onclick = () => {
  const factor = half ? 2 : 0.5
  half = !half
  config.a *= factor
  config.b *= factor
  refresh()
}
id('reverse').onclick = () => {
  config.a *= -1
  config.b *= -1
  refresh()
}
id('offset').oninput = (e) => {
  config.offset = Number(e.target.value)
  refresh()
}
id('location').onchange = (e) => {
  config.location = e.target.value
  refresh({ keepTime: true })
}
id('samples').onchange = (e) => {
  config.samples = Number(e.target.value)
  refresh()
}
id('shift').onchange = (e) => {
  config.shift = e.target.checked ? 0.5 : 0
  refresh()
}
id('restore').onclick = () => {
  const track =
    trackCases.includes(config.preset) && trackCases.find((key) => presets[key].offset === config.offset)
  loadCase(track || config.preset)
}
id('reset').onclick = () => loadCase('head', true)
id('play').onclick = play
id('start').onclick = () => {
  pause()
  setTime(0)
}
id('jump').onclick = () => {
  pause()
  map.detail()
  setTime(run.pass?.time ?? run.until)
}
function report(title, content) {
  pause()
  text('report-title', title)
  id('contents').innerHTML = content(run)
  id('report').showModal()
  id('report').scrollTop = 0
}
id('checks').onclick = () => report('Prüfwerte', verification)
id('trace').onclick = () => report('Materialpunkte verfolgen', traces)
id('close').onclick = () => id('report').close()
id('report').onclick = (e) => {
  const box = e.currentTarget.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    e.currentTarget.close()
}

refresh()
