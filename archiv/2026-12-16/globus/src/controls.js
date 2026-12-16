import { snapshot } from './model.js'
import { END, RADIUS, fragments, speeds } from './scenario.js'
import { Simulation } from './simulation.js'

const el=id=>document.getElementById(id)
const format = new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
const fmt = n=>format.format(n)
const colours=['#64d6cb','#f0a070']
const driveName = side=>side<0?'west':'east'

function eventTitle(event) {
  if (event.type==='joined') return 'Teilbecken '+(event.segment+1)+' und '+(event.segment+2)+' verbunden'
  const name=fragments.find(f=>f.side===event.side).name
  const label={
    contact:'Block erreicht Graben', blocked:'Graben vor M1 blockiert', collision:'Kontinentalränder treffen sich',
    joinedRims:'Vollkontakt bremst Noria', accretion:'M1 wächst an', jump:'Grabensprung hinter M1',
    drive:'Antrieb '+fmt(event.drive*RADIUS)+' mm/Jahr',
    started:'Subduktion beginnt', stopped:'Subduktion ruht',
    speed:fmt(event.speed*RADIUS)+' mm/Jahr',
    uplift:'Gebirgsbildung beginnt', erosion:'Abtragung beginnt', rebuilding:'erneute Gebirgsbildung'
  }
  return name+' · '+label[event.type]
}

// Plot whole-Myr samples plus the precise event times and current instant.
// A brief stop and restart between two ticks must still show up in the curve.
// Sampling for the chart is independent of the integration intervals.
function graph(samples,frame) {
  const values=f=>f.plates.map(p=>p.mountainArea/1e6)
  const dates=new Set(frame.events.map(e=>e.t))
  for (let t=0; t<frame.t; t++) dates.add(t)
  dates.add(frame.t)
  const times=[...dates].sort((a,b)=>a-b)
  const data=times.map(t=>{
    if (t===frame.t) return values(frame)
    if (!samples.has(t)) samples.set(t,values(snapshot(t,frame.run)))
    return samples.get(t)
  })
  const max=Math.max(1,Math.ceil(Math.max(...data.flat())*2)/2)
  const x=t=>31+245*t/END, y=v=>76-68*v/max
  let svg='<g stroke="currentColor" stroke-width=".7" opacity=".35">'+
    '<path d="M31 8H276M31 42H276" stroke-dasharray="3 4"/><path d="M31 76H276"/></g>'+
    '<g fill="currentColor" stroke="none" font-family="system-ui,sans-serif" font-size="11">'+
    '<text x="1" y="12">'+fmt(max)+'</text><text x="1" y="79">0</text>'+
    '<text x="31" y="94">0</text><text x="153" y="94" text-anchor="middle">50</text>'+
    '<text x="276" y="94" text-anchor="end">100 Mio. J.</text></g>'
  for (const [j,colour] of colours.entries()) {
    const path=data.map((a,i)=>x(times[i]).toFixed(2)+' '+y(a[j]).toFixed(2)).join(' ')
    svg+='<path d="M'+path+'" stroke="'+colour+'" stroke-width="2.25" fill="none"/>'+
      '<circle cx="'+x(frame.t)+'" cy="'+y(data.at(-1)[j])+'" r="3" stroke="none" fill="'+colour+'"/>'
  }
  return svg
}

