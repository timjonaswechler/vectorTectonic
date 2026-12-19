import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const file = new URL('../Verformung.html', import.meta.url).href
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1380, height: 890 } })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const click = (sel) => page.locator(sel).click()
  const read = (sel) => page.locator(sel).innerText()
  const waitFor = (content) =>
    page.waitForFunction((text) => document.getElementById('state').textContent === text, content)
  const seek = (n) =>
    page.locator('#travel').evaluate((input, value) => {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }, n)
  const frames = () =>
    page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const point = () => page.locator('[data-probe="0"] text').evaluate((el) => +el.getAttribute('x'))
  const checkLocation = async () => {
    const [a, b] = await page
      .locator('[data-probe="0"] circle')
      .evaluateAll((nodes) => [nodes[0], nodes[2]].map((n) => Number(n.getAttribute('cy'))))
    return a - b
  }
  await page.goto(file)
  await page.evaluate(() => document.fonts.ready)
  await frames()
  assert.ok(await page.locator('[data-view=tilt]').isEnabled())
  assert.equal(await read('#state'), 'Kraft · 85,27 GN')
  assert.equal(await read('[data-marker="0"] .a'), '433,2')
  assert.equal(await read('[data-marker="0"] .b'), '433,4')
  assert.equal(await read('[data-marker="3"] .a'), '163,6')
  assert.equal(await read('[data-marker="4"] .a'), '4,3')
  assert.ok(Math.abs(await checkLocation()) < 0.01)
  const initial = await point()
  await click('[data-shape=right]')
  const right = await point()
  const width = await page.locator('#map').evaluate((el) => el.clientWidth)
  assert.ok(right > initial)
  assert.ok(Math.abs(right + initial - width) < 0.01)
  assert.equal(await read('[data-marker="1"] .a'), '11,4')
  await click('[data-shape=left]')
  await click('[data-probe="1"] text')
  assert.equal(await read('#where'), '2 · Flanke links')
  assert.match(await read('#metrics'), /−1,65/)
  assert.match(await read('#metrics'), /Längskante.*−1,64.*Querkante.*\+3,71/s)
  assert.match(await read('#reading'), /kein Randdruck/)
  const metrics = await read('#metrics')
  await click('#reference')
  assert.equal(await page.locator('#map [stroke-dasharray]').count(), 2)
  await click('#magnify')
  await click('#mesh')
  await page.selectOption('#field', 'thickness')
  assert.equal(await read('#metrics'), metrics)
  await click('#show-section')
  assert.match(await page.locator('#plot').textContent(), /A · −1,6 mm/)
  await page.selectOption('#line', '3')
  assert.equal(await read('#where'), '4 · Hinterland')
  assert.match(await page.locator('#plot').textContent(), /A · \+11,2 mm/)
  console.log(
    'Mirrored positions, open flank, reference outline, scale-independent measurements and section OK',
  )

  await click('#reset')
  await click('[data-view=tilt]')
  const before = await point()
  const box = await page.locator('#viewport').boundingBox()
  await page.mouse.move(box.x + 32, box.y + 55)
  await page.mouse.down()
  await page.mouse.move(box.x + 147, box.y + 107, { steps: 5 })
  await page.mouse.up()
  assert.ok(Math.abs(before - (await point())) > 2)
  await click('#fit')
  assert.ok(Math.abs(before - (await point())) < 0.01)
  await click('[data-view=map]')
  await click('[data-shape=flat]')
  await click('[data-ratio=b]')
  assert.match(await read('#split-a'), /2,000 m/)
  assert.match(await read('#split-b'), /1,000 m/)
  assert.equal(await read('[data-marker="3"] .a'), '333,3')
  await click('[data-ratio=a]')
  assert.match(await read('#split-a'), /1,000 m/)
  assert.equal(await read('[data-marker="3"] .b'), '333,3')
  console.log('Three.js rotation, recentering and stiffness reversal OK')

  await click('#reset')
  await click('#load')
  await page.waitForFunction(() => +document.getElementById('travel').value > 3.1)
  await click('#hold')
  const held = await read('#state')
  assert.notEqual(held, 'Kraft · 85,27 GN')
  assert.match(held, /Kraft ·/)
  await frames()
  assert.equal(await read('#state'), held)
  await click('#release')
  await waitFor('Berührung · 0 GN')
  assert.equal(await read('[data-marker="0"] .a'), '0,0')
  await click('#pull')
  await waitFor('Spalt · 3,00 m')
  const open = await checkLocation()
  assert.ok(open > 5)
  await click('#magnify')
  assert.ok(Math.abs(open / (await checkLocation()) - 60) < 0.1)
  await click('#load')
  await page.waitForFunction(() => document.getElementById('state').textContent.includes('Kraft'))
  await click('#touch')
  await waitFor('Berührung · 0 GN')
  await click('#three')
  assert.equal(await read('#state'), 'Kraft · 85,27 GN')
  console.log('Load, hold, release, separation, recontact and true-scale gap OK')

  await page.selectOption('#location', 'pole')
  await page.selectOption('#resolution', '96')
  assert.equal(await read('[data-marker="0"] .a'), '433,7')
  await page.selectOption('#location', 'seam')
  assert.equal(await read('[data-marker="0"] .a'), '433,7')
  await page.selectOption('#resolution', '64')
  await page.selectOption('#structure', 'belt')
  await page.selectOption('#field', 'material')
  assert.match(await read('#legend'), /0,2×.*5×/s)
  assert.equal(await read('[data-marker="1"] .a'), '−14,5')
  await click('#checks')
  assert.match(await read('#results'), /Deine Einstellung · Erfüllt/)
  assert.equal(await page.locator('#results .bad').count(), 0)
  assert.equal(await page.locator('#results table').count(), 4)
  await page.keyboard.press('Escape')
  await seek(6)
  assert.equal(await read('#amount'), '6,00 m')
  await click('#reset')
  console.log('Resolution, placement, material map and independent checks OK')

  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [920, 815],
    [728, 820],
    [590, 720],
    [390, 844],
    [320, 685],
  ]) {
    await page.setViewportSize({ width, height })
    for (const mode of ['map', 'profile']) {
      await click('[data-view=' + mode + ']')
      await frames()
      const dimensions = await page.evaluate(() => {
        const svg = document.querySelector(document.getElementById('section').hidden ? '#map' : '#plot')
        const doc = document.documentElement
        return {
          wide: doc.scrollWidth - doc.clientWidth,
          tall: doc.scrollHeight - doc.clientHeight,
          visible: svg.clientHeight,
        }
      })
      assert.ok(dimensions.wide <= 1, width + 'px overflow in ' + mode)
      if (width > 900) assert.ok(dimensions.tall <= 1, height + 'px vertical overflow in ' + mode)
      assert.ok(dimensions.visible > 145)
    }
  }
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (key, ...args) {
      return key.startsWith('webgl') ? null : original.call(this, key, ...args)
    }
  })
  await page.reload()
  assert.ok(await page.locator('[data-view=tilt]').isDisabled())
  assert.ok((await page.locator('#map path').count()) > 6000)
  await click('[data-shape=center]')
  await click('[data-probe="4"] text')
  assert.match(await read('#where'), /Ferner Rand/)
  assert.equal(await read('[data-marker="0"] .a'), '434,1')
  await click('[data-view=profile]')
  assert.equal(await page.locator('#plot [data-cell]').count(), 2)
  assert.deepEqual(errors, [])
  console.log('Offline at 320–1440 px, SVG fallback without WebGL, no errors or network requests OK')
} finally {
  await browser.close()
}
