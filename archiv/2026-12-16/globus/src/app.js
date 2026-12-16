import { createControls } from './controls.js'
import { createTracker } from './tracker.js'
import { contactPanel } from './contact-panel.js'
import { collisionBelt, crossSection, inBlock, prepareBlock } from './collision.js'
import { Simulation } from './simulation.js'
import { experimentFile } from './download.js'
import { mountainAt } from './orogeny.js'
import { createGlobe } from './globe.js'
import { area, arrivalAt, atTrench, coordinates, track, boundaryAt, boundaryMotion, firstDeformation, inspect, snapshot } from './model.js'
import { END, RADIUS, ridges, microcontinent } from './scenario.js'

const experiment = experimentFile()
const el = id => document.getElementById(id)
const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 })
const fmt = value => number.format(value)
const years = value => fmt(value) + ' Mio. J.'
const size = value => fmt(value / 1e6) + ' Mio. km²'
const layers = { collision:null, watch:null, showLoss:true, origin: false, edges: true, belts: true, motion: true, cores: true, grid: true, labels: true, age: true, plates: false }
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const switches = [
  ['edges', 'Plattengrenzen', '<svg aria-hidden="true" viewBox="0 0 24 20"><path stroke="#ff8052" stroke-width="2.8" d="M2 14l6-3 2-5m5 5 7-5"/><path stroke="#ffda80" stroke-width="2.8" d="m10 6 5 5"/></svg>'],
  ['origin', 'Ausgangslage', '<svg aria-hidden="true" viewBox="0 0 24 20"><path stroke="#ffe0ad" stroke-width="2.3" stroke-dasharray="4 4" d="M1 14 9 6l5 8 9-9"/></svg>'],
  ['motion', 'Bewegungsrichtung', icon('movement')],
  ['cores', 'Kratone', '<i class="swatch core"></i>'],
  ['belts', 'Gebirgsbildung', '<i class="swatch belt"></i>'],
  ['grid', 'Gradnetz', icon('grid')],
  ['labels', 'Beschriftungen', '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 11 4h2l7 16M7 14h10"/></svg>']
]
el('switches').innerHTML = switches.map(([key, title, symbol]) =>
  '<button class="row" data-layer="' + key + '" aria-pressed="' + layers[key] + '">' + symbol + title +
  '<svg class="visibility" aria-hidden="true"><use href="#' + (layers[key] ? 'eye' : 'off') + '"/></svg></button>').join('')

const example={basal:microcontinent.basal.example,rear:microcontinent.rear.example}
let frame = snapshot(experiment.t,new Simulation(experiment.changes,experiment.blockOffset,experiment.material))
let probe = null, playing = false, previous = 0, queued = false
let globe
let lastStrip
const tracker=createTracker({layers,choose:followStrip,seek,invalidate})
const contact=contactPanel({layers,seek,change:changeBlock,locate:locateBlock,section:selectSection,
  follow:followStrip,material:values=>changeBlock(frame.run.blockOffset,values),
  reset:()=>changeBlock(microcontinent.offsetMin,example)})

function simulationOpen(open) {
  if (open && !layers.watch) choose(null)
  else if (open) showLayers(false)
  el('simulation').hidden=!open
  el('app').classList.toggle('steering',open)
  el('openSim').setAttribute('aria-expanded',open)
  invalidate()
}

const controls=createControls({
  open:simulationOpen, seek, contact:showCollision,
  focus(side) {
    if (layers.collision || layers.watch) chooseMap(false)
    if (!layers.belts) document.querySelector('[data-layer="belts"]').click()
    choose(null)
    globe.showUplift(side)
  },
  apply(run,t) {
    frame=snapshot(t,run)
    // An exterior sample has a fixed position. Its future arrival, however,
    // depends on the new drive history, including pauses and undo.
    if (probe?.kind==='exterior') probe={...probe,arrival:arrivalAt(run,probe.toward,probe.distance,probe.u)}
    previous=0
    invalidate()
    return frame
  },
  hold() {
    const resume=playing
    play(false)
    return ()=>{ if (resume) play(true) }
  }
})

function invalidate() {
  if (queued) return
  queued = true
  requestAnimationFrame(render)
}

