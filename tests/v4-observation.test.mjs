import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {validateObservation,parseObservation,serializeObservation,readObservationFile,validateObservationDraft,encodeObservationDraft,decodeObservationDraft} from '../src/v4/observation.ts'
import {observationExamples,observationPrompt} from '../src/v4/prompts.ts'
import {observers} from '../src/v4/observers.ts'
const sample=()=>structuredClone(observationExamples.zh)
const limited=()=>({version:'bige-observation-v1',lang:'zh',status:'limited',truth:{quote:'目前证据不足，不能给出可靠观察。',basis:'有限当前互动。',evidence:'unknown'},patterns:[],strengths:[],blindSpots:[],work:[],actions:[],aiTips:[]})
const draft=()=>({lang:'zh',kind:'truth',text:'做事先验证，再决定方向。',sticker:'none'})
test('bilingual compact structured report, limited evidence and plain text',async()=>{
 for(const lang of ['zh','en']){
  const r=validateObservation(observationExamples[lang]);assert.deepEqual(parseObservation(serializeObservation(r),lang).report,r)
  const fenced=String.fromCharCode(96).repeat(3)+'json\n'+serializeObservation(r)+'\n'+String.fromCharCode(96).repeat(3)
  assert.deepEqual(parseObservation(fenced).report,r)
  assert.equal(await readObservationFile(new Blob([serializeObservation(r)])),serializeObservation(r))
 }
 assert.deepEqual(validateObservation(limited()),limited())
 assert.deepEqual(parseObservation('这是普通文本。'),{kind:'text',lang:'zh',text:'这是普通文本。'})
})
test('strict key/version/schema and evidence bounds reject unsupported report claims',()=>{
 const bad=[
  {...sample(),version:'bige-portrait-v1'},{...sample(),version:'bige-16-v1'},{...sample(),score:88},{...sample(),sticker:'o01'},
  {...sample(),status:'full',truth:{quote:'未知',basis:'',evidence:'unknown'}},
  {...sample(),patterns:[]},{...sample(),truth:{quote:'未经证实推测',basis:'',evidence:'inferred'}},
  {...sample(),patterns:[...Array(4)].map(()=>sample().patterns[0])},
  {...sample(),work:[{...sample().work[0],salary:100}]},{...sample(),actions:['a\nb']},
  {...sample(),truth:{...sample().truth,quote:'x'.repeat(181)}},
  {...sample(),truth:{...sample().truth,evidence:'certain'}},
  {...sample(),lang:'cn'},
  {...sample(),truth:{...sample().truth,quote:'<script>alert(1)</script>'}},
 ]
 for(const r of bad)assert.throws(()=>validateObservation(r))
 assert.throws(()=>validateObservation(Object.defineProperty(sample(),'truth',{get:()=>sample().truth,enumerable:true})))
})
test('strict JSON scanner and bounded safe unstructured import',async()=>{
 const raw=JSON.stringify(sample())
 for(const s of ['{bad}',raw.replace('"version":','"version":"duplicate","version":'),raw.replace('{','{"__proto__":{},'),raw.replace('{','{"constructor":{},'),raw+' trailing','<svg onload=alert(1)>','用户：原始话\n助手：原始回复','api_key: secret12345678','a'.repeat(9000),'\ud800','{'+('"x":['.repeat(20))+'1'+(']'.repeat(20))+'}'])assert.throws(()=>parseObservation(s))
 await assert.rejects(()=>readObservationFile(new Blob([Uint8Array.from([0xc0,0xaf])])))
 await assert.rejects(()=>readObservationFile(new Blob(['a'.repeat(128*1024+1)])))
})
test('public shares only reviewed short text, topic, language, optional explicit sticker',()=>{
 for(const sticker of ['none',...observers.map(o=>o.id)])for(const kind of ['truth','strength','work']){
  const d={...draft(),sticker,kind};const hash=encodeObservationDraft(d);assert.match(hash,/^#v4=/);assert.deepEqual(decodeObservationDraft(hash),d)
  assert.deepEqual(Object.keys(decodeObservationDraft(hash)),['lang','kind','text','sticker'])
 }
 const d=draft(), h=encodeObservationDraft(d)
 for(const bad of [{...d,report:sample()},{...d,basis:'private'},{...d,sticker:'SEIC'},{...d,kind:'personality'},{...d,text:''},{...d,text:'x'.repeat(181)},{...d,text:'a\nb'},{...d,text:'user@example.invalid'},{...d,text:'phone: 12345678901'},{...d,text:'https://example.invalid/'},{...d,text:'EQ'+'x'.repeat(46)},{...d,text:'<img src=x>'},{...d,text:'sk-'+ 'x'.repeat(20)}])assert.throws(()=>validateObservationDraft(bad))
 for(const bad of ['#v3='+h.slice(4),h+'=',h+'%', '#v4=A','#v4='+Buffer.from(JSON.stringify({...d,basis:'private'})).toString('base64url'),'#v4='+Buffer.from('{"lang":"zh","lang":"zh","kind":"truth","text":"hello","sticker":"none"}').toString('base64url'), '#v4='+Buffer.from(JSON.stringify({kind:d.kind,lang:d.lang,text:d.text,sticker:d.sticker})).toString('base64url')])assert.throws(()=>decodeObservationDraft(bad))
})
test('the 16 original brand illustrations are independent optional observation themes',()=>{
 assert.equal(observers.length,16);assert.equal(new Set(observers.map(o=>o.id)).size,16);assert.equal(new Set(observers.map(o=>o.code)).size,16)
 const groups=new Map()
 for(const o of observers){assert.match(o.id,/^o(?:0[1-9]|1[0-6])$/);assert(existsSync('public/characters/'+o.code+'.png'));assert(o.description.zh&&o.description.en);groups.set(o.theme.zh,(groups.get(o.theme.zh)||0)+1)}
 assert.equal(groups.size,4);assert.deepEqual([...groups.values()],[4,4,4,4])
 for(const lang of ['zh','en']){
  const p=observationPrompt(lang);assert(p.includes('bige-observation-v1'));assert(p.includes('https://bige.life/observe'))
  assert(!/\/ai\/roast|\/portrait|BIGE-16|MBTI|premium|A9\s*解锁|16人格/i.test(p))
 }
})
