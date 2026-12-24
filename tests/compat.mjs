import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { requestCard } from '../src/compat.ts'
const host = 'https://bige.life'
const base = testBase(host)
const browser = await launchEngine(chromium)
try {
  const page = await browser.newPage({
    permissions: ['clipboard-read', 'clipboard-write'],
    viewport: { width: 390, height: 844 },
  })
  page.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
  for (const route of ['/ai/my-five', '/ai/bige-v1', '/ai/bige-v1-en']) {
    const res = await page.request.get(base + route)
    assert.equal(res.status(), 200)
    assert.match(res.headers()['content-type'], /text\/html/)
    assert.ok(
      (await res.text()).includes(requestCard(host, route.endsWith('-en') ? 'en' : 'zh').replaceAll('&', '&amp;')),
    )
    console.log(route, res.headers()['cache-control'])
  }
  await page.goto(base + '/classic')
  await page.locator('.intro .primary').click()
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  assert.equal(await clipboard(), host + '/ai/bige-v1')
  assert.equal(await page.locator('.localRequest').count(), 0)
  console.log('single URL verified')
} finally {
  await browser.close()
}
