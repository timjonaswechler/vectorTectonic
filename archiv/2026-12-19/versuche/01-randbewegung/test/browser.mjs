// End-to-end test of the actual offline build. No project server or network.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 }, offline: true })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const click = (selector) => page.locator(selector).click()
  const read = (selector) => page.locator(selector).innerText()
  const nextPaint = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
  const setRange = (selector, value) =>
    page.locator(selector).evaluate((el, n) => {
      el.value = n
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, value)
  const globe = page.locator('#map')
  await page.goto(new URL('../Randbewegung.html', import.meta.url).href)
  await page.evaluate(() => document.fonts.ready)
  await nextPaint()
  assert.equal(await page.locator('#problem').isVisible(), false)
  assert.equal(await read('#site'), 'Nordost')
  assert.equal(await read('#across'), '14,14')
  assert.equal(await read('#along'), '7,07')
  await click('#checks')
  assert.equal(await read('#report-title'), 'Alle Prüfwerte stimmen')
  assert.equal(await page.locator('#check-content .pass').count(), 11)
  await page.keyboard.press('Escape')

  const box = await globe.boundingBox()
  const radius = await page
    .locator('#world')
    .evaluate((el) => parseFloat(el.style.getPropertyValue('--size')) / 2)
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2
  const rim = radius * Math.sin(Math.PI / 3)
  // Pick from the actual projected positions, including a non-preset station.
  await page.mouse.click(cx + rim, cy)
  assert.equal(await read('#site'), 'Ost')
  assert.equal(await read('#across-name'), 'Öffnung')
  assert.equal(await read('#across'), '20,00')
  await click('#reverse')
  assert.equal(await read('#across-name'), 'Annäherung')
  await click('#next')
  assert.equal(await read('#site'), 'Südost')
  await click('#prev')
  assert.equal(await read('#site'), 'Ost')
  await page.mouse.click(cx + rim * Math.cos(Math.PI / 6), cy - rim * 0.5)
  assert.ok(Math.abs(parseFloat((await read('#across')).replace(',', '.')) - 17.32) < 0.12)
  await globe.press('ArrowLeft')
  assert.match(await read('#site'), /Rand bei/)
  await click('#central')
  assert.equal(await read('#along'), '17,32')
  assert.equal(await read('#across'), '0,00')
  await setRange('#speed', 0)
  assert.equal(await read('#along'), '0,00')
  assert.ok(await page.locator('#reverse').isDisabled())
  await click('#reset')
  const coords = await read('#where')
  await page.mouse.move(cx, cy + 100)
  await page.mouse.down()
  await page.mouse.move(cx + 180, cy + 30, { steps: 5 })
  await page.mouse.up()
  await click('#zoom-in')
  assert.equal(await read('#where'), coords)
  assert.equal(await read('#across'), '14,14')
  await click('#fit')
  await click('.tag.inland')
  await click('#high')
  assert.equal(await read('#passive-speed'), '0,00')
  assert.equal(await page.getAttribute('#high', 'aria-pressed'), 'true')
  await click('#to-edge')
  assert.equal(await read('#where'), coords)
  console.log('Offline-Datei, Prüfwerte, Messpunkte, Drehung, Zoom, Richtung, Ruhe und Küste OK')

  await click('#coverage')
  await nextPaint()
  assert.ok(await page.locator('.tag.inland').isDisabled())
  await globe.press('ArrowLeft')
  assert.equal(await page.getAttribute('#coverage', 'aria-pressed'), 'true')
  const cuts = () => page.locator('#sections .transect').allInnerTexts()
  let [west, east] = await cuts()
  assert.match(west, /Überdeckung.*20,00 km/s)
  assert.match(east, /Lücke.*20,00 km/s)
  assert.equal(await read('#travel'), '13,24 km')
  const before = await cuts()
  await click('#magnify')
  assert.deepEqual(await cuts(), before)
  assert.equal(await read('#mag'), 'Versatz maßstäblich')
  await click('#reverse')
  ;[west, east] = await cuts()
  assert.match(west, /Lücke/)
  assert.match(east, /Überdeckung/)
  await setRange('#time', 0.5)
  assert.match((await cuts())[0], /10,00 km/)
  await click('#central')
  for (const cut of await cuts()) assert.match(cut, /Bündig.*0,00 km/s)
  assert.equal(await read('#travel'), '9,51 km')
  await setRange('#time', 0)
  await click('#play')
  await page.waitForFunction(() => Number(document.querySelector('#time').value) > 0.02)
  await click('#magnify')
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Gegenprobe pausieren')
  await click('#play')
  const pausedTime = await read('#years')
  await nextPaint()
  assert.equal(await read('#years'), pausedTime)
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Gegenprobe abspielen')
  await setRange('#time', 0.98)
  await click('#play')
  await page.waitForFunction(
    () => document.querySelector('#play').getAttribute('aria-label') === 'Gegenprobe abspielen',
  )
  assert.equal(await read('#years'), '1,00')
  await click('#reset')
  assert.equal(await read('#site'), 'Nordost')
  console.log('Flächenprobe, Maßstab, Zeitschieber, Pause, Fortsetzen und Rücksetzen OK')

  for (const [width, height] of [
    [1440, 900],
    [1024, 720],
    [728, 920],
    [390, 844],
    [320, 670],
  ]) {
    await page.setViewportSize({ width, height })
    await nextPaint()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await click('#checks')
    assert.ok(await page.locator('dialog').evaluate((el) => el.scrollWidth === el.clientWidth))
    await click('#close')
    await click('#coverage')
    await click('#central')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await click('#reset')
  }
  assert.deepEqual(errors, [])
  console.log('Fünf Fenstergrößen, keine externen Abrufe und keine Konsolenfehler')
} finally {
  await browser.close()
}