function render(now) {
  queued = false
  if (playing) {
    if (previous) {
      const dt = Math.min(now - previous, 250) / 1000
      frame = snapshot(Math.min(END, frame.t + dt * 4 * Number(el('speed').value)),frame.run)
      if (frame.t === END) play(false)
    }
    previous = now
  }
  const time = el('time')
  time.value = frame.t
  time.style.setProperty('--progress', (frame.t/END * 100) + '%')
  time.setAttribute('aria-valuetext', fmt(frame.t) + ' Millionen Jahre seit dem Aufbruch')
  el('year').textContent = fmt(frame.t)
  const [west,east]=frame.plates
  el('description').textContent = !frame.spreading
    ? 'Beide Platten ruhen. Neue Kruste bleibt aus. Bestehende Gebirgsgürtel werden allmählich abgetragen.'
    : !west.speed || !east.speed
    ? 'Nur '+(west.speed ? 'Noria' : 'Talas')+' bewegt sich. Der Rücken wandert in dieselbe Richtung, aber nur halb so schnell.'
    : layers.origin && frame.t
    ? 'Gestrichelt siehst du die Lage beim Aufbruch. Der Rücken folgt der mittleren Bewegung beider Platten.'
    : globe?.north
    ? 'Norias Bucht wandert mit der Platte. Vor der Bucht taucht Boden ab, am Nordkap öffnet sich der Ozean.'
    : layers.plates
    ? 'Noria und Talas tragen Kontinent und Meeresboden. Die blaue Außenplatte wird kleiner.'
    : !frame.opening
    ? 'Starte den Lauf mit ▶ oder ändere unter „Simulation“ die Bewegung der Platten.'
    : !frame.connected
      ? 'Erste Becken öffnen sich am Rücken. Vor den blauen Gräben taucht der alte Ozeanboden ab.'
      : layers.belts && (west.mountainArea || east.mountainArea)
        ? 'An den aktiven Rändern wachsen Gebirge. Ocker zeigt ihre Ausdehnung, Braun die stärker verformten Bereiche.'
        : 'Am roten Rücken wächst neuer Ozeanboden. Vor den blauen Zacken taucht alter Boden ab.'
  controls(frame)
  el('microKey').hidden=!frame.impact || layers.plates
  el('collision').classList.toggle('enabled',!!frame.impact && !frame.run.material)
  el('accretion').classList.toggle('enabled',!!frame.impact && !!frame.run.material)
  if (layers.collision) contact(frame)
  else if (layers.watch) {
    tracker(frame,probe)
    markTime()
  } else if (probe) describe()
  globe?.draw(frame, layers, probe)
  if (playing) invalidate()
}

function play(next) {
  if (next && frame.t === END) frame = snapshot(0,frame.run)
  playing = next
  previous = 0
  const label = next ? 'Pause' : 'Abspielen'
  el('play').setAttribute('aria-label', label)
  el('play').title = label + ' (Leertaste)'
  el('play').querySelector('use').setAttribute('href', next ? '#pause' : '#go')
  invalidate()
}

function seek(t) {
  play(false)
  frame = snapshot(t,frame.run)
  invalidate()
}

function showLayers(visible) {
  if (visible) simulationOpen(false)
  el('layerOpen').setAttribute('aria-expanded', visible)
  el('layers').classList.toggle('open', visible)
}

function choose(position, radius) {
  if (position) {
    play(false)
    simulationOpen(false)
  }
  showLayers(false)
  const boundary=position && !layers.watch && layers.edges && boundaryAt(frame,position,radius)
  if (layers.collision && position) {
    const [lon,u]=coordinates(position)
    const block=frame.run.block
    const turn=frame.plates[0].turn
    const row=inBlock(block,u) && crossSection(block,u,-turn)
    if (!layers.collision.accretion && !['shear','suture','rear'].includes(boundary?.kind) &&
        row && lon>=Math.min(row.F,row.T+turn) && lon<block.interior+turn) {
      selectSection(u)
      return
    }
    if (!block) return
    exitCollision()
    chooseMap(false)
  }
  if (layers.watch && position) {
    const picked=inspect(frame,position)
    if (picked.kind==='exterior' && picked.id) followStrip(picked.id,picked,false)
    else {
      probe=null
      invalidate()
    }
    return
  }
  probe = position ? boundary || inspect(frame,position) : null
  el('details').hidden = !probe
  if (!probe) el('born').hidden=true
  invalidate()
}

