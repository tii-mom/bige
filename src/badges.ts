import { keys, type Lang, type Profile } from './model.ts'

export type BadgeId = 'schrodinger' | 'full_throttle' | 'mystery'
export type Combination = {
  count: number
  total: number
  percent: number
  text: string
}
export type Badge = {
  id: BadgeId
  label: string
  description: string
  combination?: Combination
}

// There are 101 allowed integer values per axis (0–100 inclusive).
// These are uniform discrete mathematical combinations, NOT observed
// population distributions, percentiles, probabilities of any human trait,
// or rewards. Evidence is an eligibility gate, not part of the denominator.
export const COMBINATION_TOTAL = 101 ** 4
export const SCHRODINGER_COUNT = 4 * 11 ** 3 * 90 + 11 ** 4
export const FULL_THROTTLE_COUNT = 10 ** 4

const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
function combination(count: number, digits: number, lang: Lang): Combination {
  const total = COMBINATION_TOTAL
  const percent = (count / total) * 100
  const portion = percent.toFixed(digits) + '%'
  const pair = grouped(count) + ' / ' + grouped(total)
  const text =
    lang === 'en'
      ? pair +
        ' ≈ ' +
        portion +
        ' of mathematical score combinations (all four integer axes assumed equally possible); not a population rate.'
      : pair +
        ' ≈ ' +
        portion +
        ' 的数学分数组合（假设四轴101个整数值各自等可能），非人群概率。'
  return { count, total, percent, text }
}

// Deterministic badge selection only. Never changes the base BIGE classifier,
// scores, evidence, result URL, or public poster. No random rolls or telemetry.
export function badgeFor(p: Profile, lang: Lang = p.lang): Badge | null {
  const values = keys.map((k) => p[k])
  if (p.e !== 'AAAA' || values.includes('u')) {
    return {
      id: 'mystery',
      label: lang === 'en' ? 'AI Mystery' : 'AI 未解之谜',
      description:
        lang === 'en'
          ? 'At least one axis lacks enough recurring evidence. This open mirror remains unclassified; it is not a rare personality and has no combination rate.'
          : '至少一个维度缺少充分、反复的观察证据，暂不归类。不是稀有人格，不提供组合比例。',
    }
  }
  const scores = values.map(Number)
  if (scores.some((n) => !Number.isInteger(n) || n < 0 || n > 100)) return null
  if (scores.filter((n) => n >= 45 && n <= 55).length >= 3) {
    return {
      id: 'schrodinger',
      label: lang === 'en' ? 'Schrödinger’s Self' : '薛定谔本人',
      description:
        lang === 'en'
          ? 'At least three axes fall within the mixed band 45–55, with all four evidence grades A. This is a score-pattern badge, not a new type or a judgment about your personality.'
          : '四维证据均为 A，至少三个分数落在45至55混合区；这是分数组合徽章，不是新类型，也不是对人格的判断。',
      combination: combination(SCHRODINGER_COUNT, 4, lang),
    }
  }
  if (scores.every((n) => n <= 4 || n >= 96)) {
    return {
      id: 'full_throttle',
      label: lang === 'en' ? 'Four Axes, Full Throttle' : '四轴全油门',
      description:
        lang === 'en'
          ? 'All four evidence grades are A, and every axis falls within 0–4 or 96–100. Direction may differ. Extreme scores do not establish ability, superiority, or a new type.'
          : '四维证据均为 A，每个分数都落在0至4或96至100，方向可以不同。极端分数不代表能力高低，也不是新类型。',
      combination: combination(FULL_THROTTLE_COUNT, 5, lang),
    }
  }
  return null
}
