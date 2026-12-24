import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { methodsFor } from '../src/methods.ts'
import { codes, example, classify } from '../src/model.ts'
const base = example('BEIA', 'zh')
const open = { ...base, e: 'LNNN', j: 'u', r: 'u', c: 'u' }
const mixed = { ...base, d: 50 }
test('methods: every one of 16 types plus MIX and OPEN has three distinct cards in both languages', () => {
  const ids = new Set()
  const zhText = new Set(),
    enText = new Set()
  const profiles = [...codes.map((c) => example(c, 'zh')), mixed, open]
  assert.equal(profiles.length, 18)
  for (const p of profiles) {
    const zh = methodsFor(p, 'zh'),
      en = methodsFor(p, 'en')
    assert.equal(zh.cards.length, 3)
    assert.equal(en.cards.length, 3)
    assert.equal(
      zh.mode,
      classify(p) === 'OPEN'
        ? 'limited'
        : classify(p) === 'MIX'
          ? 'mixed'
          : 'typed',
    )
    assert.equal(en.mode, zh.mode)
    for (let i = 0; i < 3; i++) {
      const a = zh.cards[i],
        b = en.cards[i]
      assert.equal(a.id, b.id)
      assert(!ids.has(a.id))
      ids.add(a.id)
      for (const field of ['title', 'description', 'prompt']) {
        assert(a[field].length > 0)
        assert(b[field].length > 0)
        assert.notEqual(a[field], b[field])
        assert(!/[\x00-\x1f]/.test(a[field]))
        assert(!/[\x00-\x1f]/.test(b[field]))
      }
      assert(a.prompt.includes('不') || a.prompt.includes('未知'))
      assert(b.prompt.includes('unknowns'))
      assert(!zhText.has(a.prompt))
      zhText.add(a.prompt)
      assert(!enText.has(b.prompt))
      enText.add(b.prompt)
    }
  }
  assert.equal(ids.size, 54)
  assert.equal(zhText.size, 54)
  assert.equal(enText.size, 54)
})
test('methods: no private user fields, scores, notes or roast are interpolated', () => {
  const secrets = {
    who: 'SECRET_PERSON_IDENTIFIER',
    think: 'SECRET_THOUGHT',
    gift: 'SECRET_STRENGTH',
    twist: 'SECRET_CONTRAST',
    grow: 'SECRET_GROWTH',
    roast: 'SECRET_ROAST',
    line: 'SECRET_LEGACY',
  }
  const p = { ...base, ...secrets }
  for (const lang of ['zh', 'en']) {
    assert.deepEqual(methodsFor(p, lang), methodsFor(base, lang))
    assert(!JSON.stringify(methodsFor(p, lang)).includes('SECRET_'))
    // Same personality category, different scores => same method prompts.
    assert.deepEqual(
      methodsFor({ ...base, d: 99, r: 99 }, lang),
      methodsFor(base, lang),
    )
  }
  // Ids and prompts stable across calls, returned card arrays not shared mutable data.
  const a = methodsFor(base)
  a.cards[0].prompt = 'Changed'
  assert.notEqual(methodsFor(base).cards[0].prompt, 'Changed')
})
test('methods: cautious limited and mixed modes do not diagnose or pretend to know', () => {
  const unknown = {
    v: 1,
    d: 'u',
    j: 'u',
    r: 'u',
    c: 'u',
    e: 'NNNN',
    lang: 'en',
  }
  assert.equal(methodsFor(unknown).mode, 'limited')
  assert.deepEqual(methodsFor(unknown), methodsFor(open, 'en'))
  assert.equal(methodsFor(mixed).mode, 'mixed')
  assert(!JSON.stringify(methodsFor(unknown)).includes('full_throttle'))
  assert(
    methodsFor(unknown).cards[0].prompt.includes('Assign no type') ||
      methodsFor(unknown).cards[0].prompt.includes('assign no type'),
  )
  assert(
    methodsFor(mixed, 'en').cards[0].prompt.includes('Do not assign me a type'),
  )
})
test('methods: local static module has no network or storage APIs', () => {
  const source = readFileSync(
    new URL('../src/methods.ts', import.meta.url),
    'utf8',
  )
  assert(
    !/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon)\s*[.(]/.test(
      source,
    ),
  )
})