function selectedEvent() {
  return probe?.birth ?? probe?.arrival ?? probe?.touch ?? probe?.closure ?? (layers.belts ? probe?.uplift : null)
}

function markTime() {
  const eventTime = selectedEvent()
  el('born').hidden = eventTime == null
  if (eventTime != null) {
    const f = eventTime / END
    el('born').style.left = 'calc(' + f*100 + '% + ' + (7-14*f) + 'px)'
  }
}

function describe() {
  const { kind, side, id, birth, arrival, u, segment } = probe
  const plate = frame.plates.find(p => p.side === side)
  const block=frame.run.block
  const interacting=inBlock(block,u) && (kind==='microcontinent' || (side===-1 && probe.local<block.interior))
  const x=kind==='continent' && interacting ? coordinates(track(probe,frame.t,frame.run))[0]-plate.turn : probe.local
  const mountain=kind==='continent' && layers.belts && mountainAt(plate,x,u)
  const values = []
  el('inspectContact').hidden=!interacting && kind!=='shear'
  el('inspectContact').textContent=frame.run.material?'Zur Akkretion':'Kollision untersuchen'
  el('followStrip').hidden=kind!=='exterior' || !id
  let heading, name, text
  if (mountain && !interacting && probe.uplift===undefined) probe.uplift=firstDeformation(frame,probe)
  markTime()
  el('birth').hidden = selectedEvent() == null
  el('birth').textContent = kind==='suture' || kind==='rear'?'Zur Akkretion':kind==='shear'?'Zum ersten Versatz':probe.touch!=null?'Zum Kontakt':probe.closure!=null?'Zur Schließung':arrival!=null ? 'Zum Abtauchen' : probe.uplift!=null ? 'Zum ersten Aufbau hier' : 'Zur Entstehung'
  const extension = segment >= ridges.length
  const region = segment === ridges.length ? 'Süd' : 'Nord'
  if (kind==='shear') {
    const row=crossSection(block,u,-plate.turn)
    const active=frame.t>=birth-1e-8
    heading='Noria · '+(u===block.south?'Südende':'Nordende')+' von M1'
    name=active?'Seitlicher Versatz':'Noch kein Versatz'
    text=frame.impact.attached?'Die Störung verbindet zwei versetzte Abschnitte des Plattenrandes. M1 und Noria bilden jetzt eine gemeinsame Platte.':
      active?'Der äußere Graben bewegt sich mit Noria, sein Nachbar liegt an M1 fest. Entlang der gestrichelten Linie gleiten die Platten aneinander vorbei.':
      'Hier trifft der Graben erst später auf M1. Solange beide Abschnitte gemeinsam vorrücken, gibt es keinen Versatz.'
    const length=frame.impact.attached?(row.F-row.T-plate.turn)*RADIUS*Math.sqrt(1-u*u):row.shortening
    values.push(['Beginn',years(birth)],['Länge',fmt(Math.max(0,length))+' km'])
    if (active) {
      const rate=boundaryMotion(probe,frame.t,frame.run)
      values.push(['Entlang der Grenze',fmt(Math.abs(rate.along))+' mm/Jahr'],['Quer zur Grenze',fmt(Math.abs(rate.normal))+' mm/Jahr'])
    }
  } else if (kind==='microcontinent') {
    const m=frame.impact
    const here=crossSection(block,u,-frame.plates[0].turn)
    heading=(m.attached?m.owner:'Außenplatte')+' · '+id
    name=m.attached?'Angewachsener Block':'Mikrokontinent'
    const belt=collisionBelt(m,probe.local-m.shift,u)
    text=m.attached?(belt?.side==='rear'?'Dieses Gebirge entstand durch Subduktion am neuen Graben. Die Probe bewegt sich mit Noria.':
      'M1 ist an Noria angewachsen. Die Probe bleibt Teil des Blocks und folgt jetzt der Bewegung von Noria.'):
      here.phase==='ocean'?'Dieses kontinentale Fragment liegt auf der Außenplatte. Seine Vorgeschichte vor dem Aufbruch ist offen.':
      here.phase==='forearc'?'Hier blockiert M1 den Graben. Zwischen den kontinentalen Rändern liegt noch Meeresboden.':
      'M1 und der Rand von Noria liegen hier aneinander. Die kontinentale Kruste des Blocks bleibt erhalten.'
    values.push(['Material','Kontinental'],['Fläche',fmt(block.original.area/1000)+' Tsd. km²'],
      ['Erster Kontakt hier',probe.touch==null?'—':years(probe.touch)],['Kollision hier',probe.collision==null?'—':years(probe.collision)],
      ['Im Gebirge',belt?'Ja':'Nein'])
    if (m.attached) values.push(['Angewachsen',years(m.attachedAt)])
  } else if (kind==='suture' || (kind==='trench' && interacting && frame.impact.attached)) {
    const m=frame.impact
    heading='Noria · M1'
    name=m.attached?'Sutur':'Künftige Sutur'
    text=m.attached?'Die Naht zeigt den früheren Kontakt der Kontinente. Beide Seiten bewegen sich gemeinsam, während das Kollisionsgebirge schrumpft.':
      'Diese Naht entsteht erst, wenn der Block mit Noria verbunden ist.'
    values.push(['Akkretion',years(m.attachedAt??birth)])
    if (m.attached) values.push(['Relativbewegung','0 mm/Jahr'],['Gebirge an der Naht',fmt((m.blockArea+m.landArea)/1000)+' Tsd. km²'])
  } else if (kind==='rear') {
    const m=frame.impact
    heading='M1 · Äußerer Rand'
    name=m.opened?(plate.speed?'Neuer Graben':'Ruhender Graben'):m.attached?'Ruhender Rand':'Künftiger Plattenrand'
    text=m.opened?'An dieser Stelle kann alter Ozeanboden unter M1 abtauchen. Die frühere Grenze bleibt als Sutur auf Noria erhalten.':
      m.attached?'Der Antrieb reicht bisher nicht aus, um an diesem Rand neue Subduktion auszulösen.':
      'M1 gehört noch zur Außenplatte. Am äußeren Rand gibt es noch keine Plattengrenze.'
    const when=frame.run.transfer.openedAt
    values.push(['Grabensprung',when===null?'—':years(when)])
    if (m.attached) values.push(['Annäherung',fmt(Math.abs(boundaryMotion(probe,frame.t,frame.run).normal))+' mm/Jahr'],
      ['Abgetaucht',fmt(plate.rearConsumedArea/1000)+' Tsd. km²'])
  } else if (kind==='trench' && interacting && atTrench(-1,u,frame.t,frame.run).phase!=='ocean') {
    const row=crossSection(block,u,-plate.turn)
    heading='Noria · M1'
    name=row.phase==='continent'?'Kollisionszone':'Graben blockiert'
    text='Der widerständige Block hält die Grenze an dieser Stelle fest. Die übrigen Grabenabschnitte können weiter Ozeanboden aufnehmen.'
    values.push(['Breite vor Noria',fmt(row.gap)+' km'],['Verkürzung',fmt(row.shortening)+' km'],
      ['Antrieb wirksam',fmt(plate.speed*RADIUS)+' mm/Jahr'])
  } else if (kind === 'trench') {
    const { velocity, normal, along } = boundaryMotion(probe,frame.t,frame.run)
    heading = 'Oberplatte · ' + plate.fragment.name
    name = plate.speed ? 'Subduktionszone' : 'Ruhender Graben'
    text = !plate.speed
      ? 'Beide Platten ruhen hier. Der Graben nimmt keinen weiteren Boden auf. Vorhandene Gebirge werden langsam abgetragen.'
      : 'Der Graben wandert mit ' + plate.fragment.name + '. Älterer Ozeanboden der Außenplatte taucht unter die Seite mit den blauen Zacken.'
    values.push(['Annäherung',fmt(Math.abs(normal))+' mm/Jahr'], ['Entlang der Grenze',fmt(Math.abs(along))+' mm/Jahr'],
      ['Relativbewegung',fmt(velocity.length())+' mm/Jahr'], ['Hier abgetaucht',size(plate.consumedArea)])
  } else if (kind === 'ridge' || kind === 'transform') {
    const ridge = kind === 'ridge'
    const { velocity, normal, along } = boundaryMotion(probe, frame.t,frame.run)
    heading = !frame.spreading ? 'Ruhende Grenze' : frame.opening || extension ? 'Aktive Grenze' : 'Bruchlinie'
    name = frame.opening || extension ? (ridge ? 'Spreizungsrücken' : 'Transformstörung') : 'Kontinentales Rift'
    text = ridge
      ? 'Die Platten entfernen sich voneinander. Die rote Achse selbst wandert mit ihrer mittleren Geschwindigkeit.'
      : 'Zwischen den Rückenspitzen gleiten die Platten seitlich aneinander vorbei. Hier bildet sich im Modell keine Kruste.'
    if (extension) text = 'Der Rücken setzt sich über den ursprünglichen Kontinentalrand hinaus fort. Auch hier wächst auf beiden Seiten neuer Ozeanboden.'
    if (!frame.spreading) text = 'Noria und Talas stehen. Hier entsteht erst wieder neuer Ozeanboden, wenn sich die Platten trennen.'
    values.push(['Abschnitt', extension ? region : (ridge ? 'R' : 'T') + (segment + 1)],
      ['Weg seit Start',fmt(frame.axisDistance * RADIUS * Math.sqrt(1-u*u))+' km'],
      ['Quer zur Grenze', fmt(Math.abs(normal)) + ' mm/Jahr'], ['Entlang der Grenze', fmt(Math.abs(along)) + ' mm/Jahr'],
      ['Relativbewegung', fmt(velocity.length()) + ' mm/Jahr'])
  } else if (kind === 'trace') {
    const active = frame.t >= birth-1e-8
    heading = 'Spur · T' + (segment + 1)
    name = active ? 'Bruchzone' : 'Noch nicht gebildet'
    text = 'Die gestrichelte Spur verlängert eine Transformstörung. Hier bewegen sich beide Seiten mit derselben Platte.'
    values.push(['Platte', plate.fragment.name], ['Entstehung', years(birth)])
    if (active) values.push(['Alter der Spur', years(Math.max(0,frame.t-birth))], ['Aktive Grenze','Nein'])
  } else if (kind === 'ocean') {
    const active = frame.t >= birth-1e-8
    const band = plate.bands.find(b => b.id === id)
    name = active ? 'Ozeanische Kruste' : 'Noch nicht gebildet'
    heading = 'Probe ' + id + ' · ' + (extension ? region : segment+1)
    text = active
      ? 'Die Probe bewegt sich mit der Platte ' + plate.fragment.name + '. Die helle Kontur markiert ihren Streifen.'
      : 'Die Probe entsteht nach ' + fmt(birth) + ' Mio. Jahren am Rücken. Der Strich über der Zeitachse markiert diesen Zeitpunkt.'
    values.push(['Platte', plate.fragment.name], ['Entstehung', years(birth)])
    if (active) {
      values.push(['Alter der Probe', years(Math.max(0,frame.t-birth))])
      if (band) values.push(['Streifen', fmt(band.older.birth) + '–' + years(band.younger.birth)])
      values.push(['Öffnung bei Bildung', fmt(probe.normal) + ' mm/Jahr'])
    }
  } else if (kind==='continent' && interacting) {
    const row=crossSection(block,u,-plate.turn)
    const belt=collisionBelt(frame.impact,x+plate.turn,u,true)
    heading='Noria · Kontinentalrand'
    name=belt?'Kollisionsgebirge':mountain?'Älterer Gebirgsgürtel':'Kontinentale Kruste'
    text=frame.impact.attached?'Die Verkürzung endete mit der Akkretion. Die Probe folgt der Platte und das bisherige Gebirge wird abgetragen.':
      mountain ? (mountain.growing?'Die Subduktion baut diesen Gürtel auf. Der Block hat den Graben hier noch nicht erreicht.':
      'Der frühere Gebirgsgürtel wird abgetragen. Der Graben nimmt an dieser Stelle keinen neuen Ozeanboden mehr auf.') :
      row.phase==='continent'?'Der Rand von Noria wird gegen M1 gestaucht. Diese Probe folgt der verkürzten Kruste.':
      'Hier hat der Kontinentalrand den Block noch nicht erreicht.'
    const when=frame.run.reached(-1,row.land)
    values.push(['Kollision hier',when===null?'—':years(when)],['Verkürzung',fmt(row.crustal)+' km'],['Im Gebirge',belt || mountain?'Ja':'Nein'])
  } else if (mountain) {
    heading = 'Oberplatte · ' + plate.fragment.name
    name = mountain.growing ? 'Gebirgsbildung' : 'Abtragung'
    text = mountain.growing
      ? 'Die Annäherung am Graben lässt diesen Gürtel wachsen. Seine Breite wird hier entlang des Breitenkreises um die Drehachse gemessen.'
      : 'Am Graben kommt kein neuer Druck hinzu. Der vorhandene Gürtel schrumpft allmählich.'
    values.push(['Platte',plate.fragment.name], ['Breite hier',fmt(mountain.width)+' km'],
      ['Aufbau hier ab',years(probe.uplift)],
      ['Annäherung',fmt(Math.abs(atTrench(side,u,frame.t,frame.run).normal))+' mm/Jahr'])
  } else if (layers.belts && probe.uplift!=null) {
    const earlier=frame.t<probe.uplift
    heading='Oberplatte · '+plate.fragment.name
    name=earlier?'Kontinentale Kruste':'Früherer Gebirgsgürtel'
    text=earlier
      ? 'Der Gebirgsgürtel erreicht diese Stelle erst später. Spiele den Lauf ab, um den Aufbau zu verfolgen.'
      : 'Durch Abtragung ist der Gürtel hier zurückgewichen. Die Probe bleibt auf der Platte.'
    values.push(['Platte',plate.fragment.name],['Erster Aufbau hier',years(probe.uplift)],['Im Gürtel','Nein'])
  } else if (kind==='inherited' && interacting && probe.local<crossSection(block,u,0).C) {
    const row=crossSection(block,u,-plate.turn)
    heading='Noria · Vor dem Kontinent'
    name=row.phase==='continent'?'Rand geschlossen':'Älterer Ozeanboden'
    text=row.phase==='continent'?'Diese Probe ist an der Oberfläche nicht mehr zugänglich. Spule zurück, um sie wieder zu sehen.':
      'Die Probe befindet sich auf der oberen Platte. Wenn der Block den Graben aufhält, wird dieser Streifen schmaler.'
    values.push(['Breite',fmt(row.gap)+' km'],['Schließung',probe.closure==null?'—':years(probe.closure)])
  } else if (kind === 'inherited') {
    heading = 'Platte ' + plate.fragment.name
    name = 'Älterer Ozeanboden'
    text = 'Dieser Boden war beim Aufbruch schon da. Er wandert mit dem Kontinent und füllt auch die Buchten innerhalb derselben Platte.'
    values.push(['Platte',plate.fragment.name],['Alter','Unbekannt'],['Fläche dieses Bodens',size(area(plate.surface.inherited))])
  } else if (kind === 'exterior') {
    const gone = arrival != null && frame.t > arrival+1e-8
    heading = 'Außenplatte'+(id ? ' · '+id : '')
    name = gone ? 'Abgetaucht' : 'Alter Ozeanboden'
    const target = frame.plates.find(p => p.side===probe.toward).fragment.name
    text = gone ? 'Die Probe ist unter '+target+' abgetaucht. Spule zurück, um den früheren Boden zu sehen.'
      : arrival == null ? 'Die Außenplatte ruht im gewählten Bezugssystem. Diese Probe bleibt bis zum Ende des Laufs an der Oberfläche.'
      : 'Die Probe bleibt an ihrem Ort, bis der Graben von '+target+' sie erreicht. Dann taucht sie unter der Platte ab.'
    if (arrival != null) values.push(['Abtauchen',years(arrival)],['Unter',target])
    const material=frame.plates.find(p=>p.side===probe.toward).incoming.find(m=>m.source.id===id)
    const age=probe.formed==null?'Unbekannt':years(Math.min(frame.t,arrival??Infinity)-probe.formed)
    values.push([gone?'Alter beim Abtauchen':'Alter der Probe',age])
    if (material) values.push(['Rest des Streifens',size(material.remainingArea)])
    values.push(['Neu gebildet',size(frame.formedArea)],['Abgetaucht gesamt',size(frame.consumedArea)])
  } else if (kind === 'pole') {
    heading = 'Drehachse'
    name = 'Eulerpol'
    text = 'Hier treffen alle drei Platten zusammen. Am Pol selbst verschwindet die Relativgeschwindigkeit.'
    values.push(['Relativbewegung','0 mm/Jahr'])
  } else {
    heading = frame.opening > 0 ? 'Platte ' + plate.fragment.name : 'Ausgangskontinent'
    const core = kind === 'craton'
    name = core ? 'Kraton ' + plate.fragment.name : 'Kontinentale Kruste'
    text = core ? 'Dieser alte Kern bleibt beim Aufbruch intakt und dreht sich mit seinem Kontinentfragment.'
      : 'Der Kontinentalrand wandert mit der Platte. Sein Umriss beschreibt den Wechsel der Krustenart, keine Küste.'
    values.push(['Fragment', plate.fragment.name], ['Fläche des Fragments', size(area(plate.surface.ring))])
    if (core) values.push(['Davon Kraton',size(area(plate.fragment.craton))])
    values.push(['Alter', 'Unbekannt'])
  }
  el('detailType').textContent = heading
  el('detailName').textContent = name
  el('detailText').textContent = text
  el('values').innerHTML = values.map(([k,v]) => '<dt>'+k+'</dt><dd>'+v+'</dd>').join('')
}

