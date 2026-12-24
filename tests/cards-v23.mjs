import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { build } from 'vite'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'
import jsQR from 'jsqr'
import { badgeFor } from '../src/badges.ts'

// A private, local production-bundled test harness for the actual render()
// entry point. Nothing in this output is part of the application deployment.
mkdirSync('output', {recursive:true})
const harness=resolve('output/cards-v23-harness.html')
const out=resolve('output/cards-v23-harness-dist')
writeFileSync(harness,`<!doctype html><meta charset="utf-8"><script type="module">
import { render } from '/src/cards.ts'
window.renderCandidate = async ({profile, showBadge, sample}) => {
  const old = location.pathname
  if (sample) history.replaceState(null,'','/sample')
  const texts = []
  const proto=CanvasRenderingContext2D.prototype, original=proto.fillText
  proto.fillText=function(s,...args){texts.push(String(s));return original.call(this,s,...args)}
  try {
    const blob=await render(profile,{tall:false,showLine:false,showAxes:true,name:'',line:'',
      ...(showBadge===undefined?{}:{showSpecialBadge:showBadge})})
    const href=URL.createObjectURL(blob), a=document.createElement('a')
    a.href=href;a.download='synthetic-badge.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),5000)
    return texts
  } finally {
    proto.fillText=original
    if(sample) history.replaceState(null,'',old)
  }
}
</script>`)
await build({configFile:false,logLevel:'warn',build:{outDir:out,emptyOutDir:true,rollupOptions:{input:harness}}})
mkdirSync(out+'/gen2',{recursive:true})
copyFileSync('public/logo.svg',out+'/gen2/logo.svg')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.css':'text/css'}
const server=createServer((req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const f=resolve(out,'.'+pathname)
    if(!f.startsWith(out+'/'))throw Error('path')
    res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream'})
    res.end(readFileSync(f))
  }catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port
const engines=(process.env.BIGE_TEST_ENGINES||'chromium,webkit').split(/[, ]+/).filter(Boolean)
async function launch(name){
  if(name==='webkit')return webkit.launch()
  if(process.env.BIGE_CHROMIUM_PACKAGE){
    const pkg=(await import(process.env.BIGE_CHROMIUM_PACKAGE)).default
    return chromium.launch({args:pkg.args,executablePath:process.env.BIGE_CHROMIUM_EXECUTABLE||await pkg.executablePath()})
  }
  if(process.env.BIGE_CHROMIUM_EXECUTABLE)return chromium.launch({executablePath:process.env.BIGE_CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage']})
  return chromium.launch()
}
const raw=async b=>sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const decode=async b=>{const {data,info}=await raw(b);return jsQR(new Uint8ClampedArray(data),info.width,info.height)?.data}
function fixture(lang,id){
  const scores=id==='schrodinger'?[45,55,50,20]:[98,1,97,3]
  return {v:1,lang,e:'AAAA',d:scores[0],j:scores[1],r:scores[2],c:scores[3],
    roast:lang==='zh'?'你追求简单，顺手建了八张表。':'One idea. Eight spreadsheets.'}
}
const caveat=lang=>lang==='zh'?'BIGE评分组合，非人口占比':'BIGE score combos, not population %'
const hasCaveat=(texts,lang)=>texts.some(t=>t.includes(caveat(lang)))
// WebKit can round the rotated header-logo antialiasing by one per channel
// between separate render() calls. Source-derived logo bounds (cards.ts:313–316)
// are [29.9,14.2]..[297.6,138.5], permit only <=4px raster margin and <=0.1% pixels.
// Chromium has no exception; all non-logo/non-badge pixels and text remain exact.
async function compareRepaint(before,after,allowBadge,webkitRounding){
  const a=await raw(before),b=await raw(after)
  assert.equal(a.info.width,1080);assert.equal(a.info.height,1350)
  assert.deepEqual(a.info,b.info)
  let changes=0, logoRounding=0
  for(let i=0;i<a.data.length;i+=4){
    let delta=0
    for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(a.data[i+k]-b.data[i+k]))
    if(!delta)continue
    const x=(i/4)%1080,y=Math.floor(i/4/1080)
    if(allowBadge&&x>=48&&x<710&&y>=1200&&y<1350){changes++;continue}
    if(webkitRounding&&delta<=1&&x>=26&&x<=301&&y>=11&&y<=142){logoRounding++;continue}
    assert.fail('re-render changed pixels outside the permitted badge region or one-level WebKit logo rounding')
  }
  assert(logoRounding<=Math.floor(1080*1350*0.001),'logo rounding changed more than 0.1% of pixels')
  if(logoRounding)console.log('WebKit logo-only rounding',logoRounding,'pixels')
  if(allowBadge)assert(changes>100,'opt-in changes the badge region')
  else assert.equal(changes,0)
  return changes
}
try{
  for(const name of engines){
    const browser=await launch(name)
    try{
      const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true})
      const p=await ctx.newPage()
      const violations=[]
      await p.route('**/*',r=>{
        const u=new URL(r.request().url())
        if(['blob:','data:'].includes(u.protocol))return r.continue()
        if(u.origin!==base||r.request().method()!=='GET'||u.search||u.hash){violations.push(u.pathname);return r.abort()}
        return r.continue()
      })
      await p.goto(base+'/output/cards-v23-harness.html')
      await p.waitForFunction(()=>typeof window.renderCandidate==='function',{},{timeout:30000})
      console.log(name,'bundled local harness ready')
      const draw=async(profile,showBadge,sample=false)=>{
        const [download,texts]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.evaluate(args=>window.renderCandidate(args),{profile,showBadge,sample})])
        return {png:readFileSync(await download.path()),texts}
      }
      let qrCount=0
      const quick=process.env.BIGE_CARDS_V23_QUICK==='1'
      const cases=quick?[['zh','schrodinger'],['en','full_throttle']]:['zh','en'].flatMap(lang=>['schrodinger','full_throttle'].map(id=>[lang,id]))
      for(const [lang,id] of cases){
        const profile=fixture(lang,id),expected=badgeFor(profile,lang),pageURL=lang==='en'?'https://bige.life/?lang=en':'https://bige.life'
        const off=await draw(profile,undefined),off2=await draw(profile,false),on=await draw(profile,true)
        await compareRepaint(off.png,off2.png,false,name==='webkit')
        assert.deepEqual(off.texts,off2.texts,'absent flag and false have identical text')
        assert(!hasCaveat(off.texts,lang))
        const portion=expected.combination.percent.toFixed(id==='schrodinger'?4:5)
        assert(on.texts.includes(expected.label))
        assert(on.texts.includes('≈'+portion+'% '+caveat(lang)),'percentage and non-population disclosure must be a single text line')
        assert(on.texts.some(t=>t.includes(lang==='zh'?'八张表':'spreadsheets')),'roast remains visible')
        const changed=await compareRepaint(off.png,on.png,true,name==='webkit')
        assert.equal(await decode(off.png),pageURL);qrCount++
        assert.equal(await decode(on.png),pageURL);qrCount++
        for(const width of quick?[360,320]:[720,540,390,320])for(const quality of quick?[75]:[70,75,95]){
          const b=await sharp(on.png).resize({width}).jpeg({quality}).toBuffer()
          assert.equal(await decode(b),pageURL,id+' '+lang+' '+width+'px JPEG '+quality)
          qrCount++
        }
        if(process.env.BIGE_CARDS_QR_EVIDENCE==='1'){
          mkdirSync('output/cards-v23',{recursive:true})
          writeFileSync('output/cards-v23/'+name+'-'+lang+'-'+id+'.png',on.png)
        }
        console.log(name,lang,id,'footer pixels',changed,'default unchanged; own QR matrix passed')
      }
      // OPEN and sample must not expose a percentage badge even with a true flag.
      const open={v:1,lang:'zh',e:'NNNN',d:'u',j:'u',r:'u',c:'u'}
      const ordinary={v:1,lang:'en',e:'AAAA',d:18,j:24,r:31,c:20}
      for(const [profile,sample] of [[open,false],[ordinary,false],[fixture('en','full_throttle'),true]]){
        const off=await draw(profile,false,sample),on=await draw(profile,true,sample)
        await compareRepaint(off.png,on.png,false,name==='webkit')
        assert.deepEqual(off.texts,on.texts,'ineligible badge cannot change text')
        assert(!hasCaveat(on.texts,profile.lang))
      }
      assert.deepEqual(violations,[])
      console.log(name,cases.length+' localized eligible cards, forced flag on OPEN/ordinary/sample invisible, '+qrCount+' QR decodes, zero external requests')
      await ctx.close()
    }finally{await browser.close()}
  }
}finally{await new Promise(r=>server.close(r))}
