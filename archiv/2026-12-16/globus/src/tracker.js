import { incomingAt, milestones } from './subduction.js'

const el=id=>document.getElementById(id)
const integer=new Intl.NumberFormat('de-DE',{maximumFractionDigits:0})
const decimal=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
const fmt=n=>decimal.format(n)
const km2=n=>n>0 && n<1 ? '< 1 km²' : integer.format(n)+' km²'
const sectorName=['Süd','Mitte','Nord','Polseite','Vor M1','Hinter M1']

export function createTracker({layers,choose,seek,invalidate}) {
  const regions=new Map()
  let initial
  function loadRegions(frame) {
    initial=frame.run.block
    source=null
    regions.clear()
    el('sector').replaceChildren()
    for (const p of frame.plates) for (const {source:s} of p.incoming) {
      const key=s.id.split('-')[0]
      if (!regions.has(key)) {
        regions.set(key,[])
        el('sector').add(new Option(p.fragment.name+' · '+sectorName[s.sector],key))
      }
      regions.get(key).push(s)
    }
  }
  let source,run,events
  const times=[['firstContact','contact'],['firstSplit','split'],['lastContact','consumed']]

  function select(s) {
    const region=s.id.split('-')[0]
    if (source?.sector!==s.sector || source.side!==s.side) {
      el('sector').value=region
      el('strip').replaceChildren(...regions.get(region).map(x=>new Option(x.id,x.id)))
    }
    source=s
    run=null
    el('strip').value=s.id
    el('sourceAge').textContent=s.older===null ? 'Entstehungszeit unbekannt' :
      'Zu Beginn '+(-s.younger)+'–'+(-s.older)+' Mio. Jahre alt'
    el('sourceArea').textContent=km2(s.original.area)
  }

  el('sector').onchange=()=>{
    const options=regions.get(el('sector').value)
    const next=options.find(s=>s.id.slice(3)===source.id.slice(3)) ?? options[0]
    choose(next.id)
  }
  el('strip').onchange=()=>choose(el('strip').value)
  el('locateStrip').onclick=()=>choose(source.id)
  el('showLoss').onclick=()=>{
    layers.showLoss=!layers.showLoss
    el('showLoss').setAttribute('aria-pressed',layers.showLoss)
    el('showLoss').querySelector('use').setAttribute('href',layers.showLoss?'#eye':'#off')
    invalidate()
  }

  function timing(frame) {
    if (frame.run!==run) {
      run=frame.run
      events=milestones(source,run)
      for (const [id,type] of times) {
        const button=el(id)
        const event=events.find(e=>e.type===type)
        button.disabled=event?.t==null
        button.querySelector('time').textContent=button.disabled?'—':fmt(event.t)
        button.title=!event?'Dieser Streifen wird nicht geteilt':
          button.disabled?'In diesem Lauf bis 100 Mio. Jahre nicht erreicht':'Zum Ereignis springen'
        button.onclick=button.disabled?null:()=>seek(event.t)
      }
    }
    for (const [id,type] of times) {
      const t=events.find(e=>e.type===type)?.t
      el(id).classList.toggle('reached',t!=null && frame.t>=t)
    }
  }

  return function update(frame,probe) {
    if (initial!==frame.run.block) loadRegions(frame)
    const plate=frame.plates.find(p=>p.incoming.some(m=>m.source.id===layers.watch))
    const material=plate.incoming.find(m=>m.source.id===layers.watch)
    if (material.source!==source) select(material.source)
    timing(frame)
    const {parts,remainingArea,consumedArea}=material
    const percent=Math.min(100,100*remainingArea/source.original.area)
    const fraction=percent>0 && percent<.05 ? '< 0,1' : consumedArea && percent>99.95 ? '> 99,9' : fmt(percent)
    el('fraction').textContent=fraction+' %'
    el('partCount').textContent=!parts.length ? 'Ganz abgetaucht' : !consumedArea ?
      'Unversehrt' : parts.length===1 ? '1 Restfläche' : parts.length+' Restflächen'
    el('areaBar').style.setProperty('--remaining',percent+'%')
    el('areaBar').setAttribute('aria-valuenow',percent.toFixed(2))
    el('remainingArea').textContent=km2(remainingArea)
    el('lostArea').textContent=km2(consumedArea)
    el('trenchTotal').firstElementChild.textContent=plate.fragment.name+' · gesamt abgetaucht'
    el('trenchTotal').lastElementChild.textContent=fmt(plate.consumedArea/1e6)+' Mio. km²'
    const contact=events[0].t
    let text=!parts.length ? 'Der Streifen ist vollständig unter '+plate.fragment.name+' abgetaucht. Spule zurück, um seine Reste zu verfolgen.' :
      source.shielded && contact!==null ? 'M1 schützt diesen Streifen noch. Erst nach dem Grabensprung kann der Boden hinter M1 abtauchen.' :
      source.shielded ? 'Der Mikrokontinent liegt zwischen diesem Streifen und dem Graben. Er schützt den Boden vor der Subduktion.' :
      !plate.speed ? 'Der Graben ruht. Die verbliebene Kruste altert weiter, ihre Fläche bleibt gleich.' :
      contact===null ? 'Bei dieser Bewegung erreicht der Graben den Streifen bis zum Ende des Laufs nicht.' :
      frame.t<contact ? 'Der blaue Graben nähert sich dem Streifen. Springe zum ersten Kontakt oder lass die Zeit laufen.' :
      !consumedArea ? 'Der Graben berührt den Streifen. Mit der nächsten Bewegung beginnt der Flächenverlust.' :
      layers.showLoss ? 'Die türkisfarbenen Reste liegen an der Oberfläche. Die Schraffur zeigt, wo schon Kruste abgetaucht ist.' :
      'Türkis zeigt die restliche Kruste. Mit dem Auge neben „Abgetaucht“ blendest du die frühere Lage ein.'
    el('watchPoint').hidden=true
    if (probe?.kind==='exterior' && probe.id===source.id) {
      const gone=probe.arrival!=null && frame.t>probe.arrival+1e-8
      const age=Math.min(frame.t,probe.arrival??Infinity)-probe.formed
      const current=!gone && incomingAt([material],probe.local,probe.u)
      const part=current && parts.find(p=>p.id===current.partId)
      text=gone?'Probe abgetaucht. ':part?.parent ? 'Probe in '+part.id+' · '+km2(part.area)+'. ' : 'Gewählte Probe. '
      text+=probe.formed==null?'Alter unbekannt. ':'Alter '+(gone?'beim Abtauchen ':'')+fmt(age)+' Mio. Jahre. '
      if (probe.arrival!=null) {
        el('watchPoint').hidden=false
        el('watchPoint').textContent=(gone?'Probe abgetaucht · ':'Abtauchen bei ')+fmt(probe.arrival)+' Mio. J.'
        el('watchPoint').onclick=()=>seek(probe.arrival)
      } else text+='Bleibt im Modell sichtbar.'
    }
    el('stripInfo').textContent=text
  }
}
