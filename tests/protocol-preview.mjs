import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import jsQR from 'jsqr'
import Ajv2020 from 'ajv/dist/2020.js'
const live = process.argv[2] === 'live'
const canonical = live ? 'https://bige.life' : 'https://protocol-v1.bige-life.pages.dev'
const base = testBase(canonical)
const protocolOrigin = process.env.BIGE_TEST_URL ? 'https://bige.life' : canonical
const result = base + '/result#v=1&d=91&j=22&r=88&c=72&e=AAAL&lang=zh'
const sample = { v: 1, d: 91, j: 22, r: 88, c: 72, e: 'AAAL', lang: 'zh' }
const dest = live ? 'output/live-v1/' : 'output/protocol-check/'
mkdirSync(dest, { recursive: true })
const write = (name, data) => writeFileSync(dest + name, data)
const hash = (data) => createHash('sha256').update(data).digest('hex')
const check = (x, s) => assert.ok(x, s)
for (const engine of selectedEngines()) {
  const mobile = engine === webkit,
    device = mobile ? 'mobile' : 'desktop'
  const b = await launchEngine(engine)
  try {
    const client = await b.newContext({
      baseURL: base,
      javaScriptEnabled: false,
    })
    const plain = await client.newPage()
    const ai = await plain.goto('/ai')
    assert.equal(ai.status(), 200)
    assert.equal(ai.url(), base + '/ai')
    assert.match(ai.headers()['content-type'], /^text\/html/)
    const zh = await plain.locator('#zh article').innerText()
    const en = await plain.locator('#en article').innerText()
    for (const token of [
      'BIGE-16',
      'SEDA',
      'BVIC',
      'BEIC',
      'NNNN',
      '/result#v=1',
      '/import',
      '/ai/schema.json',
      'L',
      'u',
    ])
      check(zh.includes(token) && en.includes(token), token)
    for (const token of [
      '真实可用',
      '联结',
      '证据',
      '不诊断',
      '不访问私人文件',
      '不编造',
      '有限观察',
    ])
      check(
        zh.includes(token),
        token,
      )
    await plain.screenshot({
      path: dest + device + '-no-js.png',
      fullPage: true,
    })
    const llms = await client.request.get('/llms-legacy.txt')
    assert.equal(llms.status(), 200)
    assert.match(llms.headers()['content-type'], /^text\/plain/)
    assert.match(await llms.text(), /BIGE-16/)
    assert(!(await llms.text()).includes('<html'))
    const schema = await client.request.get('/ai/schema.json')
    assert.equal(schema.status(), 200)
    assert.match(schema.headers()['content-type'], /^application\/json/)
    const valid = new Ajv2020({ strict: false }).compile(await schema.json())
    assert(valid(sample))
    assert(valid({ ...sample, c: 'u', e: 'AAAN' }))
    for (const bad of [
      { e: 'AAAN' },
      { v: 2 },
      { r: 101 },
      { code: 'BEIC' },
      { e: 'AAAA', j: 'u' },
      { lang: 'cn' },
      { line: '<script>' },
    ])
      assert(!valid({ ...sample, ...bad }))
    assert.equal(
      (await client.request.get('/ai/does-not-exist.json')).status(),
      404,
    )
    console.log(
      device,
      'PASS no-JS protocol, plain text, schema with valid/invalid profiles, missing file 404',
    )
    await client.close()
    const ctx = await b.newContext({
      baseURL: base,
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 960 },
      deviceScaleFactor: mobile ? 2 : 1,
      acceptDownloads: true,
      reducedMotion: 'reduce',
    })
    if (!mobile)
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
    const page = await ctx.newPage()
    page.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
    const issues = [],
      urls = new Set()
    page.on('request', (r) => {
      if (!r.url().startsWith('http')) return
      urls.add(r.url())
      if (
        !r.url().startsWith(base + '/') ||
        r.method() !== 'GET' ||
        /AAAL|AAAA|[?&]d=|#v=/.test(r.url())
      )
        issues.push(r.url())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) issues.push(r.url())
    })
    page.on('pageerror', (e) => issues.push(e.message))
    const btn = (name) => page.getByRole('button', { name, exact: true })
    const shot = async (name) =>
      page.screenshot({
        path: dest + device + '-' + name + '.png',
        fullPage: true,
      })
    await page.goto(process.env.BIGE_TEST_URL ? '/classic' : '/')
    if (!mobile) {
      await page.locator('.actions .primary').click()
      const prompt = await page.evaluate(() => navigator.clipboard.readText())
      assert(prompt.includes(protocolOrigin + '/ai'))
      write('copied-request.txt', prompt)
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        protocolOrigin + '/ai/bige-v1',
      )
      await page.goto('/ai/bige-v1')
      await page.locator('#zh button').click()
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        zh,
      )
    }
    const response = await page.goto(result)
    assert.equal(response.status(), 200)
    assert.match(response.headers()['content-type'], /^text\/html/)
    assert.match(await response.text(), /人格结果 · Personality result/)
    assert.equal(page.url(), result)
    const poster = page.locator('.poster img')
    async function loaded() {
      await poster.waitFor()
      await poster.evaluate((el) => el.decode())
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
    }
    await loaded()
    assert.match(await page.locator('.reading').innerText(), /此链接只含四维数据/)
    assert.equal(page.url(), result)
    await page.evaluate(() => scrollTo(0, 0))
    assert.equal(await page.locator('h1').innerText(), '待探索镜像')
    assert.match(await page.locator('.options').innerText(), /联结证据有限/)
    assert.equal(await page.locator('.dimension').count(), 4)
    assert.match(await page.locator('.chart').innerText(), /有限/)
    await shot('AAAL')
    async function download(name, h, button = '下载 PNG') {
      const pending = page.waitForEvent('download')
      await btn(button).click()
      const dl = await pending
      const data = readFileSync(await dl.path())
      const image = sharp(data)
      const m = await image.metadata()
      assert.equal(m.format, 'png')
      assert.equal(m.width, 1080)
      assert.equal(m.height, h)
      const qr = await image
        .clone()
        .extract({ left: 600, top: h - 420, width: 480, height: 420 })
        .ensureAlpha()
        .raw()
        .toBuffer()
      assert.equal(
        jsQR(new Uint8ClampedArray(qr), 480, 420)?.data,
        'https://bige.life',
      )
      const pixels = await poster.evaluate(async (img) => {
        const c = document.createElement('canvas')
        c.width = img.naturalWidth
        c.height = img.naturalHeight
        const x = c.getContext('2d')
        x.drawImage(img, 0, 0)
        return [
          ...new Uint8Array(
            await crypto.subtle.digest(
              'SHA-256',
              x.getImageData(0, 0, c.width, c.height).data,
            ),
          ),
        ]
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('')
      })
      assert.equal(hash(await image.ensureAlpha().raw().toBuffer()), pixels)
      write(device + '-' + name + '.png', data)
      console.log(
        device,
        name,
        m.width,
        h,
        'PASS pixel match + QR',
        hash(data).slice(0, 12),
      )
      return hash(data)
    }
    const original = await download('card-4x5', 1350)
    await page.evaluate(() =>
      Object.defineProperty(navigator, 'canShare', {
        value: () => false,
        configurable: true,
      }),
    )
    assert.equal(await download('share-fallback', 1350, '分享图片'), original)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'canShare', {
        value: () => true,
        configurable: true,
      })
      Object.defineProperty(navigator, 'share', {
        value: async ({ files }) => {
          window.payload = [
            files.length,
            files[0].name,
            files[0].type,
            files[0].size,
          ]
        },
      })
    })
    await btn('分享图片').click()
    const payload = await page.evaluate(() => window.payload)
    assert.deepEqual(payload.slice(0, 3), [1, 'BIGE-OPEN.png', 'image/png'])
    assert(payload[3] > 20000)
    await page.goto('/import')
    if (!mobile) {
      await btn('复制完整分析指令').click()
      const full = await page.evaluate(() => navigator.clipboard.readText())
      assert(full.includes(zh) && full.includes('只输出 JSON'))
      write('backup-prompt.txt', full)
    }
    await page
      .locator('textarea')
      .fill('```json\n' + JSON.stringify(sample) + '\n```')
    await page.locator('.primary').click()
    await loaded()
    assert.equal(page.url(), result)
    const imported = await download('import-card', 1350)
    if (mobile && imported !== original) {
      // A WebKit re-render can round anti-aliased logo channels by one.
      // The same-page preview/download and share checks remain exact.
      const a = await sharp(dest + device + '-card-4x5.png').ensureAlpha().raw().toBuffer()
      const b = await sharp(dest + device + '-import-card.png').ensureAlpha().raw().toBuffer()
      assert.equal(a.length, b.length)
      let changed = 0
      for (let i = 0; i < a.length; i += 4) {
        let delta = 0
        for (let k = 0; k < 4; k++) delta = Math.max(delta, Math.abs(a[i + k] - b[i + k]))
        if (!delta) continue
        const x = (i / 4) % 1080, y = Math.floor(i / 4 / 1080)
        // cards.ts: tilted(42,48,-0.055), logo backing [-11,-20]..[251,90].
        // Transformed bounds [29.9,14.2]..[297.6,138.5]; <=4px raster margin.
        assert(delta <= 1 && x >= 26 && x <= 301 && y >= 11 && y <= 142, 'cross-render changed outside one-level logo antialias rounding')
        changed++
      }
      assert(changed <= Math.floor(1080 * 1350 * 0.001), 'cross-render changed more than 0.1% of pixels')
      console.log(device, 'import logo-only rounding', changed, 'pixels max delta 1; all other pixels exact')
    } else assert.equal(imported, original)
    await page.goto(result.replace('AAAL', 'AAAA'))
    await page.getByRole('heading', { name: '人间催命符' }).waitFor()
    await loaded()
    assert.match(await page.locator('.options').innerText(), /BEIC/)
    await shot('AAAA')
    await download('control-BEIC', 1350)
    await page.goto(base + '/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh')
    await page.getByRole('heading', { name: '待探索镜像' }).waitFor()
    await loaded()
    await shot('NNNN')
    for (const url of [
      base + '/result',
      result.replace('v=1', 'v=2'),
      result.replace('AAAL', 'AAAN'),
      result.replace('&d=91&', '&d=101&'),
      result + '&d=0',
      result + '&line=%3Cscript%3E',
    ]) {
      await page.goto(url)
      await page.getByRole('heading', { name: '无法打开这面镜像' }).waitFor()
      assert.equal(await poster.count(), 0)
    }
    await shot('invalid')
    assert.deepEqual(issues, [])
    write(device + '-requests.txt', [...urls].join('\n'))
    console.log(
      device,
      'PASS AAAL OPEN, AAAA BEIC, NNNN OPEN, 6 invalid, JSON identical, simulated share + real fallback, no external requests',
    )
  } finally {
    await b.close()
  }
}
