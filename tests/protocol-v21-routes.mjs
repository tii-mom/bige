// Build first. Serve only the generated local protocol files; no public
// endpoint, AI provider, private data or production history is accessed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { requestCard, sampleLink } from '../src/compat.ts'
import { parseInput } from '../src/parse.ts'
const host = 'https://bige.life'
const routes = new Map([
  ['/ai', 'ai.html'],
  ['/ai/roast-me', 'ai/roast-me.html'],
  ['/ai/roast-me-en', 'ai/roast-me-en.html'],
  ['/ai/my-card', 'ai/my-card.html'],
  ['/ai/my-five', 'ai/my-five.html'],
  ['/ai/bige-v1', 'ai/bige-v1.html'],
  [
    '/ai/create-my-personality-card-from-our-chat-history-and-return-link',
    'ai/create-my-personality-card-from-our-chat-history-and-return-link.html',
  ],
  ['/ai/schema.json', 'ai/schema.json'],
  ['/llms.txt', 'llms.txt'],
])
test('built first-party language routes and historic aliases over isolated local HTTP', async (t) => {
  const server = createServer(async (req, res) => {
    const file = routes.get(req.url)
    if (!file) return res.writeHead(404).end()
    try {
      const bytes = await readFile('dist/' + file)
      res.setHeader(
        'content-type',
        file.endsWith('.json')
          ? 'application/json'
          : file.endsWith('.txt')
            ? 'text/plain'
            : 'text/html; charset=utf-8',
      )
      res.end(bytes)
    } catch {
      res.writeHead(500).end()
    }
  })
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  const seen = []
  for (const [path] of routes) {
    const response = await fetch(base + path)
    assert.equal(response.status, 200, path)
    const text = await response.text()
    if (path === '/ai/roast-me-en') {
      assert(text.includes('<html lang="en">'))
      assert(text.includes(requestCard(host, 'en').replaceAll('&', '&amp;')))
      assert(text.includes(sampleLink(host, 'en').replaceAll('&', '&amp;')))
      assert(!text.includes('请用中文'))
      assert(!text.includes('lang=zh'))
      assert(!text.includes('section id="zh"'))
    } else if (path.startsWith('/ai/') && !path.endsWith('.json')) {
      assert(
        text.includes(requestCard(host, 'zh').replaceAll('&', '&amp;')),
        path,
      )
    } else if (path === '/ai') {
      assert(
        text.includes('section id="zh"') && text.includes('section id="en"'),
      )
    } else if (path === '/llms.txt') {
      assert(text.includes('/ai/roast-me-en'))
    } else if (path.endsWith('.json')) {
      assert.equal(JSON.parse(text).title, 'BIGE v1')
    }
    seen.push(path)
  }
  assert.equal(seen.length, 9)
  assert.equal(parseInput(sampleLink(host, 'en')).lang, 'en')
  assert.equal(parseInput(sampleLink(host, 'zh')).lang, 'zh')
})
