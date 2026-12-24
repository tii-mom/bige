import assert from 'node:assert/strict'
import {staticQA} from '../scripts/static-qa.mjs'
import {selectedEngines,launchEngine} from './browser-env.mjs'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {encodeObservationDraft} from '../src/v4/observation.ts'
import {promotions,observationPromotions} from '../src/promotions.ts'
const q=await staticQA('dist'),shots=process.env.BIGE_V43_POLISH_SHOTS
if(shots)await mkdir(shots,{recursive:true})
try{for(const engine of selectedEngines()){
 const b=await launchEngine(engine),c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),blocked=[]
 await c.route('**/*',async r=>{const req=r.request();if(q.url+'/'===req.url().slice(0,q.url.length+1)&&['GET','HEAD'].includes(req.method()))return r.continue();if(/^(data:|blob:)/.test(req.url()))return r.continue();blocked.push(req.method()+' '+req.url());return r.abort()})
 const p=await c.newPage()
 async function go(path){assert.equal((await p.goto(q.url+path)).status(),200);await p.locator('.observation-v4').waitFor({state:'visible'})}
 async function checks(){
  for(const n of ['导入观察报告','AI 公开指令','隐私与使用说明','Import report','AI instructions','Privacy & use']){
   assert.equal(await p.getByRole('link',{name:n,exact:true}).count(),0,n+' global shortcut')
  }
  assert.equal(await p.locator('.pv-foot a').count(),0)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 async function shot(name,fullPage=false){if(shots)await p.screenshot({path:join(shots,engine.name()+'-'+name+'.png'),fullPage})}
 for(const lang of ['zh','en']){
  for(const width of [320,390,430,1440]){
   await p.setViewportSize({width,height:width>=1000?900:844});await go('/?lang='+lang);await checks()
   const hero=p.locator('.pv-hero .pv-primary');assert(await hero.isVisible());const heroBox=await hero.boundingBox();assert(heroBox.y+heroBox.height<= (width>=1000?900:844))
   await p.locator('.hero .art img').evaluate(img=>img.decode());await p.locator('.pv-partners').scrollIntoViewIfNeeded()
   const ads=p.locator('.pv-partners'),title=ads.locator('h2');assert.equal((await title.textContent()).trim(),lang==='zh'?'推广':'Promotion')
   assert.equal(await ads.locator('.project').count(),2)
   for(const [i,item] of observationPromotions.entries()){
    const a=ads.locator('.project').nth(i),link=a.locator('a'),original=promotions.find(x=>x.id===item.id)
    assert.equal(await a.locator('h3').textContent(),item.title[lang])
    assert.equal(await a.locator('p').textContent(),item.description[lang])
    assert.equal(await link.getAttribute('href'),item.id==='3API'?'https://3api.shop/api-relay':original.href)
    assert(!/3\s*折|30\s*%|折扣模型|discounted models|one-click setup/i.test(await a.innerText()))
    assert.equal(await link.getAttribute('target'),'_blank')
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer')
    assert.equal(await link.getAttribute('referrerpolicy'),'no-referrer')
    assert((await a.locator('small').textContent()).includes((item.riskNotice||item.disclosure)[lang]))
   }
   if(lang==='zh'&&[390,1440].includes(width)){await shot('promotion-'+width);await p.evaluate(()=>scrollTo(0,0));await shot('homepage-'+width);if(width===390)await shot('homepage-full-'+width,true)}
  }
  await p.setViewportSize({width:390,height:844});await go('/?lang='+lang)
  const importLink=p.locator('.pv-hero-guide a.backup');assert(await importLink.isVisible());await importLink.click();await p.locator('#pv-raw').waitFor();await checks()
  await go('/observe?example=1&lang='+lang);await checks();assert(await p.locator('.pv-report-title').isVisible());assert.equal(await p.locator('.pv-observation-block').count(),4);assert.equal(await p.locator('.pv-partners').count(),0);const makeCard=p.getByRole('button',{name:lang==='zh'?'制作公开卡片':'Create a public card',exact:true});assert.equal(await makeCard.count(),1);const shareBox=await makeCard.boundingBox(),lowerBox=await p.locator('.pv-observation-block').first().boundingBox();assert(shareBox&&lowerBox&&shareBox.y<lowerBox.y,'share CTA before the long report body');if(lang==='zh')await shot('report-390',true)
  const short=encodeObservationDraft({kind:'truth',lang,text:lang==='zh'?'先做一件可以验证的小事。':'Start with one small test.',sticker:'none'})
  await go('/observe/share?lang='+lang+short);await checks();assert(await p.locator('.pv-export').isVisible());const goHome=p.getByRole('link',{name:lang==='zh'?'也问问我的 AI':'Ask my own AI',exact:true}),homeBox=await goHome.boundingBox(),editorBox=await p.locator('.pv-export').boundingBox();assert(homeBox&&editorBox&&homeBox.y<editorBox.y,'public CTA before editor');if(lang==='zh')await shot('share-390',true)
  for(const route of ['/observe/privacy','/ai/roast-me'+(lang==='en'?'-en':'')])assert.equal((await p.goto(q.url+route)).status(),200,'direct compatibility '+route)
  console.log('PASS',engine.name(),lang,'navigation, promotion cards, 4 widths, private and share routes')
 }
 assert.deepEqual(blocked,[]);assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);await c.close();await b.close()
}}finally{await q.close()}
