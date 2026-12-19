import { distance } from '../../gemeinsam/sphere.mjs'
import { referenceChecks, stepCheck, refinement } from './checks.js'
import { local, minimumGap } from './geometry.js'
import { id, number, years, length, pairName, coordinates, text, show, kindName } from './format.js'

function where(scene, hit) {
  const { x, y } = local(scene.frame, hit.point)
  const parts = []
  if (Math.abs(x) > 0.0005) parts.push(length(Math.abs(x)) + (x < 0 ? ' links' : ' rechts'))
  if (Math.abs(y) > 0.0005) parts.push(length(Math.abs(y)) + (y < 0 ? ' unterhalb' : ' oberhalb'))
  return pairName(hit) + ' · ' + (parts.length ? parts.join(', ') + ' der Mitte' : 'in der Mitte')
}

function lesson(run) {
  const { scene, result, until } = run
  const gap = minimumGap(scene, 0),
    end = minimumGap(scene, scene.duration)
  if (!result)
    return (
      'Die Ränder bleiben im ganzen Zeitraum getrennt. Zu Beginn beträgt die Lücke <strong>' +
      length(gap) +
      '</strong>, am Ende <strong>' +
      length(end) +
      '</strong>.'
    )
  if (Math.abs(end) < 1e-8 && Math.abs(until - scene.duration) < 1e-9)
    return 'Die Ränder berühren sich genau am Schrittende. Die Probe endet bei diesem Ereignis.'
  if (end < -1e-8)
    return (
      'Ohne Anhalten würden sich die Stücke am Ende um <strong>' +
      length(-end) +
      '</strong> überdecken. Die Schraffur zeigt diese rechnerische Überdeckung.'
    )
  if (Math.abs(end) < 1e-8)
    return 'Am Ende lägen die Ränder erneut aneinander. Der erste Kontakt liegt schon früher im Schritt.'
  return (
    '<strong>Nur Anfang und Ende prüfen?</strong> Dann sähen wir erst ' +
    length(gap) +
    ' und später ' +
    length(end) +
    ' Abstand. Die Berührung dazwischen bliebe unentdeckt.'
  )
}

export function describe(run, config) {
  const { scene, result } = run
  const bodies = scene.bodies
  const startDistance = distance(bodies[0].center, bodies[1].center)
  const d = length(startDistance)
  const offset = config.offset
  const nose = config.preset === 'nose'
  text(
    'scenario',
    nose ? 'Vorsprung und Kreis' : bodies.length > 2 ? 'Drei Krustenstücke' : 'Zwei Krustenstücke',
  )
  text(
    'description',
    nose
      ? 'A reicht an der Spitze 5 km weit. Die Randpunkte verbinden wir mit Kreisbögen. B hat 5 km Radius.'
      : bodies.length > 2
        ? 'Alle Radien betragen 5 km. B ruht in der Mitte. Zu beiden Seiten liegen anfangs je 10 km frei.'
        : 'Je ' + bodies[0].radius + ' km Radius. Die Mittelpunkte liegen zu Beginn ' + d + ' auseinander.',
  )
  id('lesson').innerHTML = lesson(run)
  show('trace', Boolean(result))
  show('rates', Boolean(result))
  id('state').classList.toggle('miss', !result)
  if (!result) {
    text('state', 'Keine Berührung')
    text(
      'when',
      run.pass ? length(run.pass.gap) + ' Abstand' : 'In ' + number(scene.duration, 0) + ' Mio. Jahren',
    )
    text(
      'positions',
      run.pass
        ? 'Engste Stelle nach ' + years(run.pass.time) + ' Jahren'
        : 'Lücke am Ende · ' + length(minimumGap(scene, scene.duration)),
    )
    text(
      'meaning',
      offset > 2 * bodies[0].radius
        ? 'Der Abstand der Bahnen ist größer als die Summe der Radien. Die Stücke kommen aneinander vorbei, selbst wenn ihre Mittelpunkte auf gleicher Länge liegen.'
        : 'Im gewählten Zeitraum erreichen die Ränder einander nicht. Erhöhe das Tempo aufeinander zu oder verringere den Abstand der Bahnen.',
    )
    return
  }
  const both = result.contacts.length > 1
  const hit = result.contacts[0]
  text('state', both ? 'Zwei Kontakte zugleich' : kindName[hit.kind])
  text('when', years(result.time) + ' Jahre')
  id('positions').innerHTML = result.contacts.map((h) => where(scene, h)).join('<br>')
  const rate = (component) => number(Math.abs(hit.motion[component])) + ' mm/Jahr'
  id('rates').innerHTML =
    '<div>Annäherung' +
    (both ? ' je Paar' : '') +
    '<b>' +
    rate('across') +
    '</b></div><div>Gleiten' +
    (both ? ' je Paar' : '') +
    '<b>' +
    rate('along') +
    '</b></div>'
  let meaning
  if (hit.kind === 'graze')
    meaning =
      'Die Ränder streifen sich und würden sich sofort wieder trennen. Beide gleiten seitlich aneinander vorbei.'
  else if (both)
    meaning =
      'Beide Außenseiten treffen B im selben Augenblick. Die Rechnung erfasst beide Stellen, bevor sie anhält.'
  else if (nose) {
    const row = refinement(config.samples, config.shift)
    const accuracy = row.ok ? 'Innerhalb der Toleranz.' : 'Außerhalb der Toleranz. Verfeinere den Rand.'
    meaning =
      config.a === 20 && config.b === -20
        ? 'Gegenüber der glatten Spitze liegt der Kontakt um ' +
          number(row.timeError * 1e6, 0) +
          ' Jahre und ' +
          number(row.placeError * 1000, 1) +
          ' m versetzt. ' +
          accuracy
        : 'Hier treffen sich der Kreis und ein Abschnitt des unregelmäßigen Rands. Die Randpunkte bestimmen die Form des Vorsprungs.'
  } else if (offset > 0)
    meaning =
      'Beim schrägen Kontakt kommen Annäherung und seitliches Gleiten zusammen. Die Probe endet bei der Berührung.'
  else
    meaning =
      'Die Lücke von ' +
      length(minimumGap(scene, 0)) +
      ' schließt sich mit ' +
      number(Math.abs(hit.motion.across), 1).replace(',0', '') +
      ' km je Million Jahre. Wie die Kruste danach reagiert, bleibt offen.'
  text('meaning', meaning)
}

