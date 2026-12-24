// Local untrusted AI observation reader. Reuse the proven duplicate-safe
// bounded JSON parser and public contact/secret gate; never fetch or persist.
import {assertPortraitInput,parsePortraitJson,readPortraitFile,validateShareDraft} from '../v3/portrait.ts'
import {observers,type ObserverId} from './observers.ts'
export type ObservationLang='zh'|'en'
export type ObservationEvidence='observed'|'inferred'|'unknown'
export type ObservationPoint={text:string;basis:string;evidence:ObservationEvidence}
export type ObservationWork={role:string;environment:string;reason:string;experiment:string;evidence:ObservationEvidence}
export type ObservationReport={
 version:'bige-observation-v1';lang:ObservationLang;status:'full'|'limited'
 truth:{quote:string;basis:string;evidence:ObservationEvidence}
 patterns:ObservationPoint[];strengths:ObservationPoint[];blindSpots:ObservationPoint[]
 work:ObservationWork[];actions:string[];aiTips:string[]
}
export type ObservationImport={kind:'structured';report:ObservationReport}|{kind:'text';lang:ObservationLang;text:string}
export type ObservationDraft={lang:ObservationLang;kind:'truth'|'strength'|'work';text:string;sticker:ObserverId|'none'}
export const OBSERVATION_DRAFT_MAX=180
const MAX_REPORT=8000,MAX_PUBLIC_URL=1200,URL='https://bige.life/observe/share'
const encoder=new TextEncoder()
const controls=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/u
const markup=/<\s*\/?\s*[A-Za-z][\w:-]*(?=[\s/>])[^>]*>|<\s*!(?:doctype|--|\[CDATA\[)|javascript\s*:/iu
const secret=/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}\b|\b(?:api[ _-]?key|access[ _-]?token|secret[ _-]?key|private[ _-]?key|密码|私钥|助记词|访问令牌)\s*[:：=]\s*[^\s,，。；;]{8,})/iu
const rawChat=/(?:^|\n)\s*(?:user|assistant|system|developer|用户|助手|系统|开发者)\s*[:：][^\n]*(?:\n[\s\S]*?\n?)\s*(?:user|assistant|system|developer|用户|助手|系统|开发者)\s*[:：]/iu
const wallet=/(?:\b(?:EQ|UQ)[A-Za-z0-9_-]{46}\b|\b[0-9a-f]{64}\b)/iu
const count=(s:string)=>Array.from(s).length
const fail=(field:string,reason='字段不符合 AI 观察报告格式 / invalid observation field'):never=>{throw Error(field+': '+reason)}
const language=(v:unknown,field='lang'):ObservationLang=>v==='zh'||v==='en'?v:fail(field)
const evidence=(v:unknown,field:string):ObservationEvidence=>v==='observed'||v==='inferred'||v==='unknown'?v:fail(field,'须为 observed / inferred / unknown')
function record(v:unknown,field:string,keys:readonly string[]):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v))return fail(field)
 const proto=Object.getPrototypeOf(v)
 if(proto!==null&&proto!==Object.prototype)return fail(field)
 const own=Reflect.ownKeys(v)
 if(own.length!==keys.length||own.some(k=>typeof k!=='string'||!keys.includes(k)))return fail(field,'字段缺失或存在未知字段 / missing or unknown field')
 const d=Object.getOwnPropertyDescriptors(v),out:Record<string,unknown>=Object.create(null)
 for(const k of keys){if(!d[k]?.enumerable||!Object.hasOwn(d[k],'value'))return fail(field,'不接受动态属性 / accessor rejected');out[k]=d[k].value}
 return out
}
function list(v:unknown,field:string,min:number,max:number):unknown[]{
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length<min||v.length>max||Reflect.ownKeys(v).length!==v.length+1)return fail(field,`要求 ${min}–${max} 项 / item count`)
 const out:unknown[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return fail(field);out.push(d.value)}return out
}
function text(v:unknown,field:string,min:number,max:number,short=false):string{
 if(typeof v!=='string'||v.length>max*2||count(v.trim())<min||count(v)>max)return fail(field,`要求 ${min}–${max} 字符 / character count`)
 assertPortraitInput(v)
 if(controls.test(v)||markup.test(v)||secret.test(v)||rawChat.test(v)||short&&/[\r\n\t]/u.test(v))return fail(field,'请删除原始对话、密钥、HTML或控制字符 / remove unsafe content')
 return v
}
function point(v:unknown,field:string):ObservationPoint{
 const o=record(v,field,['text','basis','evidence']),e=evidence(o.evidence,field+'.evidence')
 return {text:text(o.text,field+'.text',1,180,true),basis:text(o.basis,field+'.basis',e==='unknown'?0:1,240,true),evidence:e}
}
export function validateObservation(value:unknown):ObservationReport{
 const o=record(value,'report',['version','lang','status','truth','patterns','strengths','blindSpots','work','actions','aiTips'])
 if(o.version!=='bige-observation-v1')return fail('version','仅支持 bige-observation-v1 / unsupported version')
 if(o.status!=='full'&&o.status!=='limited')return fail('status')
 const status=o.status,lang=language(o.lang),min=status==='full'?1:0,t=record(o.truth,'truth',['quote','basis','evidence']),te=evidence(t.evidence,'truth.evidence')
 if(status==='full'&&te==='unknown')return fail('status','信息不足应标为 limited / unknown evidence requires limited status')
 const report:ObservationReport={version:'bige-observation-v1',lang,status,
  truth:{quote:text(t.quote,'truth.quote',1,180,true),basis:text(t.basis,'truth.basis',te==='unknown'?0:1,240,true),evidence:te},
  patterns:list(o.patterns,'patterns',min,3).map((v,i)=>point(v,'patterns['+i+']')),
  strengths:list(o.strengths,'strengths',min,3).map((v,i)=>point(v,'strengths['+i+']')),
  blindSpots:list(o.blindSpots,'blindSpots',min,3).map((v,i)=>point(v,'blindSpots['+i+']')),
  work:list(o.work,'work',min,3).map((v,i)=>{const f='work['+i+']',w=record(v,f,['role','environment','reason','experiment','evidence']);return {role:text(w.role,f+'.role',1,100,true),environment:text(w.environment,f+'.environment',1,140,true),reason:text(w.reason,f+'.reason',1,240,true),experiment:text(w.experiment,f+'.experiment',1,160,true),evidence:evidence(w.evidence,f+'.evidence')}}),
  actions:list(o.actions,'actions',min,3).map((v,i)=>text(v,'actions['+i+']',1,160,true)),
  aiTips:list(o.aiTips,'aiTips',min,3).map((v,i)=>text(v,'aiTips['+i+']',1,160,true))
 }
 const packed=JSON.stringify(report)
 if(count(packed)>MAX_REPORT)return fail('report','报告太长；仅需要精简可行动的观察 / report too long')
 assertPortraitInput(packed);return report
}
export function parseObservation(raw:string,lang:ObservationLang='zh'):ObservationImport{
 assertPortraitInput(raw)
 const s=raw.replace(/^\uFEFF/,'').trim()
 if(!s)return fail('report','报告为空 / empty report')
 if(s.startsWith('```')||['[','{','"'].includes(s[0])||/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)$/u.test(s))return {kind:'structured',report:validateObservation(parsePortraitJson(raw))}
 return {kind:'text',lang:language(lang),text:text(s,'report',1,MAX_REPORT)}
}
export const readObservationFile=readPortraitFile
export function serializeObservation(report:ObservationReport):string{return JSON.stringify(validateObservation(report),null,2)}
export function validateObservationDraft(value:unknown):ObservationDraft{
 const o=record(value,'publicDraft',['lang','kind','text','sticker']),lang=language(o.lang,'publicDraft.lang')
 if(o.kind!=='truth'&&o.kind!=='strength'&&o.kind!=='work')return fail('publicDraft.kind')
 const s=text(o.text,'publicDraft.text',1,OBSERVATION_DRAFT_MAX,true)
 // Reuse the hardened proven contact/key guard; never serialize old fields.
 validateShareDraft({lang,quote:s,coverTitle:'BIGE',coverSubtitle:''})
 if(wallet.test(s))return fail('publicDraft.text','公开短句请移除钱包或长标识 / remove wallet or identifier')
 const sticker=o.sticker
 if(sticker!=='none'&&!observers.some(x=>x.id===sticker))return fail('publicDraft.sticker','无效自选贴纸 / invalid optional sticker')
 return {lang,kind:o.kind,text:s,sticker:sticker as ObservationDraft['sticker']}
}
const b64=(data:Uint8Array)=>{let binary='';for(const b of data)binary+=String.fromCharCode(b);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/u,'')}
export function encodeObservationDraft(value:ObservationDraft):string{
 const d=validateObservationDraft(value),hash='#v4='+b64(encoder.encode(JSON.stringify(d)))
 if(encoder.encode(URL+hash).byteLength>MAX_PUBLIC_URL)return fail('publicDraft','链接超过1200字节，请缩短短句 / link too long')
 return hash
}
export function decodeObservationDraft(hash:string):ObservationDraft{
 if(typeof hash!=='string'||hash.length>MAX_PUBLIC_URL||encoder.encode(URL+hash).byteLength>MAX_PUBLIC_URL||!/^#v4=[A-Za-z0-9_-]+$/u.test(hash))return fail('publicDraft','无效分享链接 / invalid share link')
 const data=hash.slice(4);if(data.length%4===1)return fail('publicDraft')
 let decoded:string;try{const binary=atob(data.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-data.length%4)%4));decoded=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)))}catch{return fail('publicDraft','无效编码 / invalid UTF-8')}
 const draft=validateObservationDraft(parsePortraitJson(decoded))
 if(encodeObservationDraft(draft)!==hash)return fail('publicDraft','非规范编码 / noncanonical encoding')
 return draft
}
