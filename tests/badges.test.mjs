import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  badgeFor,
  COMBINATION_TOTAL,
  SCHRODINGER_COUNT,
  FULL_THROTTLE_COUNT,
} from '../src/badges.ts'
import { example, classify, keys } from '../src/model.ts'
const base = example('BEIA', 'zh')
const profile = (scores, e = 'AAAA') => ({
  ...base,
  d: scores[0],
  j: scores[1],
  r: scores[2],
  c: scores[3],
  e,
})
test('badge mathematics: exact uniform discrete score-combination counts and scoped labels', () => {
  assert.equal(COMBINATION_TOTAL, 104060401)
  assert.equal(SCHRODINGER_COUNT, 493801)
  assert.equal(FULL_THROTTLE_COUNT, 10000)
  for (const [p, id, count, percentLabel] of [
    [profile([45, 55, 50, 0]), 'schrodinger', 493801, '0.4745%'],
    [profile([0, 4, 96, 100]), 'full_throttle', 10000, '0.00961%'],
  ]) {
    const zh = badgeFor(p, 'zh'),
      en = badgeFor(p, 'en')
    assert.equal(zh.id, id)
    assert.equal(en.id, id)
    assert.equal(zh.combination.count, count)
    assert.equal(zh.combination.total, 104060401)
    assert.equal(zh.combination.percent, (count / 104060401) * 100)
    assert(zh.combination.text.includes(percentLabel))
    assert(
      zh.combination.text.includes('数学分数组合') &&
        zh.combination.text.includes('非人群概率'),
    )
    assert(en.combination.text.includes(percentLabel))
    assert(
      en.combination.text.includes('mathematical score combinations') &&
        en.combination.text.includes('not a population rate'),
    )
  }
})
test('badge boundary matrix: all 10^4 representative score combinations; base classification remains intact', () => {
  const vs = [0, 4, 5, 44, 45, 55, 56, 95, 96, 100]
  let n = 0
  for (const d of vs)
    for (const j of vs)
      for (const r of vs)
        for (const c of vs) {
          const scores = [d, j, r, c],
            p = profile(scores),
            previous = classify(p)
          const mids = scores.filter((x) => x >= 45 && x <= 55).length
          const expected =
            mids >= 3
              ? 'schrodinger'
              : scores.every((x) => x <= 4 || x >= 96)
                ? 'full_throttle'
                : null
          const got = badgeFor(p)
          assert.equal(got?.id ?? null, expected, scores.join(','))
          assert.equal(classify(p), previous)
          if (expected === 'schrodinger') assert.equal(previous, 'MIX')
          if (expected === 'full_throttle')
            assert(!['MIX', 'OPEN'].includes(previous))
          n++
        }
  assert.equal(n, 10000)
})
test('OPEN badge has no combination data, even for extreme or mixed-looking scores', () => {
  let n = 0
  for (const a of 'ALN')
    for (const b of 'ALN')
      for (const c of 'ALN')
        for (const d of 'ALN') {
          const e = [a, b, c, d].join('')
          if (e === 'AAAA') continue
          const p = profile([0, 4, 96, 100], e)
          keys.forEach((k, i) => {
            if (e[i] === 'N') p[k] = 'u'
          })
          for (const lang of ['zh', 'en']) {
            const got = badgeFor(p, lang)
            assert.equal(got.id, 'mystery')
            assert(!Object.hasOwn(got, 'combination'))
            assert.equal(classify(p), 'OPEN')
            assert(!JSON.stringify(got).includes('%'))
          }
          n++
        }
  assert.equal(n, 80)
  const p = profile(['u', 50, 50, 50])
  assert.equal(badgeFor(p).id, 'mystery')
  assert(!Object.hasOwn(badgeFor(p), 'combination'))
})
test('badge pure selection with no personal input exposure, randomness, or network', () => {
  const p = profile([0, 4, 96, 100])
  const privateFields = {
    who: 'PRIVATE_NOTE',
    think: 'PRIVATE_NOTE_2',
    roast: 'PRIVATE_CAPTION',
    line: 'PRIVATE_LEGACY',
  }
  assert.deepEqual(badgeFor({ ...p, ...privateFields }), badgeFor(p))
  const source = readFileSync(
    new URL('../src/badges.ts', import.meta.url),
    'utf8',
  )
  assert(
    !/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon|random)\s*[.(]/.test(
      source,
    ),
  )
  assert.equal(badgeFor(profile([5, 96, 96, 96])), null)
  assert.equal(badgeFor(profile([95, 100, 100, 100])), null)
  assert.equal(badgeFor(profile([45, 55, 44, 56])), null)
  assert.equal(badgeFor(profile([-1, 100, 100, 100])), null)
  assert.equal(badgeFor(profile([0, 4, 96, 100])).label, '四轴全油门')
  assert.equal(badgeFor(profile([45, 55, 45, 56])).label, '薛定谔本人')
})
