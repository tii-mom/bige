import test from 'node:test'
import assert from 'node:assert/strict'
import {observationPromotions,promotions} from '../src/promotions.ts'

test('observation-only ad copy preserves legacy placements, identity, verified entry points and risk notices',()=>{
 assert.equal(observationPromotions.length,promotions.length)
 for(const original of promotions){
  const item=observationPromotions.find(p=>p.id===original.id)
  assert(item)
  for(const key of ['id','enabled','placements','logo','cta','riskNotice'])assert.deepEqual(item[key],original[key])
 }
 const old3=promotions.find(p=>p.id==='3API'),new3=observationPromotions.find(p=>p.id==='3API')
 assert.equal(old3.title.zh,'给灵感接上一台引擎')
 assert.equal(new3.title.zh,'DeepSeek API');assert.equal(new3.title.en,'DeepSeek API')
 assert.equal(new3.href,'https://3api.shop/api-relay');assert.equal(old3.href,'https://3api.shop/')
 assert.equal(new3.description.zh,'多模型统一接入，一键了解配置与报价')
 assert.equal(new3.description.en,'One API for multiple models. Explore setup and pricing in one click.')
 assert(!/3\s*折|30\s*%|折扣模型|discounted models|one-click setup/i.test(Object.values(new3.title).concat(Object.values(new3.description)).join(' ')))
 assert(new3.disclosure.zh.includes(old3.disclosure.zh)&&new3.disclosure.zh.includes('实际分组报价为准'))
 assert(new3.disclosure.en.includes('Independent third-party service')&&new3.disclosure.en.includes('Actual prices depend'))
 const oldA9=promotions.find(p=>p.id==='A9'),newA9=observationPromotions.find(p=>p.id==='A9')
 assert.equal(oldA9.title.zh,'探索另一种链上协议')
 assert.equal(newA9.title.zh,'创新的价格解锁机制')
 assert.equal(newA9.href,oldA9.href)
 assert.deepEqual(newA9.description,oldA9.description)
 assert.deepEqual(newA9.disclosure,oldA9.disclosure)
})
