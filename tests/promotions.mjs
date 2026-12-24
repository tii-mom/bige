import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
// Run against local built sites. Optional second argument is the pre-change site.
import { chromium, webkit } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  esbuild: { jsx: 'automatic' },
})
try {
  const { promotions } = await server.ssrLoadModule('/src/promotions.ts')
  const { PartnerPromotions } = await server.ssrLoadModule(
    '/src/PartnerPromotions.tsx',
  )
  const html = (placement) =>
    renderToStaticMarkup(
      createElement(PartnerPromotions, { lang: 'en', placement }),
    )
  for (const item of promotions) {
    item.enabled = false
    for (const place of ['home', 'result'])
      assert(!html(place).includes(item.href))
    item.enabled = true
    for (const place of ['home', 'result']) {
      item.placements[place] = false
      assert(!html(place).includes(item.href))
      assert(html(place === 'home' ? 'result' : 'home').includes(item.href))
      item.placements[place] = true
    }
  }
  for (const item of promotions) item.enabled = false
  assert.equal(html('home') + html('result'), '')
  console.log('All switches OK')
} finally {
  await server.close()
}
const targets = ['https://3api.shop/', 'https://a9.lat/']
const out = 'output/v11'
mkdirSync(out, { recursive: true })
mkdirSync('output/review/ci-diagnostics', { recursive: true })
for (const [version, baseURL] of [
  ['before', process.argv[3]],
  ['after', testBase(process.argv[2] || 'http://localhost:4173')],
]) {
  if (!baseURL) continue
  assert(['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname))
  for (const engine of selectedEngines()) {
    const b = await launchEngine(engine)
    try {
      const ctx = await b.newContext({ baseURL, reducedMotion: 'reduce' })
      const p = await ctx.newPage()
      p.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
      const external = []
      await ctx.route('**/*', async (r) => {
        const req = r.request()
        if (
          req.url().startsWith(baseURL + '/') ||
          /^(data|blob):/.test(req.url())
        )
          return r.continue()
        external.push([req.url(), req.headers().referer, req.method()])
        return r.fulfill({
          contentType: 'text/html',
          body: '<title>intercepted</title>',
        })
      })
      for (const width of engine === webkit
        ? [320, 390]
        : [320, 375, 390, 430, 1280, 1440]) {
        await p.setViewportSize({ width, height: width < 760 ? 844 : 960 })
        for (const lang of ['zh', 'en']) {
          for (const place of ['home', 'result']) {
            await p.goto(
              place === 'home'
                ? '/classic?lang=' + lang
                : '/result#v=1&d=92&j=28&r=83&c=32&e=AAAA&lang=' + lang,
            )
            // WebKit same-document navigation may return before a new page
            // mounts; require the requested language and exact target content.
            try {
              await p.waitForFunction(({ place, lang }) => {
                if (document.documentElement.lang !== lang) return false
                if (place === 'home') return !!document.querySelector('.hero .intro h1') && !!document.querySelector('.samples')
                return document.querySelector('.options h1')?.textContent === (lang === 'zh' ? '掀桌重开侠' : 'Reset Riot') &&
                  JSON.stringify([...document.querySelectorAll('.dimension strong b')].map(n => n.textContent)) === JSON.stringify(['92','28','83','32']) &&
                  !!document.querySelector('.poster[aria-busy="false"] img')
              }, { place, lang })
            } catch (error) {
              console.error('Synthetic promotion nav state', engine.name(), version, width, place, lang, p.url(), await p.locator('html').getAttribute('lang'), await p.locator('h1').allTextContents())
              await p.screenshot({ path: 'output/review/ci-diagnostics/promotion-' + engine.name() + '-' + version + '-' + width + '-' + lang + '-' + place + '.png', fullPage: true }).catch(()=>{})
              throw error
            }
            assert.equal(await p.locator('html').getAttribute('lang'), lang)
            const module = p.locator('.promotions')
            if (version === 'before') assert.equal(await module.count(), 0)
            if (version === 'after') {
              await p
                .locator(
                  place === 'home'
                    ? '.examples + .promotions + #atlas'
                    : '.result + .promotions',
                )
                .waitFor({ state: 'attached' })
              assert.equal(await module.count(), 1)
              assert.equal(await module.locator('.project a').count(), 2)
              assert.match(
                await module.innerText(),
                lang === 'zh'
                  ? /数字资产存在风险/
                  : /Digital assets involve risk/,
              )
              const boxes = await module
                .locator('article')
                .evaluateAll((els) =>
                  els.map((e) => e.getBoundingClientRect().toJSON()),
                )
              if (width >= 1280) {
                assert.equal(boxes[0].height, boxes[1].height)
                assert.equal(boxes[0].y, boxes[1].y)
              } else assert(boxes[0].bottom <= boxes[1].top)
              await module.scrollIntoViewIfNeeded()
              await p.waitForFunction(() => {
                const imgs = [...document.querySelectorAll('.project img')]
                return (
                  imgs.length === 2 &&
                  imgs.every((i) => i.complete && i.naturalWidth > 0)
                )
              })
              assert(
                await module.evaluate((e) =>
                  [...e.querySelectorAll('*')].every(
                    (n) => n.scrollWidth <= n.clientWidth + 1 || !n.clientWidth,
                  ),
                ),
              )
              const apply = module.locator('.apply summary')
              await apply.focus()
              await p.keyboard.press('Enter')
              assert(await module.locator('.apply-body button').isDisabled())
              assert(!await module.locator('[name=consent]').isChecked())
              assert.equal(await module.locator('form [required]').count(),5)
              assert.equal(await module.locator('form').getAttribute('action'),null)
              if (engine===chromium && place==='home' && lang==='zh' && [390,1440].includes(width))
                await module.screenshot({path: out + '/form-' + width + '.png'})
              assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
              await p.keyboard.press('Enter')
              assert.equal(external.length, 0)
              if (width === 390 && lang === 'zh') {
                for (const [i, target] of targets.entries()) {
                  const a = module.locator('.project a').nth(i)
                  assert.equal(await a.getAttribute('href'), target)
                  const card = module.locator("article").nth(i)
                  assert(await card.evaluate(el => {
                    const r = el.getBoundingClientRect()
                    const points = [el.querySelector("img"), el.querySelector("h3")].map(n => {
                      const b = n.getBoundingClientRect()
                      return [b.x + b.width / 2, b.y + b.height / 2]
                    })
                    points.push([r.right - 16, r.top + 25])
                    return points.every(([x,y]) => document.elementFromPoint(x,y)?.closest("a") === el.querySelector("a"))
                  }))
                  assert.equal(
                    await a.getAttribute('rel'),
                    'noopener noreferrer',
                  )
                  assert.equal(
                    await a.getAttribute('referrerpolicy'),
                    'no-referrer',
                  )
                  await a.focus()
                  const [tab] = await Promise.all([
                    ctx.waitForEvent('page', { timeout: 5000 }),
                    p.keyboard.press('Enter'),
                  ])
                  await tab.waitForLoadState()
                  assert.equal(tab.url(), target)
                  assert(
                    await tab.evaluate(
                      () => !window.opener && !document.referrer,
                    ),
                  )
                  assert.deepEqual(external.splice(0), [
                    [target, undefined, 'GET'],
                  ])
                  await tab.close()
                  await a.blur()
                }
              }
            }
            assert(
              await p.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            )
            if (engine === chromium && [390, 1440].includes(width)) {
              await p.evaluate(async () => {
                for (const i of document.images) i.loading = 'eager'
                await Promise.all([...document.images].map((i) => i.decode()))
                scrollTo(0, 0)
              })
              await p.screenshot({
                path:
                  out + '/' + [place, width, lang, version].join('-') + '.png',
                fullPage: true,
                animations: 'disabled',
              })
              if (version === 'after')
                await module.screenshot({
                  path: out + '/strip-' + width + '-' + lang + '.png',
                })
            }
          }
        }
        console.log(version, engine.name(), width, 'OK')
      }
      for (const u of [
        '/sample#v=1&d=92&j=28&r=83&c=32&e=AAAA&lang=zh',
        '/result#bad',
        '/import',
        '/play',
        '/ai',
        '/ai/my-card',
        '/ai/roast-me',
      ]) {
        await p.goto(u)
        assert.equal(await p.locator('.promotions').count(), 0)
      }
      assert.deepEqual(external, [])
    } finally {
      await b.close()
    }
  }
}
