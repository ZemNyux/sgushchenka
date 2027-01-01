import assert from 'node:assert/strict'
import { open } from './browser.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

await mkdir('.qa', { recursive: true })
const { browser, page, story, errors } = await open(true)
const stage = story.locator('.stage')
const screenshot = async (name) => page.screenshot({ path: '.qa/' + name + '.png' })
const can = story.locator('.can-area')
const click = (selector) => story.locator(selector).click({ timeout: 2600 })
const text = (selector) => story.locator(selector).innerText()
const change = async (n) => {
  await story.waitForFunction(
    (k) =>
      Math.abs(window.scrollY - k * 945) < 0.9 &&
      document.querySelector('.stage').dataset.chapter === String(k),
    n,
    { timeout: 3500 }
  )
  await page.waitForTimeout(148)
  assert.equal(await story.locator('section:not([inert])').count(), 1)
  assert.equal(
    await story.locator('section:not([inert])').getAttribute('id'),
    ['home', 'ingredients', 'history', 'taste', 'recipes', 'evening'][n]
  )
  assert.equal(await text('.current'), '0' + (n + 1))
  assert.equal(await page.evaluate(() => window.scrollY), 0)
}
const grabCanvas = async () => {
  const canvas = await story.locator('canvas').boundingBox()
  const shot = await page.screenshot({
    clip: { x: canvas.x + 625, y: canvas.y + 408, width: 240, height: 222 }
  })
  return createHash('sha256').update(shot).digest('hex')
}
try {
  await page.waitForTimeout(920)
  assert.equal(await stage.getAttribute('data-ready'), 'true')
  assert.equal(await story.locator('section').count(), 6)
  assert.equal(
    await story.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth)),
    true
  )
  assert.equal(
    await story.evaluate(() => Boolean(document.querySelector('canvas').getContext('webgl2'))),
    true
  )
  for (const [width, height] of [
    [1512, 945],
    [1920, 1080],
    [1366, 768],
    [1024, 840],
    [1690, 1024]
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(115)
    const b = await page.locator('iframe').boundingBox()
    assert.ok(b.x > 0 && b.y > 0 && Math.abs(b.width / b.height - 1.6) < 0.0002)
    assert.ok(Math.abs((width - b.width) / 2 - b.x) < 1 && Math.abs((height - b.height) / 2 - b.y) < 1)
    assert.deepEqual(await story.evaluate(() => [innerWidth, innerHeight]), [1512, 945])
    assert.equal(
      await page.locator('body').evaluate((el) => getComputedStyle(el).backgroundColor),
      'rgb(224, 224, 224)'
    )
    assert.equal(await page.locator('.frame').evaluate((el) => getComputedStyle(el).borderRadius), '14px')
  }
  await change(0)
  await screenshot('home')
  console.log('Frame geometry, image decode, WebGL and chapter count OK')
  await page.keyboard.press('Tab')
  await page.waitForTimeout(50)
  assert.ok(
    await story.evaluate(() => document.activeElement.matches('a:focus-visible,button:focus-visible'))
  )
  await story.evaluate(() => {
    let start = 0
    const frames = []
    function record(t) {
      if (start) frames.push(t - start)
      start = t
      window.stopSamples = requestAnimationFrame(record)
    }
    window.samples = frames
    window.stopSamples = requestAnimationFrame(record)
  })
  const box = await can.boundingBox(),
    x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 230, y + 9, { steps: 20 })
  await page.mouse.up()
  await page.waitForTimeout(160)
  await screenshot('turn')
  await page.mouse.move(600, 694)
  await page.mouse.wheel(0, 420)
  await change(1)
  await click('[data-mass="380"]')
  await page.waitForTimeout(550)
  assert.deepEqual(await story.locator('.facts dd').allTextContents(), [
    '27,4 г',
    '32,3 г',
    '212,8 г',
    '1216 ккал'
  ])
  await screenshot('facts')
  await page.keyboard.press('PageDown')
  await change(2)
  await click('#unroll')
  await page.waitForTimeout(960)
  assert.equal(await story.locator('#unroll').getAttribute('aria-expanded'), 'true')
  assert.ok(await story.locator('#history').evaluate((el) => el.scrollTop === 0))
  assert.ok(await story.locator('#reroll').evaluate((el) => el.getBoundingClientRect().top > 715))
  await screenshot('unrolled')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(930)
  assert.equal(await story.locator('#unroll').getAttribute('aria-expanded'), 'false')
  await page.keyboard.press('ArrowDown')
  await change(3)
  await click('#scoop')
  await page.waitForTimeout(1670)
  await screenshot('lifted')
  assert.equal(await text('#scoop span'), 'Опустить ложку')
  await click('.top-cta')
  await change(4)
  for (let i = 0; i < 3; i++) {
    await click('#read')
    await page.waitForTimeout(360)
    assert.ok(await story.locator('dialog').isVisible())
    assert.equal(await text('#dish'), ['Тонкие блины', 'Нежные сырники', 'Ледяной кофе'][i])
    assert.ok(await story.locator('dialog').evaluate((el) => el.scrollHeight <= el.clientHeight))
    await page.keyboard.press('Escape')
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(865)
    assert.equal(await story.locator('.photos img:not([hidden])').count(), 1)
  }
  await page.mouse.wheel(0, 530)
  await change(5)
  const downloaded = page.waitForEvent('download', { timeout: 5000 })
  await click('#postcard')
  const card = await downloaded
  await card.saveAs('.qa/postcard.png')
  assert.equal(card.suggestedFilename(), 'Привет из детства.png')
  await page.waitForTimeout(146)
  assert.ok((await text('output')).length > 0)
  await page.keyboard.press('Home')
  await change(0)
  await click('[data-go="4"]')
  await change(4)
  await click('nav a[data-go="2"]')
  await change(2)
  await click('#unroll')
  await page.waitForTimeout(990)
  await click('.scroll')
  await change(3)
  await click('.brand')
  await change(0)
  console.log('Scroll, pointer drag, nutrition, unroll, spoon, recipes, dialog and postcard OK')
  const stats = await story.evaluate(() => {
    cancelAnimationFrame(window.stopSamples)
    const a = window.samples.sort((a, b) => a - b),
      p = (f) => a[Math.floor(f * a.length)]
    return {
      count: a.length,
      medianMs: p(0.5),
      p95Ms: p(0.95),
      p99Ms: p(0.99),
      over50ms: a.filter((v) => v > 50).length,
      maxMs: p(0.9999)
    }
  })
  console.log('Frame intervals', stats)
  await writeFile('.qa/frame-times.json', JSON.stringify(stats, null, 2))
  await page.keyboard.press('End')
  await page.waitForTimeout(330)
  await page.keyboard.press('Home')
  await change(0)
  await page.keyboard.press('PageDown')
  await page.waitForTimeout(290)
  await page.keyboard.press('PageUp')
  await change(0)
  await click('.pause')
  assert.equal(await story.locator('.pause').getAttribute('aria-pressed'), 'true')
  await click('.pause')
  assert.equal(await story.locator('.pause').getAttribute('aria-pressed'), 'false')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(450)
  await can.focus()
  await page.mouse.move(290, 274)
  await page.waitForTimeout(300)
  const before = await grabCanvas()
  await page.waitForTimeout(500)
  assert.equal(before, await grabCanvas(), 'reduced motion is static')
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(100)
  assert.ok(await can.evaluate((el) => el.matches(':focus-visible')))
  assert.notEqual(before, await grabCanvas(), 'keyboard rotation changes label')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(110)
  assert.equal(before, await grabCanvas(), 'keyboard rotation is reversible')
  for (let n = 1; n < 6; n++) {
    await page.keyboard.press('PageDown')
    await change(n)
  }
  for (let n = 4; n >= 0; n--) {
    await page.keyboard.press('PageUp')
    await change(n)
  }
  console.log('Interrupted navigation, reduced motion and keyboard rotation OK')
  assert.deepEqual(errors, [])
  console.log('Console, shader and HTTP errors: 0')
} finally {
  await browser.close()
}
