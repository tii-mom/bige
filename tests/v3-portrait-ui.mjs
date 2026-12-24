import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {portraitExamples} from '../src/v3/editorial.ts'
import {encodeShareDraft,decodeShareDraft} from '../src/v3/portrait.ts'
const origin=process.env.BIGE_TEST_URL||'http://127.0.0.1:4383'
const screenshots=process.env.BIGE_UI_SCREENSHOTS
if(screenshots)await mkdir(screenshots,{recursive:true})
const browser=await chromium.launch(process.env.BIGE_CHROMIUM_EXECUTABLE?{executablePath:process.env.BIGE_CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']}:undefined)
const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'})
const forbidden=[]
await context.route('**/*',r=>{
 const req=r.request()
 if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:')&&!req.url().startsWith('data:')){forbidden.push('external');return r.abort()}
 if(req.method()!=='GET'&&req.method()!=='HEAD'){forbidden.push('nonread');return r.abort()}
 return r.continue()
})
await context.addInitScript(()=>{
 window.__copied=[];window.__copyFail=false
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{if(window.__copyFail)throw Error('denied');window.__copied.push(s)}}})
})
const p=await context.newPage()
const go=async path=>{await p.goto(origin+path);await p.locator('.portrait-v3').waitFor()}
const shot=async name=>{if(screenshots)await p.screenshot({path:join(screenshots,name+'.png'),fullPage:true})}
const checkWidth=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
const visible=async locator=>assert(await locator.isVisible())
try{
 for(const lang of ['zh','en'])for(const width of [320,390,430,1440]){
  await p.setViewportSize({width,height:width>500?1000:844})
  await go('/portrait/home'+(lang==='en'?'?lang=en':''))
  await checkWidth()
  const cta=p.locator('.pv-hero .pv-primary')
  const box=await cta.boundingBox()
  assert(box&&box.y+box.height<=(width>500?1000:844),lang+' '+width+' CTA below viewport')
  if(width===390||width===1440){await shot('home-'+lang+'-'+width);if(screenshots)await p.screenshot({path:join(screenshots,'home-'+lang+'-'+width+'-fold.png')})}
 }
 console.log('PASS responsive homepage 8/8: 320/390/430/1440 zh+en, primary CTA first viewport')
 await p.setViewportSize({width:390,height:844})
 await go('/portrait/home')
 const homeCTA=p.locator('.pv-hero .pv-primary')
 let focused=false
 for(let i=0;i<12;i++){await p.keyboard.press('Tab');if(await homeCTA.evaluate(el=>document.activeElement===el)){focused=true;break}}
 assert(focused,'primary action must be keyboard reachable');await p.keyboard.press('Enter')
 assert((await p.evaluate(()=>window.__copied.at(-1))).includes('本地预览补充'))
 assert.deepEqual(await p.locator('.pv-partners a').evaluateAll(links=>links.map(a=>[a.href,a.rel,a.referrerPolicy])),[['https://3api.shop/','noopener noreferrer','no-referrer'],['https://a9.lat/','noopener noreferrer','no-referrer']])
 console.log('PASS keyboard primary action and understated existing promotion destinations')
 await go('/portrait/home?lang=en&paid=true#SYNTHETIC_PRIVATE')
 assert.equal(new URL(p.url()).search,'?lang=en');assert.equal(new URL(p.url()).hash,'')
 await p.getByRole('button',{name:'Copy full AI prompt',exact:false}).click()
 assert((await p.evaluate(()=>window.__copied.at(-1))).includes('Local preview note'))
 await p.evaluate(()=>window.__copyFail=true)
 await p.getByRole('button',{name:'Copy full AI prompt',exact:false}).click()
 await visible(p.getByRole('textbox',{name:'Copy manually'}))
 console.log('PASS canonical homepage, English local full prompt, manual fallback')
 await go('/portrait?paid=true&receipt=FAKE#SYNTHETIC_PRIVATE')
 assert.equal(new URL(p.url()).search,'');assert.equal(new URL(p.url()).hash,'')
 assert.equal(await p.locator('.pv-partners').count(),0)
 await p.locator('#pv-raw').fill('{bad}')
 await p.getByRole('button',{name:'打开我的私人报告',exact:false}).click()
 await visible(p.locator('.pv-error'))
 assert.equal(await p.locator('#pv-raw').inputValue(),'{bad}')
 const report=structuredClone(portraitExamples.zh)
 report.article.lead+=' SYNTHETIC_PRIVATE_MARKER_NOT_PUBLIC'
 await p.locator('#pv-raw').fill(JSON.stringify(report))
 await p.getByRole('button',{name:'打开我的私人报告',exact:false}).click()
 await visible(p.locator('.pv-report-title'))
 assert.equal(await p.locator('.pv-report-title').textContent(),report.title)
 await checkWidth();await shot('report-private-390')
 assert(await p.locator('.pv-prose').first().textContent().then(x=>x.includes('SYNTHETIC_PRIVATE_MARKER')))
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
 await p.getByRole('button',{name:'编辑本机报告',exact:true}).click()
 await p.locator('.pv-editor input').first().fill('合成人物修改标题')
 const rm=p.getByRole('button',{name:'删除本节',exact:true});if(await rm.count()>1)await rm.first().click()
 await p.getByRole('button',{name:'保存本机修改',exact:true}).click()
 assert.equal(await p.locator('.pv-report-title').textContent(),'合成人物修改标题')
 await p.getByRole('button',{name:'保存私人原文',exact:true}).click()
 await p.getByRole('button',{name:'制作公开卡片',exact:false}).click()
 await visible(p.locator('.pv-export'))
 assert(await p.getByRole('button',{name:'保存 PNG',exact:true}).isDisabled())
 assert(await p.getByRole('button',{name:'复制本机短链接（仅本机）',exact:true}).isDisabled())
 assert.equal(await p.locator('.pv-export input').first().inputValue(),'匿名人物志')
 await p.getByRole('button',{name:'生成本机预览',exact:true}).click()
 await p.locator('.pv-preview img').waitFor({timeout:20000})
 await checkWidth();await shot('quote-preview-390')
 assert(await p.getByRole('button',{name:'保存 PNG',exact:true}).isDisabled())
 await p.locator('.pv-check input').check()
 const downloadP=p.waitForEvent('download')
 await p.getByRole('button',{name:'保存 PNG',exact:true}).click()
 const quoteDownload=await downloadP
 if(screenshots)await quoteDownload.saveAs(join(screenshots,'quote-export.png'))
 await p.getByRole('button',{name:'复制本机短链接（仅本机）',exact:true}).click()
 const publicLink=await p.evaluate(()=>window.__copied.at(-1))
 assert(publicLink.startsWith(origin+'/portrait/share#v3='))
 const draft=decodeShareDraft(new URL(publicLink).hash)
 assert.deepEqual(Object.keys(draft).sort(),['coverSubtitle','coverTitle','lang','quote'])
 assert(!JSON.stringify(draft).includes('SYNTHETIC_PRIVATE_MARKER'))
 await p.getByRole('button',{name:'杂志封面',exact:true}).click()
 assert(await p.getByRole('button',{name:'保存 PNG',exact:true}).isDisabled())
 await p.getByRole('button',{name:'采用 AI 封面建议（仍需检查）',exact:true}).click()
 await p.getByRole('button',{name:'生成本机预览',exact:true}).click()
 await p.locator('.pv-preview img').waitFor({timeout:20000});await shot('cover-preview-390')
 await p.locator('.pv-check input').check()
 const coverD=p.waitForEvent('download');await p.getByRole('button',{name:'保存 PNG',exact:true}).click()
 if(screenshots)await (await coverD).saveAs(join(screenshots,'cover-export.png'));else await coverD
 // Sensitive candidate cannot become a public preview
 await p.locator('.pv-export textarea').first().fill('synthetic@example.invalid')
 assert(await p.getByRole('button',{name:'保存 PNG',exact:true}).isDisabled())
 await p.getByRole('button',{name:'生成本机预览',exact:true}).click()
 await visible(p.locator('.pv-export .pv-error'))
 await p.getByRole('button',{name:'清除本页报告',exact:true}).click()
 await p.getByRole('button',{name:'确认清除',exact:true}).click()
 await visible(p.locator('#pv-raw'));assert.equal(await p.locator('#pv-raw').inputValue(),'')
 assert(!(await p.locator('body').textContent()).includes('SYNTHETIC_PRIVATE_MARKER'))
 console.log('PASS local parse/error/edit/private save; two explicit card previews, PNG, short share allowlist, edit invalidation/unsafe rejection, clear')
 await go('/portrait')
 await p.locator('input[type=file]').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic plain-text report for local reading only.')})
 await p.locator('#pv-raw').waitFor()
 await p.waitForFunction(()=>document.querySelector('#pv-raw').value.includes('Synthetic plain-text'))
 await p.getByRole('button',{name:'打开我的私人报告',exact:false}).click()
 assert((await p.locator('.pv-prose').textContent()).includes('Synthetic plain-text'))
 await p.reload();await visible(p.locator('#pv-raw'));assert.equal(await p.locator('#pv-raw').inputValue(),'')
 console.log('PASS plain-text file import, refresh leaves no saved report')
 const publicHash=encodeShareDraft({...draft,lang:'en',quote:'A synthetic public quote'})
 await go('/portrait/share?paid=true'+publicHash)
 assert.equal(new URL(p.url()).search,'?lang=en');assert.equal(await p.locator('.pv-partners').count(),0);await visible(p.getByText('A synthetic public quote',{exact:false}).first())
 await p.evaluate(hash=>location.hash=hash,encodeShareDraft({...draft,lang:'en',quote:'Second synthetic public quote'}))
 await p.getByText('Second synthetic public quote',{exact:false}).first().waitFor()
 await go('/portrait/share#invalid-private-content')
 await visible(p.locator('.pv-error'));assert.equal(new URL(p.url()).hash,'')
 console.log('PASS short share canonicalization, inferred language, same-document hash refresh, invalid hash clearing')
 for(const lang of ['zh','en']){
  await p.setViewportSize({width:1440,height:1000})
  await go('/portrait?example=1&edition=preview'+(lang==='en'?'&lang=en':''))
  await checkWidth();assert(await p.locator('.pv-premium-preview button[disabled]').count())
  await shot('premium-folio-'+lang+'-1440')
  await p.locator('.pv-premium-preview .pv-choice button').last().click()
  await visible(p.locator('.pv-theme-archive'));await shot('premium-archive-'+lang+'-1440');if(screenshots&&lang==='zh'){await p.emulateMedia({media:'print'});assert.equal(await p.locator('.pv-premium-preview').isVisible(),false);await p.pdf({path:join(screenshots,'premium-synthetic-print.pdf'),format:'A4',printBackground:true});await p.emulateMedia({media:'screen'})}
  if(lang==='zh'){
   await p.setViewportSize({width:390,height:844});await checkWidth();await shot('premium-archive-zh-390')
   const dp=p.waitForEvent('download')
   await p.getByRole('button',{name:'保存合成示例长图',exact:true}).click()
   const dl=await dp;if(screenshots)await dl.saveAs(join(screenshots,'premium-synthetic-archive.png'))
   const simulate=p.getByRole('button',{name:'模拟解锁成功',exact:true})
   if(await simulate.count()){await simulate.click();await visible(p.getByText('模拟成功 · 未实际解锁',{exact:true}));await p.getByRole('button',{name:'模拟失败',exact:true}).click();await visible(p.getByText('模拟失败 · 未产生支付',{exact:true}))}
  }
 }
 console.log('PASS advanced two synthetic editorial themes, watermarked long-image fixture, actual A9 disabled')
 assert.deepEqual(forbidden,[])
 console.log('PASS no outbound requests/POST; no persistent report storage')
}finally{await browser.close()}
