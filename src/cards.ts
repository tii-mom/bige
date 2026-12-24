import QRCode from 'qrcode'
import { classify, roles, keys, axes, type Profile } from './model.ts'
export const origin = 'https://bige.life'
const cache = new Map<string, Promise<HTMLImageElement>>()
function picture(src: string) {
  if (!cache.has(src))
    cache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => {
          cache.delete(src)
          reject(Error('image'))
        }
        img.src = src
      }),
    )
  return cache.get(src)!
}
// One fixed bundle for every result. No type-specific HTTP request.
import vectors from './vectors.json'
let last: { code: string; canvas: HTMLCanvasElement } | undefined
async function character(code: string) {
  if (last?.code === code) return last.canvas
  const svg = vectors[code as keyof typeof vectors]
  const img = await picture(
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
  )
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1500
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(img, 0, 0)
  const bitmap = ctx.getImageData(0, 0, 1500, 1500)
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
}
export async function render(p: Profile, opts: Options) {
  const code = classify(p),
    role = roles[code],
    en = p.lang === 'en'
  const [art, logo] = await Promise.all([character(code), picture('/logo.svg')])
  const canvas = document.createElement('canvas')
  const H = (canvas.height = opts.tall ? 1920 : 1350)
  canvas.width = 1080
  const ctx = canvas.getContext('2d')!
  const ink = '#171717'
  ctx.fillStyle = role[6]
  ctx.fillRect(0, 0, 1080, H)
  ctx.fillStyle = ctx.strokeStyle = ink
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(logo, 60, 55, 184, 59)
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
  text('/   AI PERSONALITY', 259, 99, 29)
  text(code, 1018, 100, 40, 900, 'right')
  const bottom = H - 180
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(60, bottom)
  ctx.lineTo(1020, bottom)
  ctx.stroke()
  const roast = p.roast && p.roast !== 'u' ? p.roast : ''
  text('bige.life', 60, H - 73, 54, 900)
  text(
    en ? 'What would your AI say?' : '你的 AI 又忍了你多久？',
    300,
    H - 76,
    32,
    600,
  )
  const qr = QRCode.create(origin, {
    errorCorrectionLevel: 'M',
  }).modules
  const q = 4
  ctx.fillStyle = '#fff'
  ctx.fillRect(
    1020 - (qr.size + 8) * q,
    H - 90 - (qr.size + 8) * 2,
    (qr.size + 8) * q,
    (qr.size + 8) * q,
  )
  ctx.fillStyle = ink
  for (let r = 0; r < qr.size; r++)
    for (let c = 0; c < qr.size; c++)
      if (qr.get(r, c))
        ctx.fillRect(
          1020 - (qr.size + 4 - c) * q,
          H - 90 - qr.size * 2 + r * q,
          q,
          q,
        )
  if (roast) {
    const split = [...roast]
    const rows: string[] = []
    while (split.length) {
      const size =
        split.length <= 12
          ? split.length
          : Math.ceil(split.length / Math.ceil(split.length / 12))
      let end = size
      for (
        let k = Math.min(12, split.length - 4);
        k >= Math.max(4, size - 3) && split.length > 12;
        k--
      ) {
        if (/[，。！？；：、,!? ]/.test(split[k - 1])) {
          end = k
          break
        }
      }
      if (/[，。！？；：、,!?]/.test(split[end] || '')) end++
      rows.push(split.splice(0, end).join('').trim())
    }
    const band = H - 620
    ctx.fillStyle = ink
    ctx.fillRect(0, 0, 1080, band)
    ctx.fillStyle = role[6]
    text(
      location.pathname.startsWith('/sample')
        ? en
          ? 'SAMPLE'
          : '创作示例'
        : en
          ? 'MY AI ON ME'
          : '我的 AI 终于不装了',
      58,
      94,
      42,
      900,
    )
    text('BIGE   /   UNFILTERED', 1020, 92, 28, 800, 'right')
    const step = Math.min(132, 440 / rows.length)
    rows.forEach((row, i) => {
      ctx.fillStyle = i === rows.length - 1 ? '#DCFF42' : '#FFFDF5'
      text(
        row,
        55,
        band / 2 + 72 + (i - (rows.length - 1) / 2) * step,
        Math.min(116, step * 0.88),
        900,
        'left',
        965,
      )
    })
    ctx.drawImage(art, 540, band - 50, 484, 484)
    ctx.fillStyle = ink
    text(code, 60, band + 124, 50, 900)
    text(role[en ? 3 : 1], 60, band + 246, 87, 900, 'left', 480)
    text(
      code === 'OPEN'
        ? en
          ? 'Limited evidence'
          : '仅限本次观察'
        : role[en ? 2 : 0],
      60,
      band + 325,
      37,
      600,
    )
  } else {
    let y = bottom - 46
    if (opts.showAxes) {
      keys.forEach((k, i) => {
        const x = 60 + i * 243,
          n = p[k]
        const label =
          n === 'u' || (n >= 45 && n <= 55)
            ? axes[i][en ? 3 : 0]
            : axes[i][(en ? 3 : 0) + (n < 45 ? 1 : 2)]
        text(label, x, y - 31, 27)
        text(n === 'u' ? '—' : String(n), x + 216, y - 31, 27, 600, 'right')
        ctx.fillStyle = '#17171742'
        ctx.fillRect(x, y, 216, 6)
        ctx.fillStyle = ink
        if (n !== 'u') {
          ctx.beginPath()
          ctx.arc(x + 6 + 2.04 * n, y + 3, 11, 0, 7)
          ctx.fill()
        }
      })
      y -= 107 + (opts.tall ? 70 : 0)
    }
    const lines: string[] = []
    if (opts.showLine && opts.line) {
      font(39, 500)
      let row = ''
      for (const token of opts.line.match(/[a-zA-Z]+ ?|./gu) ?? []) {
        if (ctx.measureText(row + token).width > 950) {
          if (row.trim()) lines.push(row.trim())
          row = ''
        }
        for (const ch of token) {
          if (ctx.measureText(row + ch).width > 950) {
            lines.push(row)
            row = ''
          }
          row += ch
        }
      }
      if (row.trim()) lines.push(row.trim())
    }
    const step = 55
    for (const row of lines.reverse()) {
      text(row, 540, y, 39, 500, 'center')
      y -= step
    }
    const titleY = y - 21
    text(role[en ? 3 : 1], 540, titleY, opts.tall ? 138 : 123, 900, 'center')
    const top = opts.name ? 214 : 132
    if (opts.name) text(opts.name, 540, 189, 44, 700, 'center')
    const area = titleY - 128 - top
    const width = Math.min(1020, area * 1.06)
    ctx.drawImage(
      art,
      540 - width / 2,
      top + (area - width) * 0.5 + width * 0.015,
      width,
      width,
    )
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(Error('PNG'))), 'image/png'),
  )
}
