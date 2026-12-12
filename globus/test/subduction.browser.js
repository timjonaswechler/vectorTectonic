import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function verifySubduction({page,click,seek,pick,draw,visibleLayout}) {
  const $=s=>page.locator(s)
  const value=s=>$(s).textContent()
  const living=id=>'#globe path[data-kind="outer-crust"][data-source="'+id+'"]'
  const retired='#globe path[data-kind="subducted"]'
  const metadata=()=>$('#krustenbilanz').evaluate(node=>({...node.dataset}))
  const t=async()=>Number(await $('#globe').getAttribute('data-time'))
  const choose=async(id,key)=>{
    await $(id).selectOption(key)
    await draw()
  }
  await visibleLayout(1440,900)
  await click('#center')
  await seek(0)
  await pick(-54.5,49)
  assert.match(await value('#detailType'),/W3-01/)
  assert.match(await value('#values'),/Alter der Probe/)
  await visibleLayout(568,359)
  assert.equal(await $('#ageKey').isVisible(),false)
  await click('#followStrip')
  await visibleLayout(568,359)
  await visibleLayout(320,640)
  await visibleLayout(1440,900)
  assert.equal(await $('#subduction').getAttribute('aria-pressed'),'true')
  assert.equal(await $('#sector').inputValue(),'W3')
  assert.equal(await $('#strip').inputValue(),'W3-01')
  assert.equal(await value('#fraction'),'100 %')
  assert.equal(await $(living('W3-01')).count(),1)
  assert.equal(await $(retired).count(),0)
  await click('#watchPoint')
  const impact=await t()
  assert.ok(impact>27 && impact<33)
  assert.equal(await $('#probe').count(),1)
  await seek(impact+1)
  assert.equal(await $('#probe').count(),0)
  assert.match(await value('#stripInfo'),/Probe abgetaucht/)
  assert.match(await value('#watchPoint'),/Probe abgetaucht/)
  assert.equal(await $(living('W3-01')).count(),1)
  await seek(impact-1)
  assert.equal(await $('#probe').count(),1)
  // A changed drive can make a point unreachable. Restarting it later
  // shifts the point's arrival without displacing or replacing the sample.
  await seek(20)
  await click('#openSim')
  await click('#westStop')
  await click('#closeSim')
  assert.equal(await $('#watchPoint').isVisible(),false)
  await seek(82)
  assert.equal(await $('#probe').count(),1)
  await seek(30)
  await click('#openSim')
  await click('#westStop')
  await click('#closeSim')
  await click('#watchPoint')
  assert.ok(Math.abs(await t()-impact-10)<1e-7)
  await click('#openSim')
  await click('#clear')
  await click('#closeSim')
  assert.match(await value('#stripInfo'),/Probe abgetaucht/)
  await click('#locateStrip')
  await click('#firstContact')
  const first=await t()
  assert.ok(first>13 && first<14)
  assert.equal(await $(retired).count(),0)
  await click('#firstSplit')
  const split=await t()
  assert.ok(split>44 && split<45)
  assert.equal(await $(living('W3-01')).count(),2)
  await seek(50)
  assert.equal(await value('#partCount'),'2 Restflächen')
  assert.equal(await $('#globe [data-kind="fragment-label"]').count(),2)
  await click('#layerOpen')
  await click('[data-layer="labels"]')
  assert.equal(await $('#globe [data-kind="fragment-label"]').count(),0)
  assert.equal(await $(living('W3-01')).count(),2)
  await click('[data-layer="labels"]')
  await click('#layerClose')
  assert.equal(await $('#tracker').isVisible(),true)
  assert.equal(await value('#fraction'),'50,1 %')
  const current=await metadata()
  assert.ok(Math.abs(+current.consumed + +current.remaining - current.original)<1e-6)
  assert.ok(await $(retired).count()>0)
  await click('#showLoss')
  assert.equal(await $(retired).count(),0)
  assert.equal(await $(living('W3-01')).count(),2)
  assert.deepEqual(await metadata(),current)
  await click('#showLoss')
  console.log('✓ A selected rock subducts before the last surviving polygon and can be tracked backwards')

  const [download]=await Promise.all([page.waitForEvent('download'),click('#save')])
  const source=await readFile(await download.path(),'utf8')
  assert.ok(!/<(image|foreignObject|canvas|script)\b|data:image|NaN|Infinity|undefined/i.test(source))
  const exported=await page.evaluate(xml=>{
    const doc=new DOMParser().parseFromString(xml,'image/svg+xml')
    const get=kind=>Array.from(doc.querySelectorAll('path[data-source="W3-01"][data-kind="'+kind+'"]'))
    const live=get('outer-crust'),retired=get('subducted')
    const sum=paths=>paths.reduce((a,n)=>a+Number(n.dataset.area),0)
    return {
      valid:!doc.querySelector('parsererror'),
      live:live.length,living:sum(live),retired:sum(retired),
      history:JSON.parse(doc.querySelector('#streifengeschichte').textContent),
      ages:live.map(n=>[n.dataset.start,n.dataset.end]),
      parts:live.map(n=>[n.dataset.part,n.dataset.parent,Number(n.dataset.separated)]),
      lostIDs:[...new Set(retired.map(n=>n.dataset.part))].sort(),
      closed:[...live,...retired].every(n=>/^M.+Z$/.test(n.getAttribute('d'))),
      pattern:!!doc.querySelector('pattern#schraffur') && retired.every(n=>n.getAttribute('fill')==='url(#schraffur)')
    }
  },source)
  assert.equal(exported.valid,true)
  assert.equal(exported.live,2)
  assert.deepEqual(exported.history,[
    {type:'contact',t:first,id:'W3-01'},
    {type:'split',t:split,id:'W3-01',children:['W3-01.1','W3-01.2']}
  ])
  assert.equal(exported.closed,true)
  assert.equal(exported.pattern,true)
  assert.deepEqual(exported.ages,[['-100','-90'],['-100','-90']])
  assert.deepEqual(exported.parts,[['W3-01.1','W3-01',split],['W3-01.2','W3-01',split]])
  assert.deepEqual(exported.lostIDs,['W3-01','W3-01.1','W3-01.2'])
  assert.ok(Math.abs(exported.living-current.remaining)<1e-6)
  assert.ok(Math.abs(exported.retired-current.consumed)<1e-6)
  await click('#lastContact')
  assert.equal(await $('#globe [data-kind="remainder"]').count(),0)
  assert.equal(await $(living('W3-01')).count(),0)
  assert.equal(await value('#fraction'),'0 %')
  assert.ok(await $(retired).count()>0)
  await seek(50)
  assert.deepEqual(await metadata(),current)
  console.log('✓ SVG contains separate dated surface pieces and optional hatched historical polygons')

  // Pick a neighbouring strip using an independently found *interior*
  // pixel of its actual projected SVG path, away from antialiased edges.
  const pixel=await $(living('W3-02')).first().evaluate(path=>{
    const inverse=path.getScreenCTM().inverse()
    const r=path.getBoundingClientRect()
    for (let y=Math.round(r.y+r.height*.33);y<r.bottom;y+=3) {
      for (let x=Math.ceil(r.x);x<r.right;x+=2) {
        if ([-2,0,2].every(dx=>path.isPointInFill(new DOMPoint(x+dx,y).matrixTransform(inverse)))) return [x,y]
      }
    }
  })
  assert.ok(pixel)
  await page.mouse.click(...pixel)
  await draw()
  assert.equal(await $('#strip').inputValue(),'W3-02')
  await choose('#sector','O2')
  await choose('#strip','O2-01')
  await seek(30)
  assert.equal(await $(living('O2-01')).count(),3)
  assert.equal(await value('#partCount'),'3 Restflächen')
  assert.equal(await $('#globe [data-kind="fragment-label"]').count(),3)
  await choose('#strip','O2-B')
  assert.equal(await $('#lastContact').isDisabled(),true)
  assert.match(await value('#sourceAge'),/unbekannt/)
  await choose('#sector','W3')
  await choose('#strip','W3-01')
  await seek(20)
  await click('#openSim')
  await click('#westStop')
  await click('#closeSim')
  const stopped=await metadata()
  await seek(85)
  assert.equal(await $('#lastContact').isDisabled(),true)
  assert.equal(await $('#firstSplit').isDisabled(),true)
  assert.deepEqual(await metadata(),stopped)
  await seek(30)
  await click('#openSim')
  await click('#westStop')
  await click('#closeSim')
  await click('#firstSplit')
  assert.ok(Math.abs(await t()-split-10)<1e-7)
  await seek(60)
  const resumed=await metadata()
  assert.ok(Math.abs(resumed.remaining-current.remaining)<1e-6)
  assert.equal(await $(living('W3-01')).count(),2)
  for (const [w,h] of [[1440,900],[1280,720],[1110,630],[980,590],[861,640],[768,820],
    [390,844],[320,640],[844,390],[568,359],[1440,900]]) {
    await visibleLayout(w,h)
  }
  console.log('✓ Switch strips on screen, pause and restart the trench, recompute contacts and navigate compact layouts')

  // Export only the new inputs and material ID. A saved run must restore
  // both the active fragments and the archive visibility preference.
  await click('#showLoss')
  await click('#openSim')
  const dir=await mkdtemp(join(tmpdir(),'vt-crust-'))
  const original=page.url()
  try {
    const [saved]=await Promise.all([page.waitForEvent('download'),click('#saveRun')])
    const file=join(dir,'saved.html')
    await saved.saveAs(file)
    await page.goto(pathToFileURL(file).href)
    await draw()
    assert.equal(await $('#tracker').isVisible(),true)
    assert.equal(await $('#strip').inputValue(),'W3-01')
    assert.equal(await $('#showLoss').getAttribute('aria-pressed'),'false')
    assert.equal(await $(retired).count(),0)
    assert.deepEqual(await metadata(),resumed)
    await click('#showLoss')
    assert.ok(await $(retired).count()>0)
    await click('#plates')
    assert.equal(await $('#tracker').isVisible(),false)
    assert.equal(await $('#krustenbilanz').count(),0)
    await click('#crust')
  } finally {
    await page.goto(original)
    await draw()
    await rm(dir,{recursive:true,force:true})
  }
  console.log('✓ Reopen an offline run on the chosen strip and recompute its remnants from the stored inputs')
}
