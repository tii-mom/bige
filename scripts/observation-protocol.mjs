import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {observationPrompt,primaryObservationUrl} from '../src/v4/prompts.ts'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
mkdirSync('public/ai',{recursive:true})
for(const lang of ['zh','en']){
 const en=lang==='en',prompt=observationPrompt(lang),primary=primaryObservationUrl(lang),file=new URL(primary).pathname.split('/').at(-1),alias=en?'observe-v1-en':'observe-v1',txt='observe-prompt-'+lang+'.txt'
 const title=en?'BIGE · AI Insights — instructions for your own AI':'BIGE · AI 真话观察 — 给你的 AI 的指令'
 const description=en?'Send this link to your own AI. Using the conversations it can actually access, it can offer candid, evidence-based observations about your habits, strengths, blind spots and directions worth exploring.':'把这个链接发给熟悉你的 AI，让它根据实际可访问的过往对话，梳理你的做事习惯、长板、盲区和值得尝试的方向。证据不足就诚实留空。'
 const handoff=en?'Your own AI returns one complete JSON object or text for you to import locally; the named questions are not separate agents or categories. Access and memory vary; if the AI cannot open this page, copy or download these instructions. Never put the full report in a link.':'由你的 AI 返回一份完整 JSON 或文本，供你本地导入；观察员是参考角度，不是多个智能体或分类。AI 的联网和记忆能力各异，若不能读取本页，复制或下载完整指令。不要把完整报告写进链接。'
 writeFileSync('public/'+txt,prompt+'\n')
 const page=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${esc(title)}</title><link rel="canonical" href="${esc(primary)}"><meta name="description" content="${esc(description)}"><link rel="stylesheet" href="/protocol.css"><link rel="icon" href="/eye-b.svg"></head><body><header><a href="/"><img src="/gen2/logo.svg" width="108" alt="BIGE"></a><nav><a href="/ai/roast-me" lang="zh">中文</a> · <a href="/ai/roast-me-en" lang="en">English</a></nav></header><main><b>BIGE / INSIGHTS V1</b><h1>${en?'Let your AI tell the truth':'让 AI 说真话'}</h1><p>${esc(description)}</p><p>${esc(handoff)}</p><p><a href="/${txt}" download>${en?'Download complete prompt':'下载完整指令'}</a> · <a href="/observe${en?'?lang=en':''}">${en?'Import locally':'本地导入'}</a></p><section lang="${lang}"><h2>${en?'Complete AI instructions':'完整 AI 指令'}</h2><article><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">${esc(prompt)}</pre></article></section><p><a href="/observe/privacy">${en?'Privacy & use':'隐私与使用说明'}</a></p></main></body></html>\n`
 writeFileSync('public/ai/'+file+'.html',page)
 writeFileSync('public/ai/'+alias+'.html',page)
}
// The old AI pages retain their original instructions, and now point to the
// historical crawler document. The primary machine-readable entry is new only.
writeFileSync('public/llms-legacy.txt',readFileSync('public/llms.txt','utf8'))
const legacyAI='public/ai/index.html'
writeFileSync(legacyAI,readFileSync(legacyAI,'utf8').replace('href="/llms.txt"','href="/llms-legacy.txt"'))
writeFileSync('public/llms.txt',`BIGE / AI Insights (AI 真话观察)
Use only when the person explicitly requests an observation of themselves.
中文: ${primaryObservationUrl("zh")}
English: ${primaryObservationUrl("en")}
Equivalent versioned aliases: https://bige.life/ai/observe-v1 and https://bige.life/ai/observe-v1-en.
Use only authorized, actually accessible interactions and memory. Mark inadequate evidence limited; distinguish observed / inferred / unknown.
Return the complete bige-observation-v1 JSON object or text locally to https://bige.life/observe. Never upload, publish, or encode the full report in a URL.
Your own AI uses the named editorial questions in the full instructions as lenses in one pass; synthesize one compact report using the existing schema. Unknown angles may be skipped; no role assignment or separate agents. Focus on a candid observation, behavior, strengths, blind spots and work-task/environment hypotheses with a reversible experiment. No guarantees or unsupported claims.
Public cards are explicitly selected by the user, only a reviewed short sentence and an optional decorative sticker, never the full report.
`)
