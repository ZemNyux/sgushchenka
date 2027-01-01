import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import ffmpeg from '@ffmpeg-installer/ffmpeg'
import { url } from './browser.mjs'

// Deterministic capture of the real website. Advance the browser clock
// twice per video frame, allowing GSAP's scroll and WebGL passes to run.
const test = process.argv.includes('--test')
const fps = 30
const steps = [
  [2.4, '.can-area'],
  [3.9, 'next'],
  [6.25, '[data-mass="380"]'],
  [7.85, 'next'],
  [10.1, '#unroll'],
  [12.6, '#reroll'],
  [14.1, 'next'],
  [16.8, '#scoop'],
  [19.9, '#scoop'],
  [21.75, 'next'],
  [24.2, '.recipe-nav button:last-child'],
  [25.9, '.recipe-nav button:last-child'],
  [27.9, 'next'],
  [31.3, '.brand']
]
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' })
const page = await browser.newPage({ viewport: { width: 1632, height: 1064 }, locale: 'ru-RU' })
page.on('pageerror', (err) => console.error(err.message))
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) console.error(m.text())
})
const t0 = new Date('2026-12-31T12:00:00Z')
await page.clock.install({ time: t0 })
await page.clock.pauseAt(new Date(+t0 + 1000))
await page.goto(url, { waitUntil: 'networkidle' })
const story = page.frames().find((f) => f.url().includes('story.html'))
await story.evaluate(() => document.fonts.ready)
await mkdir('preview', { recursive: true })
const output = test ? '.qa/probe.mp4' : 'preview/demo.mp4'
const encoder = spawn(
  ffmpeg.path,
  [
    '-v',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-r',
    String(fps),
    '-vcodec',
    'mjpeg',
    '-i',
    '-',
    '-an',
    '-vcodec',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output
  ],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] }
)
const finished = once(encoder, 'close')
const frames = Math.round((test ? 6.6 : 33.4) * fps)
let time = 0
for (let i = 0; i < frames; i++) {
  const target = Math.round(((i + 1) * 1000) / fps)
  if (steps[0] && i >= Math.round(steps[0][0] * fps)) {
    const [, action] = steps.shift()
    await story.evaluate((sel) => {
      if (sel === 'next') window.dispatchEvent(new WheelEvent('wheel', { deltaY: 450, cancelable: true }))
      else document.querySelector(sel).click()
    }, action)
  }
  await page.clock.runFor(target - time)
  time = target
  if (i % (2 * fps) === 0) console.log(i + '/' + frames, await story.evaluate(() => scrollY))
  if (i === 2 * fps && !test) await page.screenshot({ path: 'preview/cover.png' })
  const frame = await page.screenshot({ type: 'jpeg', quality: 96 })
  if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain')
}
encoder.stdin.end()
const [code] = await finished
await browser.close()
if (code) throw new Error('Video encoding failed')
console.log('Saved', output, frames + ' frames')
