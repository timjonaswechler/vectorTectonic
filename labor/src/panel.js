import { highestDrive, MAX_DRIVE, MAX_SHIFT } from './contact.js'
import { number, presets } from './studies.js'
import { END_TIME, examples, forcing } from './mountain.js'
import { materials } from './collision.js'

const icons = {
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  globe:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M3 12H21M12 3C6 8 6 16 12 21C18 16 18 8 12 3',
  minus:'M5 12H19', plus:'M5 12H19M12 5V19',
  centre:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  reset:'M4 10A8.4 8.4 0 1 1 6 18M4 4V10H10',
  drag:'M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M18 8L22 12L18 16M6 8L2 12L6 16',
  download:'M12 3V15L7 10M12 15L17 10M4 15V20H20V15',
  eye:'M2 12Q12 -2 22 12Q12 26 2 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  close:'M5 5L19 19M5 19L19 5', play:'M7 4L20 12L7 20Z', pause:'M8 5V19M16 5V19',
  unload:'M19 12H5M11 6L5 12L11 18', push:'M5 12H19M13 6L19 12L13 18'
}
export function icon(name) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
}

function range(key, label, min, max, step, unit) {
  return `<div class="range">
    <div><label for="${key}">${label}</label><output for="${key}"></output></div>
    <input id="${key}" type="range" min="${min}" max="${max}" step="${step}" data-unit="${unit}">
  </div>`
}
const check = (label,id='control') => `<label class="check"><input type="checkbox" id="${id}">${label}</label>`
const action = (id,label,symbol) => `<button type="button" id="${id}">${symbol?icon(symbol):''}${label}</button>`
const time = max => `<div class="transport">${range('time','Zeit',0,max,1,'Mio. Jahre')}${action('play','', 'play')}</div>`

function rockPicker(key) {
  const options=Object.entries(materials).filter(([,m])=>!m.rigid || key==='B')
  return `<label><span>Platte ${key}</span><select id="material${key}">
    ${options.map(([id,m])=>`<option value="${id}">${m.label}</option>`).join('')}
  </select></label>`
}

export function controls(id) {
  switch (id) {
    case 'drehung': return time(80)
      +range('speed','Drehtempo',-60,60,1,'mm/Jahr')
      +range('lat','Breite des Eulerpols',-90,90,1,'°')
      +range('lon','Länge des Eulerpols',-90,90,1,'°')
    case 'grenze': return `<div class="presets">${Object.keys(presets).map(name=>`<button data-preset="${name}">${name}</button>`).join('')}</div>`
      +range('probe','Messpunkt',-20,20,1,'°')
      +range('bend','Wölbung der Grenze',-16,16,1,'°')
      +`<div class="twins">${range('bearingA','Richtung A',-180,180,5,'°')}${range('bearingB','Richtung B',-180,180,5,'°')}
        ${range('speedA','Tempo A',0,60,1,'mm/Jahr')}${range('speedB','Tempo B',0,60,1,'mm/Jahr')}</div>
        <div class="fine">0° nach Osten · 90° nach Norden</div>`
    case 'verformung': return `<div class="load">${range('drive','Vorschub',0,MAX_DRIVE,30,'km')}
      <div class="actions">${action('unload','Entlasten','unload')}${action('push','Vorschieben','push')}</div></div>`
      +range('coupling','Kopplungslänge',0,1440,30,'km')
      +range('shift','Lage des Blocks',-MAX_SHIFT,MAX_SHIFT,30,'km')
      +`<div class="material"><span>Material</span><div class="segmented" role="group" aria-label="Material">
      <button id="elastic">Elastisch</button><button id="plastic">Fließgrenze 8 %</button></div>
      <div class="history"><span id="peak"></span><button id="fresh">Neu beginnen</button></div></div>`
      +check('Rand ohne Kopplung einblenden')
    case 'gebirgsspur': return `<label class="compare">Vergleich
      <select id="example">
        <option value="oblique">Schräg</option>
        <option value="frontal">Frontal</option>
        <option value="tangent">Ab Kontakt nur gleiten</option>
        <option value="custom" disabled>Eigener Lauf</option>
      </select></label>`
      +'<div class="playback">'+time(END_TIME)
      +'<div class="actions">'+action('replay','Von vorn','reset')+action('halt','Platten anhalten')+'</div></div>'
      +`<div class="rocks">
        <div class="fine">Für den gesamten Lauf</div>
        <div class="pair">${rockPicker('A')}${rockPicker('B')}</div>
        <label class="base">Gleitfläche
          <select id="dip">
            <option value="none">Keine</option>
            <option value="b">B kann unter A</option>
            <option value="a">A kann unter B</option>
          </select>
        </label>
        <div class="checks">${check('Seitlicher Transport','spread')}${check('Startumrisse','trails')}</div>
      </div>`
      +'<div id="changeTime" class="fine"></div>'
      +range('approach','Annäherung',0,12,1,'mm/Jahr')
      +range('slide','Gleiten von B',-10,10,5,'mm/Jahr')
      +range('erosion','Abtrag pro Mio. Jahre',0,6,0.5,'%')
    case 'rastertest': return time(130)
      +range('end','Wachstum im Süden',0,100,1,'Mio. Jahre')
      +range('spacing','Messabstand',20,360,10,'km')
      +range('phase','Raster verschieben',0,100,1,'%')
      +check('Raster mit Vorgabe vergleichen')
  }
}

