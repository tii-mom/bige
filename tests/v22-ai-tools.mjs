import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { example } from '../src/model.ts'
import { fragment } from '../src/parse.ts'
import { methodsFor } from '../src/methods.ts'
const base=process.env.BIGE_TEST_URL||'http://127.0.0.1:4173'
const engines=process.env.BIGE_TEST_ENGINES?.split(',')||['chromium','webkit']
for(const engine of engines){
 const factory=engine==='webkit'?webkit:chromium
 const executablePath=engine==='chromium'?process.env.BIGE_CHROMIUM_EXECUTABLE:process.env.BIGE_WEBKIT_EXECUTABLE
 const browser=await factory.launch(executablePath?{executablePath,args:engine==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[]}:undefined)
 const ctx=await browser.newContext({viewport:{width:320,height:844}})
 const requests=[]
 await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();requests.push(r.request().url());return r.abort()})
 await ctx.addInitScript(()=>{window.__clip='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{window.__clip=s}},configurable:true})})
 const p=await ctx.newPage()
 try{
   for(const lang of ['zh','en']){
      const seed={...example('BEIA',lang),who:'synthetic private marker',think:'u',gift:'u',twist:'u',grow:'u',roast:'synthetic public roast'}
      for(const profile of [seed,{...seed,d:50},{v:1,lang,e:'NNNN',d:'u',j:'u',r:'u',c:'u'}]){
        const cards=methodsFor(profile,lang).cards
        await p.goto(base+'/result#'+fragment(profile))
        // A same-document hash navigation resolves before App reloads.
        // Wait for the new profile's distinct playbook title, not stale DOM.
        await p.waitForFunction(title=>document.querySelector('.ai-methods-list h3')?.textContent===title,cards[0].title)
        await p.locator('.ai-methods').waitFor()
        assert.equal(await p.locator('.ai-methods').getAttribute('open'),null)
        await p.locator('.ai-methods summary').click()
        assert.equal(await p.locator('.ai-methods-list li').count(),3)
        for(let i=0;i<3;i++){
          await p.locator('.ai-methods-list li button').nth(i).click()
          assert.equal(await p.evaluate(()=>window.__clip),cards[i].prompt)
          assert(!(await p.evaluate(()=>window.__clip)).includes('synthetic private marker'))
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
   }
   await p.goto(base+'/sample#'+fragment(example('BEIA','zh')));await p.locator('.poster').waitFor()
   assert.equal(await p.locator('.ai-methods').count(),0)
   assert.deepEqual(requests,[])
   console.log('PASS '+engine+' six typed/mixed/limited bilingual playbooks; 18 explicit fixed-prompt copies; sample excluded')
 }finally{await ctx.close();await browser.close()}
}
