import { fmt } from './field.js'
import { THICKNESS } from './setup.js'

const el = (id) => document.getElementById(id)
const row = (name, values) =>
  '<tr><th scope="row">' + name + '</th><td>' + values[0] + '</td><td>' + values[1] + '</td></tr>'

export function createProbes(data) {
  el('probes').innerHTML = data
    .map(
      ({ label }, i) =>
        '<button data-marker="' +
        i +
        '"><span><i>' +
        (i + 1) +
        '</i>' +
        label +
        '</span><output class="a"></output><output class="b"></output></button>',
    )
    .join('')
  el('line').innerHTML = data
    .map(({ label }, i) => '<option value="' + i + '">' + (i + 1) + ' · ' + label + '</option>')
    .join('')
}

export function updateGauges(run, selected) {
  const [a, b] = run.probes[0].values.map((v) => v.displacement)
  const sum = a + b
  el('split-title').textContent =
    run.model.config.shape === 'flat' ? 'Nachgeben in der Mitte' : 'Nachgeben an der Spitze'
  el('split-a').textContent = 'A  ' + fmt(a, 3) + ' m'
  el('split-b').textContent = 'B  ' + fmt(b, 3) + ' m'
  const bars = document.querySelectorAll('.splitbar i')
  bars[0].style.width = sum > 0 ? (100 * a) / sum + '%' : '0%'
  bars[1].style.width = sum > 0 ? (100 * b) / sum + '%' : '0%'
  const max = Math.max(0.5, ...run.probes.flatMap((p) => p.values.map((v) => Math.abs(v.shortening))))
  for (const [i, probe] of run.probes.entries()) {
    const btn = el('probes').children[i]
    btn.setAttribute('aria-pressed', String(i === selected))
    const outputs = btn.querySelectorAll('output')
    for (const [j, out] of outputs.entries()) {
      const delta = probe.values[j].shortening
      out.textContent = fmt(delta * 1000)
      out.classList.toggle('negative', delta < 0)
      out.style.setProperty('--bar', (100 * Math.abs(delta)) / max + '%')
    }
    btn.setAttribute(
      'aria-label',
      probe.label + ', A ' + outputs[0].textContent + ' mm, B ' + outputs[1].textContent + ' mm',
    )
  }
  const p = run.probes[selected],
    v = p.values
  el('local').innerHTML =
    '<b>' +
    (selected + 1) +
    ' · ' +
    p.label +
    '</b><span>Verkürzung</span><strong class="a">A ' +
    fmt(1000 * v[0].shortening) +
    ' mm</strong><strong class="b">B ' +
    fmt(1000 * v[1].shortening) +
    ' mm</strong>'
  el('line').value = selected
  el('where').textContent = selected + 1 + ' · ' + p.label
  el('metrics').innerHTML =
    row(
      'Vorher · m',
      v.map((x) => fmt(x.d0, 4)),
    ) +
    row(
      'Jetzt · m',
      v.map((x) => fmt(x.d, 4)),
    ) +
    row(
      'Randdruck · MPa',
      v.map((x) => (x.pressure === null ? '–' : fmt(x.pressure, 3))),
    ) +
    '<tr class="triangle"><th scope="rowgroup" colspan="3">Änderung am ersten Dreieck</th></tr>' +
    row(
      'Längskante · mm',
      v.map((x) => fmt(1000 * x.along, 2, true)),
    ) +
    row(
      'Querkante · mm',
      v.map((x) => fmt(1000 * x.across, 2, true)),
    ) +
    row(
      'Fläche · %',
      v.map((x) => fmt(100 * (x.cell.area / x.triangle.area0 - 1), 4, true)),
    ) +
    row(
      'Dicke · mm',
      v.map((x) => fmt(1000 * (x.cell.thickness - THICKNESS), 2, true)),
    )
  el('reading').textContent = interpret(run, p)
}

function interpret(run, p) {
  const [a, b] = p.values
  if (!run.force) return 'Ohne Druck liegen die Abstände und Dreiecksflächen wieder bei ihren Ausgangswerten.'
  if (p.depth > 0)
    return 'Diese Strecke beginnt 2 km hinter dem Rand. Der Druck wirkt am Rand und überträgt sich durch das Material bis hierher.'
  if (a.shortening < -0.00005 || b.shortening < -0.00005)
    return 'Ein Minus bei der Verkürzung bedeutet, dass die Marken weiter auseinanderliegen. Bei den Kanten bedeutet ein Minus, dass sie kürzer werden.'
  if (a.pressure === 0 && b.pressure === 0) {
    if (a.shortening > 0 && a.cell.thickness < THICKNESS && a.across > 0)
      return 'Hier wirkt kein Randdruck. A verkürzt sich und weicht seitlich aus. Das markierte Dreieck wird größer und dünner.'
    return 'Hier wirkt kein direkter Randdruck. Eine Änderung der Messstrecke kommt aus der Verformung der Nachbarschaft.'
  }
  return 'Die Längskante ist das erste Stück der Messstrecke. Die Querkante zeigt, wie das Material seitlich ausweicht.'
}

export function updateDrive(run, drive) {
  const t = run.travel,
    state = el('state')
  el('travel').value = t
  const p = (t + 3) / 9
  const point = (ratio) => 'calc(' + 100 * ratio + '% + ' + (8 - 16 * ratio) + 'px)'
  const left = point(Math.min(p, 1 / 3)),
    right = point(Math.max(p, 1 / 3))
  el('travel').style.setProperty(
    '--track',
    'linear-gradient(to right,#37495d ' +
      left +
      ',var(--mint) ' +
      left +
      ' ' +
      right +
      ',#37495d ' +
      right +
      ')',
  )
  el('amount').textContent = fmt(t, 2) + ' m'
  el('travel').setAttribute('aria-valuetext', fmt(t, 2) + ' Meter gegenüber der ersten Berührung')
  state.textContent =
    run.force > 0
      ? 'Kraft · ' + fmt(run.force / 1000, 2) + ' GN'
      : run.gap > 1e-7
        ? 'Spalt · ' + fmt(run.gap, 2) + ' m'
        : 'Berührung · 0 GN'
  state.style.setProperty('--state', run.force ? 'var(--gold)' : run.gap > 1e-7 ? '#8fa7c3' : 'var(--mint)')
  for (const btn of el('drive').children)
    btn.setAttribute('aria-pressed', String(btn.id === (drive || 'hold')))
  el('release').disabled = t <= 0
  el('pull').disabled = t <= -3 + 1e-7
  el('load').disabled = t >= 6 - 1e-7
  let explanation
  if (drive === 'release')
    explanation = 'Die hinteren Ränder fahren zurück, bis der Druck verschwindet. Beide Proben federn zurück.'
  else if (drive === 'pull') explanation = 'Sobald der Druck null ist, öffnen sich die Ränder ohne Zugkraft.'
  else if (drive === 'load')
    explanation = 'Beide hinteren Ränder rücken gleich weit vor. Erst nach der Berührung baut sich Druck auf.'
  else if (t > 0)
    explanation = 'Beide hinteren Ränder halten ihre Position. Der Druck bleibt, bis du entlastest.'
  else if (t < 0) explanation = 'Die Ränder liegen frei. Wähle „Belasten“, um sie aufeinander zuzubewegen.'
  else
    explanation = 'Die Ränder berühren sich gerade. Die elastische Verformung und die Kontaktkraft sind null.'
  el('explain').textContent = explanation
}
