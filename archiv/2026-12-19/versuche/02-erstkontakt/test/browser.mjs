// Exercise the generated file, including event jumps and playback, without a server.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1366, height: 820 } })
  const errors = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const click = (key) => page.locator('#' + key).click()
  const read = async (key) => (await page.locator('#' + key).innerText()).replace(/[  ]/g, ' ')
  const set = (key, value) =>
    page.locator('#' + key).evaluate((el, n) => {
      el.value = n
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
  const paint = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const assertEvent = async (label, when) => {
    assert.equal(await read('state'), label)
    assert.equal(await read('when'), when)
    await click('jump')
    await paint()
    assert.equal(await read('now'), when)
  }
  const file = new URL('../Erstkontakt.html', import.meta.url).href
  await page.goto(file)
  await page.evaluate(() => document.fonts.ready)
  await paint()
  assert.ok(await page.locator('#overview').isEnabled())
  assert.equal(await read('now'), '0 Jahre')
  assert.match(await read('lesson'), /10,00 km.*10,00 km/)
  assert.match(await read('rates'), /40,00 mm\/Jahr/)
  // Compare the rendered rightmost point of A to the leftmost point of B.
  const projectedGap = () =>
    page.evaluate(() => {
      const box = (id) => document.querySelector('[data-piece="' + id + '"]').getBBox()
      return box('B').x - box('A').x - box('A').width
    })
  const initial = await projectedGap()
  assert.ok(initial > 30)
  await assertEvent('Erste Berührung', '250 000 Jahre')
  assert.ok(Math.abs(await projectedGap()) < 0.05)
  await click('trace')
  assert.match(await read('contents'), /5,00 km[\s\S]*5,00 km/)
  await page.keyboard.press('Escape')
  await click('half')
  await assertEvent('Erste Berührung', '500 000 Jahre')
  await click('reverse')
  assert.equal(await read('state'), 'Keine Berührung')
  await click('jump')
  assert.equal(await read('now'), '1 000 000 Jahre')
  await click('reset')
  await set('left', 22)
  await set('right', -3)
  await assertEvent('Erste Berührung', '400 000 Jahre')
  assert.match(await read('positions'), /3,80 km rechts/)
  console.log('Frontalstoß, Kontaktort im Vektorbild, Materialwege, halbes und ungleiches Tempo OK')

  await click('case-graze')
  await assertEvent('Streifkontakt', '500 000 Jahre')
  assert.match(await read('rates'), /0,00 mm\/Jahr[\s\S]*40,00 mm\/Jahr/)
  assert.ok(await page.locator('#overlap').isHidden())
  await set('offset', 10.1)
  assert.equal(await read('state'), 'Keine Berührung')
  await set('offset', 9.9)
  assert.equal(await read('state'), 'Erste Berührung')
  await click('case-miss')
  await click('jump')
  await paint()
  assert.equal(await read('now'), '500 000 Jahre')
  assert.equal(await read('when'), '2,00 km Abstand')
  assert.equal(await page.locator('#seek').getAttribute('max'), '1')
  assert.match(await page.getAttribute('#map', 'aria-label'), /2,00\s+km/)
  assert.ok(await page.locator('#trace').isHidden())
  await click('case-triple')
  await assertEvent('Zwei Kontakte zugleich', '500 000 Jahre')
  assert.match(await read('positions'), /A · B[\s\S]*B · C/)
  await set('right', -10)
  await assertEvent('Erste Berührung', '500 000 Jahre')
  assert.doesNotMatch(await read('positions'), /B · C/)
  await click('case-nose')
  await set('seek', 0.1)
  await page.selectOption('#samples', '24')
  assert.match(await read('meaning'), /Außerhalb/)
  assert.equal(await read('now'), '0 Jahre')
  await click('shift')
  await assertEvent('Erste Berührung', '250 000 Jahre')
  await click('shift')
  await page.selectOption('#samples', '192')
  await assertEvent('Erste Berührung', '250 075 Jahre')
  assert.match(await read('meaning'), /Innerhalb/)
  await click('case-large')
  await assertEvent('Erste Berührung', '2 500 000 Jahre')
  assert.match(await read('positions'), /12,50 km rechts/)
  console.log('Streifen, freie Passage, zwei Kontakte, Randauflösung und große Kreise OK')

  await click('reset')
  await click('overview')
  await page.selectOption('#location', 'pole')
  await paint()
  assert.equal(await page.getAttribute('#overview', 'aria-pressed'), 'true')
  await click('trace')
  assert.match(await read('contents'), /Nordpol/)
  await click('close')
  const box = await page.locator('#map').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 80, box.y + 100, { steps: 5 })
  await page.mouse.up()
  await click('fit')
  await page.selectOption('#location', 'seam')
  await click('plus')
  await click('minus')
  await assertEvent('Erste Berührung', '250 000 Jahre')
  assert.equal(await page.getAttribute('#detail', 'aria-pressed'), 'true')
  await click('trace')
  assert.match(await read('contents'), /180°/)
  await click('close')
  await click('start')
  await click('play')
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 0.01)
  await click('play')
  const paused = await read('now')
  assert.notEqual(paused, '0 Jahre')
  await paint()
  assert.equal(await read('now'), paused)
  await set('seek', 0.245)
  await click('play')
  await page.waitForFunction(
    () => document.querySelector('#play').getAttribute('aria-label') === 'Erneut abspielen',
  )
  assert.equal(await read('now'), '250 000 Jahre')
  await paint()
  assert.ok(Math.abs(await projectedGap()) < 0.05)
  await click('start')
  const plot = await page.locator('#plot').boundingBox()
  await page.mouse.click(plot.x + plot.width * 0.72, plot.y + plot.height / 2)
  assert.equal(await read('now'), '250 000 Jahre')
  await page.keyboard.press('Home')
  assert.equal(await read('now'), '0 Jahre')
  console.log('Kugel, Nordpol, Datumsgrenze, Pause und exakter Wiedergabestopp OK')

  for (const [width, height] of [
    [1440, 900],
    [1024, 720],
    [728, 940],
    [390, 844],
    [320, 670],
  ]) {
    await page.setViewportSize({ width, height })
    await paint()
    await click('checks')
    assert.ok(await page.locator('#report').evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth))
    assert.equal(await page.locator('#contents tbody').count(), 3)
    assert.equal(await page.locator('#contents .warn').count(), 2)
    assert.match(await read('contents'), /zu grob/)
    await click('close')
    await click('case-triple')
    await click('jump')
    await paint()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await click('trace')
    assert.ok(await page.locator('#report').evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth))
    await click('close')
    await click('reset')
  }
  // The arithmetic, SVG and controls also work with WebGL unavailable.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args)
    }
  })
  await page.reload()
  await paint()
  assert.ok(await page.locator('#overview').isDisabled())
  await assertEvent('Erste Berührung', '250 000 Jahre')
  assert.ok(Math.abs(await projectedGap()) < 0.05)

  // Skip past the actual event between two animation frames. The time
  // scale must be the same for the full-speed and half-speed experiments.
  const epoch = new Date('2026-01-02T00:00:00Z')
  await page.clock.install({ time: epoch })
  await page.reload()
  await page.clock.pauseAt(new Date(epoch.getTime() + 10000))
  const trigger = (key) => page.evaluate((key) => document.getElementById(key).click(), key)
  await trigger('play')
  await page.clock.fastForward(2700)
  assert.equal(await read('now'), '250 000 Jahre')
  await trigger('half')
  await trigger('play')
  await page.clock.fastForward(2700)
  assert.equal(await read('now'), '270 000 Jahre')
  await page.clock.fastForward(2450)
  assert.equal(await read('now'), '500 000 Jahre')
  console.log('Feste Zeitskala und übersprungene Bilder bei beiden Geschwindigkeiten OK')
  assert.deepEqual(errors, [])
  console.log('Fünf Größen, Prüfwerte, SVG ohne WebGL, keine Netzwerkabrufe oder Fehler OK')
} finally {
  await browser.close()
}
