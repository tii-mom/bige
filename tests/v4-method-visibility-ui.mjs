import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {staticQA} from '../scripts/static-qa.mjs'
import {selectedEngines,launchEngine,testBase} from './browser-env.mjs'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {observationPrompt,primaryObservationUrl,observerFollowUpPrompt,observationAngleGroups} from '../src/v4/prompts.ts'
import {encodeObservationDraft} from '../src/v4/observation.ts'
const q=process.env.BIGE_TEST_URL?{url:testBase('http://127.0.0.1:4173'),close:async()=>{}}:await staticQA('dist')
const shots=process.env.BIGE_UI_SCREENSHOTS;if(shots)await mkdir(shots,{recursive:true})
const forbiddenMechanism=/Elad\s*Gil|99\s*%|七层意识|六层(?:底层|机制|框架|评价)?|评价(?:维度|体系|基座|机制)|打分|评分|四组|每组\s*4|16\s*个(?:观察)?角度|evaluation\s+(?:framework|dimensions|mechanism)|(?:six|seven)[\s-]*layer|16\s+angles|four\s+groups|4\s+angles/i
try{for(const engine of selectedEngines()){const name=engine.name()
const b=await launchEngine(engine);const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'});const forbidden=[]
await c.route('**/*',async r=>{const req=r.request();if(!['GET','HEAD'].includes(req.method())){forbidden.push('nonread');return r.abort()}if(req.url().startsWith(q.url+'/')||req.url().startsWith('blob:')||req.url().startsWith('data:'))return r.continue();const u=new URL(req.url());if(u.origin==='https://bige.life'){const f=await r.fetch({url:q.url+u.pathname+u.search});return r.fulfill({response:f})}forbidden.push('external');return r.abort()})
await c.addInitScript(()=>{window.__copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>window.__copied.push(v)}})})
const p=await c.newPage(),go=async path=>{await p.goto(q.url+path);await p.locator('.observation-v4').waitFor()},copied=()=>p.evaluate(()=>window.__copied.at(-1))
async function checkVisible(label){const body=await p.locator('body').innerText(),meta=await p.evaluate(()=>[document.title,...Array.from(document.querySelectorAll('meta[name=description],meta[property="og:title"],meta[property="og:description"]')).map(x=>x.content)].join('\n'));const match=(body+'\n'+meta).match(forbiddenMechanism);assert(!match,label+' visible '+(match?.[0]||''));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' width');return body}
for(const lang of ['zh','en']){
 for(const w of [320,390,430,1440]){await p.setViewportSize({width:w,height:w>500?900:844});await go('/?lang='+lang);await p.locator('.hero .art img').evaluate(x=>x.decode());await checkVisible('home');assert(!(await p.locator('.pv-hero .pv-details pre').isVisible()));const a=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,cta:document.querySelector('.hero .pv-primary').getBoundingClientRect().bottom,style:getComputedStyle(document.querySelector('.hero'),'::before').backgroundColor}));assert(a.cta<844);assert.equal(a.style,'rgb(222, 255, 25)');assert.equal(await p.locator('.gallery button').count(),16);assert.equal(await p.locator('.pv-crew-group').count(),4);if(shots&&(w===390||w===1440))await p.screenshot({path:join(shots,name+'-ordinary-home-'+lang+'-'+w+'.png')});console.log(name,'home',lang,w,a)}
 await p.setViewportSize({width:390,height:844});await go('/?lang='+lang)
 const base=observationPrompt(lang);await p.locator('.pv-hero .pv-primary').click();const main=await copied();assert(main.startsWith(base));assert(main.includes(lang==='zh'?'本地预览补充':'Local preview note'))
 assert(!(await p.locator('.pv-hero .pv-details pre').isVisible()));await checkVisible('after primary copy')
 await p.locator('.pv-hero .pv-hero-guide summary').click();const full=p.locator('.pv-hero .pv-details pre');assert(await full.isVisible());assert.equal(await full.textContent(),main)
 await p.getByRole('button',{name:lang==='zh'?'复制完整指令':'Copy full prompt',exact:true}).click();assert.equal(await copied(),main)
 const dp=p.waitForEvent('download');await p.getByRole('button',{name:lang==='zh'?'下载指令':'Download prompt',exact:true}).click();const dl=await dp;assert.equal(await readFile(await dl.path(),'utf8'),main);await p.locator('.pv-hero .pv-hero-guide summary').click();await checkVisible('default restored')
 const pick=p.locator('.pv-crew-group').first().locator('.gallery button').first();const o=observationAngleGroups(lang)[0].entries[0];await pick.click();await checkVisible('observer dialog');await p.locator('dialog').getByRole('button',{name:lang==='zh'?'复制专属追问':'Copy this follow-up'}).click();assert.equal(await copied(),observerFollowUpPrompt(o.id,lang));await p.keyboard.press('Escape');assert(await pick.evaluate(el=>el===document.activeElement))
 await p.goto('https://bige.life/?lang='+lang);await p.locator('.observation-v4').waitFor();await checkVisible('synthetic official origin');await p.locator('.hero .pv-primary').click();assert.equal(await copied(),primaryObservationUrl(lang));await p.locator('.pv-hero .pv-hero-guide summary').click();await p.getByRole('button',{name:lang==='zh'?'复制完整指令':'Copy full prompt',exact:true}).click();assert.equal(await copied(),base)
 await go('/observe?lang='+lang);await checkVisible('import');await go('/observe?example=1&lang='+lang);await p.locator('.pv-report-art img').evaluate(x=>x.decode());await checkVisible('report');assert.equal(await p.locator('.pv-followup').count(),4);assert.equal(await p.locator('.pv-followup[open]').count(),0);if(shots)await p.screenshot({path:join(shots,name+'-ordinary-report-'+lang+'-390.png')})
 await p.locator('.pv-followup').first().locator('summary').click();await checkVisible('report opened natural question list');await p.locator('.pv-followup').first().locator('.pv-followup-options button').first().click();await checkVisible('report observer dialog');await p.keyboard.press('Escape')
 const code=encodeObservationDraft({lang,kind:'truth',text:lang==='zh'?'合成公开短句':'Synthetic public line',sticker:'none'});await go('/observe/share?lang='+lang+code);await checkVisible('share');assert(await p.locator('.pv-export').isVisible());assert(await p.getByRole('button',{name:lang==='zh'?'保存 PNG':'Save PNG',exact:true}).isDisabled())
 await p.goto(q.url+'/observe/privacy?lang='+lang);assert.equal((await p.locator('body').innerText()).match(forbiddenMechanism),null);assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);console.log(name,lang,'ordinary home/gallery/report/share/privacy hidden; expanded/copy/download exact; observer follow-up exact')
}
assert.deepEqual(forbidden,[]);await c.close();await b.close();console.log(name,'V4.2 UI PASS')
}}finally{await q.close()}
console.log('PASS both Mac engines')
