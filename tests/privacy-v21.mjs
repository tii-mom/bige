import assert from 'node:assert/strict'
import { testBase } from './browser-env.mjs'
const base = testBase('http://127.0.0.1:4173')
const r = await fetch(base+'/privacy')
assert.equal(r.status,200)
assert.match(r.headers.get('content-type'), /text\/html/)
const s=await r.text()
for(const phrase of ['娱乐性人格镜像','匿名运营采集尚未启用','平台可能','五项私人短评不进入海报','商务表单目前仅预览，提交关闭','not a psychological assessment','Anonymous operational collection is not enabled','Hosting and network providers may process','five private reflections are not on the poster','submissions are closed']) assert(s.includes(phrase),phrase)
assert(!/<script\b|<form\b|<iframe\b/i.test(s))
assert(!/https?:\/\//i.test(s)) // No external resource or redirect from the explanation.
console.log('PASS bilingual static privacy, entertainment and preview-only explanation')
