import { inspect, seriesCheck, resolutionCheck, equalLoadCheck } from './checks.js'
import { fmt } from './field.js'

function table(headers, rows) {
  const cells = (tag, values) =>
    '<tr>' + values.map((v) => '<' + tag + '>' + v + '</' + tag + '>').join('') + '</tr>'
  return (
    '<div class="sheet"><table><thead>' +
    cells('th', headers) +
    '</thead><tbody>' +
    rows.map((r) => cells('td', r)).join('') +
    '</tbody></table></div>'
  )
}

function pass(ok) {
  return ok ? '<span class="a">Erfüllt</span>' : '<span class="bad">Prüfen</span>'
}

function fixedCases() {
  const standard = seriesCheck()
  const mesh = resolutionCheck()
  const loads = equalLoadCheck()
  const names = { homogeneous: 'Einheitlich', core: 'Steifer Kern', belt: 'Kern + Zone' }
  return (
    '<h3>Gegenprobe · Zwei gerade Ränder</h3>' +
    '<p>Die folgenden Vergleiche haben feste Eingaben. Hier verteilen sich 3 m Vorschub auf zwei gleich lange, gleichförmige Proben. Die weichere gibt weiter nach.</p>' +
    table(
      ['Steifigkeit A ∶ B', 'Soll A / B · m', 'Ist A / B · m', 'Kraft und Weg'],
      standard.map((v) => [
        v.stiffA + ' ∶ ' + v.stiffB,
        v.target.map((n) => fmt(n, 1)).join(' / '),
        fmt(v.a, 3) + ' / ' + fmt(v.b, 3),
        pass(v.ok),
      ]),
    ) +
    '<h3>Netzvergleich · Verkürzung auf A</h3>' +
    '<p>Vorsprung links, beide Seiten gleichförmig und gleich steif, 3 m Vorschub. Kleine Flankenwerte sind besonders abhängig vom Netz.</p>' +
    table(
      ['Abschnitte', 'Spitze · mm', 'Flanke links · mm', 'Hinten · mm', 'Kraft · GN'],
      mesh.map((v) => [v.nx, fmt(v.tip), fmt(v.flank), fmt(v.back), fmt(v.force / 1000, 2)]),
    ) +
    '<h3>Gleiche Kräfte · Anderer Aufbau</h3>' +
    '<p>Wir belasten A allein mit genau den Randkräften der 64er-Probe aus dem Netzvergleich. Die Tabelle zeigt die Verkürzung in mm auf drei Abschnitten hinter der Spitze. Die weiche Zone liegt hinter dem steifen Kern.</p>' +
    table(
      ['Aufbau A', '0–0,5 km', '1–1,5 km', '1,5–2 km'],
      loads.map((v) => [names[v.material], ...[0, 2, 3].map((i) => fmt(1000 * v.compression[i]))]),
    ) +
    '<p>Im interaktiven Versuch ist der Vorschub vorgegeben. Dort kann sich die Kontaktkraft mit dem Material ändern.</p>'
  )
}

let fixed
export function report(run) {
  const c = inspect(run)
  const g = run.model.geometry
  const overlap = Math.max(0, -c.gap) * 1e6
  const live =
    '<h3>Deine Einstellung · ' +
    pass(c.ok) +
    '</h3>' +
    '<p>Erste Berührung nach ' +
    fmt(g.hit.time * 1e6, 0) +
    ' Jahren. Vorschub gegenüber dieser Lage ' +
    fmt(run.travel, 2) +
    ' m. Das Netz hat ' +
    run.model.config.nx +
    ' Randabschnitte je Seite.</p>' +
    table(
      ['Bilanz', 'Gemessen', 'Prüfgrenze'],
      [
        ['Maximale Überdeckung', fmt(overlap, 4) + ' µm', '≤ 0,1 µm'],
        ['Druck nur bei Kontakt', pass(c.contact), 'Spalt ≤ 0,1 µm'],
        ['Unterschied der Gegenkräfte', fmt(c.difference * 1e6, 3) + ' N', '< 10 N'],
        ['Restkraft je freiem Knoten', fmt(c.residual * 1e6, 3) + ' N', '< 10 N'],
        ['Seitliche Kontaktkraft', fmt(c.shear * 1e6, 2) + ' N', '0 N'],
        ['Größter relativer Volumenfehler', fmt(c.volume * 1e9, 4) + ' × 10⁻⁹', '< 0,1 × 10⁻⁹'],
      ],
    ) +
    '<details><summary>Was genau wird gerechnet?</summary>' +
    '<p>Die Ränder schließen 10 km Abstand mit je 20 mm pro Jahr am Euleräquator. Die Messstrecken und Dreiecke liegen auf einer Kugel mit 6 371 km Radius. Die Kräfte berechnen wir für zwei annähernd ebene Streifen von je 8 × 3 km mit 100 m Ausgangsdicke.</p>' +
    '<p>Das Material reagiert linear elastisch. Der Vergleichswert für die Steifigkeit beträgt 1 GPa. Der Kern ist fünfmal so steif wie das Grundmaterial von A, die weiche Zone ein Fünftel so steif. Die Dicke folgt aus dem Volumen jedes Dreiecks. Es entstehen keine bleibenden Berge.</p>' +
    '<p>Weiß markiert belastete Randstellen. Die farbigen Pfeile zeigen die Richtung der Belastung oder Entlastung. Die Werte am Dreieck stammen direkt aus der Rechnung. Die Karte mittelt benachbarte Zellen für die Farbe. Der Randdruck ist eine Schätzung aus der Kraft je Knoten und dessen Anteil an der Randfläche.</p></details>'
  fixed ??= fixedCases()
  return live + fixed
}