const status = (ok) => (ok ? '<span class="good">OK</span>' : '<span class="warn">Abweichung</span>')
const date = (t) => (t === null ? 'kein Kontakt' : years(t))
function table(head, rows) {
  return (
    '<table><thead><tr>' +
    head.map((value) => '<th>' + value + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((row) => '<tr>' + row.map((value) => '<td>' + value + '</td>').join('') + '</tr>').join('') +
    '</tbody></table>'
  )
}

export function verification(run) {
  const steps = [1, 0.1, 0.01].map((step) => stepCheck(run, step))
  const reference = referenceChecks()
  const refinementRows = [24, 48, 96, 192, 384].map((n) => refinement(n))
  return (
    '<h3>Deine Einstellungen · Zeitschritte</h3>' +
    '<p>Wir teilen denselben Zeitraum in kleinere Schritte. Lage, Zeitpunkt und beteiligte Stücke müssen übereinstimmen.</p>' +
    table(
      ['Schritt in Jahren', 'Schritte bis Halt', 'Kontaktjahr', 'Vergleich'],
      steps.map((r) => [years(r.step), r.steps, date(r.result?.time ?? null), status(r.ok)]),
    ) +
    '<h3>Unabhängige Beispiele · feste Vorgaben</h3>' +
    '<p>Alle Fälle laufen am Äquator, über 180° Länge und am Nordpol. Der Ortsfehler ist der größte aus den drei Lagen. Wir erlauben 1 000 Jahre und 50 m Abweichung.</p>' +
    table(
      ['Fall', 'Solljahr', 'Errechnet', 'Ortsfehler', 'Test'],
      reference.map((r) => [
        r.label,
        date(r.time),
        date(r.timeFound),
        r.time === null ? '–' : number(1000 * r.error, 1) + ' m',
        status(r.ok),
      ]),
    ) +
    '<h3>Vorsprung · wo ein grober Rand täuscht</h3>' +
    '<p>Die Spitze der glatten Kontur würde bei 20 mm/Jahr je Seite nach 250 000 Jahren die Mitte erreichen. Hier liegt sie jeweils zwischen zwei Randpunkten. Die Tabelle zeigt, wie weit die Rechnung davon abweicht.</p>' +
    table(
      ['Randpunkte', 'Zeitfehler', 'Ortsfehler', 'Toleranz'],
      refinementRows.map((r) => [
        r.samples,
        number(r.timeError * 1e6, 0) + ' J.',
        number(r.placeError * 1000, 1) + ' m',
        r.ok ? '<span class="good">eingehalten</span>' : '<span class="warn">zu grob</span>',
      ]),
    ) +
    '<p>Liegt ein Randpunkt genau auf der Spitze, trifft selbst eine grobe Kontur diesen einen Kontakt. Darum prüfen wir auch versetzte Randpunkte.</p>'
  )
}

export function traces(run) {
  const { scene, result } = run
  return (
    '<p>Die farbigen Ringe markieren die Punkte, die sich bei der ersten Berührung treffen. Ihre Wege folgen der Drehung ihrer jeweiligen Kruste.</p>' +
    result.contacts
      .map((hit) => {
        const rows = hit.material.map((m) => {
          const body = scene.bodies.find((b) => b.id === m.id)
          const travel = body.omega.clone().cross(m.start).length() * hit.time
          return [body.id, coordinates(m.start), length(travel)]
        })
        return (
          '<h3>' +
          pairName(hit) +
          ' · nach ' +
          years(hit.time) +
          ' Jahren</h3>' +
          table(['Stück', 'Startort', 'Weg'], rows) +
          '<p>Gemeinsamer Ort · ' +
          coordinates(hit.point) +
          '</p>'
        )
      })
      .join('') +
    '<p>Die Lage bezieht sich auf die Kugel. Am Nordpol gibt es keine eindeutige geografische Länge. Die Weglänge wird entlang der Materialbahn gemessen.</p>'
  )
}
