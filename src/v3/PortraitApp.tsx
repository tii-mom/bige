import {useEffect,useLayoutEffect,useRef,useState,type ChangeEvent,type ReactNode,type SyntheticEvent} from 'react'
import {parsePortrait,validatePortrait,draftShare,validateShareDraft,serializePortrait,encodeShareDraft,decodeShareDraft,readPortraitFile,type PortraitReport,type ShareDraft} from './portrait.ts'
import {portraitPrompt,portraitExamples,premiumPortraitExamples} from './editorial.ts'
import {renderPortraitCard,renderPremiumSampleLongImage} from './portraitCards.ts'
import {getPremiumPreviewState} from './entitlement.ts'
import {promotions} from '../promotions.ts'
import {codes,roles} from '../model.ts'
// Restore the actual classic V2.3 style sheets, not a reimagined theme.
import '../style.css'
import '../ink.css'
import './portrait.css'

type Lang='zh'|'en'
type T=(zh:string,en:string)=>string
type ReportInput=ReturnType<typeof parsePortrait>
type Route='home'|'workspace'|'share'
const localPreview=()=>!(location.protocol==='https:'&&!location.port&&['bige.life','www.bige.life'].includes(location.hostname))
const loopback=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const aiEntry=(lang:Lang)=>'https://bige.life/ai/portrait-v1'+(lang==='en'?'-en':'')
const tr=(lang:Lang):T=>(zh,en)=>lang==='zh'?zh:en
const param=(key:string)=>{const p=new URLSearchParams(location.search),all=p.getAll(key);return all.length===1?all[0]:null}
const initialLang=(route:Route):Lang=>{
 const explicit=param('lang');if(explicit==='en'||explicit==='zh')return explicit
 if(route==='share')try{return decodeShareDraft(location.hash).lang}catch{}
 return 'zh'
}
const routePath=(route:Route)=>route==='home'?'/portrait/home':route==='workspace'?'/portrait':'/portrait/share'
function safeLocation(route:Route,lang:Lang){
 const p=new URLSearchParams()
 if(lang==='en'||route==='share')p.set('lang',lang)
 if(route==='workspace'&&isExample()){p.set('example','1');if(isPremiumPreview())p.set('edition','preview')}
 let hash=''
 if(route==='share')try{hash=encodeShareDraft(decodeShareDraft(location.hash))}catch{}
 return routePath(route)+(p.size?'?'+p.toString():'')+hash
}
const withLang=(path:string,lang:Lang,extra='')=>path+(lang==='en'?'?lang=en'+(extra?'&'+extra:''):extra?'?'+extra:'')
const isExample=()=>param('example')==='1'
const isPremiumPreview=()=>isExample()&&param('edition')==='preview'
const message=(e:unknown)=>e instanceof Error?e.message:String(e)
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v))
function saveBlob(blob:Blob,name:string){
 const href=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=href;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(href),1000)
}
function Btn({children,onClick,primary=false,disabled=false}:{children:ReactNode;onClick:()=>void;primary?:boolean;disabled?:boolean}){
 return <button type="button" className={primary?'primary pv-primary':'outline pv-secondary'} onClick={onClick} disabled={disabled}>{children}</button>
}
function Arrow(){return <svg aria-hidden="true" className="pv-arrow" width="18" height="18" viewBox="0 0 20 20" fill="none"><path d="M4 16 16 4M7 4h9v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square"/></svg>}
function Evidence({value,t}:{value:PortraitReport['truth']['evidence'];t:T}){
 const label=value==='observed'?t('AI 称曾观察','AI-reported observation'):value==='inferred'?t('AI 推测','AI inference'):t('证据未知','Evidence unknown')
 return <span className="pv-evidence" data-evidence={value}>{label}</span>
}
// The existing artwork is used solely as BIGE brand illustration, never
// chosen from a user's report or used to infer a new personality type.
const inkIcons={
 copy:'M9 9h11v12H9z M15 6V3H4v12h2',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',up:'M5 19 19 5M5 5h14v14',
 close:'M5 5l14 14M5 19 19 5',globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',cards:'M9 6h12v16H9zM6 18l-4-14 12-3 .6 2',
} as const
function InkIcon({id}:{id:keyof typeof inkIcons}){
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={inkIcons[id]}/></svg>
}
function vectorFallback(e:SyntheticEvent<HTMLImageElement>){
 const image=e.currentTarget
 if(image.src.endsWith('.png'))image.src=image.src.replace('/icons/','/characters/').replace('.png','.svg')
}
function InkCharacter({code,small=false,alt='',eager=false}:{code:string;small?:boolean;alt?:string;eager?:boolean}){
 return <img key={code} onError={vectorFallback} src={'/gen2/'+(small?'icons/':'characters/')+code+'.png'} alt={alt} loading={eager?'eager':'lazy'} decoding="async"/>
}
function PortraitArt({t,theme}:{t:T;theme?:'folio'|'archive'}){
 const code=theme==='archive'?'SEIC':theme==='folio'?'BEDA':'BEIC'
 return <figure className="pv-art-report"><div className="art pv-report-art"><InkCharacter code={code} eager/></div>
 <figcaption>{t('旧版品牌插画 · 非用户画像 / 非人格判断','CLASSIC BRAND ILLUSTRATION · NOT YOUR LIKENESS OR PERSONALITY TYPE')}</figcaption></figure>
}
function Mast({lang,choose,route}:{lang:Lang;choose:(l:Lang)=>void;route:Route}){
 const t=tr(lang)
 return <header className="pv-mast">
  <a className="brand" aria-label={t('BIGE 人物志首页','BIGE portrait home')} href={withLang('/portrait/home',lang)}><img width="108" src="/gen2/logo.svg" alt="BIGE"/><sup>™</sup></a>
  <nav>
   {route==='home'?<button className="pv-gallery-jump" onClick={()=>document.getElementById('atlas')?.scrollIntoView()}><InkIcon id="grid"/>{t('角色图鉴','Gallery')}</button>:<a href={withLang('/portrait/home',lang)}>{t('首页','Home')}</a>}
   <a className="pv-classic-nav" href={withLang('/classic',lang)}>{t('经典版','Classic')}</a>
   <i/>
   <span><InkIcon id="globe"/><button aria-pressed={lang==='zh'} aria-label="切换至中文" onClick={()=>choose('zh')}>中</button> / <button aria-pressed={lang==='en'} aria-label="Switch to English" onClick={()=>choose('en')}>EN</button></span>
  </nav>
 </header>
}
function Promotions({lang}:{lang:Lang}){
 const t=tr(lang)
 return <section className="promotions pv-partners" aria-label={t('自有项目推广','Our other projects · promotion')}><h2>{t('自有项目 · 推广','Our projects · Promotion')}</h2><div className="project-grid">{promotions.filter(p=>p.enabled&&p.placements.home).map(p=><article className="project" key={p.id}>
 <div className="project-brand"><img width="40" height="40" src={p.logo} alt="" loading="lazy"/>{p.id}</div><h3>{p.title[lang]}</h3><p>{p.description[lang]}</p><div className="project-foot"><small>{[p.disclosure?.[lang],p.riskNotice?.[lang]].filter(Boolean).join(' · ')}</small><a href={p.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={p.cta[lang]+' · '+p.id}>{p.cta[lang]} <span aria-hidden="true">↗</span></a></div></article>)}</div></section>
}
function Footer({lang}:{lang:Lang}){
 const t=tr(lang)
 return <footer className="pv-foot"><strong>BIGE　<span>Be Individual. Grow. Explore.</span></strong><a href={withLang('/portrait',lang)}>{t('导入人物志','Import')}</a><a href={withLang('/classic',lang)}>{t('经典人格镜像','Classic mirror')}</a><a href={'/privacy'+(lang==='en'?'#en':'#zh')}>{t('隐私与使用说明','Privacy & use')}</a></footer>
}
function CopyActions({lang,hero=false}:{lang:Lang;hero?:boolean}){
 const t=tr(lang),[status,setStatus]=useState(''),[fallback,setFallback]=useState(''),focus=useRef<HTMLTextAreaElement>(null)
 useEffect(()=>{if(fallback)focus.current?.focus()},[fallback])
 async function copy(s:string){
  setFallback('')
  try{await navigator.clipboard.writeText(s);setStatus(t('已复制。发给熟悉你的 AI，再导入它的报告。','Copied. Send to an AI you know, then import its report.'))}
  catch{setStatus(t('自动复制不可用，请手动复制。','Clipboard unavailable. Copy manually.'));setFallback(s)}
 }
 const instruction=portraitPrompt(lang)+(localPreview()?t('\n本地预览补充：只返回完整报告 JSON。新官网入口尚未上线，用户会自行把结果粘贴到已打开的本地预览，不要尝试访问或发送到网站。','\nLocal preview note: return the complete report JSON only. The new public site is not live; the user will paste the result into their open local preview. Do not visit or send data to a website.'):'')
 return <>
 <div className={hero?'actions pv-hero-actions':'pv-row'}>
  <Btn primary onClick={()=>void copy(localPreview()?instruction:aiEntry(lang))}><InkIcon id="copy"/>{localPreview()?t('复制 AI 完整指令','Copy full AI prompt'):t('复制 AI 人物志入口','Copy AI portrait link')}</Btn>
 </div>
 {hero&&<ol className="quick-steps" aria-label={t('如何生成人物志','How to make a portrait')}><li>{localPreview()?t('复制指令','Copy prompt'):t('复制链接','Copy link')}</li><li>{t('发给熟悉的 AI','Send to your AI')}</li><li>{t('导入并分享','Import and share')}</li></ol>}
 <p className="pv-status" role="status">{status}</p>
 {fallback&&<label className="pv-field">{t('手动复制内容','Copy manually')}<textarea ref={focus} readOnly value={fallback} onFocus={e=>e.currentTarget.select()}/></label>}
 <div className={hero?'pv-hero-guide':'pv-copy-guide'}>
 <a className={hero?'backup':'pv-textlink'} href={withLang('/portrait',lang)}>{t('已有 AI 报告？导入','Already have a report? Import')}<InkIcon id="up"/></a>
 <details className="pv-details"><summary>{localPreview()?t('查看或下载完整指令','View or download full prompt'):t('AI 无法打开链接？','AI can’t open the link?')}</summary>
   <p>{t('复制完整指令，或者下载为文本，直接发送给你自己的 AI。','Copy the complete prompt or download it as text for your own AI.')}</p>{localPreview()&&<p className="pv-small">{t('计划公开入口（未发布）：','Planned public entry (not live): ')}{aiEntry(lang)}</p>}
   <div className="pv-row"><Btn onClick={()=>void copy(instruction)}>{t('复制完整指令','Copy full prompt')}</Btn><Btn onClick={()=>saveBlob(new Blob([instruction],{type:'text/plain;charset=utf-8'}),'BIGE-portrait-prompt.txt')}>{t('下载指令','Download prompt')}</Btn></div>
   <pre>{instruction}</pre>
 </details></div>
 </>
}
function CharacterDetail({code,lang,close,returnFocus}:{code:string;lang:Lang;close:()=>void;returnFocus:HTMLElement|null}){
 const t=tr(lang),dialog=useRef<HTMLDialogElement>(null)
 const previous=useRef(returnFocus||(document.activeElement as HTMLElement|null))
 useEffect(()=>{const el=dialog.current
  el?.showModal();return()=>{if(el?.open)el.close();if(previous.current?.isConnected)previous.current.focus({preventScroll:true})}
 },[])
 const name=roles[code][lang==='zh'?1:3],title=roles[code][lang==='zh'?0:2]
 return <dialog ref={dialog} aria-label={name} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}} onKeyDown={e=>{
  if(e.key!=='Tab')return
  const list=Array.from(dialog.current?.querySelectorAll<HTMLElement>('a[href],button,textarea,input:not([type="hidden"]),select,[tabindex]')||[]).filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible')
  if(!list.length)return
  // Restore the classic modal's explicit visible Tab order, including Safari.
  e.preventDefault()
  const position=list.indexOf(document.activeElement as HTMLElement)
  const next=position<0?(e.shiftKey?list.length-1:0):(position+(e.shiftKey?-1:1)+list.length)%list.length
  list[next].focus()
 }}><div>
 <button autoFocus className="close" aria-label={t('关闭','Close')} onClick={close}><InkIcon id="close"/></button>
 <div className="detail"><InkCharacter code={code} eager/><b>{code} / {title}</b><h2>{name}</h2><p>{roles[code][lang==='zh'?4:5]}</p><p>{t('经典角色，仅用于旧版视觉展示，不代表你的人格类型或 AI 人物志结论。','Classic character artwork only, not your type or an AI portrait finding.')}</p><a className="primary" href={withLang('/classic',lang)}>{t('体验经典版','Explore Classic')}<InkIcon id="right"/></a></div></div></dialog>
}
function Home({lang}:{lang:Lang}){
 const t=tr(lang),[i,set]=useState(3),[chosen,choose]=useState('')
 const detailFocus=useRef<HTMLElement|null>(null)
 function openDetail(code:string,trigger:HTMLElement){detailFocus.current=trigger;choose(code)}
 const code=codes[i],name=(c:string)=>roles[c][lang==='zh'?1:3],title=(c:string)=>roles[c][lang==='zh'?0:2]
 const sampleLabel=t('合成示例','Synthetic sample')
 return <main className="pv-home">
  <section className="hero pv-hero">
   <div className="intro">
    <div className="kicker"><span/>{t('AI 人物志','AI PORTRAITS')}</div>
    <h1>{lang==='zh'?<>你的 AI，<br/><em>忍你</em>多久了？</>:<>What does<br/>your AI <em>really think?</em></>}</h1>
    <p>{t('把链接丢进常聊的对话。平时它说「你说得对」，今天让它把没说出口的真话写成人物志。','Send one link to a familiar chat. Let your AI turn the truths it holds back into a portrait of you.')}</p>
    <CopyActions lang={lang} hero/>
    <p className="pv-hero-note">{t('免注册 · 本机处理 · 分享由你决定','No account · On-device · You choose what to share')}{localPreview()&&<span className="pv-local-flag">{t('本地预览 · 未发布','LOCAL PREVIEW · UNPUBLISHED')}</span>}</p>
   </div>
   <div className="stage">
    <div className="art"><InkCharacter code={code} alt={t('旧版角色：','Classic character: ')+name(code)} eager/></div>
    <div className="pager"><button className="circle" aria-label={t('上一个','Previous')} onClick={()=>set((i+codes.length-1)%codes.length)}><InkIcon id="left"/></button>
    <button className="caption" onClick={e=>openDetail(code,e.currentTarget)} aria-live="polite">{name(code)}<small>{code}</small></button>
    <button className="circle" aria-label={t('下一个','Next')} onClick={()=>set((i+1)%codes.length)}><InkIcon id="right"/></button></div>
    <p className="pv-stage-note">{t('经典版角色插画 · 非用户人格判断','Classic character artwork · not your personality assessment')}</p>
   </div>
  </section>
  <section className="examples">
   <div className="heading"><h2><InkIcon id="cards"/>{t('AI 人物志样张','Sample portraits')}</h2><a href={withLang('/portrait',lang,'example=1')}>{t('阅读完整示例','Read the full sample')}<InkIcon id="right"/></a></div>
   <div className="samples">
    {[{c:'BEIC',heading:t('一句真话','An honest truth'),body:portraitExamples[lang].truth.quote,extra:'example=1'},
    {c:'BEDA',heading:t('普通人物志','Standard portrait'),body:t('优势、代价、职场探索与行动建议。','Strengths, friction, career exploration and next steps.'),extra:'example=1'},
    {c:'SEDC',heading:t('高级人物专刊','Premium feature'),body:t('深度报道、两套版式及长图、打印设计。','In-depth feature, two layouts, long image and print.'),extra:'example=1&edition=preview'}].map(item=><a key={item.heading} href={withLang('/portrait',lang,item.extra)}><div><img width="66" alt="BIGE" src="/gen2/logo.svg"/> / AI PORTRAITS<small>{sampleLabel}</small></div><span className="figure"><InkCharacter code={item.c}/></span><h3>{item.heading}</h3><p>{item.body}</p><small className="pv-sample-caption">{t('旧版品牌插画，非示例人物本人','Classic brand art, not the sample person')}</small></a>)}
   </div>
  </section>
  <Promotions lang={lang}/>
  <section className="pv-edition-list">
   <div className="heading"><h2><InkIcon id="cards"/>{t('两种人物志版本','Two portrait editions')}</h2></div>
   <div className="pv-editions-grid">
    <article className="pv-edition-row"><span className="kicker"><span/>{t('普通版 / 免费','STANDARD / FREE')}</span><h3>{t('读完 AI 的真话','Read the whole truth')}</h3><p>{t('证据充分时约500–900字，不足则更短。真话、日常长短板、职业探索、使用说明书。免费阅读、编辑、保存和制作基本短卡与封面。','About 280–500 words when supported; shorter with limited evidence. Honest observations, career exploration and field guide, with free local editing and basic cards.')}</p><a className="pv-primary" href={withLang('/portrait',lang)}>{t('打开编辑室','Open the desk')}<InkIcon id="right"/></a></article>
    <article className="pv-edition-row pv-edition-special"><span className="kicker"><span/>{t('高级特刊 / 合成预览','PREMIUM / SAMPLE')}</span><h3>{t('更深的人物专题','A deeper feature')}</h3><p>{t('证据充分时约1500–3000字，不足则更短。两套版式、进阶专题、长图及印刷设计。A9 解锁暂未开放，费用待发布。','About 850–1600 words when supported; shorter with limited evidence. Two layouts, deeper features, long-image and print. A9 unlocks not open; price unannounced.')}</p><a className="pv-primary" href={withLang('/portrait',lang,'example=1&edition=preview')}>{t('阅读特刊（合成预览）','Read the synthetic issue')}<InkIcon id="right"/></a></article>
   </div>
  </section>
  <section className="pv-privacy-note"><div className="heading"><h2>{t('什么可以公开，由你决定。','What goes public is your choice.')}</h2></div><p>{t('原文只在当前页面处理，AI 可能误解你。分享仅使用你审阅并确认的短句或封面文字，不会公开整份人物志。','The source stays on this page, and AI can be wrong. Sharing uses only the quote or cover text you review and approve, not the full portrait.')}</p></section>
  <section id="atlas"><h2><InkIcon id="grid"/>{t('经典角色图鉴','Classic character gallery')}<small>BIGE–16</small></h2><p className="pv-atlas-note">{t('保留旧版经典人物形象供欣赏；不会根据 AI 人物志为你分配角色。','Explore the original character artwork. These roles are not assigned to you by AI Portraits.')}</p>
   <div className="gallery">{codes.map(c=><button key={c} onClick={e=>openDetail(c,e.currentTarget)}><InkCharacter code={c} small/><strong>{name(c)}</strong><small>{c} · {title(c)}</small></button>)}</div>
  </section>
  {chosen&&<CharacterDetail key={chosen} code={chosen} lang={lang} returnFocus={detailFocus.current} close={()=>choose('')}/>}
 </main>
}
function ReportView({report,t,theme}:{report:PortraitReport;t:T;theme?:'folio'|'archive'}){
 return <article className="pv-report">
  <div className="pv-ticket"><span>{t('私人阅读 / 不会自动公开','PRIVATE READING / NOT AUTO-PUBLISHED')}</span><span>{report.status==='limited'?t('有限证据','LIMITED EVIDENCE'):t('AI 自述 · 未独立核查','AI-REPORTED · NOT VERIFIED')}</span></div>
  {report.status==='limited'&&<p className="pv-error">{t('AI 声明可用证据有限。把它看作一份谨慎的初稿，而不是确定的人格结论。','The AI reports limited evidence. Treat this as a cautious first draft, not a firm personality conclusion.')}</p>}
  <div className="pv-report-front"><div className="pv-report-heading"><div className="pv-kicker"><span>01</span>{theme==='archive'?t('BIGE / 人物档案','BIGE / THE ARCHIVE'):theme==='folio'?t('BIGE / 人物专刊','BIGE / THE FOLIO'):t('BIGE / 人物特写','BIGE / THE FEATURE')}</div><h1 className="pv-report-title" tabIndex={-1}>{report.title}</h1><p className="pv-report-subtitle">{report.subtitle}</p></div>
  <PortraitArt t={t} theme={theme}/></div>
  <div className="pv-reading">
   <div className="pv-truth"><span className="pv-kicker">{t('一句真话','AN HONEST TRUTH')}</span><blockquote>“{report.truth.quote}”</blockquote><Evidence value={report.truth.evidence} t={t}/><p>{report.truth.explanation}</p></div>
   <div className="pv-article-header"><h2>{t('人物专题','The feature')}</h2><span className="pv-small">{t('AI 撰写 · 用户可改','AI-written · editable')}</span></div>
   <div className="pv-feature-body"><p className="pv-prose pv-feature-lead">{report.article.lead}</p>
   {report.article.sections.map((s,i)=><section className="pv-article-part" key={i}><div className="pv-part-heading"><span className="pv-chapter-number">{String(i+1).padStart(2,'0')}</span><h3>{s.title}</h3></div><Evidence value={s.evidence} t={t}/><p className="pv-prose">{s.body}</p><details className="pv-details"><summary>{t('依据 / 不确定性','Basis / uncertainty')}</summary><p className="pv-basis">{s.basis}</p></details></section>)}
   <p className="pv-prose pv-feature-closing">{report.article.closing}</p></div>
   <div className="pv-article-header"><h2>{t('我的使用说明书','My field guide')}</h2><span className="pv-small">{t('建议而非规定','Suggestions, not rules')}</span></div>
   <ol className="pv-manual">{report.manual.map((m,i)=><li key={i}><div><h3>{m.title}</h3><Evidence value={m.evidence} t={t}/><p>{m.action}</p><p className="pv-small">{m.reason}</p></div></li>)}</ol>
   <p className="pv-small pv-editorial-disclaimer">{t('以上证据标签由 AI 自述，BIGE 未联网核实，也不构成心理或职业诊断。','Evidence labels are self-reported by the AI, not independently verified or a psychological or career diagnosis.')}</p>
  </div>
 </article>
}
function Field({label,value,onChange,area=false}:{label:string;value:string;onChange:(s:string)=>void;area?:boolean}){
 return <label className="pv-field">{label}{area?<textarea value={value} onChange={e=>onChange(e.target.value)}/>:<input value={value} onChange={e=>onChange(e.target.value)}/>}</label>
}
function EvidenceSelect({value,change,t}:{value:PortraitReport['truth']['evidence'];change:(v:PortraitReport['truth']['evidence'])=>void;t:T}){
 return <label className="pv-field">{t('AI 自述证据','AI-reported evidence')}<select value={value} onChange={e=>change(e.target.value as PortraitReport['truth']['evidence'])}><option value="observed">{t('AI 称曾观察','AI-reported observation')}</option><option value="inferred">{t('AI 推测','AI inference')}</option><option value="unknown">{t('未知','Unknown')}</option></select></label>
}
function ReportEditor({report,t,save,cancel}:{report:PortraitReport;t:T;save:(r:PortraitReport)=>void;cancel:()=>void}){
 const [working,setWorking]=useState(()=>clone(report)),[error,setError]=useState('')
 function edit(fn:(r:PortraitReport)=>void){setWorking(p=>{const next=clone(p);fn(next);return next});setError('')}
 function apply(){
  try{save(validatePortrait(working))}
  catch(e){setError(t('无法保存，请核对长度、证据字段及必填内容。','Cannot save. Check required fields and lengths.')+' '+message(e))}
 }
 return <div className="pv-editor pv-input-panel">
  <h2>{t('编辑私人报告','Edit private report')}</h2><p className="pv-small">{t('在本页修改，不会向 AI 或服务器发送。空白或不合法字段无法保存；可以删除整篇报告。','Changes stay on this page. Invalid or empty required fields cannot be saved; you can clear the whole report.')}</p>
  <div className="pv-form-grid">
   <Field label={t('标题','Title')} value={working.title} onChange={v=>edit(r=>r.title=v)}/>
   <Field label={t('副标题','Subtitle')} value={working.subtitle} onChange={v=>edit(r=>r.subtitle=v)}/>
   <fieldset><legend>{t('一句真话','Honest truth')}</legend><div className="pv-form-grid"><Field label={t('短句','Quote')} value={working.truth.quote} onChange={v=>edit(r=>r.truth.quote=v)}/><Field label={t('解释','Explanation')} value={working.truth.explanation} onChange={v=>edit(r=>r.truth.explanation=v)} area/><EvidenceSelect t={t} value={working.truth.evidence} change={v=>edit(r=>r.truth.evidence=v)}/></div></fieldset>
   <Field label={t('专题引言','Feature lead')} value={working.article.lead} onChange={v=>edit(r=>r.article.lead=v)} area/>
   {working.article.sections.map((s,i)=><fieldset key={i}><legend>{t('专题章节','Feature section')} {i+1}</legend><div className="pv-form-grid"><Field label={t('小标题','Section title')} value={s.title} onChange={v=>edit(r=>r.article.sections[i].title=v)}/><Field label={t('正文','Body')} value={s.body} onChange={v=>edit(r=>r.article.sections[i].body=v)} area/><Field label={t('依据','Basis')} value={s.basis} onChange={v=>edit(r=>r.article.sections[i].basis=v)} area/><EvidenceSelect t={t} value={s.evidence} change={v=>edit(r=>r.article.sections[i].evidence=v)}/><Btn disabled={working.status==='full'&&working.article.sections.length<=1} onClick={()=>edit(r=>{r.article.sections.splice(i,1)})}>{t('删除本节','Remove this section')}</Btn></div></fieldset>)}
   <Field label={t('专题结语','Feature closing')} value={working.article.closing} onChange={v=>edit(r=>r.article.closing=v)} area/>
   {working.manual.map((m,i)=><fieldset key={i}><legend>{t('说明书','Field guide')} {i+1}</legend><div className="pv-form-grid"><Field label={t('标题','Title')} value={m.title} onChange={v=>edit(r=>r.manual[i].title=v)}/><Field label={t('行动建议','Action')} value={m.action} onChange={v=>edit(r=>r.manual[i].action=v)} area/><Field label={t('理由','Reason')} value={m.reason} onChange={v=>edit(r=>r.manual[i].reason=v)} area/><EvidenceSelect t={t} value={m.evidence} change={v=>edit(r=>r.manual[i].evidence=v)}/><Btn disabled={working.status==='full'&&working.manual.length<=1} onClick={()=>edit(r=>{r.manual.splice(i,1)})}>{t('删除本条说明','Remove this entry')}</Btn></div></fieldset>)}
   <fieldset><legend>{t('公开候选（仍须预览与确认）','Public candidates (review still required)')}</legend><div className="pv-form-grid"><Field label={t('候选短句','Candidate quote')} value={working.share.quote} onChange={v=>edit(r=>r.share.quote=v)}/><Field label={t('候选封面标题','Candidate cover title')} value={working.share.coverTitle} onChange={v=>edit(r=>r.share.coverTitle=v)}/><Field label={t('候选封面副标题','Candidate cover subtitle')} value={working.share.coverSubtitle} onChange={v=>edit(r=>r.share.coverSubtitle=v)}/></div></fieldset>
  </div>
  {error&&<p className="pv-error" role="alert">{error}</p>}
  <div className="pv-row"><Btn primary onClick={apply}>{t('保存本机修改','Save local changes')}</Btn><Btn onClick={cancel}>{t('取消修改','Cancel edits')}</Btn></div>
 </div>
}
function SharePanel({initial,lang,coverCandidates,shareRoute=false}:{initial:ShareDraft;lang:Lang;coverCandidates?:{title:string;subtitle:string};shareRoute?:boolean}){
 const t=tr(lang),[draft,setDraft]=useState<ShareDraft>(()=>clone(initial)),[kind,setKind]=useState<'quote'|'cover'>('quote'),[consent,setConsent]=useState(false),[preview,setPreview]=useState<{blob:Blob;url:string;signature:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[manual,setManual]=useState('')
 const generation=useRef(0),urlRef=useRef('')
 function clearPreview(){generation.current++;if(urlRef.current)URL.revokeObjectURL(urlRef.current);urlRef.current='';setPreview(null);setConsent(false);setBusy(false);setStatus('');setManual('')}
 useEffect(()=>()=>{generation.current++;if(urlRef.current)URL.revokeObjectURL(urlRef.current)},[])
 // A public link is not permission to retain later, unconfirmed edits after history restoration.
 useEffect(()=>{
  if(!shareRoute)return
  function restore(e:PageTransitionEvent){if(e.persisted){clearPreview();setDraft(clone(initial));setKind('quote');setError('')}}
  window.addEventListener('pageshow',restore)
  return()=>window.removeEventListener('pageshow',restore)
 },[shareRoute,initial])

 function update<K extends keyof ShareDraft>(k:K,v:ShareDraft[K]){clearPreview();setDraft(d=>({...d,[k]:v}));setError('')}
 function select(v:'quote'|'cover'){if(v!==kind){clearPreview();setKind(v);setError('')}}
 const signature=JSON.stringify([kind,draft])
 const ready=preview&&preview.signature===signature&&consent&&!busy
 async function render(){
  clearPreview();setBusy(true);setError('')
  const id=++generation.current
  const timeout=setTimeout(()=>{if(generation.current===id){generation.current++;setBusy(false);setError(t('绘制超时，请重试。','Rendering timed out. Try again.'))}},15000)
  try{
   const checked=validateShareDraft(draft)
   const blob=await renderPortraitCard(checked,kind)
   if(generation.current!==id)return
   const url=URL.createObjectURL(blob);urlRef.current=url;setPreview({blob,url,signature});setStatus(t('预览就绪。检查后再确认公开。','Preview ready. Review before approving public sharing.'))
  }catch(e){if(generation.current===id)setError(t('无法生成公开卡片，请删去敏感内容或缩短文字。','Public card unavailable. Remove sensitive details or shorten the text.')+' '+message(e))}
  finally{clearTimeout(timeout);if(generation.current===id)setBusy(false)}
 }
 async function copyLink(){
  if(!ready)return
  try{
   if(localPreview()&&!loopback())throw new Error('Preview link is local only')
   const url=(localPreview()?location.origin:'https://bige.life')+'/portrait/share'+encodeShareDraft(validateShareDraft(draft))
   try{await navigator.clipboard.writeText(url);setStatus(localPreview()?t('本机短链接已复制，仅本机可打开。公开新入口未上线。','Local link copied; opens on this device only. The new public route is not live.'):t('已复制，仅包含已审阅的公开短句和封面字段。','Copied: only the reviewed public quote and cover fields.'))}
   catch{setManual(url);setStatus(t('请手动复制公开链接。','Copy the public link manually.'))}
  }catch(e){setError(t('公开链接不合规或过长。','Public link is invalid or too long.')+' '+message(e))}
 }
 return <section className="pv-export pv-print-hide" aria-label={t('公开卡片','Public card')}>
  <div className="pv-kicker">{t('社交分享 / 你决定','SOCIAL SHARING / YOUR CHOICE')}</div>
  <h2>{t('挑一句，可以被别人看见。','Choose one line for the world.')}</h2>
  <p className="pv-small">{t('仅下面三项公开候选文字会进入短卡或短链接；不用真实姓名，不附报告全文、私人证据、广告或身份。请删掉任何不愿公开的细节，也不要粘贴他人聊天。','Only these reviewed candidate fields can enter the short card or link. No real name required, no full report, private evidence, advertisements or identity. Remove anything you don’t want published; never paste someone else’s chat.')}</p>
  <div className="pv-export-grid">
   <div>
    <div className="pv-choice" aria-label={t('卡片格式','Card format')}><button type="button" aria-pressed={kind==='quote'} onClick={()=>select('quote')}>{t('短真话卡','Quote card')}</button><button type="button" aria-pressed={kind==='cover'} onClick={()=>select('cover')}>{t('杂志封面','Magazine cover')}</button></div>
    <div className="pv-form-grid">
     <Field label={t('公开短句','Public quote')} value={draft.quote} onChange={v=>update('quote',v)} area/>
     <Field label={t('封面标题 / 可匿名','Cover title / anonymous is fine')} value={draft.coverTitle} onChange={v=>update('coverTitle',v)}/>
     <Field label={t('封面副标题 / 可留空','Cover subtitle / optional')} value={draft.coverSubtitle} onChange={v=>update('coverSubtitle',v)}/>
     {coverCandidates&&<Btn onClick={()=>{clearPreview();setDraft(d=>({...d,coverTitle:coverCandidates.title,coverSubtitle:coverCandidates.subtitle}));setError('')}}>{t('采用 AI 封面建议（仍需检查）','Use AI cover suggestion (review required)')}</Btn>}
    </div>
    <div className="pv-row"><Btn primary onClick={()=>void render()} disabled={busy}>{busy?t('正在本机绘制…','Drawing locally…'):t('生成本机预览','Generate local preview')}</Btn></div>
    {error&&<p className="pv-error" role="alert">{error}</p>}<p className="pv-status" role="status">{status}</p>
   </div>
   <div className="pv-preview" aria-busy={busy}>{preview?<img src={preview.url} alt={kind==='quote'?t('真话卡预览','Quote card preview'):t('杂志封面预览','Magazine cover preview')}/>:<span>{busy?t('正在绘制','Drawing…'):t('尚未生成预览','No preview generated yet')}</span>}</div>
   <div className="pv-export-approval">
    <label className="pv-check"><input type="checkbox" disabled={!preview||busy} checked={consent} onChange={e=>{setConsent(e.target.checked);setManual('')}}/>{t('我已检查预览和以上全部公开文字，确认可以分享。','I reviewed the preview and all the public fields, and approve sharing them.')}</label>
    <div className="pv-row"><Btn disabled={!ready} onClick={()=>{if(ready&&preview)saveBlob(preview.blob,'BIGE-'+kind+'.png')}}>{t('保存 PNG','Save PNG')}</Btn>{!shareRoute&&(!localPreview()||loopback())&&<Btn disabled={!ready} onClick={()=>void copyLink()}>{localPreview()?t('复制本机短链接（仅本机）','Copy local short link (this device only)'):t('复制公开短链接','Copy public short link')}</Btn>}</div>
    {manual&&<label className="pv-field">{t('手动复制公开链接','Copy public link manually')}<textarea value={manual} readOnly onFocus={e=>e.currentTarget.select()}/></label>}
   </div>
  </div>
 </section>
}
function anonymousDraft(report:PortraitReport):ShareDraft{const d=draftShare(report);return {...d,coverTitle:report.lang==='zh'?'匿名人物志':'An anonymous portrait',coverSubtitle:''}}
function defaultTextDraft(lang:Lang):ShareDraft{return {lang,quote:'',coverTitle:lang==='zh'?'匿名人物志':'An anonymous portrait',coverSubtitle:''}}
function privateDownload(value:ReportInput){if(value.kind==='structured')saveBlob(new Blob([serializePortrait(value.report)],{type:'application/json'}),'BIGE-private-report.json');else saveBlob(new Blob([value.text],{type:'text/plain;charset=utf-8'}),'BIGE-private-report.txt')}
function PremiumTools({lang,theme,setTheme}:{lang:Lang;theme:'folio'|'archive';setTheme:(v:'folio'|'archive')=>void}){
 const t=tr(lang),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[simulation,setSimulation]=useState<'none'|'success'|'failure'>('none')
 const mode=getPremiumPreviewState({syntheticExample:true,rehearsalEnabled:import.meta.env.VITE_BIGE_PREMIUM_REHEARSAL==='true',hostname:location.hostname})
 async function longImage(){if(busy)return;setBusy(true);setStatus('');try{const blob=await renderPremiumSampleLongImage(lang,theme);saveBlob(blob,'BIGE-synthetic-'+theme+'.png');setStatus(t('已触发合成示例长图保存。不是实际高级权益。','Synthetic sample download triggered. Not an actual premium entitlement.'))}catch{setStatus(t('无法绘制长图，请重试。','Could not render the sample. Try again.'))}finally{setBusy(false)}}
 return <div className="pv-premium-preview pv-print-hide">
 <div><b>{t('高级版样式预览','Premium style preview')}</b><p>{t('仅合成内容。A9 解锁暂未开放，费用待发布。','Synthetic content only. A9 unlocks are not open; pricing is unannounced.')}</p></div>
 <button className="pv-secondary" disabled>{t('A9 解锁 · 暂未开放','A9 unlock · unavailable')}</button>
 <div className="pv-choice"><button type="button" aria-pressed={theme==='folio'} onClick={()=>setTheme('folio')}>{t('01 / 人物专刊','01 / Feature folio')}</button><button type="button" aria-pressed={theme==='archive'} onClick={()=>setTheme('archive')}>{t('02 / 档案版','02 / Archive edition')}</button></div>
 <div className="pv-row"><Btn onClick={()=>window.print()}>{t('打印高级示例 / 存为 PDF','Print premium sample / Save PDF')}</Btn><Btn disabled={busy} onClick={()=>void longImage()}>{busy?t('绘制合成长图…','Rendering sample…'):t('保存合成示例长图','Save synthetic sample long image')}</Btn></div>
 <p className="pv-status" role="status">{status}</p>
 {mode==='synthetic-preview'&&<div className="pv-sample-flag"><p>{t('仅本机合成演练：不连接钱包、不付费、不代表真实权益。','Local rehearsal only: no wallet, payments or real entitlements.')}</p><div className="pv-row"><Btn onClick={()=>setSimulation('success')}>{t('模拟解锁成功','Simulate successful unlock')}</Btn><Btn onClick={()=>setSimulation('failure')}>{t('模拟失败','Simulate failure')}</Btn></div><p role="status">{simulation==='success'?t('模拟成功 · 未实际解锁','Simulated success · not actually unlocked'):simulation==='failure'?t('模拟失败 · 未产生支付','Simulated failure · no payment'):''}</p></div>}
 </div>
}
function Workspace({lang}:{lang:Lang}){
 const t=tr(lang),[raw,setRaw]=useState(''),[value,setValue]=useState<ReportInput|null>(()=>isExample()?{kind:'structured',report:clone((isPremiumPreview()?premiumPortraitExamples:portraitExamples)[lang])}:null),[error,setError]=useState(''),[editing,setEditing]=useState(false),[exportOpen,setExportOpen]=useState(false),[clearConfirm,setClearConfirm]=useState(false),[fileBusy,setFileBusy]=useState(false),[status,setStatus]=useState('')
 const [example,setExample]=useState(isExample),[premium,setPremium]=useState(isExample()&&isPremiumPreview()),[theme,setTheme]=useState<'folio'|'archive'>('folio')
 const page=useRef<HTMLDivElement>(null),fileVersion=useRef(0)
 useEffect(()=>{if(example&&!editing){setValue({kind:'structured',report:clone((premium?premiumPortraitExamples:portraitExamples)[lang])});setExportOpen(false)}},[lang])
 useEffect(()=>{const restore=(e:PageTransitionEvent)=>{if(e.persisted){fileVersion.current++;setFileBusy(false);setValue(null);setRaw('');setEditing(false);setExportOpen(false);setClearConfirm(false);setExample(false);setPremium(false);setStatus('');setError('');history.replaceState(null,'',withLang('/portrait',initialLang('workspace')))}};window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore)},[])
 const focusTitle=()=>requestAnimationFrame(()=>page.current?.querySelector<HTMLElement>('h1')?.focus())
 function load(e?:React.FormEvent){e?.preventDefault();setError('');try{const parsed=parsePortrait(raw,lang);setValue(parsed);setRaw('');setExample(false);setPremium(false);setEditing(false);setExportOpen(false);focusTitle()}catch(e){setError(t('无法导入，请检查 AI 返回的格式或重新获取。不会上传原文。','Import failed. Check the AI’s response or ask for a new one. Nothing is uploaded.')+' '+message(e))}}
 async function file(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(!f)return;const id=++fileVersion.current;setFileBusy(true);setError('');try{const text=await readPortraitFile(f);if(fileVersion.current===id){setRaw(text);setStatus(t('文件已读入本页，请确认后导入。','File loaded into this page. Review then import.'))}}catch(err){if(fileVersion.current===id)setError(t('无法读取本地文件。','Cannot read local file.')+' '+message(err))}finally{if(fileVersion.current===id)setFileBusy(false)}}
 function clear(){fileVersion.current++;setValue(null);setRaw('');setError('');setEditing(false);setExportOpen(false);setClearConfirm(false);setExample(false);setPremium(false);setStatus(t('已清除本页报告和所有公开预览。','This page’s report and previews are cleared.'));history.replaceState(null,'',withLang('/portrait',lang));focusTitle()}
 return <div className="pv-wrap"><div ref={page} className="pv-workspace">
 {!value?<><div className="pv-kicker">{t('编辑室 / 私人导入','PORTRAIT DESK / PRIVATE IMPORT')}</div><h1 className="pv-page-title" tabIndex={-1}>{t('收下你的人物志。','Receive your portrait.')}</h1><p className="pv-lead">{t('粘贴 AI 返回的 JSON 或普通文字，或者选择本地文本文件。原文只在当前页面处理，不会上传。','Paste JSON or plain text from your AI, or choose a local text file. Nothing is uploaded.')}</p><CopyActions lang={lang}/>
  <form className="pv-input-panel" onSubmit={load}>
   <label className="pv-label" htmlFor="pv-raw">{t('AI 报告原文','AI report text')}</label>
   <textarea id="pv-raw" className="pv-import-input" value={raw} onChange={e=>{setRaw(e.target.value);setError('')}} placeholder={t('粘贴报告内容…','Paste your report…')} autoComplete="off" spellCheck={false}/>
   <label className="pv-label">{t('或者选择本地 JSON / TXT','Or choose local JSON / TXT')}<input type="file" accept=".json,.txt,text/plain,application/json" onChange={e=>void file(e)} disabled={fileBusy}/></label>
   {error&&<p className="pv-error" role="alert">{error}</p>}
   <div className="pv-row"><button type="submit" className="pv-primary" disabled={!raw.trim()||fileBusy}>{t('打开我的私人报告','Open my private report')} <Arrow/></button><Btn onClick={()=>{fileVersion.current++;setRaw('');setError('');setFileBusy(false)}}>{t('清空输入','Clear input')}</Btn></div>
   <p className="pv-status" role="status">{status}</p>
  </form><div className="pv-row"><a className="pv-textlink" href={withLang('/portrait',lang,'example=1')}>{t('先阅读合成报告示例','Read a synthetic sample first')}</a></div></>:<>
  {example&&<div className="pv-sample-flag">{t('合成示例 · 并非你的私人报告','SYNTHETIC SAMPLE · NOT YOUR PRIVATE REPORT')}</div>}
  {editing&&value.kind==='structured'?<ReportEditor report={value.report} t={t} cancel={()=>setEditing(false)} save={r=>{setValue({kind:'structured',report:r});history.replaceState(null,'',withLang('/portrait',lang));setExample(false);setPremium(false);setEditing(false);setExportOpen(false);focusTitle()}}/>
   :editing&&value.kind==='text'?<div className="pv-editor pv-input-panel"><h1 className="pv-page-title">{t('编辑报告文字','Edit report text')}</h1><textarea className="pv-import-input" value={raw} onChange={e=>setRaw(e.target.value)}/><div className="pv-row"><Btn primary onClick={()=>{try{const parsed=parsePortrait(raw,lang);setValue(parsed);setRaw('');setEditing(false);setExportOpen(false);setError('');focusTitle()}catch(e){setError(message(e))}}}>{t('保存本机修改','Save local changes')}</Btn><Btn onClick={()=>{setRaw('');setEditing(false)}}>{t('取消','Cancel')}</Btn></div>{error&&<p className="pv-error" role="alert">{error}</p>}</div>
   :value.kind==='structured'?<div className={premium?'pv-premium-report pv-theme-'+theme:'pv-standard-report'}><ReportView report={value.report} t={t} theme={premium?theme:undefined}/></div>:<><div className="pv-ticket"><span>{t('私人阅读 / 普通文本','PRIVATE READING / PLAIN TEXT')}</span><span>{t('未结构化 · 证据未知','UNSTRUCTURED · EVIDENCE UNKNOWN')}</span></div><h1 className="pv-report-title" tabIndex={-1}>{t('你的 AI 报告','Your AI report')}</h1><p className="pv-small">{t('原文照常保留。BIGE 不会将自由文本擅自解析为人格或虚构证据。','Your original text is retained. BIGE does not infer personality or invent evidence from unstructured text.')}</p><p className="pv-prose">{value.text}</p></>}
  {premium&&example&&!editing&&<PremiumTools lang={lang} theme={theme} setTheme={setTheme}/>}
  {!editing&&<div className="pv-private-tools pv-print-hide">
    <button onClick={()=>{if(value.kind==='text')setRaw(value.text);setEditing(true);setExportOpen(false)}}>{t('编辑本机报告','Edit local report')}</button>
    <button onClick={()=>privateDownload(value)}>{t('保存私人原文','Save private original')}</button>
    <button onClick={()=>window.print()}>{t('打印私人报告 / PDF','Print private report / PDF')}</button>
    <button className="pv-danger" onClick={()=>setClearConfirm(true)}>{t('清除本页报告','Clear this report')}</button>
  </div>}
  {clearConfirm&&<div className="pv-input-panel pv-print-hide"><p>{t('确认清除本页报告、编辑内容和卡片预览？此前已下载或主动分享的文件无法撤回。','Clear this page’s report, edits and card previews? Previously saved or shared files cannot be retracted.')}</p><div className="pv-row"><Btn primary onClick={clear}>{t('确认清除','Confirm clear')}</Btn><Btn onClick={()=>setClearConfirm(false)}>{t('保留','Keep')}</Btn></div></div>}
  {!editing&&!exportOpen&&<div className="pv-row pv-print-hide"><Btn primary onClick={()=>setExportOpen(true)}>{t('制作公开卡片','Create a public card')} <Arrow/></Btn></div>}
  {!editing&&exportOpen&&<SharePanel key={value.kind==='structured'?serializePortrait(value.report):value.text} initial={value.kind==='structured'?anonymousDraft(value.report):defaultTextDraft(lang)} coverCandidates={value.kind==='structured'?{title:value.report.share.coverTitle,subtitle:value.report.share.coverSubtitle}:undefined} lang={lang}/>}
  </>}
 </div></div>
}
function Shared({lang}:{lang:Lang}){
 const t=tr(lang)
 const [draft]=useState<ShareDraft|null>(()=>{try{return decodeShareDraft(location.hash)}catch{return null}})
 return <div className="pv-wrap"><div className="pv-workspace"><div className="pv-kicker">{t('公开短卡 / 用户主动选择','PUBLIC SHORT CARD / USER-SELECTED')}</div><h1 className="pv-page-title">{t('一句可以被看见的话。','One line, chosen to be seen.')}</h1>{draft?<><div className="pv-truth"><blockquote>“{draft.quote}”</blockquote><p>{draft.coverTitle}</p><p className="pv-small">{draft.coverSubtitle}</p></div><p className="pv-small">{t('这里只有主动分享的短字段，不包含完整报告；并非事实认证或心理测验。','This contains only explicitly shared short fields, not a full report or verified assessment.')}</p><SharePanel initial={draft} lang={lang} shareRoute/></>:<p className="pv-error" role="alert">{t('无法读取公开短卡，链接可能不完整。','The public card link is invalid or incomplete.')}</p>}<div className="pv-row"><a className="pv-primary" href={withLang('/portrait/home',lang)}>{t('写一份自己的人物志','Make your own portrait')} <Arrow/></a></div></div></div>
}
export default function PortraitApp({route}:{route:Route}){
 const [lang,setLang]=useState<Lang>(()=>initialLang(route))
 const snapshot=useRef(safeLocation(route,lang))
 useLayoutEffect(()=>{
  function canonicalize(){const next=safeLocation(route,initialLang(route));history.replaceState(null,'',next);return next}
  snapshot.current=canonicalize()
  function refresh(){
   if(location.pathname.replace(/\/$/,'')!==routePath(route).replace(/\/$/,'')){location.reload();return}
   const next=canonicalize()
   if(next!==snapshot.current)location.reload()
  }
  window.addEventListener('popstate',refresh);window.addEventListener('hashchange',refresh)
  return()=>{window.removeEventListener('popstate',refresh);window.removeEventListener('hashchange',refresh)}
 },[route])
 useEffect(()=>{document.documentElement.lang=lang;document.title=lang==='zh'?'BIGE · AI 人物志':'BIGE · AI Portrait'},[lang])
 function choose(l:Lang){setLang(l);const next=safeLocation(route,l);snapshot.current=next;history.replaceState(null,'',next)}
 return <div className="portrait-v3" lang={lang}><Mast lang={lang} choose={choose} route={route}/>{route==='home'?<Home lang={lang}/>:route==='share'?<Shared lang={lang}/>:<Workspace lang={lang}/>}<Footer lang={lang}/></div>
}
