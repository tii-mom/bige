import assert from 'node:assert/strict'
import { testBase } from './browser-env.mjs'
import { requestCard } from '../src/compat.ts'
import { portraitPrompt } from '../src/v3/editorial.ts'
const base=testBase('http://127.0.0.1:4173')
const get=async p=>{const r=await fetch(base+p,{redirect:'follow'});assert.equal(r.status,200,p);return {r,text:await r.text()}}
for(const [lang,path] of [['zh','/ai/portrait-v1'],['en','/ai/portrait-v1-en']]){
 const {r,text}=await get(path)
 assert.match(r.headers.get('content-type'),/text\/html/)
 assert(!/<script\b|<form\b|<iframe\b/i.test(text),'static portrait protocol must work without scripts')
 assert.match(text,/bige-portrait-v1/)
 assert(text.includes('https://bige.life/portrait'),'local handoff')
 assert(text.includes(lang==='zh'?'真实A9支付及解锁尚未开放':'Real A9 payment and unlocking are not open'))
 assert.match(text,/portrait-prompt-/)
 const raw=await get('/portrait-prompt-'+lang+'.txt')
 assert.equal(raw.text.trim(),portraitPrompt(lang,'standard').trim())
}
for(const route of ['/ai','/ai/bige-v1','/ai/bige-v1-en','/ai/my-five','/ai/my-card']){
 const {text}=await get(route)
 assert.match(text,/BIGE/)
 if(route!=='/ai') assert(text.includes(requestCard('https://bige.life',route.endsWith('-en')?'en':'zh').replaceAll('&','&amp;')),route)
}
for(const route of ['/portrait','/portrait/share','/classic','/result','/sample','/import']){
 const {r,text}=await get(route)
 assert.match(text,/meta name="robots" content="noindex,nofollow"/)
 if(route.startsWith('/portrait')) assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow')
}
const {text:privacy}=await get('/privacy')
for(const phrase of ['完整报告只在本机','片段不是加密','真实 A9 解锁与付费尚未开放','full reports stay local','not encryption','real A9 unlocking and payment are not open']) assert(privacy.includes(phrase),phrase)
const {text:llms}=await get('/llms-legacy.txt')
assert.match(llms,/BIGE \/ AI Portraits v1/)
assert.match(llms,/BIGE-16 v1/)
const missing=await fetch(base+'/portrait/not-a-route')
assert.equal(missing.status,404)
console.log('PASS V3 script-free bilingual AI protocol + plain text fallback + legacy aliases + noindex local/share + privacy + explicit 404')
