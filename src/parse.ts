import { notes, keys, type Profile } from './model.ts'
const fail = (s = 'fields'): never => {
  throw Error(s)
}
const score = /^(?:100|[1-9]?\d|u)$/
// This exact pattern is also emitted by the JSON Schema generator. Text is
// intentionally restrictive; it is not semantic PII detection.
export const safeTextPattern = String.raw`^(?!.*(?:[0-9][ -]?){6})(?!.*[a-zA-Z0-9]\.[a-zA-Z]{2})(?!.*[hH][tT][tT][pP][sS]?:)(?!.*[wW][wW][wW]\.)(?! +$)[\p{L}\p{M}\p{N} ，。！？、：；“”‘’（）《》…—,.!?'"():;\-]+(?![\s\S])`
const safeText = new RegExp(safeTextPattern, 'u')
export const safe = (s: string, max = 56) =>
  typeof s === 'string' &&
  !!s.trim() &&
  [...s].length <= max &&
  safeText.test(s)
function check(obj: Record<string, unknown>): Profile {
  if (obj.v !== 1) fail('version')
  if (
    !['zh', 'en'].includes(String(obj.lang)) ||
    typeof obj.lang !== 'string' ||
    typeof obj.e !== 'string' ||
    !/^[ALN]{4}$/.test(obj.e)
  )
    fail()
  const p = obj as Profile
  keys.forEach((k, i) => {
    const n = p[k]
    if (n !== 'u' && (!Number.isInteger(n) || n < 0 || n > 100)) fail()
    if (n === 'u' ? p.e[i] === 'A' : p.e[i] === 'N') fail('evidence')
  })
  if (
    'roast' in p &&
    (!safe(p.roast!, 32) || 'line' in p || (p.e === 'NNNN' && p.roast !== 'u'))
  )
    fail('roast')
  if ('line' in p && !safe(p.line!)) fail('line')
  if (notes.some((k) => k in obj)) {
    if (!notes.every((k) => safe(p[k]!, 36)) || 'line' in p) fail('notes')
    if (p.e === 'NNNN' && notes.some((k) => p[k] !== 'u')) fail('notes')
  }
  return p
}
const allowed = ['v', ...keys, ...notes, 'roast', 'e', 'lang', 'line']
export function parse(raw: string, json = false) {
  if (!raw || raw.length > 2048) fail('size')
  const obj: Record<string, unknown> = Object.create(null)
  if (json) {
    const clean = raw.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
    // Flat scalar object only. Reject duplicates, escapes in keys and non-integer tokens.
    const item = /\s*"([a-z]+)"\s*:\s*("(?:[^"\\]|\\.)*"|0|[1-9]\d*)\s*([,}])/gy
    if (!clean.startsWith('{')) fail()
    item.lastIndex = 1
    while (true) {
      const m = item.exec(clean) ?? fail()
      if (!allowed.includes(m[1]) || m[1] in obj) fail()
      obj[m[1]] = JSON.parse(m[2])
      if (m[3] === '}') {
        if (item.lastIndex !== clean.length) fail()
        break
      }
    }
  } else {
    for (const part of raw.split('&')) {
      const [k, v, ...extra] = part.split('=')
      if (!v || extra.length || !allowed.includes(k) || k in obj) fail()
      if (k === 'roast' || notes.some((n) => n === k)) {
        obj[k] = decodeURIComponent(v.replaceAll('+', ' '))
      } else if (k === 'line') {
        if (!/^(?:[A-Za-z0-9_.!~*'()-]|%[\da-fA-F]{2})+$/.test(v)) fail('line')
        obj[k] = decodeURIComponent(v)
      } else if (k === 'lang' || k === 'e') obj[k] = v
      else {
        if (!score.test(v)) fail()
        obj[k] = v === 'u' ? v : Number(v)
      }
    }
  }
  return check(obj)
}
// Public, fixed first-party origins only. The preview host is only accepted
// by an explicitly preview-mode caller. Parsing is entirely local.
const productionOrigin = 'https://bige.life'
const wwwOrigin = 'https://www.bige.life'
const previewOrigin = 'https://protocol-v1.bige-life.pages.dev'
const knownSources = new Set(['chatgpt.com', 'gemini.google.com', 'claude.ai'])
export function validateResultQuery(search = '') {
  if (!search) return
  if (search.length > 120 || !search.startsWith('?')) fail()
  const seen = new Set<string>()
  for (const part of search.slice(1).split('&')) {
    const [key, value, ...extra] = part.split('=')
    if (!value || extra.length || seen.has(key)) fail()
    if (
      (key === 'utm_source' && knownSources.has(value)) ||
      (key === 'utm_medium' && value === 'referral')
    ) {
      seen.add(key)
    } else fail()
  }
  if (!seen.has('utm_source')) fail()
}
export function parseResultLocation(hash: string, search = '') {
  validateResultQuery(search)
  return parse(hash.startsWith('#') ? hash.slice(1) : hash)
}
export function parseInput(raw: string, expectedOrigin = productionOrigin) {
  if (typeof raw !== 'string' || !raw || raw.length > 4096) fail('size')
  const trimmed = raw.trim()
  // A single direct Markdown link is accepted as a convenience; its label
  // is never rendered or stored, and the URL still passes the same gate.
  const markdown = /^\[[^\[\]\r\n]{1,80}\]\((https:\/\/[^\r\n]+)\)$/u.exec(
    trimmed,
  )
  const clean = markdown?.[1] ?? trimmed
  if (clean.startsWith('{')) return parse(clean, true)
  // A single fenced JSON block is a common AI response. Optional surrounding
  // prose must not contain another object, code block, or a second link.
  const fenced = [...clean.matchAll(/```(?:json)?[ \t]*\r?\n?([\s\S]*?)```/gi)]
  if (fenced.length) {
    if (fenced.length !== 1) fail()
    const [m] = fenced
    const before = clean.slice(0, m.index)
    const after = clean.slice((m.index ?? 0) + m[0].length)
    if (/[{}`]|https?:|www\./i.test(before + after)) fail()
    return parse(m[1].trim(), true)
  }
  // No external fetch, redirect, alternate origin, embedded credentials,
  // encoded path tricks, or multiple URLs. URL's parser may canonicalize
  // the path, so we check the original prefix as well as the parsed fields.
  if (/^https?:/i.test(clean)) {
    const match = /^https:\/\/([^/?#]+)(\/result\/?)(?:\?[^#]*)?#.+$/u.exec(
      clean,
    )
    const authority = match?.[1] ?? fail()
    if (/[\u0000-\u0020\u007f]/u.test(clean)) fail()
    const url = new URL(clean)
    const origins =
      expectedOrigin === previewOrigin
        ? [productionOrigin, wwwOrigin, previewOrigin]
        : [productionOrigin, wwwOrigin]
    if (
      url.protocol !== 'https:' ||
      !origins.includes(url.origin) ||
      url.username ||
      url.password ||
      !origins.some((o) => authority === new URL(o).host) ||
      !['/result', '/result/'].includes(url.pathname)
    )
      fail()
    return parseResultLocation(url.hash, url.search)
  }
  return parseResultLocation(clean)
}
// Historical line fields remain parseable, but must not appear on a poster
// claiming to have no observed evidence. The UI redacts line from the URL.
export const publicLegacyLine = (p: Profile) =>
  p.e === 'NNNN' ? '' : (p.line ?? '')

export function fragment(p: Profile) {
  return Object.entries(p)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
}