function exitCollision() {
  layers.collision=null
  el('contactPanel').hidden=true
  el('app').classList.remove('colliding','accreting')
  el('collision').setAttribute('aria-pressed',false)
  el('accretion').setAttribute('aria-pressed',false)
}

function locateBlock() {
  const run=frame.run.block ? frame.run : frame.run.withBlock(layers.collision.offset)
  globe.showCollision(run.block,run,layers.collision.accretion)
}

function changeBlock(offset,material=frame.run.material) {
  play(false)
  frame=snapshot(frame.t,new Simulation(frame.run.changes,offset,material))
  lastStrip=null
  if (offset!==null && offset!==layers.collision.offset) {
    layers.collision.offset=offset
    locateBlock()
  }
  invalidate()
}

function selectSection(u) {
  layers.collision.u=u
  invalidate()
}

function showCollision(u,accretion=false,restore=false) {
  simulationOpen(false)
  showLayers(false)
  if (layers.watch) chooseMap(false)
  choose(null)
  const offset=frame.run.blockOffset??layers.collision?.offset??experiment.collision?.offset??
    (accretion?microcontinent.offsetMin:0)
  const material=frame.run.material??(accretion?example:null)
  if ((!frame.impact && !restore) || material!==frame.run.material) {
    frame=snapshot(frame.t,new Simulation(frame.run.changes,offset,material))
    lastStrip=null
  }
  const block=frame.run.block??prepareBlock(offset)
  const selected=accretion && !restore ? block.thresholds[0].u : u??layers.collision?.u??block.thresholds[0].u
  layers.collision={offset,u:Math.min(block.north,Math.max(block.south,selected)),accretion}
  layers.plates=false
  el('app').classList.add('colliding')
  el('app').classList.toggle('accreting',accretion)
  el('contactTitle').textContent=accretion?'M1 und Noria':'Mikrokontinent'
  el('contactPanel').hidden=false
  el('contactPanel').scrollTop=0
  el('collision').setAttribute('aria-pressed',!accretion)
  el('accretion').setAttribute('aria-pressed',accretion)
  el('crust').setAttribute('aria-pressed',false)
  el('plates').setAttribute('aria-pressed',false)
  locateBlock()
  invalidate()
}

