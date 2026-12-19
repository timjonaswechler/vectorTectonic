import { Color } from 'three'
import { THICKNESS } from './setup.js'

export const tags = ['#5ee8cf', '#ffbf78']

export function fmt(value, digits = 1, sign = false) {
  if (Math.abs(value) < 0.5 * 10 ** -digits) value = 0
  return (sign && value > 0 ? '+' : '') + value.toFixed(digits).replace('.', ',').replace('-', '−')
}

const palette = ['#a390ec', '#213951', '#185f83', '#1bacc0', '#9cdda4', '#ffcb63', '#ff7654', '#ffb8ab']
const colors = palette.map((p) => new Color(p))
const stops = [0, 17, 28, 40, 55, 67, 81, 100]
const scale = {
  strain: [-0.1, 0, 0.05, 0.2, 0.4, 0.6, 1, 2],
  thickness: [-10, 0, 4, 10, 20, 40, 80, 160],
}
// Fixed scales allow point-for-point comparison between runs. Saturate
// extreme colors only, never the numerical readings or section diagram.
const factors = [0.2, 0.4, 1, 2, 5, 10]
const stiffnessColors = ['#899bff', '#6088d2', '#395a79', '#48a9a3', '#e5b967', '#ff7b55']
const stiffness = factors.map((n, i) => new Color(stiffnessColors[i]))
const linearGradient = palette.map((c, i) => c + ' ' + stops[i] + '%').join(',')

function transfer(field, value) {
  const values = scale[field]
  const last = values.length - 1
  if (value < values[0]) return colors[0]
  for (let i = 1; i <= last; i++) {
    if (value <= values[i]) {
      return colors[i - 1].clone().lerp(colors[i], (value - values[i - 1]) / (values[i] - values[i - 1]))
    }
  }
  return colors[last]
}

export function paintCells(s, field) {
  const nodes = s.body.nodes
  const values = new Float64Array(nodes.length)
  const thickness = new Float64Array(nodes.length)
  const count = new Uint8Array(nodes.length)
  for (const [k, t] of s.body.triangles.entries()) {
    const c = s.cells[k]
    const v = (field === 'strain' ? c.contraction : c.thickness - THICKNESS) * 1000
    for (const i of t.ids) {
      values[i] += v
      thickness[i] += c.thickness
      count[i]++
    }
  }
  for (let i = 0; i < values.length; i++) {
    thickness[i] /= count[i]
    values[i] /= count[i]
  }
  const shaded = field !== 'material'
  const color = shaded
    ? Array.from(values, (v) => transfer(field, v))
    : s.body.triangles.map((t) => stiffness[factors.indexOf(t.relative * s.stiffness)])
  const levels = shaded ? scale[field].slice(2, -1) : []
  return { values, thickness, color, shaded, levels }
}

export function legend(field, run) {
  const force = '<span class="key force">Druckkontakt</span>'
  if (field === 'material') {
    const used = new Set(run.sides.flatMap((s) => s.body.triangles.map((t) => t.relative * s.stiffness)))
    const entries = factors.map((v, i) =>
      used.has(v)
        ? '<span class="key" style="--key:' + stiffnessColors[i] + '">' + fmt(v, v < 1 ? 1 : 0) + '×</span>'
        : '',
    )
    return '<strong>Steifigkeit</strong>' + entries.join('') + force
  }
  const units = field === 'strain' ? 'mm/m' : 'mm'
  const values = scale[field]
  const ticks = [0, 1, 3, 5, 6, 7].map(
    (i) =>
      '<i style="left:' +
      stops[i] +
      '%">' +
      (i === 7 ? '≥' : '') +
      fmt(values[i], values[i] % 1 ? 1 : 0) +
      '</i>',
  )
  return (
    '<strong>' +
    units +
    '</strong><span class="ramp" style="background:linear-gradient(to right,' +
    linearGradient +
    ')">' +
    ticks.join('') +
    '</span>' +
    force
  )
}
