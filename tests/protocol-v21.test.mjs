import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import Ajv2020 from 'ajv/dist/2020.js'
import { example, classify, codes, keys } from '../src/model.ts'
import {
  parse,
  fragment,
  parseInput,
  parseResultLocation,
  publicLegacyLine,
  safe,
  safeTextPattern,
} from '../src/parse.ts'
import { requestCard, sampleLink, summaryGuide } from '../src/compat.ts'
const p = {
  ...example('BEIA', 'en'),
  who: 'A modest prototype',
  think: 'Check the evidence',
  gift: 'u',
  twist: 'u',
  grow: 'u',
  roast: 'One plan. No action.',
}
const raw = fragment(p)
const host = 'https://bige.life'
const unknown = { v: 1, d: 'u', j: 'u', r: 'u', c: 'u', e: 'NNNN', lang: 'en' }
const preview = 'https://protocol-v1.bige-life.pages.dev'

test('V2.1 all supported import envelopes and historical format', () => {
  const json = JSON.stringify(p)
  for (const input of [
    json,
    '  ' + json + '  ',
    '```json\n' + json + '\n```',
    'Here is your result.\n```JSON\n' + json + '\n```\nThis is an observation.',
    raw,
    '#' + raw,
    host + '/result#' + raw,
    host + '/result/#' + raw,
    'https://www.bige.life/result#' + raw,
    host + '/result?utm_source=chatgpt.com&utm_medium=referral#' + raw,
    '[Open BIGE](' + host + '/result#' + raw + ')',
    raw.replace('One%20plan.%20No%20action.', 'One+plan.+No+action.'),
  ])
    assert.deepEqual({ ...parseInput(input) }, p, input)
  assert.deepEqual({ ...parseInput(preview + '/result#' + raw, preview) }, p)
  assert.deepEqual(
    { ...parseInput(fragment({ ...unknown, line: 'Historical caption' })) },
    { ...unknown, line: 'Historical caption' },
  )
  assert.equal(publicLegacyLine({ ...unknown, line: 'Historical caption' }), '')
  assert.equal(
    publicLegacyLine({ ...example('BEIA', 'en'), line: 'Historical caption' }),
    'Historical caption',
  )
})

test('V2.1 tracking validation recognizes only bounded documented parameters', () => {
  for (const q of [
    '',
    '?utm_source=chatgpt.com',
    '?utm_source=claude.ai',
    '?utm_source=gemini.google.com',
    '?utm_medium=referral&utm_source=chatgpt.com',
  ])
    assert.deepEqual({ ...parseResultLocation('#' + raw, q) }, p)
  for (const q of [
    '?utm_source=bad',
    '?utm_medium=referral',
    '?utm_source=chatgpt.com&utm_source=claude.ai',
    '?utm_source=chatgpt.com&utm_medium=evil',
    '?utm_source=chatgpt.com&token=abc',
    '?%75tm_source=chatgpt.com',
    '?utm_source=chatgpt.com%26x=1',
    '?utm_source=chatgpt.com&',
    '?',
    '?' + 'a'.repeat(121),
  ])
    assert.throws(() => parseResultLocation('#' + raw, q), q)
})

test('V2.1 rejects foreign URLs, spoofed hosts, scope, redirects, and ambiguous wrappers locally', () => {
  const json = JSON.stringify(p)
  for (const input of [
    'https://evil.test/result#' + raw,
    'http://bige.life/result#' + raw,
    'https://bige.life.evil.test/result#' + raw,
    'https://www.bige.life.evil.test/result#' + raw,
    'https://foo.bige.life/result#' + raw,
    'https://www.bige.life:8443/result#' + raw,
    'https://bige.life@evil.test/result#' + raw,
    'https://evil.test@bige.life/result#' + raw,
    'https://bige.life:8080/result#' + raw,
    '//bige.life/result#' + raw,
    'https://bige.life/%72esult#' + raw,
    'https://bige.life//result#' + raw,
    'https://bige.life/x/../result#' + raw,
    'https://bige.life/ai#' + raw,
    'https://bige.life/sample#' + raw,
    preview + '/result#' + raw,
    'https://bige.life/result',
    'https://bige.life/result?next=https://evil.test#' + raw,
    'https://bige.life/result?utm_source=chatgpt.com&data=secret#' + raw,
    'https://bige.life/result#' + raw + '&roast=duplicate',
    'https://bige.life/result#' + raw.replaceAll('&', '%26'),
    '[Open](https://evil.test/result#' + raw + ')',
    '[Open](' + host + '/result#' + raw + ') extra text',
    'Here ' + json,
    '```json\n' + json + '\n```\n```json\n' + json + '\n```',
    '```json\n' + json + '\n```\nhttps://evil.test',
    'Other object ' + json + '\n```json\n' + json + '\n```',
    'x'.repeat(4097),
  ])
    assert.throws(() => parseInput(input), input)
})

