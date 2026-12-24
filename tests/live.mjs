import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const origin = testBase('https://' + process.argv[2])
for (const engine of selectedEngines(process.argv[3] ? [chromium] : [chromium, webkit])) {
  const b = await launchEngine(engine)
  try {
    const page = await b.newPage({
      baseURL: origin,
      viewport: { width: engine === chromium ? 390 : 1440, height: 900 },
    })
    page.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
    const issues = []
    page.on('pageerror', (err) => issues.push(err.message))
    page.on('request', (req) => {
      if (req.url().startsWith('http') && !req.url().startsWith(origin + '/'))
        issues.push(req.url())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) issues.push(res.status() + ' ' + res.url())
    })
    const r = await page.goto('/classic')
    console.log(origin, engine.name(), r.status(), await page.title())
    await page.locator('.actions .primary').waitFor()
    await page.locator('.art img').evaluate((e) => e.decode())
    const ai = await page.goto('/ai')
    assert.match(await ai.text(), /v=1&amp;d=u/)
    assert.match(await page.locator('#zh article').innerText(), /真实可用.*互动/)
    await page.goto('/import')
    await page
      .locator('textarea')
      .fill('{"v":1,"d":78,"j":24,"r":86,"c":20,"e":"AAAA","lang":"zh"}')
    await page.locator('.primary').click()
    await page.locator('.poster img').waitFor()
    await page.reload()
    await page.locator('.poster img').waitFor()
    for (const h of [1350]) {
      const dl = page.waitForEvent('download')
      await page.getByText('下载 PNG', { exact: true }).click()
      const m = await sharp(await (await dl).path()).metadata()
      assert.equal(m.width, 1080)
      assert.equal(m.height, h)
    }
    console.log('import, result, PNGs OK', issues)
    assert.deepEqual(issues, [])
  } finally {
    await b.close()
  }
}
