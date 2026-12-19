import { prepare, advance, evaluate } from './experiment.js'
import { createSurface } from './surface.js'
import { legend } from './field.js'
import { section } from './section.js'
import { createProbes, updateGauges, updateDrive } from './readings.js'
import { report } from './report.js'

const el = (id) => document.getElementById(id)
const on = (key, event, fn) => el(key).addEventListener(event, fn)
const ui = {
  view: 'map',
  selected: 0,
  drive: null,
  factor: 60,
  field: 'strain',
  mesh: false,
  reference: false,
}
let model, run, travel, ratio, frame, referenceTime, origin
const surface = createSurface(el('viewport'), el('surface'), el('map'), select)
const tilt = el('view').querySelector('[data-view="tilt"]')
if (!surface.webgl) {
  tilt.disabled = true
  tilt.title = '3D braucht WebGL 2. Die Karte und der Schnitt sind verfügbar.'
}

function press(name, key) {
  for (const btn of el(name).children) btn.setAttribute('aria-pressed', String(btn.dataset[name] === key))
}

function draw() {
  if (!run) return
  if (ui.view === 'profile') section(el('plot'), run, ui.selected)
  else surface.draw(run, ui)
}

function display() {
  updateDrive(run, ui.drive)
  updateGauges(run, ui.selected)
  draw()
}

function select(index) {
  ui.selected = index
  updateGauges(run, index)
  draw()
}

function view(name) {
  ui.view = name
  press('view', name)
  const cut = name === 'profile'
  for (const key of ['map-tools', 'viewport', 'legend', 'local']) el(key).hidden = cut
  el('section').hidden = !cut
  el('fit').hidden = name !== 'tilt'
  el('viewport').tabIndex = name === 'tilt' ? 0 : -1
  el('viewport').title = name === 'tilt' ? 'Ziehen oder Pfeiltasten zum Drehen' : ''
  el('show-section').textContent = cut ? 'Zur Karte →' : 'Zum Schnitt →'
  draw()
}

function pause() {
  cancelAnimationFrame(frame)
  ui.drive = null
}

function calculate(value) {
  const settings = { stiffA: ratio === 'a' ? 2 : 1, stiffB: ratio === 'b' ? 2 : 1 }
  const geometry = model.geometry
  try {
    // On approach use the first event and the remaining time. An unloading
    // path traverses the same equilibrium states in reverse, without a clock.
    run =
      value >= travel
        ? advance(model, geometry.hit.time + value / (1000 * geometry.speed), settings)
        : evaluate(model, value, settings)
    travel = value
    el('error').hidden = true
    display()
  } catch (error) {
    pause()
    el('error').hidden = false
    el('error').textContent = 'Rechnung angehalten. ' + error.message
    throw error
  }
}

function renew(config = {}) {
  pause()
  model = prepare({ ...model?.config, ...config })
  const { shape, location, material, nx } = model.config
  press('shape', shape)
  press('ratio', ratio)
  el('location').value = location
  el('resolution').value = nx
  el('structure').value = material
  createProbes(model.probes)
  calculate(travel)
  el('legend').innerHTML = legend(ui.field, run)
}

function reset() {
  model = null
  run = null
  ratio = 'equal'
  travel = 3
  ui.selected = 0
  ui.mesh = el('mesh').checked = false
  ui.reference = el('reference').checked = false
  el('magnify').checked = true
  ui.factor = 60
  ui.field = el('field').value = 'strain'
  surface.reset()
  view('map')
  renew()
}

function seek(value) {
  pause()
  calculate(value)
}

const targets = { load: 6, release: 0, pull: -3 }
function tick(time) {
  if (!ui.drive) return
  const destination = targets[ui.drive]
  const dt = (time - referenceTime) / 1000
  const step = Math.round(2 * dt * 20) / 20
  const done = step >= Math.abs(destination - origin)
  const next = done ? destination : Math.round((origin + Math.sign(destination - origin) * step) * 20) / 20
  if (done) ui.drive = null
  if (done || next !== travel) calculate(next)
  if (ui.drive) frame = requestAnimationFrame(tick)
}

function drive(id) {
  pause()
  if (id !== 'hold') {
    ui.drive = id
    origin = travel
    referenceTime = performance.now()
    frame = requestAnimationFrame(tick)
  }
  display()
}

on('drive', 'click', (event) => {
  const btn = event.target.closest('button')
  if (btn) drive(btn.id)
})
on('travel', 'input', (e) => seek(+e.target.value))
on('touch', 'click', () => seek(0))
on('three', 'click', () => seek(3))
on('reset', 'click', reset)
on('shape', 'click', (event) => {
  const btn = event.target.closest('button')
  if (btn) renew({ shape: btn.dataset.shape })
})
on('view', 'click', (event) => {
  const btn = event.target.closest('button')
  if (btn) view(btn.dataset.view)
})
on('ratio', 'click', (event) => {
  const btn = event.target.closest('button')
  if (!btn) return
  ratio = btn.dataset.ratio
  press('ratio', ratio)
  seek(travel)
  el('legend').innerHTML = legend(ui.field, run)
})
on('probes', 'click', (event) => {
  const btn = event.target.closest('button')
  if (btn) select(+btn.dataset.marker)
})
on('line', 'change', (e) => select(+e.target.value))
on('show-section', 'click', () => {
  view(ui.view === 'profile' ? 'map' : 'profile')
  el('stage').scrollIntoView({ block: 'nearest' })
})
on('location', 'change', (e) => renew({ location: e.target.value }))
on('structure', 'change', (e) => renew({ material: e.target.value }))
on('resolution', 'change', (e) => renew({ nx: +e.target.value }))
on('magnify', 'change', (e) => {
  ui.factor = e.target.checked ? 60 : 1
  draw()
})
on('mesh', 'change', (e) => {
  ui.mesh = e.target.checked
  draw()
})
on('reference', 'change', (e) => {
  ui.reference = e.target.checked
  draw()
})
on('field', 'change', (e) => {
  ui.field = e.target.value
  el('legend').innerHTML = legend(ui.field, run)
  draw()
})
on('fit', 'click', () => {
  surface.reset()
  draw()
})
on('checks', 'click', () => {
  drive('hold')
  el('results').innerHTML = report(run)
  el('report').showModal()
  el('report').scrollTop = 0
})
on('close', 'click', () => el('report').close())
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ui.drive) drive('hold')
})
reset()
const resize = new ResizeObserver(draw)
resize.observe(el('viewport'))
resize.observe(el('plot'))
