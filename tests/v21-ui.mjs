import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { example } from '../src/model.ts'
import { fragment } from '../src/parse.ts'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
const base=process.env.BIGE_TEST_URL || 'http://127.0.0.1:4173'
const engines=process.env.BIGE_TEST_ENGINES?.split(',') || ['chromium','webkit']
let checks=0
const pass=(name)=>{checks++;console.log('PASS '+name)}
const fixtures={
  ...example('BEIA','zh'),
  who:'合成私下观察',
  think:'u', gift:'u', twist:'u', grow:'u',
  roast:'合成公开吐槽，仅用于测试。',
}
const score=example('BEIA','zh')
const hash=(buffer)=>createHash('sha256').update(buffer).digest('hex')
for(const engine of engines){
  const factory=engine==='webkit'?webkit:chromium
  const executablePath=engine==='chromium'?process.env.BIGE_CHROMIUM_EXECUTABLE:process.env.BIGE_WEBKIT_EXECUTABLE
  const browser=await factory.launch(executablePath?{executablePath,args:engine==='chromium'?['--no-sandbox','--disable-dev-shm-usage']:[]}:undefined)
  const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,reducedMotion:'reduce'})
  const bad=[]
  await ctx.route('**/*',async r=>{
    const u=r.request().url()
    if(new URL(u).origin===new URL(base).origin&&r.request().method()==='GET')return r.continue()
    if(u.startsWith('data:')||u.startsWith('blob:'))return r.continue()
    bad.push(u);return r.abort()
  })
  await ctx.addInitScript(()=>{
    window.__clip=''
    window.__copyFail=false
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{
      if(window.__copyFail)throw Error('clipboard denied');window.__clip=s
    }}})
    window.__shareMode='fallback'
    window.__shareCalls=0
    window.__shareData=[]
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>window.__shareMode!=='fallback'})
    Object.defineProperty(navigator,'share',{configurable:true,value:async(data)=>{
      window.__shareCalls++;window.__shareData.push({files:data.files?.map(f=>({name:f.name,type:f.type})),other:Object.keys(data).filter(k=>k!=='files')})
      if(window.__shareMode==='cancel')throw new DOMException('Cancelled','AbortError')
      if(window.__shareMode==='pending')await new Promise(resolve=>window.__shareResolve=resolve)
    }})
  })
  await ctx.addInitScript(()=>{
    if(location.pathname!=='/import'||window.name!=='bige-synthetic-fast-forward')return
    const observer=new MutationObserver(()=>{
      if(!document.querySelector('textarea[aria-label]'))return
      observer.disconnect();window.name='';history.forward()
    })
    observer.observe(document,{subtree:true,childList:true})
  })
  const p=await ctx.newPage()
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const go=async path=>{await p.goto(base+path);await p.locator('h1').first().waitFor()}
  const button=name=>p.getByRole('button',{name,exact:true})
  const image=()=>p.locator('.poster[aria-busy="false"] img').waitFor({timeout:20000})
  const download=async()=>{const pending=p.waitForEvent('download');await button('下载 PNG').click();return hash(await readFile(await(await pending).path()))}
  const isVisible=async selector=>p.locator(selector).isVisible()
  try{
    for(const width of [320,390,430,1440])for(const lang of ['zh','en']){
      await p.setViewportSize({width,height:width===1440?900:844})
      await go(lang==='en'?'/classic?lang=en':'/classic')
      assert.equal(await p.locator('.quick-steps li').count(),3)
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      const start=button(lang==='en'?'Let my AI roast me':'让 AI 骂醒我')
      await start.click()
      assert.equal(await p.evaluate(()=>window.__clip),lang==='en'?'https://bige.life/ai/bige-v1-en':'https://bige.life/ai/bige-v1')
      await go('/result#'+fragment({...score,lang}));await image()
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      pass(engine+' mobile/desktop '+width+' '+lang+' home/result')
    }
    await p.setViewportSize({width:390,height:844})
    await go('/classic')
    // Language survives same-entry reload. Manual fallback has a labelled dialog and field.
    await button('EN').click();await p.reload();await button('Let my AI roast me').waitFor()
    await button('中').click();await p.evaluate(()=>window.__copyFail=true)
    await button('让 AI 骂醒我').click()
    const modal=p.getByRole('dialog',{name:'请手动复制'})
    await modal.waitFor()
    assert.equal(await modal.getByLabel('要复制的内容').inputValue(),'https://bige.life/ai/bige-v1')
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>document.activeElement?.textContent.trim()),'让 AI 骂醒我')
    await p.evaluate(()=>window.__copyFail=false)
    const card=p.locator('.gallery button').first()
    await card.focus();await p.keyboard.press('Enter')
    await p.locator('dialog[open][aria-labelledby]').waitFor()
    const activeModalControl=()=>p.evaluate(()=>({
      tag:document.activeElement?.tagName,
      href:document.activeElement?.getAttribute('href'),
      inDialog:!!document.activeElement?.closest('dialog[open]'),
    }))
    assert.deepEqual(await activeModalControl(),{tag:'BUTTON',href:null,inDialog:true})
    await p.keyboard.press('Tab')
    let focused=await activeModalControl()
    assert.equal(focused.tag,'A');assert(focused.href?.startsWith('/sample#'));assert(focused.inDialog)
    await p.keyboard.press('Tab')
    assert.deepEqual(await activeModalControl(),{tag:'BUTTON',href:null,inDialog:true})
    await p.keyboard.press('Shift+Tab')
    focused=await activeModalControl()
    assert.equal(focused.tag,'A');assert(focused.href?.startsWith('/sample#'));assert(focused.inDialog)
    await p.keyboard.press('Shift+Tab')
    assert.deepEqual(await activeModalControl(),{tag:'BUTTON',href:null,inDialog:true})
    await p.keyboard.press('Escape')
    assert(await card.evaluate(e=>document.activeElement===e))
    pass(engine+' keyboard and clipboard fallback/language')
    // Business stays visible but closed. Never type actual contact info or submit.
    await p.locator('.apply summary').first().click()
    assert(await p.locator('.apply button[disabled]').first().isDisabled())
    pass(engine+' unchanged business preview closed')
    // Full URL paste and privacy-preserving result import.
    await go('/import')
    const input=p.getByLabel('BIGE 结果链接或 JSON')
    await input.fill('https://evil.invalid/result#'+fragment(fixtures))
    await button('生成人格卡片').click()
    await p.getByRole('alert').waitFor()
    assert.equal(await input.getAttribute('aria-invalid'),'true')
    await input.fill('https://bige.life/result?utm_source=chatgpt.com#'+fragment(fixtures))
    await button('生成人格卡片').click();await image()
    assert.equal(new URL(p.url()).search,'')
    assert(!p.url().includes('roast')&&!p.url().includes('who'))
    assert((await p.locator('.reading').innerText()).includes(fixtures.who))
    assert((await p.locator('.poster img').getAttribute('alt')).includes(fixtures.roast))
    const before=await download()
    await button('从海报和发帖文案隐藏').click();await image()
    assert(!(await p.locator('.poster img').getAttribute('alt')).includes(fixtures.roast))
    const after=await download();assert.notEqual(after,before)
    await button('复制发帖文案').click()
    assert(!(await p.evaluate(()=>window.__clip)).includes(fixtures.roast))
    assert(!(await p.evaluate(()=>window.__clip)).includes(fixtures.who))
    await p.reload();await image()
    assert(!(await p.locator('.poster img').getAttribute('alt')).includes(fixtures.roast))
    await button('显示在海报和发帖文案').click();await image()
    await button('复制发帖文案').click()
    assert((await p.evaluate(()=>window.__clip)).includes(fixtures.roast))
    assert(!(await p.evaluate(()=>window.__clip)).includes(fixtures.who))
    pass(engine+' import privacy, hide/download/copy, reload')
    // Back/forward across import pushState + result reload re-mounts the correct page.
    await p.goBack({waitUntil:'domcontentloaded'})
    await p.getByLabel('BIGE 结果链接或 JSON').waitFor()
    assert.equal(new URL(p.url()).pathname,'/import')
    await p.goForward({waitUntil:'domcontentloaded'});await image()
    assert.equal(new URL(p.url()).pathname,'/result')
    assert((await p.locator('.reading').innerText()).includes(fixtures.who))
    pass(engine+' import back/forward route remount')
    // Real share button with simulated platform bridge and lock. No actual share.
    await p.evaluate(()=>window.__shareMode='pending')
    await button('分享图片').click()
    await p.waitForFunction(()=>!!window.__shareResolve)
    assert(await button('正在分享…').isDisabled())
    assert(await button('从海报和发帖文案隐藏').isDisabled())
    assert(await button('清除本条结果').isDisabled())
    await p.evaluate(()=>{document.querySelector('.buttons button.outline').click();window.__shareResolve()})
    await button('分享图片').waitFor()
    assert.equal(await p.evaluate(()=>window.__shareCalls),1)
    assert.deepEqual(await p.evaluate(()=>window.__shareData[0].other),[])
    await p.evaluate(()=>window.__shareMode='fallback')
    const fallback=p.waitForEvent('download')
    await button('分享图片').click();await fallback
    pass(engine+' mocked share lock and fallback')
    await button('清除本条结果').click()
    await p.getByRole('dialog',{name:'清除本条结果？'}).waitFor()
    await button('确认清除').click()
    await p.getByRole('heading',{name:'本条结果已清除'}).waitFor()
    assert.equal(await p.evaluate(()=>history.state),null)
    assert.equal(new URL(p.url()).hash,'')
    assert.equal(await p.locator('.poster img').count(),0)
    assert.equal(await p.getByText(fixtures.who,{exact:true}).count(),0)
    await p.reload();assert.equal(await p.locator('.poster img').count(),0)
    await p.goBack({waitUntil:'domcontentloaded'})
    await p.getByLabel('BIGE 结果链接或 JSON').waitFor()
    assert.equal(new URL(p.url()).pathname,'/import')
    assert.equal(await p.getByLabel('BIGE 结果链接或 JSON').inputValue(),'')
    await p.goForward({waitUntil:'domcontentloaded'})
    await p.getByRole('heading',{name:'无法打开这面镜像'}).waitFor()
    assert.equal(new URL(p.url()).hash,'')
    assert.equal(await p.locator('.poster img').count(),0)
    assert.equal(await p.evaluate(()=>history.state),null)
    pass(engine+' clear current entry back/forward and reload')
    // Reproduce the Linux WebKit navigation race: Forward at the precise first
    // mount of the import textarea, before a deferred effect could subscribe.
    await go('/import')
    await p.getByLabel('BIGE 结果链接或 JSON').fill('https://bige.life/result#'+fragment(fixtures))
    await button('生成人格卡片').click();await image()
    await p.evaluate(()=>{window.name='bige-synthetic-fast-forward'})
    await p.goBack({waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>location.pathname==='/result'&&!!document.querySelector('.reading')&&!!document.querySelector('.poster[aria-busy="false"] img'))
    assert.equal(await p.evaluate(()=>window.name),'')
    assert((await p.locator('.reading').innerText()).includes(fixtures.who))
    assert(!p.url().includes('who')&&!p.url().includes('roast'))
    pass(engine+' rapid import hydration Forward remount')
    // Legacy line never in initial PNG; NNNN line suppressed.
    await go('/result#'+fragment({...score,line:'旧版合成文案'}));await image()
    assert(!p.url().includes('line'))
    assert(!(await p.locator('.poster img').getAttribute('alt')).includes('旧版合成文案'))
    await button('显示在海报和发帖文案').click();await image()
    assert((await p.locator('.poster img').getAttribute('alt')).includes('旧版合成文案'))
    await go('/result#v=1&lang=zh&e=NNNN&d=u&j=u&r=u&c=u&line='+encodeURIComponent('无证据旧文案'))
    await image()
    assert(!await isVisible('.caption-preview'))
    assert(!(await p.locator('.poster img').getAttribute('alt')).includes('无证据旧文案'))
    pass(engine+' legacy default hidden and insufficient evidence')
    await go('/sample#'+fragment(score));await image()
    const sampleCTA=await p.locator('.result-continue').boundingBox()
    const chart=await p.locator('.chart').boundingBox()
    assert(sampleCTA.y<chart.y)
    assert.equal(await p.locator('.preview-controls').count(),0)
    pass(engine+' sample conversion CTA ahead of chart')
    // A failed shared atlas yields an explicit, saveable simplified version.
    const atlasPattern='**/gen2-*.webp'
    const blockAtlas=route=>route.abort()
    await ctx.route(atlasPattern,blockAtlas)
    await go('/result#'+fragment(score));await image()
    await p.locator('.render-recovery').waitFor()
    assert(await button('下载 PNG').isEnabled())
    await ctx.unroute(atlasPattern,blockAtlas)
    const old=await p.locator('.poster img').getAttribute('src')
    await button('重试高清').click()
    assert.equal(await p.locator('.poster img').getAttribute('src'),old)
    assert(await button('下载 PNG').isEnabled())
    await p.locator('.render-recovery').waitFor({state:'detached',timeout:25000})
    await image()
    assert.notEqual(await p.locator('.poster img').getAttribute('src'),old)
    pass(engine+' simplified poster notice and high-quality retry preserves card')
    assert.deepEqual(bad,[])
    assert.deepEqual(errors,[])
  }finally{await ctx.close();await browser.close()}
}
console.log('V2.1 UI cases '+checks+' passed')
