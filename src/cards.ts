import QRCode from 'qrcode'
import atlas from './gen2.webp'
import fallbackAtlas from './gen2-fallback.webp?inline'
import vectors from './vectors.json'
import { badgeFor } from './badges.ts'
import { codes, classify, roles, keys, axes, type Profile } from './model.ts'
export const origin = 'https://bige.life'

// Keep only successfully decoded resources, so retry can improve a fallback.
const cache = new Map<string, HTMLImageElement>()
const defaultImageTimeout = 5000
// A browser hint is only used locally. Do not send it, persist it or
// require support: a caller can always explicitly request a full retry.
function initialImageTimeout() {
  const connection = (navigator as Navigator & {
    connection?: { effectiveType?: string; downlink?: number; saveData?: boolean }
  }).connection
  return connection &&
    (connection.saveData || ['slow-2g', '2g', '3g'].includes(connection.effectiveType ?? '') ||
      (typeof connection.downlink === 'number' && connection.downlink <= 2))
      ? 1800 : defaultImageTimeout
}
function assertActive(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Rendering cancelled', 'AbortError')
}
function picture(src: string, signal?: AbortSignal, timeout = defaultImageTimeout) {
  assertActive(signal)
  const cached = cache.get(src)
  if (cached) return Promise.resolve(cached)
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    let finished = false
    const finish = (error?: Error) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
      img.onload = img.onerror = null
      if (error) {
        img.removeAttribute('src')
        reject(error)
      } else {
        cache.set(src, img)
        resolve(img)
      }
    }
    const abort = () => finish(new DOMException('Rendering cancelled', 'AbortError'))
    const timer = window.setTimeout(() => finish(Error('image timeout')), timeout)
    img.onload = () =>
      img.naturalWidth > 0 && img.naturalHeight > 0 ? finish() : finish(Error('image'))
    img.onerror = () => finish(Error('image'))
    signal?.addEventListener('abort', abort, { once: true })
    if (signal?.aborted) abort()
    else img.src = src
  })
}
async function optionalPicture(src: string, signal?: AbortSignal, timeout = defaultImageTimeout) {
  try {
    return await picture(src, signal, timeout)
  } catch {
    assertActive(signal)
    return null
  }
}

