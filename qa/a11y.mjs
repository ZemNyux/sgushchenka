import { open } from './browser.mjs'
import assert from 'node:assert/strict'
import { AxeBuilder } from '@axe-core/playwright'
import { writeFile, mkdir } from 'node:fs/promises'
await mkdir('.qa', { recursive: true })
const { browser, page, story, errors } = await open(true, true)
const audit = {}
for (let i = 0; i < 8; i++) {
  if (i < 6) await story.evaluate((k) => window.scrollTo(0, k * 945), i)
  else if (i === 7) {
    await page.keyboard.press('Escape')
    await story.evaluate(() => window.scrollTo(0, 945 * 2))
    await page.waitForTimeout(100)
    await story.locator('#unroll').click()
  } else {
    await story.evaluate(() => window.scrollTo(0, 945 * 4))
    await page.waitForTimeout(100)
    await story.locator('#read').click()
  }
  await page.waitForTimeout(100)
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  audit[i] = result.violations
  console.log(
    i,
    'passed',
    result.passes.length,
    'violations',
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' ')).join(',')])
  )
}
await writeFile('.qa/axe.json', JSON.stringify(audit, null, 2))
await browser.close()
assert.deepEqual(errors, [])
assert.deepEqual(Object.values(audit).flat(), [])
