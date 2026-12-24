import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('output/closure', { recursive: true })
for (const engine of selectedEngines()) {
  const width = engine === chromium ? 1440 : 390
  const b = await launchEngine(engine)
  try {
    const p = await b.newPage({
      baseURL: testBase('https://' + process.argv[2]),
      viewport: { width, height: 910 },
    })
    for (const [idx, link] of (process.argv.slice(3).length ? process.argv.slice(3) : ['#v=1&d=91&j=22&r=88&c=72&e=AAAA&lang=zh','#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh']).entries()) {
      await p.goto('/result' + link)
      await p.locator('.poster img').waitFor({ timeout: Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000) })
      assert.equal(await p.locator('.dimension').count(), 4)
      assert.equal(
        await p.locator('.options input,.options textarea,.switch').count(),
        0,
      )
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      console.log(engine.name(), idx, await p.locator('h1').innerText())
      await p.evaluate(() =>
        Object.defineProperty(navigator, 'canShare', {
          configurable: true,
          value: () => false,
        }),
      )
      for (const text of ['下载 PNG', '分享图片']) {
        const d = p.waitForEvent('download', { timeout: Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000) })
        await p.getByText(text, { exact: true }).click()
        const m = await sharp(await (await d).path()).metadata()
        assert.equal(m.width, 1080)
        assert.equal(m.height, 1350)
      }
    }
    await p.goto('/result#v=1&d=91&j=22&r=88&c=72&e=AAAA&lang=zh')
    await p.locator('.poster img').waitFor()
    await p.screenshot({
      path: 'output/closure/' + width + '.png',
      fullPage: true,
    })
    await p.goto('/result?utm_source=bad#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh')
    await p.getByText('无法打开这面镜像').waitFor()
  } finally {
    await b.close()
  }
}
