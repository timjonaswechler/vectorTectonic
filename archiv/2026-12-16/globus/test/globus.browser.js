import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { verifySubduction } from './subduction.browser.js'
import { verifyCollision } from './collision.browser.js'
import { verifyAccretion } from './accretion.browser.js'

const browser = process.env.BROWSER === 'webkit'
  ? await webkit.launch()
  : await chromium.launch()
const errors = [], requests = []
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true })
page.setDefaultTimeout(7500)
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
page.on('request', r => { if (r.url().startsWith('http')) requests.push(r.url()) })
const $ = s => page.locator(s)
const text = s => $(s).innerText()
const draw = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
const seek = async t => {
  await $('#time').evaluate((node,t) => {
    node.value = t
    node.dispatchEvent(new Event('input',{bubbles:true}))
  },t)
  await draw()
}
const click = async s => {
  await $(s).click()
  await draw()
}
const project = async (lon, lat) => {
  // Independent orthographic projection of a known model point in home view.
  // Read only the disk size from the page, never the model or the selected ID.
  const box = await $('#globe').evaluate(svg =>
    svg.querySelector('circle[data-kind="exterior"]').getBoundingClientRect().toJSON())
  const rad = Math.PI/180
  const phi = lat*rad, lambda = (lon-4)*rad, tilt = 14*rad
  const x = Math.sin(lambda)*Math.cos(phi)
  const y = Math.cos(tilt)*Math.sin(phi)-Math.sin(tilt)*Math.cos(lambda)*Math.cos(phi)
  return [box.x+box.width/2*(1+x*Math.cos(tilt)-y*Math.sin(tilt)),
    box.y+box.height/2*(1-x*Math.sin(tilt)-y*Math.cos(tilt))]
}
async function pick(lon,lat) {
  // Send the nearest addressable CSS pixel on both browser engines.
  await page.mouse.click(...(await project(lon,lat)).map(Math.round))
  await draw()
}
async function checkConnector(t) {
  // Both ends of T3 move by 0.06°/Myr. Applying that rotation twice moves
  // the yellow symbol off its actual boundary. Check ink as well as picking.
  const lon = -4.8 + .06*t
  const xy = await project(lon,22)
  const hasGold = await $('#globe').evaluate((svg,[x,y]) => {
    const p = svg.createSVGPoint(), box = svg.getBoundingClientRect()
    p.x = x-box.x
    p.y = y-box.y
    return Array.from(svg.querySelectorAll('path[data-kind="transform"]')).some(path =>
      path.getAttribute('stroke') === '#ffda80' && path.isPointInStroke(p))
  },xy)
  assert.ok(hasGold, 'Transform marker at its actual position at '+t)
  await pick(lon,22)
  assert.equal(await text('#detailName'),'Transformstörung')
  assert.match(await text('#values'),/Quer zur Grenze\s+0 mm\/Jahr/)
}

