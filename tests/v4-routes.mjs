import assert from 'node:assert/strict'
import {testBase} from './browser-env.mjs'
import {observationPrompt,primaryObservationUrl} from '../src/v4/prompts.ts'
import {requestCard} from '../src/compat.ts'
import {observers} from '../src/v4/observers.ts'
const base=testBase('http://127.0.0.1:4173')
const get=async p=>{const r=await fetch(base+p);assert.equal(r.status,200,p);return {r,text:await r.text()}}
const oldMain=/(?:MBTI|BIGE-16|16\s*人格|AI\s*人物志|AI Portraits|高级版|付费|premium|\/classic|\/portrait|\/ai\/(?:bige-v1|my-five|my-card)|\/result#v=1)/i
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
let page=await get('/')
assert.match(page.text,/AI 真话观察/)
assert(page.text.includes('href="/ai/roast-me"'))
assert(!oldMain.test(page.text),'new main metadata and JS-free fallback must not advertise historical generation')
page=await get('/llms.txt')
assert(page.text.includes('/ai/roast-me'));assert(page.text.includes('/ai/observe-v1'));assert(!oldMain.test(page.text))
for(const lang of ['zh','en']){
 const path=new URL(primaryObservationUrl(lang)).pathname,alias='/ai/observe-v1'+(lang==='en'?'-en':'')
 const {r,text}=await get(path),aliased=await get(alias)
 assert.match(r.headers.get('content-type'),/text\/html/)
 assert.equal(aliased.text,text,'primary and version alias must be byte-identical')
 assert(text.includes('href="'+primaryObservationUrl(lang)+'"'),'canonical primary')
 assert(!/<script\b|<form\b|<iframe\b/i.test(text));assert(text.includes('bige-observation-v1'));assert(!oldMain.test(text));assert(text.includes('/observe'))
 assert(text.includes('<pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit">'+escape(observationPrompt(lang))+'</pre>'))
 for(const o of observers)assert(text.includes(escape(o.name[lang]+'：'+o.description[lang])))
 const raw=await get('/observe-prompt-'+lang+'.txt');assert.equal(raw.text.trim(),observationPrompt(lang).trim())
}
for(const route of ['/observe','/observe/share']){
 const {r,text}=await get(route);assert.match(text,/meta name="robots" content="noindex,nofollow"/)
 assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');assert(!oldMain.test(text))
 assert.equal(r.headers.get('referrer-policy'),'no-referrer')
}
const privacy=await get('/observe/privacy');assert(privacy.text.includes('短链接片段不是加密'));assert(!oldMain.test(privacy.text))
for(const route of ['/portrait/home','/portrait','/portrait/share','/classic','/result','/ai/portrait-v1','/ai/portrait-v1-en','/ai','/ai/my-five','/ai/bige-v1','/ai/bige-v1-en','/llms-legacy.txt'])await get(route)
for(const [lang,path] of [['zh','/ai/bige-v1'],['en','/ai/bige-v1-en']]){
 const legacy=(await get(path)).text
 assert(legacy.includes(requestCard('https://bige.life',lang).replaceAll('&','&amp;')))
 assert(!legacy.includes('bige-observation-v1'))
}
const old=(await get('/llms-legacy.txt')).text;assert(old.includes('BIGE-16'));assert(!old.includes('/ai/roast-me'));assert(old.includes('/ai/bige-v1-en'))
assert.equal((await fetch(base+'/observe/nonexistent')).status,404)
console.log('PASS new roast-me primary and version alias same-byte bilingual instructions + all sixteen angles + old explicit generation and direct URL routes')
