import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
import { classify, roles, keys } from '../src/model.ts'
import { parseResultLocation } from '../src/parse.ts'
mkdirSync('output/closure', { recursive: true })
mkdirSync('output/review/ci-diagnostics', { recursive: true })
for (const engine of selectedEngines()) {
  const width = engine === chromium ? 1440 : 390
  const b = await launchEngine(engine)
  try {
    const p = await b.newPage({
      baseURL: testBase('https://' + process.argv[2]),
      viewport: { width, height: 910 },
    })
    const waitResult = async (link) => {
      const u = new URL('/result' + link, 'https://bige.life')
      const profile = parseResultLocation(u.hash, u.search)
      const heading = roles[classify(profile)][profile.lang === 'en' ? 3 : 1]
      const values = keys.map(k => profile[k] === 'u' ? '—' : String(profile[k]))
      // same-document hash navigation can resolve before the new result mounts.
      // Wait for the exact target semantics, not a previous poster.
      await p.waitForFunction(({ heading, lang, values }) =>
        document.documentElement.lang === lang &&
        document.querySelector('.options h1')?.textContent === heading &&
        JSON.stringify([...document.querySelectorAll('.dimension strong b')].map(n => n.textContent)) === JSON.stringify(values) &&
        !!document.querySelector('.poster[aria-busy="false"] img'),
        { heading, lang: profile.lang, values },
        { timeout: Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000) })
    }
    for (const [idx, link] of (process.argv.slice(3).length ? process.argv.slice(3) : ['#v=1&d=91&j=22&r=88&c=72&e=AAAA&lang=zh','#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh']).entries()) {
      await p.goto('/result' + link)
      try { await waitResult(link) } catch (error) {
        console.error('Synthetic closure nav state', engine.name(), idx, p.url(), await p.locator('h1').allTextContents(), await p.locator('.dimension').count())
        await p.screenshot({ path: 'output/review/ci-diagnostics/closure-' + engine.name() + '-' + idx + '.png', fullPage: true }).catch(()=>{})
        throw error
      }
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
    const control = '#v=1&d=91&j=22&r=88&c=72&e=AAAA&lang=zh'
    await p.goto('/result' + control)
    await waitResult(control)
    await p.screenshot({
      path: 'output/closure/' + width + '.png',
      fullPage: true,
    })
    // V2.1 deliberately allows bounded UTM parameters; unknown/duplicate
    // parameters remain invalid. Exercise both branches rather than expecting
    // a now-supported link to open the error screen.
    const limited = '#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh'
    for (const provider of ['chatgpt.com', 'gemini.google.com', 'claude.ai']) {
      const target = '?utm_source=' + provider + '&utm_medium=referral' + limited
      await p.goto('/result' + target)
      await waitResult(target)
    }
    for (const query of ['?utm_source=bad', '?unexpected=bad', '?utm_source=chatgpt.com&utm_source=claude.ai']) {
      await p.goto('/result' + query + limited)
      await p.getByText('无法打开这面镜像').waitFor()
      assert.equal(await p.locator('.poster img').count(), 0)
    }
  } finally {
    await b.close()
  }
}
