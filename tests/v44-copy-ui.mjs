import assert from 'node:assert/strict'
import {staticQA} from '../scripts/static-qa.mjs'
import {selectedEngines,launchEngine} from './browser-env.mjs'
import {mkdir,copyFile} from 'node:fs/promises'
import {join} from 'node:path'
import {encodeObservationDraft} from '../src/v4/observation.ts'
import {primaryObservationUrl,observationPrompt} from '../src/v4/prompts.ts'
import sharp from 'sharp'
import jsQR from 'jsqr'
const q=await staticQA('dist'),shots=process.env.BIGE_V44_COPY_SHOTS
if(shots)await mkdir(shots,{recursive:true})
const stale=/你的\s*AI[，,]\s*忍你|忍你多久了|What does\s+your AI\s+really think|AI 很少说的话|WHAT AI RARELY SAYS/i
try{for(const engine of selectedEngines()){
 const b=await launchEngine(engine),c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'}),blocked=[]
 await c.route('**/*',async r=>{const req=r.request();if(req.url().startsWith(q.url+'/')&&['GET','HEAD'].includes(req.method()))return r.continue();if(/^(data:|blob:)/.test(req.url()))return r.continue();blocked.push(req.method()+' '+req.url());return r.abort()})
 await c.addInitScript(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>window.__copied.push(v)}})})
 const p=await c.newPage(),go=async path=>{assert.equal((await p.goto(q.url+path)).status(),200);await p.locator('.observation-v4').waitFor()},width=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 for(const lang of ['zh','en']){
  for(const w of [320,390,430,1440]){
   await p.setViewportSize({width:w,height:w>=1000?900:844});await go('/?lang='+lang);await width()
   const title=await p.locator('.hero h1').innerText();assert(!stale.test(title),'outdated headline')
   if(lang==='zh'){
    assert.equal(title.replace(/\s/g,''),'AI眼里的你，到底什么样？')
    const sub=await p.locator('.hero .intro>p').first().innerText();assert.equal(sub.replace(/\s/g,''),'让熟悉你的AI，从过去的对话里找出你的长板、盲区，以及值得尝试的方向。')
   }else assert(/AI/i.test(title),'English headline uses the same AI perspective')
   assert(!stale.test(await p.locator('body').innerText()))
   const cta=p.locator('.pv-hero .pv-primary'),box=await cta.boundingBox();assert(box&&box.y+box.height<=(w>=1000?900:844))
   await p.locator('.hero .art img').evaluate(el=>el.decode())
   assert.equal(await p.locator('.gallery button').count(),16)
   if(shots&&(w===390||w===1440))await p.screenshot({path:join(shots,engine.name()+'-home-'+lang+'-'+w+'.png')})
   console.log(engine.name(),lang,w,JSON.stringify({title,ctaEnd:box.y+box.height}))
  }
  await p.setViewportSize({width:390,height:844});await go('/?lang='+lang)
  await p.locator('.pv-hero .pv-primary').click()
  assert((await p.evaluate(()=>window.__copied.at(-1))).startsWith(observationPrompt(lang)))
  await go('/observe?example=1&lang='+lang);await width();assert.equal(await p.locator('.pv-observation-block').count(),4)
  assert(!stale.test(await p.locator('body').innerText()))
  if(shots)await p.screenshot({path:join(shots,engine.name()+'-report-'+lang+'.png')})
  const draft={lang,kind:'truth',text:lang==='zh'?'从一个小实验验证自己的思路。':'Test your idea with one small experiment.',sticker:'none'}
  await go('/observe/share?lang='+lang+encodeObservationDraft(draft));await width()
  assert(!stale.test(await p.locator('body').innerText()))
  const save=p.getByRole('button',{name:lang==='zh'?'保存 PNG':'Save PNG',exact:true})
  assert(await save.isDisabled())
  await p.getByRole('button',{name:lang==='zh'?'生成本机预览':'Generate local preview',exact:true}).click()
  await p.locator('.pv-preview img').waitFor()
  assert(await save.isDisabled(),'preview alone does not grant sharing consent')
  await p.locator('.pv-check input').check()
  const dl=p.waitForEvent('download');await save.click();const file=await(await dl).path()
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.equal(info.width,1080);assert.equal(info.height,1350)
  assert.equal(jsQR(new Uint8ClampedArray(data),info.width,info.height)?.data,'https://bige.life')
  if(shots)await copyFile(file,join(shots,engine.name()+'-truth-'+lang+'.png'))
  const protocol=new URL(primaryObservationUrl(lang)).pathname
  assert.equal((await p.goto(q.url+protocol)).status(),200)
  assert.equal((await p.locator('article pre').textContent()),observationPrompt(lang))
  assert(!stale.test(await p.locator('main h1').textContent()))
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
  console.log('PASS',engine.name(),lang,'updated visible wording, exact protocol, explicit consent, real PNG and full-image QR')
 }
 assert.deepEqual(blocked,[]);await c.close();await b.close()
}}finally{await q.close()}
