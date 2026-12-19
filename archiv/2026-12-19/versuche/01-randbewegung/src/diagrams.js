import { EPS } from './motion.js'
import { colors, sense, number, occupancy } from './format.js'

function arrow(x, y, x2, y2, color, width = 2) {
  const size = Math.hypot(x2 - x, y2 - y)
  if (size < 0.1) return ''
  const head = Math.min(size * 0.45, 6)
  const angle = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI
  return `<g transform="translate(${x} ${y}) rotate(${angle})" stroke="${color}" stroke-width="${width}">
    <path d="M0 0 H${size} M${size - head} -${head * 0.65} L${size} 0 l-${head} ${head * 0.65}"/>
  </g>`
}

// Local tangent coordinates: A to B is right; the positive tangent is up.
export function vectorDiagram(m) {
  const { across, along } = m
  const factor = Math.min(93 / Math.max(1, Math.abs(across)), 50 / Math.max(1, Math.abs(along)), 6)
  const x = 150 + factor * across,
    y = 71 - factor * along
  const split = Math.abs(across) > EPS && Math.abs(along) > EPS
  const color = sense(m).color
  const arrows = split
    ? arrow(150, 71, x, 71, color) +
      arrow(x, 71, x, y, colors.slide) +
      arrow(150, 71, x, y, colors.white, 2.4)
    : arrow(150, 71, x, y, color, 2.6)
  return `<defs>
    <pattern id="grid" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7.5" cy="3.5" r=".75" stroke="none" fill="#8095ad" opacity=".23"/></pattern>
  </defs>
  <rect x="0" y="0" width="150" height="142" fill="#19384a" fill-opacity=".72" stroke="none"/>
  <rect width="300" height="142" fill="url(#grid)" stroke="none"/>
  <path d="M150 0V142" stroke="#7ea2b5" stroke-dasharray="4 5" />
  <text x="13" y="20">Platte A</text><text x="287" y="20" text-anchor="end">Platte B</text>
  ${arrows}
  <circle cx="150" cy="71" r="4" fill="#0b1521" stroke="white" stroke-width="2"/>
  <text x="13" y="128">A und Rand · ${number(m.va.length(), 0)}</text>
  <text x="287" y="128" text-anchor="end">B · ${number(m.vb.length())} mm/Jahr</text>`
}

// Two 100 km equatorial strips. East points right in both sections.
export function transect(title, cut, id) {
  const { label, color } = occupancy(cut)
  const west = id === 'w'
  const offset = (1 - cut.count) * cut.width * 3 * (west ? -1 : 1)
  const x = 150 + offset
  const start = Math.min(x, 150)
  const fill = cut.count === 0 ? color : 'url(#stripe-' + id + ')'
  return `<div class="transect">
    <div><span>${title} · <span style="color:${color}">${label}</span></span><b>${number(cut.width)} km</b></div>
    <svg viewBox="0 0 300 44" role="img" aria-label="Querschnitt am ${title}">
      <defs><pattern id="stripe-${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect width="7" height="7" fill="#c15f52"/><rect width="3.5" height="7" fill="${color}"/>
      </pattern></defs>
      <rect x="${west ? 150 : 0}" y="5" width="150" height="35" rx="3" fill="#24536c"/>
      <rect x="${west ? 0 : x}" y="5" width="${west ? x : 300 - x}" height="35" rx="3" fill="#263e5a"/>
      <rect x="${start}" y="5" width="${Math.abs(offset)}" height="35" fill="${fill}"/>
      <path d="M150 1v42" stroke="#e1eff8" stroke-width="1.5"/>
      <path d="M${x} 1v42" stroke="#cef0ff" stroke-width="1.5" stroke-dasharray="3 4"/>
      <text x="12" y="27">${west ? 'B' : 'A'}</text><text x="280" y="27">${west ? 'A' : 'B'}</text>
    </svg>
  </div>`
}

function status(pass) {
  return pass ? '<span class="pass">OK</span>' : '<span class="fail">Abweichung</span>'
}

export function report({ reference, rotations, shapeOK, coverageOK, rimsOK }, speed, central) {
  const rows = reference
    .map(
      ({ name, target, actual, ok }) => `
    <tr><td>${name}</td><td>${number(target.across)} / ${number(actual.across)}</td>
    <td>${number(target.along)} / ${number(actual.along)}</td><td>${status(ok)}</td></tr>`,
    )
    .join('')
  return `<p>${central ? 'Achse durch die Mitte von A' : 'Nord-Süd-Achse'} · ${number(speed, 0)} mm/Jahr am Drehäquator. Pro Feld steht der <b>Sollwert vor dem Rechenwert</b>. Toleranz ±0,01 mm/Jahr.</p>
    <table><thead><tr><th>Messpunkt</th><th>Quer</th><th>Entlang</th><th>Test</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Quer zählt die Öffnung positiv. Entlang zählt die Bewegung gegen den Uhrzeigersinn positiv, von vorn auf A gesehen.</p>
    <h3>Ganze Anordnung gedreht · 360 Punkte je Lage</h3>
    ${rotations.map((r) => `<div class="testline">${r.name} · max. Fehler ${r.error < 0.0001 ? '&lt; 0,0001' : number(r.error, 4)} mm/Jahr ${status(r.ok)}</div>`).join('')}
    <h3>Geometrie und Flächenbelegung</h3>
    <div class="testline">Seiten und Fläche eines gedrehten Kugeldreiecks ${status(shapeOK)}</div>
    <div class="testline">Belegung beidseits der Ränder · je 360 Stellen zu Beginn und nach 1 Mio. Jahren ${status(rimsOK)}</div>
    <div class="testline">Flächensumme und beide Randstreifen nach 1 Mio. Jahren ${status(coverageOK)}</div>
    <p>Die Sollwerte folgen aus dem Kreis mit 60° Winkelradius. Die Rechnung verwendet die Bewegung der einzelnen Punkte auf der Kugel. Damit prüfen wir die Geometrie. Die geologische Reaktion bleibt offen.</p>`
}
