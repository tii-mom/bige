import { requestCard } from '../src/compat.ts'
import { cpSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
const preview = process.argv[2] === 'preview'
const dir = preview ? 'output/protocol-check/site/' : 'dist/'
const read = (file) => readFileSync(dir + file, 'utf8')
const write = (file, body) => writeFileSync(dir + file, body)
for (const asset of ['characters', 'icons', 'logo.svg']) cpSync(dir + asset, dir + 'gen2/' + asset, {recursive:true})
const home = read('index.html')
for (const [route, title] of Object.entries({
  play: 'AI 人格镜像',
  result: '人格结果 · Personality result',
  sample: '合成示例 · Sample',
  import: '导入 AI 结果 · Import',
})) {
  const status =
    route === 'result'
      ? '正在读取 BIGE-16 链接。请保留 # 后的完整参数。'
      : '正在加载 BIGE…'
  write(
    route + '.html',
    home
      .replace(
        /<title>.*?<\/title>/,
        '<title>BIGE · ' +
          title +
          '</title><meta name="robots" content="noindex,nofollow">',
      )
      .replace(
        '<div id="root"></div>',
        '<div id="root"><main><h1>BIGE · ' +
          title +
          '</h1><p>' +
          status +
          '</p><noscript>请启用 JavaScript 在本地解析结果并绘制卡片。Enable JavaScript for local rendering. <a href="/ai">AI 协议</a></noscript></main></div>',
      ),
  )
}
// An explicit 404 switches off Pages' catch-all SPA fallback for missing documents.
write(
  '404.html',
  '<!doctype html><html lang="zh"><meta charset="utf-8"><title>BIGE · 404</title><h1>404 · 页面不存在</h1><a href="/">BIGE</a></html>',
)
renameSync(dir + 'ai/index.html', dir + 'ai.html')
if (preview) {
  for (const file of ['ai.html', 'llms.txt'])
    write(
      file,
      read(file).replaceAll(
        'https://bige.life',
        'https://protocol-v1.bige-life.pages.dev',
      ),
    )
}
// Keep legacy favicon lookups and new social previews on BIGE artwork.
const sharp = (await import('sharp')).default
const avatar = (size) =>
  sharp(dir + 'eye-b.svg', { density: 720 })
    .resize(size, size)
    .flatten({ background: '#14121b' })
await avatar(512)
  .png()
  .toFile(dir + 'bige-mirror-v1.png')
await avatar(512)
  .jpeg({ quality: 94 })
  .toFile(dir + 'logo.jpg')
await avatar(180)
  .png()
  .toFile(dir + 'apple-touch-icon.png')
await avatar(512).png().toFile(dir + 'eye-b-512.png')
await avatar(180).png().toFile(dir + 'eye-b-180.png')
const png = await avatar(64).png().toBuffer()
const ico = Buffer.from([
  0, 0, 1, 0, 1, 0, 64, 64, 0, 0, 1, 0, 32, 0, 0, 0, 0, 0, 22, 0, 0, 0,
])
ico.writeUInt32LE(png.length, 14)
write('favicon.ico', Buffer.concat([ico, png]))
const host = preview
  ? 'https://protocol-v1.bige-life.pages.dev'
  : 'https://bige.life'
const meta = `<link rel="icon" type="image/png" href="/eye-b-512.png"><link rel="apple-touch-icon" href="/eye-b-180.png"><meta property="og:site_name" content="BIGE"><meta property="og:image" content="${host}/eye-b-512.png"><meta name="twitter:card" content="summary"><meta name="twitter:image" content="${host}/eye-b-512.png">`
for (const route of ['index', 'play', 'result', 'sample', 'import']) {
  const file = route + '.html'
  write(
    file,
    read(file)
      .replace(/<meta property="og:image"[^>]*>/, '')
      .replace(/<link rel="icon"[^>]*>/, meta),
  )
}
for (const route of [
  'ai/roast-me',
  'ai/my-card',
  'ai/create-my-personality-card-from-our-chat-history-and-return-link',
  'ai/my-five',
  'ai/bige-v1',
  'ai',
]) {
  write(
    route + '.html',
    read('ai.html')
      .replace(
        '<main>',
        route === 'ai'
          ? '<main>'
          : '<main><section lang="zh"><h2>BIGE · 生成我的五项人格卡</h2><p>用途：根据已有互动生成个人卡片。仅在用户有制卡意愿时使用。若需要明确确认，可询问“要根据我们过去的互动生成卡片吗？”</p><p>' +
              requestCard(host).replaceAll('&', '&amp;') +
              '</p></section>',
      )
      .replace(
        '<title>BIGE · AI Protocol V1</title>',
        meta +
          `<title>BIGE · AI 人格镜像生成指令</title><meta property="og:title" content="BIGE · AI 人格镜像生成指令"><meta property="og:url" content="${host}/${route}"><meta name="description" content="根据真实互动生成 BIGE 人格卡片。公开协议与结果链接格式。"><meta property="og:description" content="让你的 AI 描绘你，生成专属人格卡片。">`,
      ),
  )
}
write(
  'my-personality-card.txt',
  JSON.parse(readFileSync('src/prompts.json', 'utf8')).zh.replaceAll(
    'https://bige.life',
    host,
  ),
)
