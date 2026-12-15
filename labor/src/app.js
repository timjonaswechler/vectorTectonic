import { clamp, DEG, R } from './sphere.js'
import { background, camera, paint } from './globe.js'
import { highestDrive, MAX_DRIVE, moveBlock } from './contact.js'
import { number, presets, studies, rasterStudy } from './studies.js'
import { examples, intervene, toggleMotion } from './mountain.js'
import { controls, icon, legend, metrics, syncControls, updateBalance } from './panel.js'
import { drawSection, sampleText } from './draw-section.js'

const $ = id => document.getElementById(id)
const scene = $('scene'), panel = $('controls')
const inputs = new Map([...studies,rasterStudy].map(s=>[s.id,{...s.initial}]))
let study, index, config, model, view, drag, playing=0, lastTime=0
let radius, lastCamera, layer, projection
const home = () => ({lon:0, lat:0, zoom:1, overview:false})

for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML=icon(el.dataset.icon)
$('studies').innerHTML=studies.map((s,i)=>`<a href="#${s.id}"><span>0${i+1}</span>${s.tab}</a>`).join('')

function choose() {
  stop()
  const raster=location.hash==='#rastertest'
  const found=studies.findIndex(s=>raster ? s.id==='gebirgsspur' : location.hash==='#'+s.id)
  index=found<0?2:found
  study=raster?rasterStudy:studies[index]
  config=inputs.get(study.id)
  $('mountainModes').hidden=studies[index].id!=='gebirgsspur'
  for (const button of $('mountainModes').children) {
    button.setAttribute('aria-pressed',String(button.dataset.mode===study.id))
  }
  view=home()
  for (const [i,link] of Array.from($('studies').children).entries()) {
    if (i===index) link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  $('heading').textContent=study.title
  $('question').textContent=study.question
  $('index').textContent=$('guideIndex').textContent=`Versuch 0${index+1} / 04`
  $('guideTitle').textContent=study.title
  $('instructions').innerHTML=`<h3>Zum Ausprobieren</h3><p>${study.trial}</p>
    ${study.controls?'<p>'+study.controls+'</p>':''}
    <h3>Was die Quellen zeigen</h3><p>${study.evidence}</p>
    <h3>Wie das Labor rechnet</h3><p>${study.limits}</p>
    <p class="fine">Ziehe die Karte zum Drehen. Mit Fokus auf der Karte funktionieren auch die Pfeiltasten, +, − und die Pos1-Taste. SVG speichert die aktuelle Ansicht. Die Quellenlinks benötigen Internet.</p>`
  panel.innerHTML=controls(study.id)
  $('overview').hidden=study.id==='drehung'
  calculate()
}

function calculate() {
  model=study.solve(config)
  const info=study.read(model,config)
  $('note').textContent=info.note
  $('status').textContent=info.status
  $('readings').innerHTML=metrics(info.metrics)
  $('legend').innerHTML=legend(info.legend)
  $('balance').hidden=!config.events
  if (config.events) updateBalance($('balance'),model,config)
  $('sectionNav').hidden=!config.section
  scene.classList.toggle('section',Boolean(config.section))
  if (!config.section) scene.setAttribute('aria-label',study.title+' auf der Kugel. Mit den Pfeiltasten drehen, mit Plus und Minus zoomen.')
  syncControls(panel,config,Boolean(playing))
  draw()
}

function draw() {
  const fullWidth=scene.clientWidth, height=scene.clientHeight
  if (!fullWidth || !height) return
  if (config.section) {
    lastCamera=null
    scene.setAttribute('viewBox',`0 0 ${fullWidth} ${height}`)
    const reading=sampleText(model.cut.intervals[config.sample],number)
    $('sampleReading').textContent=reading
    $('prevSample').disabled=config.sample===0
    $('nextSample').disabled=config.sample===model.cut.intervals.length-1
    scene.setAttribute('aria-label','Krustenschnitt, Dicke überhöht. Abschnitt mit Pfeiltasten wählen. '+reading)
    scene.innerHTML='<g id="material">'+drawSection(fullWidth,height,model,number,config.sample)+'</g>'
    return
  }
  const compare=study===rasterStudy && config.control && !view.overview
  const width=compare ? fullWidth/2 : fullWidth
  const frame=study.frame(config)
  const globe=view.overview || study.id==='drehung'
  const margin=width<500 ? 18 : 46
  const usable=Math.max(height-(compare ? (height<420 ? 118:150) : 98),120)
  const fit=globe ? Math.min(width-margin,usable)/2.07 :
    Math.min((width-margin)/frame.spanX,usable/frame.spanY)
  radius=fit*view.zoom
  const lon=frame.lon+view.lon, lat=clamp(frame.lat+view.lat,-1.56,1.56)
  const cam=camera({width,height,lon,lat,radius})
  projection=cam
  const step=radius<420?15:radius<900?10:radius>3500?2:frame.step
  const key=[fullWidth,width,height,radius,lon,lat,step,view.overview].join('/')
  if (key!==lastCamera) {
    scene.setAttribute('viewBox',`0 0 ${fullWidth} ${height}`)
    const paper=background(cam,step)
    const backdrop=compare?`<clipPath id="window"><rect width="${width}" height="${height}"/></clipPath>
      <g id="paper" clip-path="url(#window)">${paper}</g><use href="#paper" x="${width}"/>`:paper
    scene.innerHTML=backdrop+'<g id="material"></g>'
    layer=$('material')
    lastCamera=key
    const scale=[10,20,50,100,200,500,1000,2000,5000].filter(x=>x*radius/R<=85).at(-1) ?? 10
    $('scale').textContent=number(scale)+' km'
    $('scale').style.width=2*radius*Math.sin(scale/(2*R))+'px'
    $('overview').querySelector('span').textContent=view.overview?'Ausschnitt':'Kugel'
    $('overview').setAttribute('aria-pressed',String(view.overview))
    $('zoomIn').disabled=view.zoom>=6
    $('zoomOut').disabled=view.zoom<=0.6
  }
  const detail=!view.overview && view.zoom>0.67
  $('gesture').textContent=detail && study.id==='verformung' ? 'Platte ↔ · Block ↕ · Hintergrund drehen'
    :detail && study.id==='grenze' ? 'Messpunkt ↕ · Hintergrund drehen' : 'Ziehen zum Drehen'
  const render=c=>study.draw(paint(cam),model,detail,c)
  if (compare) {
    const pane=(offset,caption,coarse)=>`<g transform="translate(${offset} 0)" clip-path="url(#window)">
      ${render({...config,coarse})}
      <text x="${width/2}" y="${height<420?63:80}" fill="#f1f6ef" stroke="#173745" stroke-width="4" paint-order="stroke"
        font-size="13" font-weight="600" text-anchor="middle">${caption}</text></g>`
    layer.innerHTML=pane(0,'Vorgabe',false)+pane(width,'Fehler im Süden',true)
      +`<path d="M${width} 0V${height}" stroke="#c1dfdf" opacity=".22"/>`
  } else layer.innerHTML=render(config)
}

function stop() {
  if (playing) {
    cancelAnimationFrame(playing)
    playing=0
    syncControls(panel,config,false)
  }
}

function tick(timestamp) {
  const max=Number($('time').max)
  const step=config.events?160:95
  const advance=Math.floor((timestamp-lastTime)/step)
  if (advance>0) {
    lastTime+=advance*step
    config.time=Math.min(max,config.time+advance)
    if (config.time>=max) stop()
    calculate()
  }
  if (playing) playing=requestAnimationFrame(tick)
}

panel.addEventListener('input',e=>{
  const input=e.target
  if (input.id==='example') {
    config.events=examples[input.value] ?? config.custom
    stop()
    calculate()
    return
  }
  if (['materialA','materialB','dip','spread'].includes(input.id)) {
    config[input.id]=input.id==='spread'?input.checked:input.value
    if (config.materialB==='rigid' && config.dip==='b') config.dip='none'
    stop()
    calculate()
    return
  }
  if (input.tagName!=='INPUT') return
  if (config.events && ['approach','slide','erosion'].includes(input.id)) {
    config.events=config.custom=intervene(config.events,config.time,{[input.id]:input.valueAsNumber})
  } else if (input.id==='shift') Object.assign(config,moveBlock(config,input.valueAsNumber))
  else config[input.id]=input.type==='checkbox'?input.checked:input.valueAsNumber
  // stop() syncs every input from config. Consume the new value first.
  if (input.id==='time') stop()
  if (input.id==='drive') config.peak=Math.max(config.drive,config.peak)
  calculate()
})

$('mountainModes').onclick=e=>{
  const mode=e.target.closest('button')?.dataset.mode
  if (mode) location.hash=mode
}
$('sectionView').onclick=()=>{
  config.section=!config.section
  drag=null
  calculate()
}
$('transect').oninput=e=>{
  config.transect=Number(e.target.value)
  calculate()
}

panel.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if (!button) return
  if (button.dataset.preset) Object.assign(config,presets[button.dataset.preset])
  switch (button.id) {
    case 'halt':
      config.events=config.custom=toggleMotion(config.events,config.time)
      break
    case 'replay':
      stop()
      config.time=0
      lastTime=performance.now()
      playing=requestAnimationFrame(tick)
      break
    case 'play':
      if (playing) stop()
      else {
        if (config.time===Number($('time').max)) config.time=0
        lastTime=performance.now()
        playing=requestAnimationFrame(tick)
      }
      break
    case 'elastic': config.plastic=false; break
    case 'plastic': config.plastic=true; break
    case 'fresh': config.peak=config.drive=0; config.history=[]; break
    case 'unload': config.drive=0; break
    case 'push':
      config.drive=config.drive<highestDrive(config)?highestDrive(config):Math.min(MAX_DRIVE,config.drive+240)
      config.peak=config.drive
      break
  }
  calculate()
})