test('V2.1 pattern parity with JSON Schema, lexical validation remains strict', () => {
  const schema = JSON.parse(fs.readFileSync('public/ai/schema.json', 'utf8'))
  const ajv = new Ajv2020({ strict: false })
  const validate = ajv.compile(schema)
  assert.equal(schema.properties.line.pattern, safeTextPattern)
  assert.equal(schema.properties.roast.pattern, safeTextPattern)
  for (const text of [
    '中文普通文本',
    'One plan. No action.',
    '𠮷'.repeat(32),
    'u',
    '  ',
    'abc\n',
    'abc\r',
    'abc\t',
    'abc\u202E',
    '<svg>',
    'www.',
    'WWW.',
    'https:',
    'abc.def',
    '123456',
    '1-2-3-4-5-6',
    'a@b.com',
    'emoji🙂',
    '𠮷'.repeat(33),
  ]) {
    const x = { ...p, roast: text }
    assert.equal(Boolean(validate(x)), safe(text, 32), text)
    if (validate(x)) assert.deepEqual({ ...parseInput(JSON.stringify(x)) }, x)
    else assert.throws(() => parseInput(JSON.stringify(x)), text)
  }
  const json = JSON.stringify(p)
  for (const bad of [
    json.replace('"d":78', '"d":78.0'),
    json.replace('"d":78', '"d":7.8e1'),
    json.replace('"d":78', '"d":078'),
    json.replace('"d":78', '"d":"78"'),
    json.replace('{', '{"v":1,'),
    json.replace('"v":1', '"\\u0076":1'),
  ])
    assert.throws(() => parseInput(bad), bad)
  assert.throws(() =>
    parseInput(JSON.stringify({ ...unknown, roast: 'No evidence' })),
  )
  const old = { ...unknown, line: 'Legacy input only' }
  assert(validate(old))
  assert.equal(publicLegacyLine(parseInput(JSON.stringify(old))), '')
})

test('V2.1 language-specific canonical link, consistent summary constraints, no fake evidence', () => {
  for (const lang of ['zh', 'en']) {
    const prompt = requestCard(host, lang)
    assert(prompt.includes(sampleLink(host, lang)))
    assert(prompt.includes(summaryGuide(lang)))
    assert(prompt.includes('2048'))
    assert.equal(classify(parseInput(sampleLink(host, lang))), 'OPEN')
    assert.equal(parseInput(sampleLink(host, lang)).lang, lang)
  }
  assert(!requestCard(host, 'en').includes('lang=zh'))
  assert(!requestCard(host, 'en').includes('请用中文'))
  assert(!requestCard(host, 'zh').includes('lang=en'))
})

test('classification remains exactly 16 and evidence/mixed priority unchanged', () => {
  let cases = 0
  for (const d of [0, 44, 45, 50, 55, 56, 100])
    for (const j of [0, 44, 45, 50, 55, 56, 100])
      for (const r of [0, 44, 45, 50, 55, 56, 100])
        for (const c of [0, 44, 45, 50, 55, 56, 100]) {
          const result = classify(
            parseInput(
              JSON.stringify({ ...example('BEIA', 'en'), d, j, r, c }),
            ),
          )
          const expected = [d, j, r, c].some((n) => n >= 45 && n <= 55)
            ? 'MIX'
            : [d, j, r, c]
                .map((n, i) => ['SB', 'EV', 'DI', 'AC'][i][+(n > 55)])
                .join('')
          assert.equal(result, expected)
          cases++
        }
  assert.equal(cases, 2401)
  assert.equal(codes.length, 16)
  let evidenceCases = 0
  for (const a of 'ALN')
    for (const b of 'ALN')
      for (const c of 'ALN')
        for (const d of 'ALN') {
          const es = [a, b, c, d],
            data = { ...example('BEIA', 'en'), e: es.join('') }
          keys.forEach((key, i) => {
            if (es[i] === 'N') data[key] = 'u'
          })
          assert.equal(
            classify(parseInput(fragment(data))),
            data.e === 'AAAA' ? 'BEIA' : 'OPEN',
          )
          evidenceCases++
        }
  assert.equal(evidenceCases, 81)
})
