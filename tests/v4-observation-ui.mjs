import assert from 'node:assert/strict'
import {selectedEngines,launchEngine,testBase} from './browser-env.mjs'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import sharp from 'sharp'
import jsQR from 'jsqr'
import {observationExamples,observationPrompt} from '../src/v4/prompts.ts'
import {encodeObservationDraft,decodeObservationDraft} from '../src/v4/observation.ts'
import {observers} from '../src/v4/observers.ts'
const origin=testBase('http://127.0.0.1:4383'),shots=process.env.BIGE_UI_SCREENSHOTS
if(shots)await mkdir(shots,{recursive:true})
const noOld=/(?:MBTI|BIGE-16|16\s*人格|AI\s*人物志|AI Portraits|高级版|付费解锁|premium)/i
const marker='SYNTHETIC_PRIVATE_BASIS_ONLY'
for(const engine of selectedEngines()){
 const browser=await launchEngine(engine)
 const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'})
 const forbidden=[]
 await context.route('**/*',r=>{const req=r.request(),u=req.url();if((u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))&&['GET','HEAD'].includes(req.method()))return r.continue();forbidden.push([req.method(),u]);return r.abort()})
 await context.addInitScript(()=>{window.__copied=[];window.__copyFail=false;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{if(window.__copyFail)throw Error('denied');window.__copied.push(s)}}})})
 const p=await context.newPage()
 const go=async path=>{await p.goto(origin+path);await p.locator('.observation-v4').waitFor({state:'visible'})}
 const visible=async loc=>{await loc.waitFor({state:'visible'});assert(await loc.isVisible())}
 const width=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),engine.name()+' horizontal overflow')
 const shot=async name=>{if(shots)await p.screenshot({path:join(shots,engine.name()+'-'+name+'.png'),fullPage:false})}
 const copied=()=>p.evaluate(()=>window.__copied.at(-1))
 const buttons=(name)=>p.getByRole('button',{name,exact:true})
 const checkClean=async()=>{assert(!noOld.test(await p.locator('.observation-v4').innerText()));assert(!(await p.locator('.observation-v4 a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')||''))).some(x=>/^\/(?:classic|portrait|import|result|ai\/(?:bige-v1|my-five|my-card))/.test(x)))}
 try{
  for(const lang of ['zh','en'])for(const w of [320,390,430,1440]){
   await p.setViewportSize({width:w,height:w>500?900:844});await go('/'+(lang==='en'?'?lang=en':''))
   await width();await checkClean();const cta=p.locator('.pv-hero .pv-primary');const b=await cta.boundingBox();assert(b&&b.y+b.height<=(w>500?900:844));assert.equal(await p.locator('#atlas .gallery button').count(),16)
   if(lang==='zh'&&(w===390||w===1440))await shot('home-'+w)
  }
  console.log('PASS',engine.name(),'8 responsive homes, original comic assets and no historical product entry')
  await p.setViewportSize({width:390,height:844});await go('/?lang=en&receipt=FAKE#UNCONFIRMED')
  assert.equal(new URL(p.url()).search,'?lang=en');assert.equal(new URL(p.url()).hash,'')
  await buttons('Let my AI tell the truth').click()
  const primary=await copied();assert(primary.startsWith(observationPrompt('en')));assert(primary.includes('Local preview note'))
  await p.getByText('Full prompt',{exact:true}).click()
  await buttons('Copy full prompt').click();assert.equal(await copied(),primary)
  await p.evaluate(()=>window.__copyFail=true);await buttons('Let my AI tell the truth').click()
  await visible(p.getByRole('textbox',{name:'Copy manually'}))
  assert.equal(await p.getByRole('textbox',{name:'Copy manually'}).inputValue(),primary)
  console.log('PASS',engine.name(),'primary and fallback use identical new local prompt')
  await go('/');await p.locator('.pager .caption').click();await visible(p.locator('dialog[open]'))
  await p.keyboard.press('Escape');await p.locator('dialog[open]').waitFor({state:'hidden'})
  assert(await p.locator('.pager .caption').evaluate(el=>document.activeElement===el))
  const before=await p.locator('.stage .art img').getAttribute('src');await buttons('下一个').click();assert.notEqual(await p.locator('.stage .art img').getAttribute('src'),before)
  await go('/observe?paid=true&token=FAKE#SECRET');assert.equal(new URL(p.url()).search,'');assert.equal(new URL(p.url()).hash,'')
  await p.locator('#pv-raw').fill('{bad}');await buttons('打开我的观察报告').click();await visible(p.locator('.pv-error'))
  const report=structuredClone(observationExamples.zh);report.truth.basis+=' '+marker
  await p.locator('#pv-raw').fill(JSON.stringify(report));await buttons('打开我的观察报告').click()
  await visible(p.locator('.pv-report-title'));await width();await checkClean();assert.equal(await p.locator('.pv-observation-block').count(),4);assert(await p.locator('.pv-report-front').isVisible())
  assert(await p.locator('.pv-basis').first().textContent().then(x=>x.includes(marker)))
  assert.equal(await p.locator('.pv-partners').count(),0);await shot('private-report')
  await buttons('编辑本机报告').click();await p.locator('.pv-editor textarea').first().fill('合成测试：先试一小步。');await buttons('保存本机修改').click()
  await visible(p.locator('.pv-report-title'));assert((await p.locator('.observation-v4').innerText()).includes('合成测试：先试一小步。'))
  await buttons('制作公开卡片').click();await visible(p.locator('.pv-export'))
  assert.equal(await p.locator('.pv-export textarea').first().inputValue(),'')
  assert(await buttons('生成本机预览').isDisabled());assert(await buttons('保存 PNG').isDisabled())
  await p.locator('.pv-export select').selectOption('0');assert.equal(await p.locator('.pv-export textarea').first().inputValue(),'合成测试：先试一小步。')
  await buttons('生成本机预览').click();await visible(p.locator('.pv-preview img'));assert(await buttons('保存 PNG').isDisabled())
  await p.locator('.pv-check input').check();assert(!(await buttons('保存 PNG').isDisabled()))
  const dl=p.waitForEvent('download');await buttons('保存 PNG').click();const path=await (await dl).path();assert(path)
  const meta=await sharp(path).metadata();assert.equal(meta.width,1080);assert.equal(meta.height,1350)
  const {data,info}=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});assert.equal(jsQR(new Uint8ClampedArray(data),info.width,info.height)?.data,'https://bige.life')
  await buttons('复制本机短链接（仅本机）').click();let link=await copied()
  assert(link.startsWith(origin+'/observe/share#v4='));const d=decodeObservationDraft(new URL(link).hash);assert.equal(d.sticker,'none');assert.deepEqual(Object.keys(d).sort(),['kind','lang','sticker','text']);assert(!JSON.stringify(d).includes(marker))
  await p.locator('.pv-sticker-picker summary').click();await buttons(observers[4].name.zh).click();assert(await buttons('保存 PNG').isDisabled());assert(!(await p.locator('.pv-check input').isChecked()))
  await buttons('生成本机预览').click();await visible(p.locator('.pv-preview img'));await p.locator('.pv-check input').check();await buttons('复制本机短链接（仅本机）').click();link=await copied()
  assert.equal(decodeObservationDraft(new URL(link).hash).sticker,observers[4].id)
  await p.locator('.pv-export textarea').first().fill('unsafe@example.invalid');assert(await buttons('保存 PNG').isDisabled());await buttons('生成本机预览').click();await visible(p.locator('.pv-export .pv-error'))
  console.log('PASS',engine.name(),'local import/edit, opt-in blank share, neutral/selectable sticker, PNG/QR, strict four-field link, invalidation and sensitive rejection')
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await visible(p.locator('#pv-raw'));assert.equal(await p.locator('#pv-raw').inputValue(),'');assert(!(await p.locator('body').textContent()).includes(marker))
  await go('/observe/share?receipt=FAKE'+new URL(link).hash);assert.equal(new URL(p.url()).search,'?lang=zh');await visible(p.locator('.pv-truth blockquote'))
  assert.equal(await p.locator('.pv-truth blockquote').textContent(),decodeObservationDraft(new URL(link).hash).text)
  assert(!(await p.locator('body').textContent()).includes(marker));await p.locator('.pv-export textarea').first().fill('UNCONFIRMED_EDIT')
  await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  await p.waitForFunction(()=>!document.querySelector('.pv-export textarea').value.includes('UNCONFIRMED_EDIT'))
  assert.equal(await p.locator('.pv-export textarea').first().inputValue(),decodeObservationDraft(new URL(link).hash).text)
  await go('/observe/share#INVALID_PRIVATE');await visible(p.locator('.pv-error'));assert.equal(new URL(p.url()).hash,'')
  await go('/observe');const limited={version:'bige-observation-v1',lang:'zh',status:'limited',truth:{quote:'证据不足。',basis:'',evidence:'unknown'},patterns:[],strengths:[],blindSpots:[],work:[],actions:[],aiTips:[]}
  await p.locator('#pv-raw').fill(JSON.stringify(limited));await buttons('打开我的观察报告').click();await visible(p.locator('.pv-report-title'));assert((await p.locator('.pv-unknown').count())>=4)
  await buttons('清除本页报告').click();await buttons('确认清除').click();await visible(p.locator('#pv-raw'));assert.equal(await p.locator('#pv-raw').inputValue(),'')
  await p.locator('input[type=file]').setInputFiles({name:'example.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic plain text only.')})
  await p.waitForFunction(()=>document.querySelector('#pv-raw').value.includes('Synthetic plain text'));await buttons('打开我的观察报告').click();await visible(p.locator('.pv-prose'))
  await p.reload();await visible(p.locator('#pv-raw'));assert.equal(await p.locator('#pv-raw').inputValue(),'')
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(forbidden,[])
  console.log('PASS',engine.name(),'private/public persisted restore, unknown evidence, clear, local file, reload, no external/POST/storage')
 }finally{await browser.close()}
}
