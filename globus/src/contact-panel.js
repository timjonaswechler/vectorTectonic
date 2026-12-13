import { DEG, RADIUS, microcontinent } from './scenario.js'
import { collisionDates, crossSection } from './collision.js'

const el=id=>document.getElementById(id)
const integer=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0})
const decimal=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
const degrees=new Intl.NumberFormat('de-DE',{maximumFractionDigits:2})
const km=n=>n>1e-6 && n<1?'unter 1 km':integer.format(n)+' km'
const km2=n=>n>0 && n<1?'unter 1 km²':integer.format(n)+' km²'
const latitude=u=>Math.asin(u)/DEG
const sectionName=u=>degrees.format(latitude(u))+'° Eulerbreite'

// A latitudinal ruler maps the measured *intervals*, including disconnected
// contacts. The slider picks the same section on the globe in both directions.
function ruler(impact) {
  const {block,lines}=impact
  const toPercent=u=>100*(Math.asin(u)-Math.asin(block.south))*RADIUS/impact.span
  let html=''
  for (const phase of ['forearc','continent']) for (const line of lines[phase]) {
    const left=toPercent(line[0][1]),right=toPercent(line.at(-1)[1])
    html+='<i class="'+phase+'" style="left:'+left+'%;width:'+(right-left)+'%"></i>'
  }
  el('segments').innerHTML=html
}

export function contactPanel({layers,seek,change,locate,section}) {
  const buttons=[...el('collisionTimes').querySelectorAll('button')]
  const range=el('blockOffset'),slice=el('latitude')
  let run,dates,alternative
  range.min=microcontinent.offsetMin
  range.max=microcontinent.offsetMax
  range.oninput=()=>change(range.valueAsNumber)
  el('withBlock').onclick=()=>change(layers.collision.offset)
  el('noBlock').onclick=()=>change(null)
  el('locateBlock').onclick=locate
  slice.oninput=()=>section(Math.sin(slice.valueAsNumber*DEG))
  function updateDates(frame) {
    run=frame.run
    const block=run.block
    el('blockControls').inert=!block
    el('comparison').hidden=!!block
    el('withBlock').setAttribute('aria-pressed',!!block)
    el('noBlock').setAttribute('aria-pressed',!block)
    if (!block) {
      alternative=run.withBlock(layers.collision.offset)
      return
    }
    dates=collisionDates(block,run)
    const first=dates[0]
    const distance=km(first.distance*RADIUS*Math.sqrt(1-first.u**2))
    range.value=block.offset
    range.setAttribute('aria-valuetext',distance)
    el('initialGap').textContent=distance
    slice.min=latitude(block.south)
    slice.max=latitude(block.north)
    for (const button of buttons) {
      const e=dates.find(e=>e.type===button.dataset.trigger)
      button.disabled=e.t===null
      button.querySelector('time').textContent=e.t===null?'—':decimal.format(e.t)
      button.title=e.t===null?'In diesem Lauf bis 100 Mio. Jahre nicht erreicht':'Zum Ereignis bei '+sectionName(e.u)
      button.onclick=()=>{
        if (e.t===null) return
        seek(e.t)
        section(e.u)
        locate()
      }
    }
  }

  // Compare identical input histories at one latitude. Sampling only the
  // two rotations avoids constructing a second globe at every frame.
  function compare(frame,u) {
    const d=-alternative.turn(-1,frame.t)
    const row=crossSection(alternative.block,u,d)
    const radius=RADIUS*Math.sqrt(1-u*u)
    const speed=p=>decimal.format(p.speed*RADIUS)+' mm/J.'
    el('compareTitle').textContent='Querschnitt bei '+sectionName(u)
    el('limitedPath').textContent=km((row.T-row.front)*radius)
    el('freePath').textContent=km(-frame.plates[0].turn*radius)
    el('compressed').textContent=km(row.shortening)
    el('limitedSpeed').textContent=speed(alternative.at(frame.t).plates[0])
    el('freeSpeed').textContent=speed(frame.plates[0])
  }

  return function update(frame) {
    if (frame.run!==run) updateDates(frame)
    const m=frame.impact
    const selected=layers.collision.u
    if (!m) return compare(frame,selected)
    const row=crossSection(m.block,selected,-frame.plates[0].turn)
    slice.value=latitude(selected)
    slice.title=sectionName(selected)
    slice.setAttribute('aria-valuetext',slice.title)
    for (const button of buttons) {
      const e=dates.find(e=>e.type===button.dataset.trigger)
      button.classList.toggle('reached',e.t!==null && frame.t>=e.t-1e-8)
    }
    ruler(m)
    el('connectedSpan').textContent=integer.format(m.connected)+' / '+km(m.span)
    el('blockBelt').textContent=km2(m.blockArea)
    el('landBelt').textContent=km2(m.landArea)
    el('measurement').textContent=row.phase==='ocean'?'Bis zum Graben':row.phase==='forearc'?'Bis zum Kontinentalrand':'Kontinental verkürzt'
    el('measurementValue').textContent=km(row.phase==='ocean'?row.distance:row.phase==='forearc'?row.gap:row.crustal)
    const west=frame.plates[0]
    el('impactInfo').textContent=!west.speed && !m.touching ?
      'Noria ruht. Der Abstand zum Block bleibt gleich, solange der Antrieb gestoppt ist.' :
      !west.speed?'Noria ruht. Die Kontaktzone bleibt bestehen. Bereits aufgebaute Gebirge werden abgetragen.' :
      west.jammed?'Beide Ränder liegen vollständig aneinander. Noria bewegt sich jetzt mit '+decimal.format(100*microcontinent.jammedSpeed)+' % des eingestellten Antriebs.' :
      row.phase==='continent'?'Der Kontinentalrand staucht sich. Auf Noria wächst ein zweiter Gebirgsgürtel. Die Nachbarabschnitte bleiben aktiv.' :
      row.phase==='forearc'?'M1 hält den Graben hier auf. Der Meeresboden vor Noria wird schmaler. Auf M1 wächst der erste Gürtel.' :
      dates[0].t===null?'Bei diesem Antrieb bleibt der Block bis zum Ende des Laufs vor dem Graben.' :
      'Der Graben bewegt sich auf M1 zu. Wähle einen Querschnitt auf dem farbigen Balken oder direkt auf der Karte.'
  }
}
