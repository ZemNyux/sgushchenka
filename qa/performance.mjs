import { open } from './browser.mjs'
import { writeFile, mkdir } from 'node:fs/promises'
await mkdir('.qa', { recursive: true })
import assert from 'node:assert/strict'
const { browser, page, story, errors } = await open(true)
try {
  await page.waitForTimeout(1000)
  const gpu = await story.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const extension = gl.getExtension('WEBGL_debug_renderer_info')
    const name = extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : 'WebGL2'
    const original = gl.clear
    const renderTimes = [],
      spikes = [],
      tasks = []
    new PerformanceObserver((list) => {
      for (const t of list.getEntries()) tasks.push([Math.round(t.startTime), t.duration])
    }).observe({ type: 'longtask', buffered: false })
    // One clear per Three.js frame, as distinct from the browser's idle RAF ticks.
    gl.clear = function (...args) {
      const now = performance.now()
      if (renderTimes.length && now - renderTimes.at(-1) > 24)
        spikes.push([Math.round(now), Math.round(now - renderTimes.at(-1)), Math.round(scrollY / 9.45)])
      renderTimes.push(now)
      return original.apply(this, args)
    }
    window.intervals = () => {
      const ms = renderTimes
        .slice(1)
        .map((t, i) => t - renderTimes[i])
        .sort((a, b) => a - b)
      const percentile = (p) => Math.round(ms[Math.floor(ms.length * p)] * 10) / 10
      const result = {
        frames: renderTimes.length,
        spikes: spikes.splice(0),
        tasks: tasks.splice(0),
        fps: Math.round((1000 * ms.length) / (renderTimes.at(-1) - renderTimes[0])),
        p50: percentile(0.5),
        p95: percentile(0.95),
        p99: percentile(0.99),
        max: ms.at(-1),
        over50ms: ms.filter((n) => n > 50).length
      }
      renderTimes.length = 0
      return result
    }
    return name
  })
  const results = { gpu }
  console.log(gpu)
  async function measure(label, action, time) {
    await story.evaluate(() => window.intervals())
    await action()
    await page.waitForTimeout(time)
    const result = await story.evaluate(() => window.intervals())
    results[label] = result
    console.log(label, JSON.stringify(result))
  }
  if (process.env.AGAIN) {
    await story.evaluate(() => window.scrollTo(0, 945 * 2))
    await page.waitForTimeout(600)
    for (let i = 0; i < 3; i++) {
      await measure('spoon' + i, () => page.keyboard.press('PageDown'), 1750)
      await measure('back' + i, () => page.keyboard.press('PageUp'), 1750)
    }
  } else {
    await measure('hero', async () => {}, 1280)
    await measure('toIngredients', () => page.keyboard.press('PageDown'), 1450)
    await measure('toHistory', () => page.keyboard.press('PageDown'), 1450)
    await measure('toSpoon', () => page.keyboard.press('PageDown'), 1800)
    await measure('scoop', () => story.locator('#scoop').click(), 1850)
    await measure('toRecipes', () => page.keyboard.press('PageDown'), 1800)
    await measure('toSunset', () => page.keyboard.press('PageDown'), 1450)
  }
  await writeFile('.qa/performance.json', JSON.stringify(results, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
