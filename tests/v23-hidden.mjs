import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { example, classify } from '../src/model.ts'
import { fragment } from '../src/parse.ts'
import { badgeFor } from '../src/badges.ts'
const base=process.env.BIGE_TEST_URL||'http://127.0.0.1:4173'
const engines=process.env.BIGE_TEST_ENGINES?.split(',')||['chromium','webkit']
for(const engine of engines){
 const factory=engine==='webkit'?webkit:chromium
 const executablePath=engine==='chromium'?process.env.BIGE_CHROMIUM_EXECUTABLE:process.env.BIGE_WEBKIT_EXECUTABLE
 const browser=await factory.launch(executablePath?{executablePath,args:engine==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[]}:undefined)
 const ctx=await browser.newContext({viewport:{width:320,height:844}})
 const requests=[]
 await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();requests.push(r.request().url());return r.abort()})
 const p=await ctx.newPage()
 try{
   for(const lang of ['zh','en']){
      const baseProfile=example('BEIA',lang)
      const fixtures=[
       {...baseProfile,d:50,j:50,r:50}, // mixed
       {...baseProfile,d:98,j:1,r:97,c:3}, // four extremes
       {v:1,lang,e:'NNNN',d:'u',j:'u',r:'u',c:'u'}, // mystery
       baseProfile, // no badge
      ]
      for(const profile of fixtures){
        const marker=await p.evaluate(()=>{window.__bigeBadgeDocMarker=Math.random().toString(36);return window.__bigeBadgeDocMarker})
        await p.goto(base+'/result#'+fragment(profile))
        // WebKit resolves same-document hash navigation before the app reload
        // completes. Do not compare the prior document's Blob with the new one.
        await p.waitForFunction(previous=>window.__bigeBadgeDocMarker!==previous,marker)
        await p.waitForFunction(expectedLang=>document.documentElement.lang===expectedLang,lang)
        const expectedCode=classify(profile)
        await p.locator('.options > b').filter({hasText:expectedCode}).waitFor()
        await p.locator('.poster[aria-busy="false"] img').waitFor({timeout:20000})
        const before=p.url(), blob=await p.locator('.poster img').getAttribute('src'), expected=badgeFor(profile,lang)
        assert((await p.locator('.options > b').innerText()).includes(expectedCode))
        if(!expected){assert.equal(await p.locator('.hidden-badge').count(),0);continue}
        assert.equal(await p.locator('.hidden-badge details').getAttribute('open'),null)
        assert(await p.locator('.hidden-badge h3').isVisible())
        assert.equal(await p.locator('.hidden-badge h3').innerText(),expected.label)
        if(expected.combination){
          assert(await p.locator('.badge-combination').isVisible())
          assert.equal(await p.locator('.badge-combination').innerText(),expected.combination.text)
          assert(expected.combination.text.includes(lang==='zh'?'非人群概率':'not a population rate'))
        }else assert.equal(await p.locator('.badge-combination').count(),0)
        await p.locator('.hidden-badge summary').click()
        if(expected.combination)assert((await p.locator('.badge-caveat').innerText()).includes(lang==='zh'?'不是真实人群比例':'not a population statistic'))
        assert.equal(p.url(),before)
        assert.equal(await p.locator('.poster img').getAttribute('src'),blob)
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        const choice=p.locator('.badge-poster-choice input')
        if(expected.combination){
          assert.equal(await choice.isChecked(),false)
          assert(!(await p.locator('.poster img').getAttribute('alt')).includes(expected.label))
          await choice.check()
          await p.waitForFunction(({previous,label})=>{const img=document.querySelector('.poster img');return img&&img.src!==previous&&img.alt.includes(label)},{previous:blob,label:expected.label})
          assert.equal(p.url(),before)
          const selected=await p.locator('.poster img').getAttribute('src')
          await choice.uncheck()
          await p.waitForFunction(({previous,label})=>{const img=document.querySelector('.poster img');return img&&img.src!==previous&&!img.alt.includes(label)},{previous:selected,label:expected.label})
          assert.equal(p.url(),before)
        }else assert.equal(await choice.count(),0)
        await p.locator('.hidden-badge summary').click()
        assert.equal(await p.locator('.hidden-badge details').getAttribute('open'),null)
      }
   }
   await p.goto(base+'/sample#'+fragment({...example('BEIA','zh'),d:50,j:50,r:50}));await p.locator('.options > b').filter({hasText:'合成示例'}).waitFor()
   assert.equal(await p.locator('.hidden-badge').count(),0)
   assert.deepEqual(requests,[])
   console.log('PASS '+engine+' bilingual optional badges, math caveat, no OPEN numbers, unchanged URL, default poster unchanged, explicit opt-in and cancel, no sample badge')
 }finally{await ctx.close();await browser.close()}
}