export function createControls({open,seek,focus,contact,apply,hold}) {
  const undo=[]
  // Store the compact input history, never copies of the derived geology.
  const remember=run=>undo.push(run.changes)
  const history=new Map()
  let frame, lastRun, lastEvents='', drag
  const drivers=fragments.map((fragment,i)=>{
    const {side,name}=fragment
    const id=driveName(side)
    const row=document.createElement('div')
    row.className='drive'
    row.style.setProperty('--plate',colours[i])
    row.innerHTML='<div class="row"><label for="'+id+'">'+name+'</label><span></span></div>'+
      '<div class="row"><input id="'+id+'" type="range" min="0" max="200" step="5" value="100" '+
      'aria-label="Geschwindigkeit von '+name+'"><button id="'+id+'Stop"></button></div>'
    el('drives').append(row)
    const input=row.querySelector('input'), toggle=row.querySelector('button')
    const value=row.querySelector('span')
    const change=factor=>{
      const time=frame.t
      const next=frame.run.withDrive(time,side,factor)
      if (!drag) remember(frame.run)
      frame=apply(next,time)
    }
    input.onpointerdown=()=>{
      drag={before:frame.run, resume:hold()}
    }
    input.oninput=()=>{
      if (!drag) hold()
      change(input.valueAsNumber/100)
    }
    const finish=()=>{
      if (!drag) return
      if (drag.before!==frame.run) {
        remember(drag.before)
        el('undo').disabled=false
      }
      const {resume}=drag
      drag=null
      resume()
    }
    input.onchange=finish
    input.onpointercancel=finish
    input.onpointerup=finish
    input.onblur=finish
    toggle.onclick=()=>{
      const f=frame.plates[i].factor
      const previous=frame.run.changes.findLast(c=>c.side===side && c.t<=frame.t && c.factor>0)
      change(f===0 ? previous?.factor??1 : 0)
    }
    return p=>{
      input.value=p.factor*100
      const mm=fmt(p.speed*RADIUS)+' mm/Jahr'
      value.textContent=mm
      input.setAttribute('aria-valuetext',p.held || p.jammed?
        'Antrieb '+fmt(p.factor*speeds[i]*RADIUS)+' mm/Jahr, tatsächlich '+mm:mm)
      const label=p.factor?'Stopp':'Start'
      if (toggle.textContent!==label) toggle.textContent=label
      toggle.setAttribute('aria-label',name+(p.factor?' anhalten':' fortsetzen'))
    }
  })
  el('openSim').onclick=()=>open(true)
  el('closeSim').onclick=()=>open(false)
  el('undo').onclick=()=>apply(new Simulation(undo.pop(),frame.run.blockOffset,frame.run.material),frame.t)
  el('clear').onclick=()=>{
    remember(frame.run)
    apply(new Simulation([],frame.run.blockOffset,frame.run.material),frame.t)
  }

  return function update(current) {
    frame=current
    if (frame.run!==lastRun) {
      const changes=frame.run.changes
      // A late intervention cannot change earlier observations. Keep the
      // common prefix while a slider is dragged or a single input is undone.
      if (frame.run.blockOffset!==lastRun?.blockOffset || frame.run.material?.basal!==lastRun?.material?.basal ||
          frame.run.material?.rear!==lastRun?.material?.rear) history.clear()
      const prior=lastRun?.changes??[]
      let i=0
      while (i<prior.length && i<changes.length && prior[i].t===changes[i].t &&
        prior[i].side===changes[i].side && prior[i].factor===changes[i].factor) i++
      const changedAt=Math.min(prior[i]?.t??END,changes[i]?.t??END)
      for (const t of history.keys()) if (t>=changedAt) history.delete(t)
      lastRun=frame.run
      el('editCount').hidden=!changes.length
      el('editCount').textContent=changes.length
      el('interventions').innerHTML=changes.map(c=>{
        const f=c.t/END
        const i=c.side<0 ? 0 : 1
        const title=fragments[i].name+' · Eingriff bei '+fmt(c.t)+' Mio. Jahren'
        return '<button style="left:calc('+f*100+'% + '+(7-14*f)+'px);--plate:'+colours[i]+
          ';top:'+(6*i)+'px" title="'+title+'" aria-label="'+title+'"><i></i></button>'
      }).join('')
      for (const [j,button] of [...el('interventions').children].entries()) {
        button.onclick=()=>seek(changes[j].t)
      }
    }
    if (el('simulation').hidden) return
    const west=frame.plates[0]
    el('brakeNotice').hidden=!west.jammed && !west.held
    el('brakeNotice').textContent=west.held ?
      (west.factor?'Noria ruht. Der Antrieb von '+fmt(west.factor*speeds[0]*RADIUS)+' mm/Jahr belastet den Rand hinter M1.':
        'Antrieb gestoppt. Noria ruht und die Belastung des neuen Randes bleibt gleich.') :
      'Vollkontakt bremst Noria auf 25 % des Antriebs. Die Anzeige zeigt das tatsächliche Tempo.'
    el('undo').disabled=!undo.length
    el('clear').disabled=!frame.run.changes.length
    frame.plates.forEach((plate,i)=>drivers[i](plate))
    el('growthValues').innerHTML=frame.plates.map((p,i)=>
      '<span style="color:'+colours[i]+'">'+p.fragment.name+' '+
      (p.mountainArea>0 && p.mountainArea<5000?'&lt; 0,01':(p.mountainArea/1e6).toFixed(2).replace('.',','))+
      '</span>').join('')
    el('growthChart').innerHTML=graph(history,frame)
    el('growthChart').setAttribute('aria-label','Gebirgsfläche nach '+fmt(frame.t)+' Mio. Jahren in Mio. km². '+
      [...el('growthValues').children].map(node=>node.textContent).join(', '))
    const log=frame.events.slice().reverse().map(e=>
      '<button data-time="'+e.t+'" data-event="'+e.type+'"'+
      (e.type==='uplift'?' data-side="'+e.side+'" title="Zum Ort der ersten Gebirgsbildung"':
         e.distance!==undefined?' data-latitude="'+e.u+'" title="Zum Kollisionsabschnitt"':'')+
      '><time>'+fmt(e.t)+'</time><span>'+eventTitle(e)+'</span></button>').join('') ||
      '<p>Beide Platten ruhen.</p>'
    if (log!==lastEvents) {
      lastEvents=log
      el('events').innerHTML=log
      for (const button of el('events').querySelectorAll('button')) {
        button.onclick=()=>{
          seek(Number(button.dataset.time))
          if (button.dataset.side) focus(Number(button.dataset.side))
          if (button.dataset.latitude) contact(Number(button.dataset.latitude),['accretion','jump'].includes(button.dataset.event))
        }
      }
    }
  }
}