function zoom(factor) {
  view.zoom=clamp(view.zoom*factor,0.6,6)
  draw()
}
$('zoomIn').onclick=()=>zoom(1.28)
$('zoomOut').onclick=()=>zoom(1/1.28)
$('overview').onclick=()=>{
  view={...home(),overview:!view.overview}
  draw()
}
$('home').onclick=()=>{ view=home(); draw() }
$('reset').onclick=()=>{
  stop()
  Object.assign(config,study.initial)
  view=home()
  calculate()
}
$('about').onclick=()=>{ stop(); $('guide').showModal() }
$('guide').onclick=e=>{
  if (e.target!==$('guide')) return
  const b=e.target.getBoundingClientRect()
  if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) $('guide').close()
}
function onSphere(e) {
  const bounds=scene.getBoundingClientRect()
  return projection.unproject(e.clientX-bounds.left,e.clientY-bounds.top)
}

scene.addEventListener('pointerdown', e=>{
  if (config.section || !e.isPrimary || e.button!==0) return
  scene.setPointerCapture(e.pointerId)
  const key=e.target.closest('[data-grab]')?.dataset.grab
  const start=onSphere(e)
  drag=key && start ? {key,start,initial:config[key]} : {x:e.clientX, y:e.clientY, lon:view.lon, lat:view.lat}
})
scene.addEventListener('pointermove', e=>{
  if (!drag || !scene.hasPointerCapture(e.pointerId)) return
  if (drag.key) {
    const p=onSphere(e)
    if (!p) return
    const {key,start,initial}=drag
    const change=key==='drive' ? R*(Math.atan2(p.x,p.z)-Math.atan2(start.x,start.z))
      : (Math.asin(p.y)-Math.asin(start.y))*(key==='probe'?1/DEG:R)
    // Let the same input clamp and quantise both keyboard and pointer edits.
    const input=$(key)
    input.value=String(initial+change)
    if (input.valueAsNumber!==config[key]) input.dispatchEvent(new Event('input',{bubbles:true}))
    return
  }
  view.lon=drag.lon+(drag.x-e.clientX)/radius
  view.lat=clamp(drag.lat+(e.clientY-drag.y)/radius,-Math.PI/2,Math.PI/2)
  draw()
})
scene.addEventListener('lostpointercapture',()=>{drag=null})
function selectSample(index) {
  config.sample=clamp(index,0,model.cut.intervals.length-1)
  draw()
}
$('prevSample').onclick=()=>selectSample(config.sample-1)
$('nextSample').onclick=()=>selectSample(config.sample+1)
scene.addEventListener('click',e=>{
  const sample=e.target.closest('[data-sample]')
  if (config.section && sample) selectSample(Number(sample.dataset.sample))
})
scene.addEventListener('keydown', e=>{
  if (config.section) {
    const index={ArrowLeft:config.sample-1,ArrowRight:config.sample+1,Home:0,End:model.cut.intervals.length-1}[e.key]
    if (Number.isInteger(index)) {
      e.preventDefault()
      selectSample(index)
    }
    return
  }
  switch (e.key) {
    case 'Home': view=home(); break
    case 'ArrowLeft': view.lon-=4*DEG; break
    case 'ArrowRight': view.lon+=4*DEG; break
    case 'ArrowUp': view.lat=Math.min(1.56,view.lat+4*DEG); break
    case 'ArrowDown': view.lat=Math.max(-1.56,view.lat-4*DEG); break
    case '+': case '=': zoom(1.28); break
    case '-': zoom(1/1.28); break
    default: return
  }
  e.preventDefault()
  draw()
})
$('export').onclick=()=>{
  const svg=scene.cloneNode(true)
  svg.setAttribute('width',scene.clientWidth)
  svg.setAttribute('height',scene.clientHeight)
  const ns='http://www.w3.org/2000/svg'
  const title=document.createElementNS(ns,'title'), desc=document.createElementNS(ns,'desc')
  title.textContent='vectorTectonic · '+study.title+(config.section?' · Querschnitt':'')
  // Only the active history belongs to this snapshot. A different run may
  // still be retained for comparison in the controls.
  const settings={...config}
  delete settings.custom
  desc.textContent=study.read(model,config).metrics.map(m=>m.join(' ')).join(' · ')+' '+JSON.stringify(settings)
  if (config.section) {
    const reading=document.createElementNS(ns,'text')
    reading.setAttribute('x',scene.clientWidth/2)
    reading.setAttribute('y',34)
    reading.setAttribute('text-anchor','middle')
    reading.setAttribute('fill','#ffe09c')
    reading.textContent=$('sampleReading').textContent
    svg.append(reading)
  }
  svg.prepend(title,desc)
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
  const link=document.createElement('a')
  link.download=`Tektonik-0${index+1}-${study.id}${config.section?'-Schnitt':''}.svg`
  link.href=url
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}

window.addEventListener('hashchange',choose)
document.addEventListener('visibilitychange',()=>{ if (document.hidden) stop() })
choose()
new ResizeObserver(draw).observe(scene)
