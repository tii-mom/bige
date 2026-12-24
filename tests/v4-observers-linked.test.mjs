import test from 'node:test'
import assert from 'node:assert/strict'
import {observationPrompt,primaryObservationUrl,observerFollowUpPrompt,observationAngleGroups} from '../src/v4/prompts.ts'
import {observers} from '../src/v4/observers.ts'
import {validateObservation,parseObservation,serializeObservation} from '../src/v4/observation.ts'
test('one bilingual report prompt from the exact sixteen named editorial lenses',()=>{
 for(const lang of ['zh','en']){
  const p=observationPrompt(lang),groups=observationAngleGroups(lang)
  assert.deepEqual(groups.map(g=>g.entries.length),[4,4,4,4])
  assert.equal(primaryObservationUrl(lang),'https://bige.life/ai/roast-me'+(lang==='en'?'-en':''))
  for(const o of observers){
   assert.equal(p.split(o.name[lang]+'：'+o.description[lang]).length-1,1,'unique angle '+o.id)
   assert(!p.includes(o.code),'legacy asset code is not part of AI instructions')
  }
  assert(p.includes('bige-observation-v1'));assert(p.includes('limited'));assert(p.includes('observed'));assert(p.includes('inferred'));assert(p.includes('unknown'));assert(p.includes('https://bige.life/observe'))
  assert(!/BIGE-16|MBTI|\/ai\/bige-v1|\/result#v=1/i.test(p))
  assert(p.includes(lang==='zh'?'不要输出16份报告':'without sixteen separate outputs'))
 }
})
test('each optional follow-up is its actual registry question and carries no report payload',()=>{
 for(const lang of ['zh','en'])for(const o of observers){
  const prompt=observerFollowUpPrompt(o.id,lang)
  assert(prompt.includes(o.name[lang])&&prompt.includes(o.theme[lang])&&prompt.includes(o.description[lang]))
  assert(!prompt.includes(o.code));assert(!prompt.includes('bige-observation-v1'))
  assert(prompt.includes(lang==='zh'?'不需要我粘贴报告':'Do not require me to paste the report'))
  assert(prompt.includes(lang==='zh'?'证据不足':'If evidence is insufficient'))
 }
 assert.throws(()=>observerFollowUpPrompt('not-an-id','zh'))
})
// Synthetic conversations and one manually generated sample response per case.
// These are a single-model fixture/evidence review, NOT external provider calls
// and NOT a cross-model claim. Never use a real person's prior conversations.
const longHistory=[
 'Synthetic 1: I compare three approaches before choosing even when I already have one feasible option.',
 'Synthetic 2: I turned a vague request into a test checklist and got someone to try the first step.',
 'Synthetic 3: I spent another hour researching tools after deciding I could test the first one today.',
 'Synthetic 4: I want a job with time for independent exploration but a visible weekly result.'
]
const longOutput={version:'bige-observation-v1',lang:'en',status:'full',
 truth:{quote:'You can turn uncertainty into a plan, but sometimes keep planning after the next safe experiment is already clear.',basis:'In the fictional conversation you twice described comparing or researching after identifying a feasible next step.',evidence:'inferred'},
 patterns:[{text:'You compare options before choosing a direction.',basis:'The fictional first and third statements both describe comparison or additional research.',evidence:'observed'}],
 strengths:[{text:'You can turn vague requests into testable steps.',basis:'The fictional second statement describes a checklist and an actual first-step trial.',evidence:'observed'}],
 blindSpots:[{text:'Extra research may displace a reversible experiment.',basis:'The fictional third statement says another hour went into researching after a same-day test was possible.',evidence:'inferred'}],
 work:[{role:'Explore workflow research and small product experiments',environment:'An independent work block paired with one visible weekly deliverable.',reason:'The fictional statements support comparing options and breaking down tasks; actual work fit remains untested.',experiment:'Improve one noncritical workflow this week and record one user response.',evidence:'inferred'}],
 actions:['Use the first feasible reversible experiment before another hour of comparison.'],
 aiTips:['Ask your AI to summarize evidence against its suggestion and propose one test rather than five more options.']}
const shortHistory=['Synthetic greeting: Hello.','Synthetic current instruction: please examine me using this BIGE link.']
const shortOutput={version:'bige-observation-v1',lang:'en',status:'limited',truth:{quote:'I do not have enough observations to give you an honest personal assessment.',basis:'Only a greeting and the current request are available in this fictional conversation.',evidence:'unknown'},patterns:[],strengths:[],blindSpots:[],work:[],actions:[],aiTips:[]}
test('synthetic longer history permits a single compact grounded result, sparse history remains unknown',()=>{
 assert.equal(longHistory.length,4);assert.equal(shortHistory.length,2)
 const long=parseObservation(serializeObservation(longOutput)).report,short=parseObservation(serializeObservation(shortOutput)).report
 assert.deepEqual(validateObservation(long),longOutput);assert.deepEqual(validateObservation(short),shortOutput)
 assert.equal(long.status,'full');assert.equal(short.status,'limited')
 assert.deepEqual(Object.keys(long),['version','lang','status','truth','patterns','strengths','blindSpots','work','actions','aiTips'])
 assert.equal(short.truth.evidence,'unknown')
 for(const key of ['patterns','strengths','blindSpots','work','actions','aiTips'])assert.equal(short[key].length,0)
 assert(long.work[0].experiment&&long.work[0].reason.includes('untested'))
 assert.throws(()=>validateObservation({...long,observer:'o01'}))
})
