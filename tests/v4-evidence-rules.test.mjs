import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {observationPrompt,observerFollowUpPrompt,observationAngleGroups,primaryObservationUrl} from '../src/v4/prompts.ts'
import {observers} from '../src/v4/observers.ts'
const frameworkNames=/(?:Elad\s*Gil|六层|七层|七层意识|99\s*%|consciousness\s*levels|six-layer|seven-layer|evaluation framework)/iu
test('actual bilingual operational rules strengthen evidence, capability and actionable uncertainty without disclosing a framework name',()=>{
 const required={
  zh:['跨时间或情境反复出现','反例','另一种合理解释','用户自述，未独立核验','AI辅助','工具和信息优势','实际可见交付','已证实的真实结果','测试通过或模拟样本不等于真实用户、收入','不默认 AI 创业','条件假设','低成本可逆实验','应开始、暂停或继续','长期习惯或策略','不要读取内心、诊断、把困境归咎于当事人','仅问候或发链接不是了解用户的证据','不要排序、估算人群比例、打分或设置等级'],
  en:['recur across time or contexts','counterexamples','alternative explanation','self-reported, not independently verified','AI-assisted work','informational advantages','actually visible deliverables','corroborated real outcomes','passing tests or simulated samples do not establish real users, revenue','do not assume AI entrepreneurship','conditional hypotheses, not predictions','low-cost, reversible experiment','start, stop or continue','longer-term habit or strategy','blame people for harm they experienced','greeting or link is not evidence','no ranking, population percentages, scores or levels']
 }
 for(const lang of ['zh','en']){
  const p=observationPrompt(lang);assert(!frameworkNames.test(p))
  for(const phrase of required[lang])assert(p.includes(phrase),lang+' missing '+phrase)
  const groups=observationAngleGroups(lang);assert.deepEqual(groups.map(g=>g.entries.length),[4,4,4,4])
  for(const o of observers)assert.equal(p.split(o.name[lang]+'：'+o.description[lang]).length-1,1)
  assert(p.includes('bige-observation-v1'));assert(p.includes('limited'));assert(p.includes('unknown'))
  assert.equal(readFileSync('public/observe-prompt-'+lang+'.txt','utf8').trim(),p.trim())
  const primary=new URL(primaryObservationUrl(lang)).pathname
  const alias='/ai/observe-v1'+(lang==='en'?'-en':'')
  const html=readFileSync('public'+primary+'.html','utf8')
  assert.equal(html,readFileSync('public'+alias+'.html','utf8'))
  const meta=html.match(/<meta name="description" content="([^"]+)"/u)?.[1]
  assert(meta&&!frameworkNames.test(meta)&&!/(?:四组|16个观察角度|sixteen editorial|four groups)/i.test(meta))
 }
})
test('each optional observer follow-up keeps evidence guard and group-specific rules, never an assigned role',()=>{
 for(const lang of ['zh','en']){
  const groups=observationAngleGroups(lang)
  for(const [i,g] of groups.entries())for(const o of g.entries){
   const f=observerFollowUpPrompt(o.id,lang)
   assert(f.includes(o.name[lang])&&f.includes(o.description[lang])&&!frameworkNames.test(f))
   assert(f.includes(lang==='zh'?'用户自述未经独立核验':'self-reported experiences as unverified'))
   assert(f.includes(lang==='zh'?'反例':'counterexample'))
   if(i===2)assert(f.includes(lang==='zh'?'AI辅助':'AI-assisted work'))
   if(i===3){
    for(const phrase of lang==='zh'?['低成本可逆实验','不默认 AI 创业','隐私风险','长期习惯或策略']:['low-cost, reversible experiment','do not assume AI entrepreneurship','privacy risks','longer-term habit or strategy'])assert(f.includes(phrase),phrase)
   }
  }
 }
})
