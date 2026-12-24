import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { codes, example } from '../src/model.ts'
import { fragment } from '../src/parse.ts'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = testBase('http://localhost:4173')
const screenshots = 'output/playwright/'
mkdirSync(screenshots, { recursive: true })
mkdirSync('output/cards', { recursive: true })
const good = example('BEIA', 'zh')
const url = (p) => '/result#' + fragment(p)
const widths = [320, 375, 390, 430, 1280, 1440]
const engines = process.argv[2] ? [process.argv[2]] : selectedEngines().map(x=>x.name())
for (const engine of engines) {
  const chrome = engine === 'chromium',
    issues = []
  const b = await launchEngine(chrome ? chromium : webkit)
  try {
    const ctx = await b.newContext({
      baseURL: base,
      reducedMotion: 'reduce',
      deviceScaleFactor: chrome ? 1 : 2,
      acceptDownloads: true,
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
    p.on('pageerror', (e) => issues.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') issues.push(e.text())
    })
    let requests = 0
    await ctx.route('**/*', async (route) => {
      const req = route.request(),
        u = new URL(req.url())
      requests++
      if (
        !['blob:', 'data:'].includes(u.protocol) &&
        (u.origin !== base ||
          req.method() !== 'GET' ||
          (p.url().includes('/result') &&
            /\/(characters\/|icons\/)/.test(u.pathname)) ||
          /privateprobe|[?&]d=|AAAA|#v=/.test(req.url()))
      ) {
        issues.push(req.url())
        return route.abort()
      }
      if (u.pathname.endsWith('/SEIC.png'))
        await new Promise((r) => setTimeout(r, 220))
      await route.continue()
    })
    const goto = async (path) => {
      console.log(engine,'navigate',path.split('#')[0])
      await p.goto(path,{waitUntil:'domcontentloaded'})
      await p.locator('h1').first().waitFor({ state: 'attached' })
    }
    const fit = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        engine + ' overflow ' + p.url() + ' ' + p.viewportSize().width,
      )
    const shot = async (name) => {
      await p.evaluate(() =>
        Promise.all(
          [...document.images].map((im) => {
            im.loading = 'eager'
            return im.decode()
          }),
        ),
      )
      await p.screenshot({
        path: screenshots + name + '.png',
        fullPage: true,
        animations: 'disabled',
      })
    }
    const btn = (s) => p.getByRole('button', { name: s, exact: true })
    const png = async (button, tall, out) => {
      const pending = p.waitForEvent('download')
      await button.click()
      const dl = await pending
      if (out) await dl.saveAs('output/cards/' + out + '.png')
      const buffer = readFileSync(await dl.path())
      const { width, height } = await sharp(buffer).metadata()
      assert.equal(width, 1080)
      assert.equal(height, tall ? 1920 : 1350)
      const rgba = await sharp(buffer)
        .extract({ top: height - 420, left: 600, width: 480, height: 420 })
        .ensureAlpha()
        .raw()
        .toBuffer()
      assert.equal(
        jsQR(new Uint8ClampedArray(rgba), 480, 420)?.data,
        'https://bige.life',
      )
      const same = await p.locator('.poster img').evaluate(async (img) => {
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        const x = c.getContext('2d')
        x.drawImage(img, 0, 0)
        const data = x.getImageData(0, 0, c.width, c.height).data
        return Array.from(
          new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
        ).join(',')
      })
      assert.equal(
        same,
        Array.from(
          new Uint8Array(
            await crypto.subtle.digest(
              'SHA-256',
              await sharp(buffer).ensureAlpha().raw().toBuffer(),
            ),
          ),
        ).join(','),
      )
    }
    const nojs = await b.newPage({ javaScriptEnabled: false })
    await nojs.goto(base + '/ai')
    assert.match(await nojs.locator('#zh article').innerText(), /真实可用.*互动/)
    assert.match(await nojs.locator('#en article').innerText(), /v=1&d=u/)
    await nojs.close()
    console.log(engine, 'static protocol OK')
    for (const w of widths) {
      await p.setViewportSize({ width: w, height: w < 760 ? 844 : 940 })
      for (const [path, name] of [
        ['/classic', 'home'],
        ['/ai', 'ai'],
        [url(good), 'result'],
        ['/import', 'import'],
      ]) {
        await goto(path)
        if (name === 'result') await p.locator('.poster img').waitFor()
        if (name === 'home') {
          const box = await p.locator('.actions .primary').boundingBox()
          assert(box.y + box.height < (w < 760 ? 568 : 768))
          assert.equal(
            await p
              .locator('.art img')
              .evaluate((e) => getComputedStyle(e).animationName),
            'none',
          )
        }
        await fit()
        if (chrome && [390, 1440].includes(w))
          await shot((w === 390 ? 'mobile' : 'desktop') + '-' + name)
        if (name !== 'ai') {
          await btn('EN').click()
          if (name === 'result') await p.locator('.poster img').waitFor()
          await fit()
          if (chrome && [390, 1440].includes(w))
            await shot((w === 390 ? 'mobile' : 'desktop') + '-' + name + '-en')
        }
      }
      console.log(engine, 'layouts', w)
    }
    if (chrome)
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
    await goto('/classic')
    if (chrome) {
      await p.locator('.actions .primary').click()
      assert.match(
        await p.evaluate(() => navigator.clipboard.readText()),
        /https:\/\/bige.life\/ai/,
      )
      assert.equal(
        await p.evaluate(() => navigator.clipboard.readText()),
        'https://bige.life/ai/bige-v1',
      )
    }
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        configurable: true,
      }),
    )
    await p.locator('.actions .primary').click()
    assert.match(
      await p.locator('dialog textarea').inputValue(),
      /bige.life\/ai/,
    )
    await p.keyboard.press('Escape')
    await btn('下一个').click()
    await p.locator('.caption').click()
    await p.locator('dialog a').click()
    try { await p.locator('.poster img').waitFor() } catch (error) {
      console.error('Sample failure', p.url(), await p.locator('.poster').innerText().catch(()=>''), issues)
      throw error
    }
    assert.match(p.url(), /sample/)
    await p.goBack()
    await p.locator('.backup').click()
    await p.locator('textarea').fill('{"line":"<svg onload=alert(1)>"}')
    await p.locator('.primary').click()
    await p.locator('[role=alert]').waitFor()
    await p
      .locator('textarea')
      .fill('```json\n' + JSON.stringify(good) + '\n```')
    await p.locator('.primary').click()
    await p.locator('.poster img').waitFor()
    await p.reload()
    await p.locator('.poster img').waitFor()
    const tab = await ctx.newPage()
    await tab.bringToFront()
    await p.bringToFront()
    await tab.close()
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'canShare', { value: () => false }),
    )
    await png(btn('分享图片'), false)
    await goto(url({ ...good, e: 'AANL', r: 'u' }))
    await p.locator('h1').getByText('待探索镜像').waitFor()
    await p.locator('.poster img').waitFor()
    await goto(url({ ...good, j: 50 }))
    await p.locator('h1').getByText('混合镜像').waitFor()
    await p.locator('.poster img').waitFor()
    for (const bad of [
      '#v=2',
      '#v=1&d=3',
      '#' + fragment(good) + '&line=%3Csvg%3E',
    ]) {
      await goto('/result' + bad)
      await p.getByText('无法打开这面镜像').waitFor()
      assert.equal(await p.locator('.poster img').count(), 0)
    }
    console.log(engine, 'flows OK')
    if (chrome)
      for (const code of codes) {
        await goto(url(example(code, 'zh')))
        await png(btn('下载 PNG'), false, code + '-4x5')
        console.log(code, 'both PNG + QR + preview match')
      }
    assert.deepEqual([...new Set(issues)], [])
    console.log(engine, 'PASS', requests, 'routed requests')
  } finally {
    await b.close()
  }
}
