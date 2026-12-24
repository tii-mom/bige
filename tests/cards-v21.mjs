import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { codes, example, roles } from '../src/model.ts'
import { fragment } from '../src/parse.ts'

const dist = resolve('dist')
const types = {
  '.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png',
}
const server = createServer((req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    let f=resolve(dist,'.'+(path==='/'?'/index.html':path))
    if (!f.startsWith(dist + '/')) throw Error('path')
    if (!extname(f)) f += '.html'
    res.writeHead(200, {'Content-Type':types[extname(f)]||'application/octet-stream'})
    res.end(readFileSync(f))
  } catch {
    res.writeHead(404).end()
  }
})
const local = ['127.0.0.1', 'localhost', '[::1]']
let base = process.env.BIGE_TEST_URL
if (base) assert(local.includes(new URL(base).hostname), 'test only local endpoint')
else {
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  base='http://127.0.0.1:'+server.address().port
}
const maxMs=Number(process.env.BIGE_CARDS_MAX_MS||8500)
const functionalOnly=process.env.BIGE_CARDS_FUNCTIONAL_ONLY==='1'
function timing(ms,label){
  console.log('PERFORMANCE_TARGET',ms<maxMs?'PASS':'NOT_MET',label,ms+'ms','target <'+maxMs+'ms',functionalOnly?'(functional suite; strict gate runs separately)':'(strict gate)')
  if(!functionalOnly)assert(ms<maxMs,label+' '+ms+'ms')
}
const engineNames=(process.env.BIGE_TEST_ENGINES||process.argv[2]||'chromium,webkit').split(/[, ]+/).filter(Boolean)
const atlasPath = /\/assets\/gen2-[^/]+\.webp$/
const profile = (code,lang='zh') => ({...example(code,lang),roast:lang==='zh'?'你追求简单，顺手建了八张表。':'One idea. Eight spreadsheets.'})
const open = {v:1,lang:'zh',d:'u',j:'u',r:'u',c:'u',e:'NNNN'}
const mix = {v:1,lang:'zh',d:50,j:22,r:83,c:23,e:'AAAA'}
const url = p => base+'/result#'+fragment(p)
const decode = async b => {
  const {data,info} = await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  return jsQR(new Uint8ClampedArray(data),info.width,info.height)?.data
}
async function qrMatrix(buffer, expected, scenario) {
  // Preserve the exact synthetic original and failed full image for CI diagnosis.
  // Cropped decoding is diagnostic only: the original full-image assert remains mandatory.
  const check = async (image, width, quality) => {
    const actual = await decode(image)
    const label = quality === null ? 'full PNG' : 'JPEG '+width+'px q'+quality
    if (actual !== expected) {
      const dir = 'output/review/cards-qr-failure'
      const caseName = scenario.replace(/[^a-z0-9-]/gi, '-')
      const stem = dir + '/' + caseName + '-' + width + (quality === null ? '-png' : '-q'+quality)
      mkdirSync(dir, {recursive:true})
      writeFileSync(stem+'-source.png', buffer)
      if (quality !== null) writeFileSync(stem+'-compressed.jpg', image)
      const { width: w, height: h } = await sharp(image).metadata()
      const left = Math.floor(w * 0.58), top = Math.floor(h * 0.68)
      const crop = await sharp(image).extract({left,top,width:w-left,height:h-top}).png().toBuffer()
      const metadata = {scenario, width, quality, actual:actual??null, expected,
        imageSize:[w,h], diagnosticCrop:await decode(crop)??null,
        note:'Only synthetic fixed test fixtures; cropped decode never replaces full-image assertion.'}
      writeFileSync(stem+'-trace.json', JSON.stringify(metadata,null,2)+'\n')
      console.error('QR_MATRIX_FAILURE', JSON.stringify(metadata))
    }
    assert.equal(actual, expected, label+' '+scenario)
  }
  await check(buffer,1080,null)
  let n=1
  for (const width of [720,540,390,320])
    for (const quality of [70,75,95]) {
      const jpeg=await sharp(buffer).resize({width}).jpeg({quality}).toBuffer()
      await check(jpeg,width,quality)
      n++
    }
  return n
}
async function launch(engine) {
  if (engine==='webkit') return webkit.launch()
  let args={}
  if (process.env.BIGE_CHROMIUM_PACKAGE) {
    const pkg=(await import(process.env.BIGE_CHROMIUM_PACKAGE)).default
    args={args:pkg.args,executablePath:process.env.BIGE_CHROMIUM_EXECUTABLE||await pkg.executablePath()}
  } else if(process.env.BIGE_CHROMIUM_EXECUTABLE) args={executablePath:process.env.BIGE_CHROMIUM_EXECUTABLE}
  return chromium.launch(args)
}
async function createPage(browser,{fault=false,delay=false}={}) {
  const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true})
  const p=await context.newPage()
  p.setDefaultTimeout(Number(process.env.BIGE_TEST_TIMEOUT_MS||25000))
  let requests=[], violations=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*', async route=>{
    const req=route.request(), u=new URL(req.url())
    if (u.protocol==='data:'||u.protocol==='blob:') return route.continue()
    if (u.origin!==new URL(base).origin ||req.method()!=='GET'||u.search||u.hash||/\/(characters|icons)\//.test(u.pathname)) {
      violations.push(u.pathname)
      return route.abort()
    }
    requests.push(u.pathname)
    if(fault&&(atlasPath.test(u.pathname)||u.pathname==='/gen2/logo.svg'||u.pathname==='/splash.svg')) return route.abort()
    if(delay&&atlasPath.test(u.pathname)) {
      await new Promise(r=>setTimeout(r,7000))
      return route.continue().catch(()=>{})
    }
    return route.continue()
  })
  return {context,p,requests,violations,errors}
}
async function card(p, data) {
  const start=Date.now()
  await p.goto(url(data),{waitUntil:'domcontentloaded'})
  const poster=p.locator('.poster img')
  await poster.waitFor({state:'visible'})
  const measured=await poster.evaluate(async im=>{await im.decode();return {ms:Math.round(performance.now()),size:[im.naturalWidth,im.naturalHeight],network:navigator.connection?{downlink:navigator.connection.downlink,effectiveType:navigator.connection.effectiveType,saveData:navigator.connection.saveData}:null,resource:performance.getEntriesByType('resource').filter(r=>r.name.includes('/assets/gen2-')).map(r=>({duration:Math.round(r.duration),bytes:r.transferSize}))}})
  const driverMs=Date.now()-start
  const {ms,size,resource,network}=measured
  assert.deepEqual(size,[1080,1350])
  const [download]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:/下载 PNG|Download PNG/}).click()])
  const buffer=readFileSync(await download.path())
  return {buffer,ms,driverMs,resource,network}
}
try {
  for(const name of engineNames) {
    const browser=await launch(name)
    try {
      const focused=process.env.BIGE_CARDS_FOCUSED==='1'
      if(!focused) {
      const assets = new Set()
      const typesPage=await createPage(browser)
      try {
      for (const data of [open,mix,...codes.map(c=>example(c,'zh'))]) {
        const t=typesPage
          await t.p.goto('about:blank')
          t.requests.length=0; t.violations.length=0; t.errors.length=0
          const {buffer}=await card(t.p,data)
          const result=t.requests.filter(a=>atlasPath.test(a))
          if(data===open||data===mix) assert.equal(result.length,0,'OPEN/MIX does not fetch atlas')
          else {
            assert.equal(result.length,1,'one shared atlas per fresh render')
            assets.add(result[0])
          }
          assert.equal(await decode(buffer),'https://bige.life')
          assert.deepEqual(t.violations,[])
          assert.deepEqual(t.errors,[])
          console.log(name,'type '+(data===open?'OPEN':data===mix?'MIX':data.d+'/'+data.j+'/'+data.r+'/'+data.c),'passes')
      }
      } finally {await typesPage.context.close()}
      assert.equal(assets.size,1,'same URL for all sixteen types')
      console.log(name,'18 result types; GET-only and same atlas for 16; zero atlas for OPEN/MIX')
      }
      if(process.env.BIGE_CARDS_TIMING_ONLY!=='1') {
      for(const lang of ['zh','en']) {
        for(const fault of [false,true]) {
          const t=await createPage(browser,{fault})
          try {
            const {buffer,ms,driverMs,resource}=await card(t.p,profile('BEIC',lang))
            const expected=lang==='en'?'https://bige.life/?lang=en':'https://bige.life'
            if(process.env.BIGE_CARDS_QR_EVIDENCE==='1'){mkdirSync('output/cards-v21',{recursive:true});writeFileSync('output/cards-v21/'+name+'-'+lang+'-'+(fault?'fallback':'normal')+'.png',buffer)}
            const n=await qrMatrix(buffer,expected,name+'-'+lang+'-'+(fault?'asset-blocked':'normal'))
            assert.deepEqual(t.errors,[])
            assert.deepEqual(t.violations,[])
            console.log(name,lang,fault?'atlas/logo/splash blocked':'normal',ms+'ms browser',driverMs+'ms driver',JSON.stringify(resource),n+' QR decodes')
            timing(ms,'normal/asset-blocked render')
          } finally {await t.context.close()}
        }
      }
      }
      if(process.env.BIGE_CARDS_WEAK_ONLY!=='1') {
      const t=await createPage(browser,{delay:true})
      try {
        const {buffer,ms,driverMs,resource,network}=await card(t.p,profile('BEIC'))
        assert.equal(await decode(buffer),'https://bige.life')
        console.log(name,'7-second stalled atlas degraded',ms+'ms browser',driverMs+'ms driver',JSON.stringify(resource))
        timing(ms,'stalled atlas fallback')
      } finally {await t.context.close()}
      }
      if(name==='chromium') {
        const t=await createPage(browser)
        try {
          const cdp=await t.context.newCDPSession(t.p)
          await cdp.send('Network.enable')
          await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:Number(process.env.BIGE_CARDS_LATENCY||150),downloadThroughput:200000,uploadThroughput:200000})
          const {buffer,ms,driverMs,resource,network}=await card(t.p,profile('BEIC'))
          assert.equal(await decode(buffer),'https://bige.life')
          console.log(name,'1.6Mbps/'+(process.env.BIGE_CARDS_LATENCY||150)+'ms cold result',ms+'ms browser',driverMs+'ms driver',JSON.stringify(resource),JSON.stringify(network))
          timing(ms,'1.6Mbps/150ms cold load')
        } finally {await t.context.close()}
      }
    } finally { await browser.close() }
  }
} finally { if(server.listening) await new Promise(r=>server.close(r)) }
