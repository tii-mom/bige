import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { portraitPrompt } from '../src/v3/editorial.ts'

// Public, versioned and script-free instructions for the free portrait.
// This generator never reads a user report. V1 protocol files are separate.
const escape = (s) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
mkdirSync('public/ai', { recursive:true })
for (const lang of ['zh','en']) {
  const en = lang === 'en'
  const title = en ? 'BIGE · AI Portraits — public instructions' : 'BIGE · AI 人物志 — 公开生成指令'
  const heading = en ? 'AI Portraits' : 'AI 人物志'
  const summary = en
    ? 'Create a short editorial portrait from authorized, actually available interactions. If evidence is limited, say so. Do not invent memory or private facts.'
    : '请根据真实可用、本人授权的互动，生成一篇有证据的人物特写；资料不足就坦白，不编造历史与私人事实。'
  const handoff = en
    ? 'Return a JSON file or a single JSON block. The reader can import it locally at https://bige.life/portrait. Do not encode the full report in a link. If you cannot read this page or create a file, return text for the reader to copy and paste. Access and memory vary by AI; there is no guaranteed one-click flow.'
    : '返回 JSON 文件或唯一 JSON 代码块，用户可在 https://bige.life/portrait 本地导入。不要将完整报告写入链接。如果不能访问网页或创建文件，请直接返回可复制粘贴文本。不同 AI 的联网与记忆能力不一，不保证一键完成。'
  const prompt = portraitPrompt(lang,'standard')
  const file = en ? 'portrait-v1-en' : 'portrait-v1'
  const txt = 'portrait-prompt-'+lang+'.txt'
  writeFileSync('public/'+txt,prompt+'\n')
  writeFileSync('public/ai/'+file+'.html',`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${escape(title)}</title><meta name="description" content="${escape(summary)}"><link rel="stylesheet" href="/protocol.css"><link rel="icon" type="image/svg+xml" href="/eye-b.svg"></head><body><header><a href="/"><strong>BIGE</strong></a><nav aria-label="Language"><a href="/ai/portrait-v1" lang="zh">中文</a> · <a href="/ai/portrait-v1-en" lang="en">English</a></nav></header><main><b>BIGE · PORTRAIT / V1</b><h1>${escape(heading)}</h1><p>${escape(summary)}</p><p>${escape(handoff)}</p><p><a href="/${txt}" download>${en?'Download plain prompt':'下载完整文本指令'}</a> · <a href="/portrait${en?'?lang=en':''}">${en?'Local import':'本地导入'}</a> · <a href="/ai">${en?'Classic mirror protocol':'旧16人格协议'}</a></p><section lang="${lang}"><h2>${en?'Standard edition · free':'普通人物志 · 免费'}</h2><article><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">${escape(prompt)}</pre></article></section><p>${en?'The premium layout is currently a synthetic design preview only. Real A9 payment and unlocking are not open.':'高级版目前仅展示合成设计样板，真实A9支付及解锁尚未开放。'}</p></main></body></html>\n`)
}
const llms='public/llms.txt', original=readFileSync(llms,'utf8')
const marker='BIGE / AI Portraits v1'
if (!original.includes(marker)) writeFileSync(llms, original+'\n\n'+marker+'\nDefault new product: https://bige.life/ai/portrait-v1 (中文) or https://bige.life/ai/portrait-v1-en (English). Use authorized available interactions, return JSON/text locally to https://bige.life/portrait; no full report in a URL. Premium synthetic preview only; actual A9 unlocking is not open. The historical BIGE-16 protocol above remains supported.\n')