function value(input,n) {
  const unit = input.dataset.unit
  if (input.id==='shift') return n ? number(Math.abs(n))+' km '+(n>0?'Nord':'Süd') : 'Mitte'
  if (input.id==='probe') return n ? Math.abs(n)+'° '+(n>0?'Nord':'Süd') : 'Äquator'
  if (input.id==='slide') return number(Math.abs(n))+' mm/Jahr'+(n>0?' Nord':n<0?' Süd':'')
  if (input.id==='erosion') return number(n,1)+' %'
  return number(n)+(unit==='°'?'':' ')+unit
}

function pressed(el, state) {
  el.setAttribute('aria-pressed',String(state))
}

export function syncControls(panel, config, playing) {
  const rates=config.events ? forcing(config.events,config.time) : null
  if (rates) {
    for (const id of ['materialA','materialB','dip']) panel.querySelector('#'+id).value=config[id]
    panel.querySelector('#spread').parentElement.title='Die Oberkruste kann bei bleibender Stauchung seitlich ausweichen. Wirkt ab Beginn.'
    panel.querySelector('#trails').disabled=config.section
    panel.querySelector('#dip option[value="b"]').disabled=config.materialB==='rigid'
    const example=panel.querySelector('#example')
    example.querySelector('[value="custom"]').disabled=!config.custom
    example.value=Object.keys(examples).find(id=>examples[id]===config.events) ?? 'custom'
    const finished=config.time===END_TIME
    panel.querySelector('#changeTime').textContent=finished?'Lauf beendet. Spule für einen Eingriff zurück.':
      'Ab '+number(config.time)+' Mio. Jahren · '+(playing?'Die Zeit läuft':'Mit ▶ die Zeit starten')
    panel.querySelector('#halt').disabled=finished
    panel.querySelector('#halt').textContent=rates.approach || rates.slide?'Platten anhalten':'Weiterbewegen'
    panel.querySelector('#halt').title=rates.approach || rates.slide ?
      'Beide Geschwindigkeiten auf null setzen. Die Uhr läuft unabhängig davon.' :
      'Die vorherigen Geschwindigkeiten wiederherstellen.'
    panel.querySelector('#replay').title='Diesen Lauf mit allen Eingriffen von Anfang an abspielen'
  }
  for (const input of panel.querySelectorAll('input')) {
    if (input.type==='checkbox') {
      input.checked=config[input.id]
      continue
    }
    const n=input.id==='time' || !rates ? config[input.id] : rates[input.id]
    if (rates && input.id!=='time') input.disabled=config.time===END_TIME
    input.value=String(n)
    const display=value(input,n)
    input.setAttribute('aria-valuetext',display)
    input.parentElement.querySelector('output').value=display
    input.style.setProperty('--value', (n-input.min)/(input.max-input.min)*100+'%')
  }
  for (const preset of panel.querySelectorAll('[data-preset]')) {
    const params=presets[preset.dataset.preset]
    pressed(preset,Object.entries(params).every(([key,v])=>v===config[key]))
  }
  const play=panel.querySelector('#play')
  if (play) {
    play.innerHTML=icon(playing?'pause':'play')
    play.title=playing?'Zeit pausieren':'Zeit abspielen'
    play.setAttribute('aria-label',playing?'Pause':'Abspielen')
  }
  if ('drive' in config) {
    pressed(panel.querySelector('#plastic'),config.plastic)
    pressed(panel.querySelector('#elastic'),!config.plastic)
    panel.querySelector('#peak').textContent='Bisher bis '+number(highestDrive(config))+' km'
    panel.querySelector('#unload').disabled=config.drive===0
    panel.querySelector('#push').disabled=config.drive===MAX_DRIVE
    panel.querySelector('#fresh').disabled=highestDrive(config)===0
  }
}

export function updateBalance(element,model,config) {
  const {a,b,km}=model.cut
  const lengths=[a.z-a.under,a.under+b.under,b.z-b.under]
  const total=a.z+b.z
  element.querySelector('#amountA').textContent='A · '+number(km.a.shortening)+' km'
  element.querySelector('#amountB').textContent='B · '+number(km.b.shortening)+' km'
  element.querySelector('.distribution').title='Stauchung von A und B am gewählten Schnitt. Unterschiebung wird getrennt gezählt.'
  const overlap=element.querySelector('#overlap')
  overlap.hidden=!lengths[1]
  overlap.textContent=(a.under?'A unter B':'B unter A')+' · '+(km.under?number(km.under):'<1')+' km'
  for (const [i,bar] of Array.from(element.querySelectorAll('.shares i')).entries()) {
    bar.style.width=(total?100*lengths[i]/total:0)+'%'
  }
  element.querySelector('#transect').value=String(config.transect)
  const toggle=element.querySelector('#sectionView')
  toggle.textContent=config.section?'Zur Karte':'Querschnitt'
  pressed(toggle,config.section)
}

export function legend(entries) {
  return entries.map(([color,label,palette])=>{
    const swatch=palette ? `<i class="scale">${palette.map(c=>`<b style="background:${c}"></b>`).join('')}</i>`
      : color.startsWith('#') ? `<i style="background:${color}"></i>` : `<i class="${color}"></i>`
    return `<span>${swatch}${label}</span>`
  }).join('')
}

export function metrics(entries) {
  return entries.map(([label,value,unit])=>
    `<div><dt>${label}</dt><dd>${value}<small>${unit}</small></dd></div>`).join('')
}
