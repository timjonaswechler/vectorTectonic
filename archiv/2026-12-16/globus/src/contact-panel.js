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
  for (const phase of ['forearc','continent','suture']) for (const line of lines[phase]) {
    const left=toPercent(line[0][1]),right=toPercent(line.at(-1)[1])
    html+='<i class="'+phase+'" style="left:'+left+'%;width:'+(right-left)+'%"></i>'
  }
  el('segments').innerHTML=html
}

export function contactPanel({layers,seek,change,locate,section,material,reset,follow}) {
  const buttons=[...el('contactPanel').querySelectorAll('button[data-trigger]')]
  const sliders=[['basal','basal','basalDistance'],['rear','rearStrength','rearDistance']]
  for (const [key,id] of sliders) {
    const input=el(id)
    input.min=microcontinent[key].min
    input.max=microcontinent[key].max
    input.oninput=()=>material({...run.material,[key]:input.valueAsNumber})
  }
  el('resetMaterial').onclick=reset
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
    const middle=Math.sin((Math.asin(block.north)+Math.asin(block.south))/2)
    dates.push({type:'accretion',t:run.transfer.attachedAt,u:middle},
      {type:'jump',t:run.transfer.openedAt,u:middle})
    const behind=block.incoming.find(item=>item.source.rear && item.source.index)
    el('followRear').querySelector('span').textContent=behind.source.id+' verfolgen'
    el('followRear').onclick=()=>follow(behind.source.id)
    for (const [key,id] of sliders) {
      el(id).value=block[key]
      el(id).setAttribute('aria-valuetext',km(block[key]*block.width))
    }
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
      button.title=e.t===null?'In diesem Lauf bis 100 Mio. Jahre nicht erreicht':
        'Zum Ereignis nach '+decimal.format(e.t)+' Mio. Jahren'
      button.onclick=()=>{
        if (e.t===null) return
        seek(e.t)
        // In the transfer view compare all three events on the same
        // section. The location of the last collision can be a narrow tip.
        if (!layers.collision.accretion) section(e.u)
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
    // After transfer, front follows the suture. Its motion adds just
    // the outer trench's real sweep, excluding the width of M1 itself.
    el('limitedPath').textContent=km((row.T-row.front)*radius)
    el('freePath').textContent=km(-frame.plates[0].turn*radius)
    el('compressed').textContent=km(row.shortening)
    el('limitedSpeed').textContent=speed(alternative.at(frame.t).plates[0])
    el('freeSpeed').textContent=speed(frame.plates[0])
  }

  function transfer(frame) {
    const m=frame.impact,west=frame.plates[0]
    const {block}=m
    const distances={basal:m.continental/m.span,rear:m.deficit*block.kmPerRad}
    for (const [key,,out] of sliders) {
      el(out).textContent=integer.format(distances[key])+' / '+km(block[key]*block.width)
    }
    el('blockOwner').textContent=m.attached?m.owner:'Außenplatte'
    el('oldRelief').textContent=km2(m.blockArea+m.landArea)
    el('rearRelief').textContent=km2(m.rearArea)
    el('rearLoss').textContent=km2(west.rearConsumedArea)
    const future=frame.run.transfer
    el('impactInfo').textContent=m.opened ? (west.speed?
      'Der neue Graben nimmt Ozeanboden auf. M1 zieht mit Noria weiter. Das alte Gebirge an der violetten Sutur wird abgetragen.':
      'Der neue Graben ruht. Die Gebirge an der Sutur und am Graben werden abgetragen.') :
      m.attached ? (!west.factor?'M1 gehört zu Noria. Ohne Antrieb steigt die Belastung am äußeren Rand nicht weiter.':
        future.openedAt===null?'M1 ist angewachsen. Bis zum Ende des Laufs reicht der Antrieb für einen neuen Graben nicht aus.':
        'M1 ist angewachsen. Die violette Naht heißt Sutur. Noria ruht, während der Antrieb den äußeren Rand belastet.') :
      !west.factor?'Norias Antrieb ist gestoppt. Die Verkürzung bleibt gleich und vorhandene Gebirge werden abgetragen.' :
      dates.find(e=>e.type==='joinedRims').t===null?'Bei diesem Startabstand und Antrieb treffen die Ränder bis zum Ende des Laufs nur teilweise oder gar nicht aufeinander.' :
      future.attachedAt===null?'Die Verkürzung reicht bis zum Ende des Laufs nicht aus. Verringere den Startabstand oder die Schwelle für die Ablösung.' :
      west.jammed?'Beide Ränder liegen vollständig aneinander. Die weitere Verkürzung kann M1 von der Außenplatte lösen.' :
      'M1 kann anwachsen, wenn beide Ränder vollständig anliegen und die Kruste genug verkürzt ist. Wähle einen Zeitpunkt im Verlauf.'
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
    if (layers.collision.accretion) return transfer(frame)
    ruler(m)
    el('phases').lastElementChild.textContent=m.attached?'Sutur':'Kollision'
    el('phases').classList.toggle('attached',m.attached)
    el('connectedSpan').textContent=integer.format(m.connected)+' / '+km(m.span)
    el('blockBelt').textContent=km2(m.blockArea)
    el('landBelt').textContent=km2(m.landArea)
    el('measurement').textContent=row.phase==='ocean'?'Bis zum Graben':row.phase==='forearc'?'Bis zum Kontinentalrand':'Kontinental verkürzt'
    el('measurementValue').textContent=km(row.phase==='ocean'?row.distance:row.phase==='forearc'?row.gap:row.crustal)
    const west=frame.plates[0]
    el('impactInfo').textContent=m.attached ?
      'M1 ist mit Noria verbunden. Die Sutur markiert den früheren Kontakt. Unter „Akkretion“ siehst du die Entwicklung am äußeren Rand.' :
      !west.speed && !m.touching ?
      'Noria ruht. Der Abstand zum Block bleibt gleich, solange der Antrieb gestoppt ist.' :
      !west.speed?'Noria ruht. Die Kontaktzone bleibt bestehen. Bereits aufgebaute Gebirge werden abgetragen.' :
      west.jammed?'Beide Ränder liegen vollständig aneinander. Noria bewegt sich jetzt mit '+decimal.format(100*microcontinent.jammedSpeed)+' % des eingestellten Antriebs.' :
      row.phase==='continent'?'Der Kontinentalrand staucht sich. Auf Noria wächst ein zweiter Gebirgsgürtel. Die Nachbarabschnitte bleiben aktiv.' :
      row.phase==='forearc'?'M1 hält den Graben hier auf. Der Meeresboden vor Noria wird schmaler. Auf M1 wächst der erste Gürtel.' :
      dates[0].t===null?'Bei diesem Antrieb bleibt der Block bis zum Ende des Laufs vor dem Graben.' :
      'Der Graben bewegt sich auf M1 zu. Wähle einen Querschnitt auf dem farbigen Balken oder direkt auf der Karte.'
  }
}
