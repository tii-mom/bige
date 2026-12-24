import test from 'node:test'
import assert from 'node:assert/strict'
import { example, roles, codes, classify, keys } from '../src/model.ts'
import { parse, fragment, safe } from '../src/parse.ts'
import fs from 'node:fs'
import sharp from 'sharp'
const p = example('BEIA', 'zh'),
  url = fragment(p)
test('16 distinct types × both languages, JSON and URL roundtrip', () => {
  assert.equal(codes.length, 16)
  for (const c of codes)
    for (const lang of ['zh', 'en']) {
      const data = example(c, lang)
      for (const record of [
        parse(fragment(data)),
        parse(JSON.stringify(data), true),
        parse('```json\n' + JSON.stringify(data) + '\n```', true),
      ]) {
        assert.deepEqual({ ...record }, data)
        assert.equal(classify(record), c)
      }
    }
  for (const r of Object.values(roles))
    for (const line of r.slice(4, 6)) assert(safe(line), line)
})
test('boundary values on every dimension and conservative evidence', () => {
  for (const [i, k] of keys.entries()) {
    for (const n of [0, 44, 45, 50, 55, 56, 100]) {
      const c = classify(parse(fragment({ ...p, [k]: n })))
      if (n >= 45 && n <= 55) assert.equal(c, 'MIX')
      else assert.equal(c[i], (n < 45 ? 'SEDA' : 'BVIC')[i])
    }
    for (const [e, v, valid] of [
      ['A', 'u', false],
      ['N', 33, false],
      ['L', 50, true],
      ['N', 'u', true],
      ['L', 'u', true],
    ]) {
      const input = fragment({
        ...p,
        e: 'A'.repeat(i) + e + 'A'.repeat(3 - i),
        [k]: v,
      })
      if (valid) assert.equal(classify(parse(input)), 'OPEN')
      else assert.throws(() => parse(input))
    }
  }
})
test('untrusted fragments rejected', () => {
  for (const bad of [
    '',
    url.slice(0, -4),
    url + '&v=1',
    url + '&next=https://evil.test',
    url + '&__proto__=x',
    url + '&line=%ED%A0%80',
    url + '&line=%3Csvg%3E',
    url + '&line=' + 'a'.repeat(57),
    url + '&line=%0A',
    url + '&line=12345678',
    'x'.repeat(2049),
    ...['-2', '2.1', '001', '101', 'Infinity', 'NaN', '5e1', '%37', ''].map(
      (x) => url.replace('78', x),
    ),
    url.replace('v=1', 'v=2'),
    url.replace('zh', 'fr'),
    url.replace('AAAA', 'AAAX'),
    url.replace('&j=24', ''),
  ])
    assert.throws(() => parse(bad), bad)
  assert.equal(
    parse(url + '&line=' + encodeURIComponent('先开工，再想想。')).line,
    '先开工，再想想。',
  )
})
test('JSON rejects unsafe text, malformed fences, duplicate keys, non-object and surplus input', () => {
  const s = JSON.stringify(p)
  for (const bad of [
    'null',
    '[]',
    '',
    s + s,
    '```json\n' + s,
    s.replace('78', '78.0'),
    s.replace('78', '"78"'),
    s.replace('78', '[]'),
    s.replace('{', '{"v":1,'),
    s.replace('{', '{"extra":"hi",'),
    s.replace('}', ',}'),
    ' '.repeat(2049),
    ...[
      '<img onerror=alert(1)>',
      'https://a.com',
      'a@b.org',
      '414-111-3333',
      '\u202Etest',
      null,
      [],
      {},
      'a'.repeat(57),
    ].map((line) => JSON.stringify({ ...p, line })),
  ])
    assert.throws(() => parse(bad, true))
})
test('each transparent character has independent visible pixels, SVG and icon', async () => {
  const fingerprints = new Set()
  for (const c in roles) {
    const base = 'public/characters/' + c,
      img = sharp(base + '.png')
    const { width, height, hasAlpha } = await img.metadata()
    assert(width === 1500 && height === 1500 && hasAlpha)
    const mini = await img.resize(60).ensureAlpha().raw().toBuffer()
    const alpha = mini.filter((_, i) => i % 4 === 3)
    assert(alpha.includes(0) && alpha.filter((x) => x > 230).length > 400)
    fingerprints.add(alpha.toString('base64'))
    assert.equal(
      (await sharp('public/icons/' + c + '.png').metadata()).width,
      192,
    )
    assert(
      !/script|href|foreignObject/i.test(
        fs.readFileSync(base + '.svg', 'utf8').replace(/href="data:image\/png;base64,[A-Za-z0-9+/=]+"/g, ''),
      ),
    )
  }
  assert.equal(fingerprints.size, 18)
})
test('AI-only reflections roundtrip and reject unsupported notes', () => {
  const x = {
    v: 1,
    d: 90,
    j: 20,
    r: 90,
    c: 72,
    e: 'AAAA',
    lang: 'zh',
    who: '你常先画出目标再讨论取舍',
    think: '会用反例检查想法',
    gift: '能把抽象目标拆成步骤',
    twist: '推进很快却重视细节',
    grow: '下一次先列出停止条件',
  }
  assert.equal(
    parse(fragment({ ...x, e: 'LNNN', d: 'u', j: 'u', r: 'u', c: 'u' })).who,
    x.who,
  )
  assert.deepEqual({ ...parse(fragment(x)) }, x)
  assert.deepEqual({ ...parse(JSON.stringify(x), true) }, x)
  for (const patch of [
    { gift: '' },
    { grow: '长'.repeat(37) },
    { think: '<img>' },
    { d: 'u', j: 'u', r: 'u', c: 'u', e: 'NNNN' },
    { line: '旧句' },
  ])
    assert.throws(() => parse(fragment({ ...x, ...patch })))
})