// The network footprint is independent of the selected one of sixteen types.
// OPEN/MIX use the two existing inline vectors without ever requesting an atlas.
let last: { code: string; canvas: HTMLCanvasElement } | undefined
function cutTile(sheet: HTMLImageElement, index: number) {
  const side = Math.floor(sheet.naturalWidth / 4)
  if (side < 32 || sheet.naturalHeight !== sheet.naturalWidth || side * 4 !== sheet.naturalWidth)
    throw Error('atlas dimensions')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(sheet, index % 4 * side, Math.floor(index / 4) * side, side, side, 0, 0, side, side)
  return canvas
}
function emergencyArt(code: string) {
  // Used only if even the inline image cannot decode. Keep the silhouette
  // recognisable and the card's actual type legible; never use a wrong type's art.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.lineWidth = 20
  ctx.strokeStyle = '#14121b'
  ctx.fillStyle = '#deff19'
  ctx.beginPath()
  ctx.arc(256, 245, 172, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#14121b'
  ctx.font = '950 72px Arial,sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(code, 256, 271)
  return canvas
}
async function character(code: string, signal?: AbortSignal, timeout = defaultImageTimeout, degraded = () => {}) {
  assertActive(signal)
  if (last?.code === code) return last.canvas
  const index = codes.indexOf(code)
  if (index >= 0) {
    try {
      const result = cutTile(await picture(atlas, signal, timeout), index)
      assertActive(signal)
      last = { code, canvas: result }
      return result
    } catch {
      assertActive(signal)
      degraded()
      // This is embedded in the JS bundle: no type-specific or fallback network request.
      try {
        return cutTile(await picture(fallbackAtlas, signal, 700), index)
      } catch {
        assertActive(signal)
        return emergencyArt(code)
      }
    }
  }
  const svg = vectors[code as keyof typeof vectors]
  if (!svg) { degraded(); return emergencyArt(code) }
  const image = await optionalPicture(
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), signal, 700)
  if (!image) { degraded(); return emergencyArt(code) }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 944
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(image, 0, 0, 944, 944)
  const bitmap = ctx.getImageData(0, 0, 944, 944)
  const data = bitmap.data
  // Seeded paper grain remains fixed across changes in aspect ratio and text.
  let seed = 141
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let j = 0; j < data.length; j += 4) {
    if (!data[j + 3]) continue
    let grain = (rand() - 0.5) * 49
    if (rand() < 0.024) grain += rand() < 0.5 ? -70 : 85
    for (let k = j; k < j + 3; k++) data[k] += grain
  }
  ctx.putImageData(bitmap, 0, 0)
  last = { code, canvas }
  return canvas
}
export type Options = {
  tall: boolean
  showLine: boolean
  showAxes: boolean
  name: string
  line: string
  /** Explicit opt-in only; eligibility and all public text are derived locally. */
  showSpecialBadge?: boolean
  signal?: AbortSignal
  /** Allows the current preview to disclose a successful simplified render. */
  onFallback?: (kind: 'art' | 'logo' | 'splash') => void
  /** Shorter test / caller budget; network images fall back rather than hanging. */
  imageTimeoutMs?: number
}
export async function render(p: Profile, opts: Options) {
  const code = classify(p),
    role = roles[code],
    en = p.lang === 'en'
  const timeout = Math.max(250, Math.min(6500, opts.imageTimeoutMs ?? initialImageTimeout()))
  let artDegraded = false
  const [art, logo, splash] = await Promise.all([
    character(code, opts.signal, timeout, () => { artDegraded = true }),
    optionalPicture('/gen2/logo.svg', opts.signal, timeout),
    optionalPicture('/splash.svg', opts.signal, timeout),
  ])
  assertActive(opts.signal)
  if (artDegraded) opts.onFallback?.('art')
  if (!logo) opts.onFallback?.('logo')
  if (!splash) opts.onFallback?.('splash')
  const canvas = document.createElement('canvas')
  const H = (canvas.height = opts.tall ? 1920 : 1350)
  canvas.width = 1080
  const ctx = canvas.getContext('2d')!
  const ink = '#14121b',
    acid = '#deff19',
    pink = '#ff378b',
    aqua = '#22f3df'
  const roast = p.e !== 'NNNN' && p.roast && p.roast !== 'u' ? p.roast : ''
  const sample = location.pathname.startsWith('/sample')
  ctx.imageSmoothingQuality = 'high'
  ctx.lineJoin = 'round'
  function font(size: number, w: number) {
    ctx.font =
      w + ' ' + size + 'px Arial,"PingFang SC","Microsoft YaHei",sans-serif'
  }
  function text(
    s: string,
    x: number,
    y: number,
    size: number,
    w = 700,
    align: CanvasTextAlign = 'left',
    max = 950,
  ) {
    font(size, w)
    while (ctx.measureText(s).width > max && size > 14) font(--size, w)
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }

  // A true four-module quiet zone and large modules survive phone previews.
  const qr = QRCode.create(en ? origin + '/?lang=en' : origin, {
    errorCorrectionLevel: 'M',
    // The static Chinese home URL's automatic mask 2 was independently
    // unreadable on full-poster Ubuntu WebKit JPEG 390/q75 twice. Standard
    // mask 0 fixes that exact synthetic image without changing its payload,
    // correction level, modules, quiet zone, or any surrounding artwork.
    maskPattern: en ? undefined : 0,
  }).modules
  const q = 9
  const qrSize = (qr.size + 8) * q
  const footerHeight = Math.max(280, qrSize + 32)
  const bottom = H - footerHeight
  const punch = roast || (opts.showLine ? opts.line : '')
  const rows: string[] = []
  const chars = [...punch]
  const limit = roast ? (en ? 19 : 13) : 21
  while (chars.length) {
    let cut = Math.ceil(chars.length / Math.ceil(chars.length / limit))
    for (
      let k = Math.min(limit, chars.length - 4);
      k >= Math.max(4, cut - 3) && chars.length > limit;
      k--
    ) {
      if (/[，。！；？：、,!? ]/.test(chars[k - 1])) {
        cut = k
        break
      }
    }
    if (/[，。！？；：、,!?]/.test(chars[cut] || '')) cut++
    rows.push(chars.splice(0, cut).join('').trim())
  }
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function tilted(x: number, y: number, a: number, draw: () => void) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.transform(1, 0, -0.08, 1, 0, 0)
    draw()
    ctx.restore()
  }
  const step = roast ? Math.min(148, 344 / rows.length) : 55
  const band =
    bottom -
    (roast ? Math.max(318, step * rows.length + 62) : 235 + step * rows.length)
  const colors = [acid, '#32f6de', '#ff70b5', '#ffec41']
  const bg =
    colors[
      (Number(code[0] === 'B') +
        2 * Number(code[1] === 'V') +
        Number(code[2] === 'I') * 3) %
        4
    ]
  rect(bg, 0, 0, 1080, H)
  ctx.fillStyle = '#14121b28'
  ctx.beginPath()
  for (let y = 0; y < band + 100; y += 17)
    for (let x = y % 34 ? 8 : 0; x < 1080; x += 17) {
      const r = 4 * Math.max(0, 1 - Math.abs(y - 0.37 * x - 155) / 360)
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
  ctx.fill()
  // Offset print strokes along the sides of the colour field.
  for (const mirror of [false, true]) {
    ctx.save()
    if (mirror) {
      ctx.translate(1080, band)
      ctx.rotate(Math.PI)
    }
    ctx.translate(0, band * 0.65)
    ctx.fillStyle = ink
    for (let i = 0; i < 5; i++) {
      ctx.fill(new Path2D('M0 0 L' + (140 - i * 19) + ' -48 L0 16Z'))
      ctx.translate(0, 25)
    }
    ctx.restore()
  }
  const mid = (band + 105) / 2
  const side = Math.min(1140, (band + 110) * 1.14)
  if (splash)
    ctx.drawImage(
      splash,
      540 - side * 0.65,
      mid - side * 0.51,
      side * 1.3,
      side * 1.02,
    )
  const size = Math.min(944, band - 126)
  const sticker = document.createElement('canvas')
  sticker.width = sticker.height = Math.ceil(size) + 40
  const mask = sticker.getContext('2d')!
  mask.drawImage(art, 20, 20, size, size)
  mask.globalCompositeOperation = 'source-in'
  mask.fillStyle = 'white'
  mask.fillRect(0, 0, sticker.width, sticker.height)
  const left = 540 - size / 2,
    top = mid - size / 2 - 30
  ctx.save()
  ctx.shadowOffsetX = 11
  ctx.shadowOffsetY = 17
  ctx.shadowColor = ink
  ctx.drawImage(sticker, left - 20, top - 20)
  ctx.restore()
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 10)
    ctx.drawImage(
      sticker,
      left - 20 + Math.cos(a) * 11,
      top - 20 + Math.sin(a) * 11,
    )
  ctx.drawImage(art, left, top, size, size)
  tilted(42, 48, -0.055, () => {
    rect(ink, -5, -12, 256, 102)
    rect('white', -11, -20, 256, 102)
    if (logo) ctx.drawImage(logo, 7, -1, 216, 69)
    else {
      ctx.fillStyle = ink
      text('BIGE', 113, 57, 72, 950, 'center', 210)
    }
  })
  tilted(1018, 102, 0.055, () => {
    rect(ink, -298, -78, 310, 104)
    ctx.fillStyle = acid
    text(code, -143, 1, 76, 950, 'center', 275)
  })
  // Slanted ink edge. The lower strip stays clear of the QR quiet zone.
  ctx.fillStyle = ink
  ctx.fill(
    new Path2D(
      'M0 ' +
        (band + 12) +
        ' l130 -22 -35 18 398 -40 -48 16 470 -49 -65 19 230 -22 V' +
        H +
        ' H0Z',
    ),
  )
  const name = role[en ? 3 : 1]
  if (roast) {
    tilted(52, band - 25, -0.065, () => {
      font(48, 900)
      const tag = Math.min(508, ctx.measureText(name).width + 60)
      rect(ink, 6, -62, tag, 87)
      rect(aqua, 0, -70, tag, 87)
      ctx.fillStyle = ink
      text(name, 25, -7, 48, 900, 'left', tag - 50)
    })
    const label = sample
      ? en ? 'AI ROAST / DEMO' : 'AI 毒舌示例'
      : code === 'OPEN' || p.e.includes('L')
        ? en ? 'MY AI / LIMITED' : '我的 AI · 有限观察'
        : en ? 'MY AI SAID' : '我的 AI 原话'
    tilted(1024, band - 42, -0.064, () => {
      font(43, 950)
      const w = Math.min(430, ctx.measureText(label).width + 54)
      rect(ink, -w + 8, -48, w, 76)
      rect(pink, -w, -56, w, 76)
      ctx.fillStyle = ink
      text(label, -w / 2, -2, 43, 950, 'center', w - 36)
    })
    tilted(540, band + (bottom - band) / 2, -0.045, () => {
      rows.forEach((row, i) => {
        const last = i === rows.length - 1
        const y = (i - (rows.length - 1) / 2) * step
        if (last) rect(acid, -497, y - step * 0.48, 994, step * 0.97)
        ctx.fillStyle = last ? ink : 'white'
        text(row, 0, y + step * 0.29, step * (last ? 0.88 : 0.77), 950, 'center', 950)
      })
    })
  } else {
    tilted(540, band + 74, -0.045, () => {
      ctx.fillStyle = pink
      text(name, 6, 8, 118, 950, 'center', 954)
      ctx.fillStyle = 'white'
      text(name, 0, 0, 118, 950, 'center', 954)
    })
    rows.forEach((row, i) => {
      ctx.fillStyle = 'white'
      text(row, 540, band + 142 + i * step, 42, 700, 'center')
    })
    if (opts.showAxes)
      keys.forEach((k, i) => {
        const n = p[k],
          x = 54 + i * 246
        const label =
          n === 'u' || (n >= 45 && n <= 55)
            ? axes[i][en ? 3 : 0]
            : axes[i][(en ? 3 : 0) + (n < 45 ? 1 : 2)]
        ctx.fillStyle = 'white'
        text(label, x, bottom - 66, 30, 750, 'left', 142)
        ctx.fillStyle = [acid, aqua, pink, '#ba99ff'][i]
        text(
          n === 'u' ? '—' : String(n),
          x + 218,
          bottom - 66,
          42,
          900,
          'right',
        )
        ctx.fillRect(x, bottom - 43, 218, 7)
      })
  }
  // Both text and QR live in the footer, outside the hook/punchline area.
  rect(ink, 0, bottom, 1080, footerHeight)
  rect('#494553', 54, bottom, 972, 2)
  const qrX = 1020 - qrSize
  const qrY = bottom + Math.floor((footerHeight - qrSize) / 2)
  const brandWidth = qrX - 90
  ctx.fillStyle = acid
  text('bige.life', 54, bottom + 110, 66, 950, 'left', brandWidth)
  ctx.fillStyle = 'white'
  text(
    en ? 'What would your AI say?' : '你的 AI 又忍了你多久？',
    54, bottom + 188, 44, 700, 'left', brandWidth,
  )
  // Reuse the otherwise empty part of the left brand strip. No layout
  // shift, no extra network/QR data, and no text from any user profile notes.
  if (opts.showSpecialBadge === true && !sample) {
    const badge = badgeFor(p, p.lang)
    const math = badge?.combination
    if (badge && badge.id !== 'mystery' && math) {
      const percent = math.percent.toFixed(badge.id === 'schrodinger' ? 4 : 5)
      rect('#ba99ff', 54, bottom + 215, 7, 44)
      ctx.fillStyle = '#e7e2f0'
      text(badge.label, 78, bottom + 248, 35, 800, 'left', brandWidth - 24)
      ctx.fillStyle = '#e7e2f0'
      text(
        '≈' + percent + '% ' + (en ? 'BIGE score combos, not population %' : 'BIGE评分组合，非人口占比'),
        54, bottom + 294, 33, 700, 'left', brandWidth,
      )
    }
  }
  ctx.fillStyle = '#fff'
  ctx.fillRect(qrX, qrY, qrSize, qrSize)
  ctx.fillStyle = ink
  for (let r = 0; r < qr.size; r++)
    for (let c = 0; c < qr.size; c++)
      if (qr.get(r, c))
        ctx.fillRect(qrX + (c + 4) * q, qrY + (r + 4) * q, q, q)
  assertActive(opts.signal)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => {
      try {
        assertActive(opts.signal)
        if (b) resolve(b)
        else reject(Error('PNG'))
      } catch (error) {
        reject(error)
      }
    }, 'image/png'),
  )
}
