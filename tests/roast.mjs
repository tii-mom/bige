import { selectedEngines, launchEngine, testBase } from './browser-env.mjs'
import { chromium, webkit } from 'playwright'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import jsQR from 'jsqr'
import assert from 'node:assert/strict'
const srv = createServer((req, res) => {
  let u = req.url.split('?')[0]
  if (u.includes('..') || !/^\/[\w./-]*$/.test(u) || u.includes('..'))
    return res.end()
  if (u === '/') u = '/index'
  if (!u.includes('.')) u += '.html'
  try {
    const data = readFileSync('dist' + u)
    res.setHeader(
      'Content-Type',
      {
        html: 'text/html',
        css: 'text/css',
        js: 'text/javascript',
        svg: 'image/svg+xml',
        png: 'image/png',
      }[u.split('.').pop()] || 'application/octet-stream',
    )
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
})
srv.listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
const baseURL = testBase(process.argv[2] || 'http://127.0.0.1:' + srv.address().port)
try {
  for (const engine of selectedEngines()) {
    const b = await launchEngine(engine)
    try {
      const p = await b.newPage({
        baseURL,
        viewport: { width: engine === webkit ? 320 : 1250, height: 860 },
      })
      p.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS || 30000))
      await p.goto(
        '/result#v=1&d=92&j=28&r=83&c=32&e=AAAA&lang=zh&who=私下观察&think=u&gift=u&twist=u&grow=u&roast=你说一键生成。用户按一下，我投胎一次。',
      )
      const [dl] = await Promise.all([
        p.waitForEvent('download'),
        p.getByText('下载 PNG', { exact: true }).click(),
      ])
      const rgba = await sharp(await dl.path())
        .extract({ left: 680, top: 1050, width: 400, height: 300 })
        .ensureAlpha()
        .raw()
        .toBuffer()
      const url = jsQR(new Uint8ClampedArray(rgba), 400, 300)?.data
      assert.equal(url, 'https://bige.life')
      assert(!p.url().includes('roast'))
      await dl.saveAs('output/BIGE-roast.png')
      await p.reload()
      assert.match(await p.locator('.reading').innerText(), /私下观察/)
      await p.locator('.captionCopy').waitFor()
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      )
      const response = await p.goto(
        '/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh&roast=无依据',
      )
      await p.getByText('无法打开这面镜像').waitFor()
      console.log(
        engine.name(),
        'public QR, refresh, width and no-evidence checks passed',
      )
    } finally {
      await b.close()
    }
  }
} finally {
  srv.close()
}
