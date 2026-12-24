import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { codes } from '../src/model.ts'
mkdirSync('output', { recursive: true })
const items = []
for (let i = 0; i < 16; i++) {
  const left = (i % 4) * 400,
    top = Math.floor(i / 4) * 425
  items.push(
    {
      input: await sharp('public/characters/' + codes[i] + '.png')
        .resize(380)
        .toBuffer(),
      left: left + 10,
      top,
    },
    {
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="40"><text x="200" y="26" text-anchor="middle" font-family="Arial" font-size="24" font-weight="bold">${codes[i]}</text></svg>`,
      ),
      left,
      top: top + 370,
    },
  )
}
await sharp({
  create: { width: 1600, height: 1700, channels: 3, background: '#F8F6F0' },
})
  .composite(items)
  .png()
  .toFile('output/characters.png')