function followStrip(id,selection=null,center=true) {
  exitCollision()
  const item=frame.plates.flatMap(p=>p.incoming).find(m=>m.source.id===id)
  if (!item) return
  simulationOpen(false)
  showLayers(false)
  probe=selection
  el('details').hidden=true
  el('tracker').hidden=false
  el('app').classList.add('observing')
  el('subduction').setAttribute('aria-pressed',true)
  el('crust').setAttribute('aria-pressed',false)
  el('plates').setAttribute('aria-pressed',false)
  layers.plates=false
  lastStrip=layers.watch=id
  if (center) globe.locateStrip(item.source)
  invalidate()
}

function chooseMap(plates) {
  if (layers.collision) {
    exitCollision()
    globe.homeView()
  }
  if (layers.watch) {
    layers.watch=null
    el('tracker').hidden=true
    el('app').classList.remove('observing')
    el('subduction').setAttribute('aria-pressed',false)
    choose(null)
    globe.homeView()
  }
  layers.plates = plates
  el('crust').setAttribute('aria-pressed', !plates)
  el('plates').setAttribute('aria-pressed', plates)
  el('ageKey').hidden = plates
  el('plateKey').hidden = !plates
  el('landKey').hidden = plates
  el('oldKey').hidden = plates
  invalidate()
}
el('collision').onclick=()=>showCollision()
el('accretion').onclick=()=>showCollision(null,true)
el('inspectContact').onclick=()=>showCollision(probe.u,!!frame.run.material)
el('subduction').onclick = () => {
  const selected=probe?.kind==='exterior'?probe:null
  const west=frame.plates[0].incoming.filter(m=>m.source.index && m.source.sector===2)
  const next=west.find(m=>m.parts.length)??west[0]
  followStrip(selected?.id??lastStrip??(frame.impact?'WK-A':next.source.id),selected)
}
el('followStrip').onclick=()=>followStrip(probe.id,probe)
el('plates').onclick = () => chooseMap(true)
el('crust').onclick = () => chooseMap(false)

