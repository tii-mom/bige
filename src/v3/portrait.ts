// Strict local JSON reader for untrusted AI export. No eval, network, storage or dynamic code.
export const PORTRAIT_MAX_UTF8 = 128 * 1024;
const MAX_DEPTH = 12;
const MAX_NODES = 4096;
const MAX_KEY_LENGTH = 80;
const PROTECTED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
export type PortraitReadCode = 'TOO_LARGE' | 'INVALID_UTF8' | 'INVALID_JSON' | 'TOO_COMPLEX' | 'UNSAFE_KEY';
export class PortraitReadError extends Error {
  readonly code: PortraitReadCode;
  constructor(code: PortraitReadCode) { const messages:Record<PortraitReadCode,string>={TOO_LARGE:'报告超过128 KiB / report too large',INVALID_UTF8:'文件不是有效的UTF-8文本 / invalid UTF-8',INVALID_JSON:'无效JSON，请粘贴完整报告 / invalid JSON',TOO_COMPLEX:'报告结构过深或复杂 / report too complex',UNSAFE_KEY:'重复或禁止字段 / duplicate or unsafe field'}; super(messages[code]); this.name = 'PortraitReadError'; this.code = code; }
}
const encoder = new TextEncoder();
const hasLoneSurrogate = (s: string): boolean => {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = s.charCodeAt(++i);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
    } else if (c >= 0xdc00 && c <= 0xdfff) return true;
  }
  return false;
};
export function assertPortraitInput(text: string): void {
  if (typeof text !== 'string') throw new PortraitReadError('INVALID_JSON');
  // Cheap UTF-16 bound before allocating encoded bytes. UTF-8 byte length is never smaller.
  if (text.length > PORTRAIT_MAX_UTF8 || encoder.encode(text).byteLength > PORTRAIT_MAX_UTF8)
    throw new PortraitReadError('TOO_LARGE');
  if (hasLoneSurrogate(text)) throw new PortraitReadError('INVALID_UTF8');
}
export async function readPortraitFile(file: Pick<Blob,'size'|'arrayBuffer'>): Promise<string> {
  if (!file || !Number.isSafeInteger(file.size) || file.size < 0 || file.size > PORTRAIT_MAX_UTF8)
    throw new PortraitReadError('TOO_LARGE');
  let bytes: ArrayBuffer;
  try { bytes = await file.arrayBuffer(); } catch { throw new PortraitReadError('INVALID_UTF8'); }
  if (bytes.byteLength > PORTRAIT_MAX_UTF8) throw new PortraitReadError('TOO_LARGE');
  let text: string;
  try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch { throw new PortraitReadError('INVALID_UTF8'); }
  assertPortraitInput(text);
  return text;
}
function unwrap(text: string): string {
  const source = text.replace(/^\uFEFF/, '').trim();
  if (!source.startsWith('```')) return source;
  // Only one complete explicit json fence; no surrounding prose, other languages, nested fence, or tail.
  const match = /^```json[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*$/i.exec(source);
  if (!match) throw new PortraitReadError('INVALID_JSON');
  return match[1];
}
/** JSON parser with exact duplicate-key rejection, null-prototype objects, and structural limits. */
export function parsePortraitJson(text: string): unknown {
  assertPortraitInput(text);
  const source = unwrap(text);
  let pos = 0, nodes = 0;
  const bad = (): never => { throw new PortraitReadError('INVALID_JSON'); };
  const limit = (): never => { throw new PortraitReadError('TOO_COMPLEX'); };
  const ws = () => { while (pos < source.length && /[ \t\r\n]/.test(source[pos])) pos++; };
  const token = /"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"|true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const char = (c: string) => { ws(); if (source[pos++] !== c) bad(); };
  function read(depth: number): unknown {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) limit();
    ws();
    if (source[pos] === '{') {
      pos++; const o: Record<string,unknown> = Object.create(null); ws();
      if (source[pos] === '}') { pos++; return o; }
      while (true) {
        const key = read(depth + 1);
        if (typeof key !== 'string') return bad();
        if (key.length > MAX_KEY_LENGTH || PROTECTED_KEYS.has(key) || Object.hasOwn(o,key))
          throw new PortraitReadError('UNSAFE_KEY');
        char(':'); o[key] = read(depth + 1); ws();
        if (source[pos] === '}') { pos++; return o; }
        char(',');
      }
    }
    if (source[pos] === '[') {
      pos++; const a: unknown[] = []; ws();
      if (source[pos] === ']') { pos++; return a; }
      while (true) { a.push(read(depth + 1)); ws(); if (source[pos] === ']') { pos++; return a; } char(','); }
    }
    token.lastIndex = pos;
    const m = token.exec(source);
    if (!m) return bad();
    pos = token.lastIndex;
    const value: unknown = JSON.parse(m[0]);
    if (typeof value === 'number' && !Number.isFinite(value)) bad();
    if (typeof value === 'string' && hasLoneSurrogate(value)) throw new PortraitReadError('INVALID_UTF8');
    return value;
  }
  const out = read(0); ws(); if (pos !== source.length) bad(); return out;
}

export type PortraitLanguage = 'zh' | 'en';
export type Evidence = 'observed' | 'inferred' | 'unknown';
export type ShareDraft = {lang: PortraitLanguage; quote: string; coverTitle: string; coverSubtitle: string};
export type PortraitReport = {
  version: 'bige-portrait-v1'; lang: PortraitLanguage; status: 'full'|'limited';
  title: string; subtitle: string;
  truth: {quote:string; explanation:string; evidence: Evidence};
  article: {lead:string; sections: {title:string; body:string; evidence:Evidence; basis:string}[]; closing:string};
  manual: {title:string; action:string; reason:string; evidence:Evidence}[];
  share: Omit<ShareDraft,'lang'>;
};
export type PortraitImport = {kind:'structured'; report:PortraitReport}|{kind:'text'; lang:PortraitLanguage; text:string};
const MAX_REPORT_CHARS=30_000;
const SHARE_URL='https://bige.life/portrait/share';
const MAX_SHARE_URL_BYTES=1200;
const VALID_LANG=(v:unknown):v is PortraitLanguage=>v==='zh'||v==='en';
const EVIDENCE=(v:unknown):v is Evidence=>v==='observed'||v==='inferred'||v==='unknown';
const reject=(field:string,reason='格式不符合 BIGE 人物报告 V1 / invalid BIGE portrait v1 field'):never=>{throw new Error(`${field}: ${reason}`)};
const length=(s:string):number=>Array.from(s).length;
const controls=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/u;
// An actual HTML element is not required in a text report. Reject markup rather than permitting rendering.
const markup=/<\s*\/?\s*[A-Za-z][\w:-]*(?=[\s/>])[^>]*>|<\s*!(?:doctype|--|\[CDATA\[)|javascript\s*:/iu;
const secretText=/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{16,}\b|\b(?:api[ _-]?key|access[ _-]?token|secret[ _-]?key|private[ _-]?key|密码|私钥|助记词|访问令牌)\s*[:：=]\s*[^\s,，。；;]{8,})/iu;
const contactText=/(?:[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}|(?:^|[^\d])(?:\+?\d[\d ()-]{7,18}\d)(?!\d)|\b(?:https?:\/\/|www\.|tg:\/\/)|(?:微信|手机号|邮箱|账号|身份证号|住址|wallet|phone|email|address)\s*[:：=]|\b0x[0-9a-f]{40}\b)/iu;
const unsafeText=(s:string):boolean=>controls.test(s)||hasLoneSurrogate(s)||markup.test(s)||secretText.test(s);
const rawChatText=/(?:^|\n)\s*(?:user|assistant|system|developer|用户|助手|系统|开发者)\s*[:：][^\n]*(?:\n[\s\S]*?\n?)\s*(?:user|assistant|system|developer|用户|助手|系统|开发者)\s*[:：]/iu;
function record(v:unknown,field:string,keys:readonly string[]):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v))return reject(field);
 const proto=Object.getPrototypeOf(v);if(proto!==null&&proto!==Object.prototype)return reject(field);
 const all=Reflect.ownKeys(v);if(all.length!==keys.length||all.some(k=>typeof k!=='string'||!keys.includes(k)))return reject(field,'字段缺失或存在未知字段 / missing or unknown field');
 const descriptors=Object.getOwnPropertyDescriptors(v);
 if(keys.some(k=>!descriptors[k]?.enumerable||!Object.hasOwn(descriptors[k],'value')))return reject(field,'不接受动态属性 / accessor rejected');
 const out:Record<string,unknown>=Object.create(null);for(const k of keys)out[k]=descriptors[k].value;return out;
}
function array(v:unknown,field:string,min:number,max:number):unknown[]{
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length<min||v.length>max)return reject(field,`要求 ${min}–${max} 项 / item count`);
 const keys=Reflect.ownKeys(v);if(keys.length!==v.length+1)return reject(field);
 const out:unknown[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))return reject(field);out.push(d.value);}return out;
}
function text(v:unknown,field:string,min:number,max:number,short=false,share=false):string{
 if(typeof v!=='string'||v.length>max*2||length(v.trim())<min||length(v)>max)return reject(field,`要求 ${min}–${max} 字符 / character count`);
 if(unsafeText(v)||rawChatText.test(v)||short&&/[\r\n\t]/u.test(v)||share&&contactText.test(v))return reject(field,'含不允许的内容；请删除敏感信息、原始聊天、HTML或联系方式 / remove unsafe content');
 return v;
}
function evidence(v:unknown,field:string):Evidence{return EVIDENCE(v)?v:reject(field,'须为 observed / inferred / unknown');}
function language(v:unknown,field:string):PortraitLanguage{return VALID_LANG(v)?v:reject(field,'须为 zh 或 en / zh or en');}
function shareFields(v:unknown,field:string):Omit<ShareDraft,'lang'>{
 const o=record(v,field,['quote','coverTitle','coverSubtitle']);return {
  quote:text(o.quote,`${field}.quote`,1,180,true,true),coverTitle:text(o.coverTitle,`${field}.coverTitle`,1,60,true,true),coverSubtitle:text(o.coverSubtitle,`${field}.coverSubtitle`,0,100,true,true)
 };
}
export function validatePortrait(value:unknown):PortraitReport{
 const o=record(value,'report',['version','lang','status','title','subtitle','truth','article','manual','share']);
 if(o.version!=='bige-portrait-v1')return reject('version','仅支持 bige-portrait-v1 / unsupported version');
 if(o.status!=='full'&&o.status!=='limited')return reject('status','须为 full 或 limited / full or limited');
 const lang=language(o.lang,'lang'),status=o.status,min=status==='full'?1:0;
 const t=record(o.truth,'truth',['quote','explanation','evidence']);const a=record(o.article,'article',['lead','sections','closing']);
 const report:PortraitReport={version:'bige-portrait-v1',lang,status,title:text(o.title,'title',1,120,true),subtitle:text(o.subtitle,'subtitle',0,240,true),truth:{quote:text(t.quote,'truth.quote',1,280),explanation:text(t.explanation,'truth.explanation',1,2400),evidence:evidence(t.evidence,'truth.evidence')},article:{lead:text(a.lead,'article.lead',1,6000),sections:array(a.sections,'article.sections',min,20).map((item,i)=>{const f=`article.sections[${i}]`,s=record(item,f,['title','body','evidence','basis']);return{title:text(s.title,`${f}.title`,1,200,true),body:text(s.body,`${f}.body`,1,12000),evidence:evidence(s.evidence,`${f}.evidence`),basis:text(s.basis,`${f}.basis`,0,1000)};}),closing:text(a.closing,'article.closing',0,6000)},manual:array(o.manual,'manual',min,20).map((item,i)=>{const f=`manual[${i}]`,m=record(item,f,['title','action','reason','evidence']);return {title:text(m.title,`${f}.title`,1,120,true),action:text(m.action,`${f}.action`,1,1600),reason:text(m.reason,`${f}.reason`,1,1600),evidence:evidence(m.evidence,`${f}.evidence`)};}),share:shareFields(o.share,'share')};
 const serialized=JSON.stringify(report);if(length(serialized)>MAX_REPORT_CHARS||encoder.encode(serialized).byteLength>PORTRAIT_MAX_UTF8)return reject('report','报告超过 30,000 字符或 128 KiB / report too large');
 return report;
}
export function parsePortrait(raw:string,lang:PortraitLanguage='zh'):PortraitImport{
 assertPortraitInput(raw);const trimmed=raw.replace(/^\uFEFF/,'').trim();
 if(!trimmed)return reject('report','报告为空 / empty report');
 if((trimmed.startsWith('```')||['[','{','"'].includes(trimmed[0]))||/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)$/u.test(trimmed)){
  return {kind:'structured', report:validatePortrait(parsePortraitJson(raw))};
 }
 if(length(trimmed)>MAX_REPORT_CHARS||unsafeText(trimmed)||rawChatText.test(trimmed))return reject('report','文字超过限制或包含原始对话/敏感内容 / invalid plain text');
 return {kind:'text',lang:language(lang,'lang'),text:trimmed};
}
export function validateShareDraft(value:unknown):ShareDraft{
 const o=record(value,'shareDraft',['lang','quote','coverTitle','coverSubtitle']);
 return {lang:language(o.lang,'shareDraft.lang'),...shareFields({quote:o.quote,coverTitle:o.coverTitle,coverSubtitle:o.coverSubtitle},'shareDraft')};
}
export function draftShare(report:PortraitReport):ShareDraft{const r=validatePortrait(report);return validateShareDraft({lang:r.lang,...r.share});}
export function serializePortrait(report:PortraitReport):string{return JSON.stringify(validatePortrait(report),null,2);}
const encodeB64=(data:Uint8Array):string=>{
 let binary='';for(const b of data)binary+=String.fromCharCode(b);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/u,'');
};
export function encodeShareDraft(draft:ShareDraft):string{
 const d=validateShareDraft(draft),data=encoder.encode(JSON.stringify(d)),fragment='#v3='+encodeB64(data);
 if(encoder.encode(SHARE_URL+fragment).byteLength>MAX_SHARE_URL_BYTES)return reject('shareDraft','分享链接超过 1200 字节，请缩短内容 / share URL too long');
 return fragment;
}
export function decodeShareDraft(hash:string):ShareDraft{
 if(typeof hash!=='string'||hash.length>MAX_SHARE_URL_BYTES||encoder.encode(SHARE_URL+hash).byteLength>MAX_SHARE_URL_BYTES||!/^#v3=[A-Za-z0-9_-]+$/u.test(hash))return reject('shareDraft','链接格式无效 / invalid share link');
 const data=hash.slice(4);if(data.length%4===1)return reject('shareDraft');
 let textValue:string;try{const binary=atob(data.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-data.length%4)%4));textValue=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));}catch{return reject('shareDraft','编码无效 / invalid UTF-8');}
 const draft=validateShareDraft(parsePortraitJson(textValue));if(encodeShareDraft(draft)!==hash)return reject('shareDraft','链接不是规范编码 / noncanonical encoding');return draft;
}
