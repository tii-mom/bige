import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { fragment } from '../src/parse.ts'
import { example } from '../src/model.ts'
for (const engine of selectedEngines()) {
  const browser = await launchEngine(engine)
  try {
    const p = await browser.newPage({ baseURL: testBase('http://localhost:4173') })
    p.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
    await p.route('**/characters/SEIC.png', async (r) => {
      await new Promise((resolve) => setTimeout(resolve, 600))
      await r.abort()
    })
    await p.goto('/classic', { waitUntil: 'domcontentloaded' })
    const before = await p.locator('.pager').boundingBox()
    await p.locator('.art img[src$="svg"]').waitFor()
    await p.locator('.art img').evaluate((im) => im.decode())
    assert.equal((await p.locator('.pager').boundingBox()).y, before.y)
    await p.goto(
      '/result#' + fragment({ ...example('SEIC', 'en'), line: 'A'.repeat(56) }),
    )
    await p.locator('.poster img').waitFor()
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', { value: () => true })
      Object.defineProperty(navigator, 'share', {
        value: async ({ files }) => {
          window.shared = [
            files.length,
            files[0].type,
            files[0].name,
            files[0].size,
          ]
        },
      })
    })
    await p.getByText('Share image', { exact: true }).click()
    const [count, type, name, size] = await p.evaluate(() => window.shared)
    assert.equal(count, 1)
    assert.equal(type, 'image/png')
    assert.equal(name, 'BIGE-SEIC.png')
    assert(size > 10000)
    await p.context().setOffline(true)
    await p.locator('.poster img').waitFor()
    await p.context().setOffline(false)
    if (engine === chromium) {
      await p.context().grantPermissions(['clipboard-read', 'clipboard-write'])
      await p.goto('/ai')
      for (const id of ['zh', 'en']) {
        await p.locator('#' + id + ' button').click()
        assert.equal(
          await p.evaluate(() => navigator.clipboard.readText()),
          await p.locator('#' + id + ' article').textContent(),
        )
      }
      await p.goto('/import')
      await p.locator('.document .link').click()
      assert.match(
        await p.evaluate(() => navigator.clipboard.readText()),
        /只输出 JSON/,
      )
    }
    console.log(
      engine.name(),
      'PASS delayed and failed raster, SVG fallback, simulated native share payload, offline display after load',
    )
  } finally {
    await browser.close()
  }
}
