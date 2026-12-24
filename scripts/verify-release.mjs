// One release gate for a frozen local candidate. It never visits public hosts,
// uploads, deploys or changes the current promotion policy.
import { spawn } from 'node:child_process'
import { createWriteStream, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { staticQA } from './static-qa.mjs'
const root = process.cwd()
const performanceOnly = process.argv.includes('--performance')
mkdirSync('output/review', { recursive:true })
const log = createWriteStream(performanceOnly?'output/review/verify-performance.log':'output/review/verify.log', { flags:'w' })
const emit = (s) => { process.stdout.write(s); log.write(s) }
function run(program, args, opts = {}) {
  emit('\n$ '+program+' '+args.join(' ')+'\n')
  return new Promise((ok,fail)=>{
    const child = spawn(program,args,{ cwd:opts.cwd??root, env:{ ...process.env,...opts.env }, stdio:['ignore','pipe','pipe'] })
    child.stdout.on('data',emit); child.stderr.on('data',emit)
    child.once('error',fail)
    child.once('exit',(code,signal)=>code===0?ok():fail(Error(program+' '+args.join(' ')+' failed: '+(signal??code))))
  })
}
const engines = (process.env.BIGE_TEST_ENGINES ?? 'chromium,webkit').split(',').map(x=>x.trim())
if (engines.some(x=>!['chromium','webkit'].includes(x)) || !engines.length) throw Error('Invalid engines')
const fixture = { ...process.env, BIGE_TEST_ENGINES:engines.join(',') }
const results=[]
const runCase = async(name,args,env=fixture)=>{
  const started=Date.now()
  try{await run(process.execPath,args,{env});results.push({name,status:'PASS',ms:Date.now()-started})}
  catch(err){results.push({name,status:'FAIL',ms:Date.now()-started,error:String(err)});emit('FAILED '+name+': '+String(err)+'\n')}
}
let live, off, offdir
try {
  if (!process.argv.includes('--built')) await run('pnpm',['run','build'])
  if(!performanceOnly) await run('pnpm',['test'])
  // Match the separately measured Mac gzip lab profile by default for
  // the strict performance target; retain identity transfer as an explicit
  // stress profile without relaxing any timing/network thresholds.
  const gzip = performanceOnly && !process.argv.includes('--identity')
  live = await staticQA(resolve('dist'), { gzip })
  emit('Lab HTTP transfer profile: '+(gzip?'negotiated gzip (production compression not asserted)':'identity (no compression)')+'\n')
  if (gzip) {
    const html = readFileSync(resolve('dist/index.html'),'utf8')
    const asset = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
    if (!asset) throw Error('Could not locate built entry JS for transfer profile')
    const head = await fetch(live.url+asset,{method:'HEAD',headers:{'Accept-Encoding':'gzip'}})
    if (head.headers.get('content-encoding') !== 'gzip') throw Error('Lab gzip negotiation failed')
    emit('Entry JS content-encoding: gzip; transferred bytes: '+head.headers.get('content-length')+'\n')
  }
  fixture.BIGE_TEST_URL = live.url
  emit('Local synthetic fixture '+live.url+'; engines '+engines.join(',')+'\n')
  if(performanceOnly){
    await runCase('strict-slow-network-target',['tests/cards-v21.mjs'],{...fixture,BIGE_TEST_ENGINES:'chromium',BIGE_CARDS_FUNCTIONAL_ONLY:'0',BIGE_CARDS_MAX_MS:'8500',BIGE_CARDS_LATENCY:'150',BIGE_CARDS_FOCUSED:'1',BIGE_CARDS_TIMING_ONLY:'1',BIGE_CARDS_WEAK_ONLY:'1'})
  } else {
  const focused = process.argv.includes('--focused')
  const cases = focused ? ['roast','closure'] : ['browser','resilience','roast','closure','live','protocol-preview']
  if (!focused && engines.includes('chromium')) cases.push('compat')
  for (const name of cases) await runCase(name,['tests/'+name+'.mjs'])

  // Ads-off browser fixture: only a disposable source copy has its two existing
  // boolean switches disabled. Primary candidate sources and dist remain intact.
  offdir = mkdtempSync(join(tmpdir(),'bige-promotions-off-'))
  for (const f of ['src','public','scripts','index.html','package.json','pnpm-lock.yaml','tsconfig.json','vite.config.js']) {
    cpSync(resolve(f),join(offdir,f),{recursive:true})
  }
  symlinkSync(resolve('node_modules'),join(offdir,'node_modules'),'dir')
  const src = join(offdir,'src/promotions.ts')
  const cfg = readFileSync(src,'utf8')
  const n = (cfg.match(/enabled:\s*true\b/g)??[]).length
  if (n !== 2) throw Error('Current promotion baseline changed; verify explicit policy before generating off fixture')
  writeFileSync(src,cfg.replace(/enabled:\s*true\b/g,'enabled: false'))
  await run('pnpm',['run','build'],{cwd:offdir})
  off = await staticQA(join(offdir,'dist'))
  await runCase('promotions-enabled-disabled',['tests/promotions.mjs',live.url,off.url])
  const newCases = readdirSync('tests').filter(f=>!f.endsWith('.test.mjs') && /^(v2[123]-.*|v3-.*|v4(?:[34])?-.*|cards-v2[13]|privacy-v21|protocol-v21-routes)\.mjs$/.test(f)).sort()
  for (const name of newCases) await runCase(name,['tests/'+name],name==='cards-v21.mjs'?{...fixture,BIGE_CARDS_FUNCTIONAL_ONLY:'1'}:fixture)
  }
  if(results.some(x=>x.status==='FAIL'))throw Error('Release verification failed: '+results.filter(x=>x.status==='FAIL').map(x=>x.name).join(', '))
  emit('\nPASS: '+(performanceOnly?'strict performance':process.argv.includes('--focused')?'focused functional (legacy matrix not run)':'full functional')+' local gates; engines '+engines.join(',')+'\n')
} catch (error) {
  emit('\nFAIL: '+String(error)+'\n')
  process.exitCode=1
} finally {
  if(off) await off.close()
  if(live) await live.close()
  if(offdir) rmSync(offdir,{recursive:true,force:true})
  writeFileSync(performanceOnly?'output/review/verify-performance-results.json':'output/review/verify-results.json',JSON.stringify({engines,results},null,2)+'\n')
  log.end()
}