async function visibleLayout(width,height) {
  await page.setViewportSize({width,height})
  await draw()
  const outside = await page.evaluate(() => {
    const issues = []
    for (const id of ['play','time','speed','restart','in','out','center','plates','crust','ageKey',
      'intro','details','layers','dismiss','birth','knowledge','layerOpen','save','bay','plateKey',
      'openSim','closeSim','saveRun','subduction','sector','strip','firstContact','firstSplit','lastContact',
      'accretion','resetMaterial','basal','rearStrength','fullContact','joinBlock','trenchJump','blockOwner','rearLoss','followRear',
      'collision','blockOffset','blockContact','blockStop','rimCollision','brake','landBelt','blockBelt',
      'latitude','locateBlock','withBlock','noBlock','inspectContact','locateStrip','showLoss','followStrip','watchPoint','west','east','westStop','eastStop','undo','clear','growthValues','growthChart']) {
      const node = document.getElementById(id)
      const r = node.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const panel = node.closest('.guide')
      const bounds = panel ? panel.getBoundingClientRect() : {top:0,bottom:innerHeight}
      if (r.left < -1 || r.right > innerWidth+1 || r.top < bounds.top-1 || r.bottom > bounds.bottom+1)
        issues.push([id, 'clipped', r.toJSON()])
      if (node.matches('button,input,select') && !node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
        issues.push([id,'obscured'])
    }
    if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow')
    return issues
  })
  assert.deepEqual(outside,[],width+'×'+height+' '+JSON.stringify(outside))
}

try {
  await page.goto(new URL('../vectorTectonic.html',import.meta.url).href)
  await draw()
  assert.deepEqual(errors,[])
  assert.equal(await $('#fatal').isVisible(),false)
  assert.ok(await $('#globe').evaluate(svg => svg instanceof SVGSVGElement && svg.viewBox.baseVal.width>500))
  assert.equal(await $('canvas, image, img, foreignObject').count(),0)
  assert.equal(await $('#globe [data-kind="continent"]').count(),2)
  assert.equal(await $('#globe [data-kind="craton"]').count(),2)
  assert.equal(await text('#year'),'0')
  assert.equal(await $('#globe [data-kind="ocean"],#globe [data-kind="belt"]').count(),0)
  await click('#openSim')
  assert.equal(await $('#openSim').getAttribute('aria-expanded'),'true')
  assert.equal(await $('#clear').isDisabled(),true)
  assert.equal(await $('#undo').isDisabled(),true)
  assert.doesNotMatch(await $('#growthChart').innerHTML(),/NaN|Infinity/)
  await click('#westStop')
  await click('#eastStop')
  await seek(80)
  assert.equal(await $('#globe [data-kind="ocean"],#globe [data-kind="belt"],#bewegung path').count(),0)
  assert.equal(await $('#globe [data-kind="quiet"]').count(),3)
  assert.equal(await $('#interventions i').count(),2)
  assert.match(await text('#events'),/Beide Platten ruhen/)
  await click('#bay')
  assert.match(await $('#nordbucht').textContent(),/Graben ruht/)
  assert.match(await $('#nordbucht').textContent(),/Rücken ruht/)
  await click('#return')
  await click('#undo')
  assert.equal(await $('#east').inputValue(),'100')
  assert.equal(await $('#west').inputValue(),'0')
  assert.equal(await $('#Noria [data-kind="belt"]').count(),0)
  assert.ok(await $('#Talas [data-kind="belt"]').count()>0)
  await click('#clear')
  await seek(20)
  assert.equal(await $('#Noria [data-kind="belt"]').count(),0)
  assert.ok(await $('#Talas [data-kind="belt"]').count()>0)
  await click('#events [data-event="uplift"][data-side="1"]')
  const eventTime=Number(await $('#globe').getAttribute('data-time'))
  assert.ok(eventTime>18 && eventTime<19)
  assert.equal(await $('#aufbau').getAttribute('data-plate-name'),'Talas')
  const localWidth=async()=>Number(await $('#aufbau').getAttribute('data-width'))
  assert.ok(await localWidth()<1e-6)
  await seek(35)
  const developed=await localWidth()
  assert.ok(developed>50)
  await click('#eastStop')
  await seek(65)
  assert.ok(await localWidth()<developed)
  assert.match(await $('#aufbau text').textContent(),/Abtragung/)
  const pinned=await $('#globe').evaluate(svg=>{
    const {x,y,width,height}=svg.querySelector('#aufbau circle').getBoundingClientRect()
    const box=svg.getBoundingClientRect()
    return Math.hypot(x+width/2-box.x-box.width/2,y+height/2-box.y-box.height/2)
  })
  assert.ok(pinned<1)
  await click('#undo')
  assert.ok(await localWidth()>developed)
  await click('#return')
  assert.equal(await $('#aufbau').count(),0)
  console.log('✓ Follow the actual first uplift location from zero through growth and erosion')

  await seek(50)
  const area=async()=>$('#growthValues span').evaluateAll(nodes=>nodes.map(el=>
    Number(el.textContent.split(' ').pop().replace(',','.'))))
  const [ww,ee]=await area()
  const west=()=>$('#Noria [data-kind="belt"]').evaluateAll(paths=>paths.map(p=>p.getAttribute('d')))
  const outline=await west()
  await click('#westStop')
  assert.deepEqual(await west(),outline)
  assert.ok(await $('#Noria [data-state="erosion"]').count()>0)
  await seek(80)
  const [w2,e2]=await area()
  assert.ok(w2<ww && e2>ee)
  assert.equal(await $('#interventions i').count(),1)
  assert.deepEqual(JSON.parse(await $('#globe').getAttribute('data-events')),[{t:50,side:-1,factor:0}])
  assert.match(await text('#events'),/Noria · Abtragung beginnt/)
  const graph=await $('#growthChart').innerHTML()
  assert.doesNotMatch(graph,/NaN|Infinity/)
  assert.equal(await $('#growthChart circle').count(),2)
  for (const [w,h] of [[1440,900],[1280,720],[980,590],[940,740],[1010,851],[861,640],[768,820],[390,844],[320,640],[844,390],[844,360],[667,375],[1440,900]]) {
    await visibleLayout(w,h)
  }
  await click('#events button:first-child')
  assert.equal(await text('#year'),'50')
  await seek(49.9)
  assert.equal(await $('#west').inputValue(),'100')
  assert.equal(await $('#globe').getAttribute('data-events'),'[]')
  assert.doesNotMatch(await text('#events'),/Abtragung/)
  await click('#interventions button')
  assert.equal(await $('#globe').getAttribute('data-time'),'50')
  assert.equal(await $('#west').inputValue(),'0')
  await seek(80)
  assert.equal(await $('#growthChart').innerHTML(),graph)
  await click('#westStop')
  await seek(90)
  assert.ok((await area())[0]>w2)
  assert.match(await text('#events'),/erneute Gebirgsbildung/)

  // A run saved after rewinding must retain the user's later intervention.
  // Compare generated geometry, then branch in the reopened document.
  const finalMap=await $('#globe').innerHTML()
  await seek(65)
  const intermediate=await $('#globe').innerHTML()
  const copy=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  const directory=await mkdtemp(join(tmpdir(),'vt-reopen-'))
  copy.on('pageerror',e=>errors.push(e.message))
  copy.on('request',r=>{if(r.url().startsWith('http')) requests.push(r.url())})
  try {
    const [download]=await Promise.all([page.waitForEvent('download'),click('#saveRun')])
    assert.match(download.suggestedFilename(),/Lauf-65\.0-Mio-Jahre\.html$/)
    const file=join(directory,'test.html')
    await download.saveAs(file)
    const content=await readFile(file,'utf8')
    const baked=await page.evaluate(html=>{
      const doc=new DOMParser().parseFromString(html,'text/html')
      return doc.querySelectorAll('#globe path').length
    },content)
    assert.equal(baked,0)
    await copy.goto(pathToFileURL(file).href)
    await copy.waitForSelector('#globe[data-time="65"]')
    assert.equal(await copy.locator('#west').inputValue(),'0')
    assert.equal(await copy.locator('#interventions i').count(),2)
    assert.ok((await copy.locator('#globe').innerHTML())===intermediate,'Reopened material at 65 Myr')
    await copy.locator('#time').evaluate(node=>{
      node.value='90'
      node.dispatchEvent(new Event('input',{bubbles:true}))
    })
    await copy.waitForSelector('#globe[data-time="90"]')
    assert.equal(await copy.locator('#west').inputValue(),'100')
    assert.ok((await copy.locator('#globe').innerHTML())===finalMap,'Replayed material at 90 Myr')
    await copy.locator('#eastStop').click()
    await copy.waitForSelector('#eastStop[aria-label="Talas fortsetzen"]')
    assert.equal(await copy.locator('#interventions i').count(),3)
    assert.equal(await $('#interventions i').count(),2)
    assert.equal(await $('#east').inputValue(),'100')
  } finally {
    await copy.close()
    await rm(directory,{force:true,recursive:true})
  }
  console.log('✓ Reopen a self-contained experiment, retain later inputs and branch without affecting the original')
  await seek(90)
  await click('#undo')
  assert.equal(await $('#west').inputValue(),'0')
  await click('#clear')
  assert.equal(await $('#interventions i').count(),0)
  assert.equal(await $('#west').inputValue(),'100')
  console.log('✓ Dynamic growth, erosion, restart, rewind, event log and controls in all viewport sizes')

  await seek(0)
  await $('#east').focus()
  await page.keyboard.press('End')
  await draw()
  assert.equal(await $('#east').inputValue(),'200')
  await seek(10)
  assert.ok(await $('#Talas [data-kind="belt"]').count()>0)
  await click('#undo')
  assert.equal(await $('#Talas [data-kind="belt"]').count(),0)
  const slider=await $('#west').boundingBox()
  await page.mouse.move(slider.x+slider.width/2,slider.y+slider.height/2)
  await page.mouse.down()
  await page.mouse.move(slider.x+slider.width*.83,slider.y+slider.height/2,{steps:5})
  await page.mouse.up()
  await draw()
  assert.ok(Number(await $('#west').inputValue())>140)
  assert.equal(await $('#interventions i').count(),1)
  await click('#undo')
  assert.equal(await $('#west').inputValue(),'100')
  assert.equal(await $('#interventions i').count(),0)
  await click('#closeSim')
  await seek(70)
  await pick(61.88,6)
  assert.equal(await text('#detailName'),'Gebirgsbildung')
  assert.match(await text('#values'),/Breite hier/)
  assert.equal(await text('#birth'),'Zum ersten Aufbau hier')
  await click('#birth')
  const start=Number(await $('#globe').getAttribute('data-time'))
  assert.ok(start>18 && start<70)
  await seek(0)
  assert.equal(await text('#detailName'),'Kontinentale Kruste')
  await seek(70)
  assert.equal(await text('#detailName'),'Gebirgsbildung')
  await click('[data-layer="belts"]')
  assert.equal(await text('#detailName'),'Kontinentale Kruste')
  assert.equal(await $('#birth').isVisible(),false)
  await click('[data-layer="belts"]')
  await click('#dismiss')
  console.log('✓ Keyboard and pointer interventions, local onset and material tracking')
  assert.equal(await $('#globe [data-kind="ocean"]').count(),28)
  assert.ok(await $('#Noria [data-kind="belt"]').count()>0)
  assert.ok(await $('#Talas [data-kind="belt"]').count()>0)
  assert.equal(await $('#globe [data-kind="trench"]').count(),2)
  assert.equal(await text('#year'),'70')

  // Query both geometry and UI at the exact positions of the northern margin.
  await click('#bay')
  assert.equal(await $('#nordbucht text').count(),2)
  await click('[data-layer="origin"]')
  assert.equal(await $('#ausgangslage path').count(),10)
  const [download] = await Promise.all([page.waitForEvent('download'),click('#save')])
  const source = await readFile(await download.path(),'utf8')
  assert.match(download.suggestedFilename(),/70\.0-Mio-Jahre\.svg$/)
  assert.doesNotMatch(source,/<(image|foreignObject|canvas|script)\b|data:image|NaN|Infinity/i)
  const exported = await page.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml,'image/svg+xml')
    return {
      valid: !doc.querySelector('parsererror'),
      filenames: Array.from(doc.querySelectorAll('g[data-plate]')).map(g=>g.id),
      rings: Array.from(doc.querySelectorAll('path[data-kind="continent"]')).map(p=>p.getAttribute('d')),
      label: doc.querySelector('#nordbucht text')?.textContent,
      bands: doc.querySelectorAll('[data-kind="ocean"]').length,
      ids: Array.from(doc.querySelectorAll('[id]')).map(n=>n.id)
    }
  },source)
  assert.equal(exported.valid,true)
  assert.deepEqual(exported.filenames,['Noria','Talas'])
  assert.deepEqual(exported.rings,await $('#globe [data-kind="continent"]').evaluateAll(paths=>paths.map(p=>p.getAttribute('d'))))
  assert.ok(exported.rings.every(d=>d.startsWith('M') && d.endsWith('Z')))
  assert.equal(new Set(exported.ids).size,exported.ids.length)
  assert.equal(exported.bands,28)
  assert.equal(exported.label,'Alter Boden taucht ab')
  await click('[data-focus="ridge"] text')
  assert.equal(await text('#detailName'),'Spreizungsrücken')
  assert.match(await text('#values'),/Weg seit Start/)
  await click('#dismiss')
  await click('[data-focus="trench"] text')
  assert.equal(await text('#detailName'),'Subduktionszone')
  await click('#dismiss')
  await click('#return')
  await click('[data-layer="origin"]')
  console.log('✓ Editable SVG export, source contours and close-up of both active boundaries')

  await seek(0)
  await pick(-27,53)
  assert.equal(await text('#detailName'),'Älterer Ozeanboden')
  await seek(70)
  assert.equal(await text('#detailName'),'Älterer Ozeanboden')
  assert.match(await text('#values'),/Noria/)
  await pick(-10,68)
  assert.equal(await text('#detailName'),'Ozeanische Kruste')
  assert.match(await text('#detailType'),/Nord/i)
  await click('#birth')
  assert.match(await text('#values'),/Alter der Probe\s+0 Mio/)
  await seek(0)
  await pick(-53.2,58)
  assert.equal(await text('#detailName'),'Alter Ozeanboden')
  assert.equal(await text('#birth'),'Zum Abtauchen')
  await click('#birth')
  const crossing = Number(await $('#time').inputValue())
  assert.ok(Math.abs(crossing-80)<2,'Trench crossing at nearest pixel: '+crossing)
  await seek(crossing+1)
  assert.equal(await text('#detailName'),'Abgetaucht')
  assert.equal(await $('#probe').count(),0)
  await seek(crossing-1)
  assert.equal(await $('#probe').count(),1)
  await seek(80)
  await pick(-53.2,58)
  assert.equal(await text('#detailName'),'Subduktionszone')
  assert.match(await text('#values'),/Annäherung/)
  await seek(70)
  await click('#dismiss')
  console.log('✓ Bay floor, new northern ocean, old exterior, trench and reversible subduction')

  await checkConnector(70)
  await click('#dismiss') // a selected probe covers the middle of the symbol
  await seek(100)
  await checkConnector(100)
  await pick(-8,22)
  assert.equal(await text('#detailName'),'Bruchzone')
  await click('#birth')
  assert.match(await text('#values'),/Alter der Spur\s+0 Mio/)
  await seek(70)
  await pick(5.4,14)
  assert.equal(await text('#detailName'),'Spreizungsrücken')
  assert.doesNotMatch(await text('#values'),/Quer zur Grenze\s+0 mm/)
  console.log('✓ Visible ridge, transform and inherited trace match their physical positions')

  await pick(-2,14)
  assert.equal(await text('#detailName'),'Ozeanische Kruste')
  assert.match(await text('#values'),/Noria/)
  const id = await text('#detailType')
  const original = await text('#values')
  await click('#plates')
  assert.equal(await $('#plateKey').isVisible(),true)
  assert.equal(await text('#detailType'),id)
  await click('#crust')
  await click('#birth')
  assert.match(await text('#values'),/Alter der Probe\s+0 Mio/)
  await click('#restart')
  assert.equal(await text('#year'),'0')
  assert.equal(await text('#detailName'),'Noch nicht gebildet')
  await seek(70)
  assert.equal(await text('#values'),original)
  console.log('✓ Material identity across birth, rewind, seek and map switches')

  for (const [w,h] of [[1728,891],[1680,900],[1440,900],[1280,720],[1000,620],[861,886],[768,820],[390,844],[320,640],[844,390]]) {
    await visibleLayout(w,h)
  }
  await visibleLayout(390,844)
  await click('#dismiss')
  await click('#layerOpen')
  assert.ok(await $('#layers').isVisible())
  await click('[data-layer="grid"]')
  await click('#layerClose')
  assert.ok(!await $('#layers').isVisible())
  await visibleLayout(1366,768)
  for (const key of ['motion','cores','belts','origin','grid','age','edges','labels']) {
    const layer = '[data-layer="'+key+'"]'
    const state = await $(layer).getAttribute('aria-pressed')
    await click(layer)
    assert.notEqual(await $(layer).getAttribute('aria-pressed'),state)
    await click(layer)
  }
  console.log('✓ Narrow/desktop layouts, layers and age legend')

  // Noria's anchor is at -24° before its 11.55° westward rotation.
  await pick(-35.55,25)
  assert.equal(await text('#detailName'),'Kraton Noria')
  await page.keyboard.press('Escape')
  // Zoom over the selected core, keeping the same geographic point under
  // the pointer. The vector outline must be reprojected beyond 4x.
  const cursor = await project(-35.55,25)
  const before = await $('#Noria [data-kind="continent"]').getAttribute('d')
  for (let i=0; i<7; i++) {
    await $('#globe').evaluate((node,[x,y]) => node.dispatchEvent(new WheelEvent('wheel',
      {clientX:x,clientY:y,deltaY:-100,cancelable:true})),cursor)
  }
  await draw()
  const after = await $('#Noria [data-kind="continent"]').getAttribute('d')
  assert.notEqual(after,before)
  await page.mouse.click(...cursor)
  await draw()
  assert.equal(await text('#detailName'),'Kraton Noria')
  await click('#dismiss')
  await click('#center')
  const originalWidth = (await $('.halo').boundingBox()).width
  await click('#in')
  assert.ok((await $('.halo').boundingBox()).width > originalWidth)
  await click('#out')
  await click('#center')
  assert.equal((await $('.halo').boundingBox()).width,originalWidth)
  const center = await project(4,14)
  await page.mouse.move(...center)
  await page.mouse.down()
  await page.mouse.move(center[0]+300,center[1]+35,{steps:5})
  await page.mouse.up()
  assert.ok(!await $('#details').isVisible())
  await pick(-2,14)
  assert.notEqual(await text('#detailName'),'Ozeanische Kruste')
  await click('#center')
  await pick(-2,14)
  assert.equal(await text('#detailName'),'Ozeanische Kruste')
  await click('#dismiss')
  await click('#knowledge')
  assert.ok(await $('#info').isVisible())
  await page.keyboard.press('Escape')
  assert.ok(!await $('#info').isVisible())
  console.log('✓ Drag, zoom, reset, craton picking, keyboard and sources')

  await verifySubduction({page,click,seek,pick,draw,visibleLayout})
  await verifyCollision({page,click,seek,pick,draw,visibleLayout})
  await verifyAccretion({page,click,seek,draw,visibleLayout})

  // Stop the moving margin during playback. Its exact event time, even
  // between slider ticks, must remain addressable while the clock runs.
  await seek(50)
  await click('#openSim')
  await click('#play')
  await page.waitForFunction(()=>Number(document.querySelector('#globe').dataset.time)>50.02)
  await click('#westStop')
  const dynamic=JSON.parse(await $('#globe').getAttribute('data-events'))[0]
  assert.ok(dynamic && dynamic.t>50 && dynamic.t<100,
    'Stopping during playback should record an intervention at '+await text('#year')+' Myr')
  assert.equal(await $('#play').getAttribute('aria-label'),'Pause')
  await page.waitForFunction(t=>Number(document.querySelector('#globe').dataset.time)>t+.25,dynamic.t)
  await click('#interventions button')
  assert.equal(Number(await $('#globe').getAttribute('data-time')),dynamic.t)
  assert.equal(await $('#play').getAttribute('aria-label'),'Abspielen')
  await click('#clear')
  await click('#closeSim')
  await seek(100)
  await $('#speed').selectOption('4')
  await $('#play').click()
  await page.waitForFunction(() => Number(document.getElementById('time').value) < 80 &&
    Number(document.getElementById('time').value) > 0)
  await click('#play')
  assert.equal(await $('#play').getAttribute('aria-label'),'Abspielen')
  await seek(99.9)
  await $('#play').click()
  await page.waitForFunction(() => document.getElementById('play').getAttribute('aria-label')==='Abspielen')
  assert.equal(await text('#year'),'100')
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('✓ Offline playback, speed, end and replay without errors')
} finally {
  if (errors.length) console.log(errors)
  await browser.close()
}
