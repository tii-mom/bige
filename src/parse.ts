import { notes, keys, type Profile } from './model.ts'
const fail = (s = 'fields'): never => {
  throw Error(s)
}
const score = /^(?:100|[1-9]?\d|u)$/
export const safe = (s: string, max = 56) =>
  typeof s === 'string' &&
  !!s.trim() &&
  [...s].length <= max &&
  /^[\p{L}\p{M}\p{N} ，。！？、：；“”‘’（）《》…—,.!?'"():;\-]+$/u.test(s) &&
  !/(?:\d[ -]?){6}|[a-z0-9]\.[a-z]{2}|https?:|www\./i.test(s)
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
        obj[k] = decodeURIComponent(v)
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
export function fragment(p: Profile) {
  return Object.entries(p)
    .map(([k, v]) => k + '=' + encodeURIComponent(v))
    .join('&')
}
