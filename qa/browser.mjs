import { chromium } from 'playwright'
export const url = process.env.QA_URL ?? 'http://127.0.0.1:5190/'
export async function open(preview = false, motion = false, options = {}) {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome', ...options })
  const context = await browser.newContext({
    viewport: preview ? { width: 1690, height: 1024 } : { width: 1512, height: 945 },
    reducedMotion: motion ? 'reduce' : 'no-preference',
    locale: 'ru-RU'
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e)
  })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) {
      console.log(m.type(), m.text())
      errors.push(m.text())
    }
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  await page.goto(url + (preview ? '' : 'story.html'), { waitUntil: 'networkidle' })
  const story = preview ? page.frames().find((f) => f.url().includes('story.html')) : page
  await story.evaluate(() => document.fonts.ready)
  return { browser, page, errors, story }
}