for (const button of document.querySelectorAll('[data-layer]')) {
  button.onclick = () => {
    const key = button.dataset.layer
    layers[key] = !layers[key]
    button.setAttribute('aria-pressed', layers[key])
    button.querySelector('.visibility use').setAttribute('href', layers[key] ? '#eye' : '#off')
    invalidate()
  }
}
el('layerOpen').onclick = () => showLayers(!el('layers').classList.contains('open'))
el('layerClose').onclick = () => showLayers(false)
el('play').onclick = () => play(!playing)
el('restart').onclick = () => seek(0)
el('time').oninput = e => seek(Number(e.target.value))
el('birth').onclick = () => seek(selectedEvent())
el('bay').onclick = () => {
  choose(null)
  globe.northView()
}
el('saveRun').onclick = () => {
  play(false)
  experiment.save(frame,layers)
}
el('save').onclick = () => {
  play(false)
  globe.save()
}
el('dismiss').onclick = () => choose(null)
el('center').onclick = el('return').onclick = () => globe?.homeView()
el('in').onclick = () => globe?.zoomBy(1.25)
el('out').onclick = () => globe?.zoomBy(.8)
el('knowledge').onclick = () => {
  play(false)
  showLayers(false)
  el('info').showModal()
}
el('info').onclick = event => {
  if (event.target !== el('info')) return
  const r = event.target.getBoundingClientRect()
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
    el('info').close()
}
const full = el('fullscreen')
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.addEventListener('fullscreenchange', () => {
  full.title = document.fullscreenElement ? 'Vollbild verlassen' : 'Vollbild'
  full.setAttribute('aria-label',full.title)
})
document.addEventListener('keydown', e => {
  if (el('info').open) return
  if (e.key === 'Escape') {
    if (!el('simulation').hidden) simulationOpen(false)
    else if (el('layers').classList.contains('open')) showLayers(false)
    else if (layers.watch || layers.collision) chooseMap(false)
    else choose(null)
  }
  if (e.code === 'Space' && !e.target.matches('button, select')) {
    e.preventDefault()
    if (!e.repeat) play(!playing)
  }
})
document.addEventListener('visibilitychange', () => { previous = 0 })

try {
  globe = createGlobe(el('stage'), choose, invalidate)
  if (experiment.collision) showCollision(experiment.collision.u,!!experiment.collision.accretion,true)
  else if (experiment.watch) {
    followStrip(experiment.watch)
    if (experiment.showLoss===false) el('showLoss').click()
  } else if (experiment.changes.length) simulationOpen(true)
} catch (error) {
  el('fatal').hidden = false
  console.error(error)
}
invalidate()
