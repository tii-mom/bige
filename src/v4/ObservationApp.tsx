import {useEffect,useLayoutEffect,useRef,useState,type ChangeEvent,type ReactNode,type SyntheticEvent} from 'react'
import {parseObservation,validateObservation,serializeObservation,readObservationFile,validateObservationDraft,encodeObservationDraft,decodeObservationDraft,type ObservationReport,type ObservationDraft} from './observation.ts'
import {observationPrompt,observationExamples,primaryObservationUrl,observerFollowUpPrompt,observationAngleGroups} from './prompts.ts'
import {observers,type ObserverId} from './observers.ts'
import {renderObservationCard} from './observationCards.ts'
import {observationPromotions as promotions} from '../promotions.ts'
// The original V2.3 visual system and its real illustration assets.
import '../style.css'
import '../ink.css'
import './observation.css'

type Lang='zh'|'en'
type T=(zh:string,en:string)=>string
type Route='home'|'workspace'|'share'
type ReportInput=ReturnType<typeof parseObservation>
type Point=ObservationReport['patterns'][number]
type Kind=ObservationDraft['kind']
type Candidate={kind:Kind,text:string,label:string}
const tr=(lang:Lang):T=>(zh,en)=>lang==='zh'?zh:en
const localPreview=()=>!(location.protocol==='https:'&&!location.port&&['bige.life','www.bige.life'].includes(location.hostname))
const loopback=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const aiEntry=primaryObservationUrl
const param=(key:string)=>{const values=new URLSearchParams(location.search).getAll(key);return values.length===1?values[0]:null}
const isExample=()=>param('example')==='1'
const routePath=(route:Route)=>route==='home'?'/':route==='workspace'?'/observe':'/observe/share'
const withLang=(path:string,lang:Lang,extra='')=>path+(lang==='en'?'?lang=en'+(extra?'&'+extra:''):extra?'?'+extra:'')
function initialLang(route:Route):Lang{
 const explicit=param('lang');if(explicit==='zh'||explicit==='en')return explicit
 if(route==='share')try{return decodeObservationDraft(location.hash).lang}catch{}
 return 'zh'
}
function safeLocation(route:Route,lang:Lang){
 const p=new URLSearchParams();if(lang==='en'||route==='share')p.set('lang',lang)
 if(route==='workspace'&&isExample())p.set('example','1')
 let hash='';if(route==='share')try{hash=encodeObservationDraft(decodeObservationDraft(location.hash))}catch{}
 return routePath(route)+(p.size?'?'+p.toString():'')+hash
}
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v))
const message=(e:unknown)=>e instanceof Error?e.message:String(e)
function ErrorNotice({error,t}:{error:string;t:T}){
 const [main,...rest]=error.split('\n'),detail=rest.join('\n')
 return <div className="pv-error" role="alert"><p>{main}</p>{detail&&<details><summary>{t('查看具体原因','Show details')}</summary><p className="pv-error-detail">{detail}</p></details>}</div>
}

function saveBlob(blob:Blob,name:string){
 const href=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=href;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(href),1000)
}
const icons={
 copy:'M9 9h11v12H9z M15 6V3H4v12h2',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',up:'M5 19 19 5M5 5h14v14',close:'M5 5l14 14M5 19 19 5',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',cards:'M9 6h12v16H9zM6 18l-4-14 12-3 .6 2',
} as const
function Icon({id}:{id:keyof typeof icons}){return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[id]}/></svg>}
function Btn({children,onClick,primary=false,disabled=false}:{children:ReactNode;onClick:()=>void;primary?:boolean;disabled?:boolean}){return <button type="button" className={primary?'primary pv-primary':'outline pv-secondary'} onClick={onClick} disabled={disabled}>{children}</button>}
function InkCharacter({code,small=false,alt='',eager=false}:{code:string;small?:boolean;alt?:string;eager?:boolean}){
 function fallback(e:SyntheticEvent<HTMLImageElement>){const im=e.currentTarget;if(im.src.endsWith('.png'))im.src=im.src.replace('/icons/','/characters/').replace('.png','.svg')}
 return <img key={code} src={'/gen2/'+(small?'icons/':'characters/')+code+'.png'} alt={alt} onError={fallback} loading={eager?'eager':'lazy'} decoding="async"/>
}
const observerByCode=(code:string)=>observers.find(o=>o.code===code)!
const observerById=(id:ObserverId|'none')=>observers.find(o=>o.id===id)
// The four groups are editorial question angles for the same AI, not user
// classifications, separate models, scoring systems or automatic sticker assignments.
const observationGroups=['unsaid','behavior','strengths','work'] as const
type ObserverGroup=typeof observationGroups[number]
function observationGroup(key:ObserverGroup,lang:Lang){return observationAngleGroups(lang)[observationGroups.indexOf(key)]}
const groupMembers=(key:ObserverGroup,lang:Lang)=>observationGroup(key,lang).entries
const groupName=(key:ObserverGroup,lang:Lang)=>observationGroup(key,lang).theme
function ObserverFollowup({group,lang,open}:{group:ObserverGroup;lang:Lang;open:(id:ObserverId,trigger:HTMLElement)=>void}){
 const t=tr(lang)
 return <details className="pv-followup pv-print-hide" data-observer-group={group}>
  <summary>{t('继续问 AI','Ask your AI further')} · {groupName(group,lang)} <span>{t('可选','Optional')}</span></summary>
  <p className="pv-small">{t('从以下角度任选一个追问。将指令发给你常聊的同一个 AI；不会读取或附带本页私人报告。','Pick an optional follow-up and send its prompt to the same AI you normally use. Nothing from this private report is read or attached.')}</p>
  <div className="pv-followup-options">{groupMembers(group,lang).map(o=><button type="button" key={o.id} data-observer={o.id} onClick={e=>open(o.id,e.currentTarget)}><InkCharacter code={o.code} small/><span><b>{o.name[lang]}</b><small>{o.description[lang]}</small></span><Icon id="right"/></button>)}</div>
 </details>
}

const evidenceText=(e:Point['evidence'],t:T)=>e==='observed'?t('AI 称观察到','AI-reported observation'):e==='inferred'?t('AI 推测','AI inference'):t('证据未知','Evidence unknown')
function Evidence({value,t}:{value:Point['evidence'];t:T}){return <span className="pv-evidence" data-evidence={value}>{evidenceText(value,t)}</span>}
function Mast({lang,choose,route}:{lang:Lang;choose:(l:Lang)=>void;route:Route}){
 const t=tr(lang)
 return <header className="pv-mast">
  <a className="brand" aria-label={t('BIGE 首页','BIGE home')} href={withLang('/',lang)}><img width="108" src="/gen2/logo.svg" alt="BIGE"/><sup>™</sup></a>
  <nav>{route==='home'?<button className="pv-gallery-jump" onClick={()=>document.getElementById('atlas')?.scrollIntoView()}><Icon id="grid"/>{t('观察团','Insight Crew')}</button>:<a href={withLang('/',lang)}>{t('首页','Home')}</a>}<i/><span><Icon id="globe"/><button aria-pressed={lang==='zh'} aria-label="切换至中文" onClick={()=>choose('zh')}>中</button> / <button aria-pressed={lang==='en'} aria-label="Switch to English" onClick={()=>choose('en')}>EN</button></span></nav>
 </header>
}
function Footer({lang}:{lang:Lang}){
 const t=tr(lang)
 return <footer className="pv-foot"><strong>BIGE　<span>Be Individual. Grow. Explore.</span></strong><span className="pv-foot-note">{t('本机处理 · 分享由你决定','On-device · You choose what to share')}</span></footer>
}
function Promotions({lang}:{lang:Lang}){
 const t=tr(lang)
 return <section className="promotions pv-partners" aria-label={t('推广','Promotion')}><h2>{t('推广','Promotion')}</h2><div className="project-grid">{promotions.filter(p=>p.enabled&&p.placements.home).map(p=><article className="project" key={p.id}>
 <div className="project-brand"><img width="40" height="40" src={p.logo} alt="" loading="lazy"/>{p.id}</div><h3>{p.title[lang]}</h3><p>{p.description[lang]}</p><div className="project-foot"><small>{[p.disclosure?.[lang],p.riskNotice?.[lang]].filter(Boolean).join(' · ')}</small><a href={p.href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={p.cta[lang]+' · '+p.id}>{p.cta[lang]} <span aria-hidden="true">↗</span></a></div></article>)}</div></section>
}
function CopyActions({lang}:{lang:Lang}){
 const t=tr(lang),[status,setStatus]=useState(''),[fallback,setFallback]=useState(''),focus=useRef<HTMLTextAreaElement>(null)
 useEffect(()=>{if(fallback)focus.current?.focus()},[fallback])
 const instruction=observationPrompt(lang)+(localPreview()?t('\n本地预览补充：只返回完整观察报告 JSON。新官网入口尚未上线；请用户自行把结果粘贴到已打开的本地预览，不要访问或发送到网站。','\nLocal preview note: return the full observation report JSON only. The new public entry is not live; the user will paste the report into their open local preview. Do not visit or send data to a website.'):'')
 async function copy(s:string){
  setFallback('')
  try{await navigator.clipboard.writeText(s);setStatus(t('复制成功！发给你常聊的 AI，再导入它生成的报告。','Copied! Send to the AI you use regularly, then import its report.'))}
  catch{setStatus(t('自动复制不可用，请手动复制。','Clipboard unavailable. Copy manually.'));setFallback(s)}
 }
 return <>
 <div className="actions pv-hero-actions"><Btn primary onClick={()=>void copy(localPreview()?instruction:aiEntry(lang))}><Icon id="copy"/>{t('让 AI 说真话','Let my AI tell the truth')}</Btn></div>
 <ol className="quick-steps" aria-label={t('如何生成','How to get your observation')}><li>{localPreview()?t('复制指令','Copy prompt'):t('复制链接','Copy link')}</li><li>{t('发给常聊的 AI','Send to your AI')}</li><li>{t('导入报告','Open report')}</li></ol>
 <p className="pv-status" role="status">{status}</p>
 {fallback&&<label className="pv-field">{t('手动复制内容','Copy manually')}<textarea ref={focus} readOnly value={fallback} onFocus={e=>e.currentTarget.select()}/></label>}
 <div className="pv-hero-guide">
  <a className="backup" href={withLang('/observe',lang)}>{t('已有结果？导入','Have a result? Import')}<Icon id="up"/></a>
  <details className="pv-details"><summary>{t('查看完整指令','Full prompt')}</summary>
   <p>{t('AI 无法打开链接时，复制完整指令或下载文本，发给你自己的 AI。','If your AI cannot open a link, send it the full prompt or download it as text.')}</p>
   {localPreview()&&<p className="pv-small">{t('计划入口（未发布）：','Planned entry (not live): ')}{aiEntry(lang)}</p>}
   <div className="pv-row"><Btn onClick={()=>void copy(instruction)}>{t('复制完整指令','Copy full prompt')}</Btn><Btn onClick={()=>saveBlob(new Blob([instruction],{type:'text/plain;charset=utf-8'}),'BIGE-observation-prompt.txt')}>{t('下载指令','Download prompt')}</Btn></div><pre>{instruction}</pre>
  </details>
 </div>
 </>
}
function ObserverDetail({id,lang,close,returnFocus}:{id:ObserverId;lang:Lang;close:()=>void;returnFocus:HTMLElement|null}){
 const t=tr(lang),dialog=useRef<HTMLDialogElement>(null),entry=observerById(id)!
 const [status,setStatus]=useState(''),[manual,setManual]=useState(false),manualField=useRef<HTMLTextAreaElement>(null)
 const instruction=observerFollowUpPrompt(id,lang)
 useEffect(()=>{if(manual)manualField.current?.focus()},[manual])
 async function copyFollowup(){
  setManual(false)
  try{await navigator.clipboard.writeText(instruction);setStatus(t('已复制追问。发给你平时使用的 AI 即可。','Follow-up copied. Send it to the AI you normally use.'))}
  catch{setManual(true);setStatus(t('自动复制不可用，请手动复制。','Clipboard unavailable. Copy manually.'))}
 }
 const previous=useRef(returnFocus||(document.activeElement as HTMLElement|null))
 useEffect(()=>{const el=dialog.current;el?.showModal();return()=>{if(el?.open)el.close();if(previous.current?.isConnected)previous.current.focus({preventScroll:true})}},[])
 return <dialog ref={dialog} aria-label={entry.name[lang]} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}} onKeyDown={e=>{
  if(e.key!=='Tab')return
  const list=Array.from(dialog.current?.querySelectorAll<HTMLElement>('a[href],button,textarea,input:not([type="hidden"]),select,[tabindex]')||[]).filter(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible')
  if(!list.length)return;e.preventDefault()
  const position=list.indexOf(document.activeElement as HTMLElement)
  const next=position<0?(e.shiftKey?list.length-1:0):(position+(e.shiftKey?-1:1)+list.length)%list.length
  list[next].focus()
 }}><div><button autoFocus className="close" aria-label={t('关闭','Close')} onClick={close}><Icon id="close"/></button>
 <div className="detail pv-observer-detail"><InkCharacter code={entry.code} eager/><b>{entry.theme[lang]}</b><h2>{entry.name[lang]}</h2><p>{entry.description[lang]}</p>
 <p className="pv-small">{t('复制这条追问给常聊的 AI。不附带你的私人报告或聊天。','Copy this follow-up to your own AI. No private report or chats are attached.')}</p>
 <Btn primary onClick={()=>void copyFollowup()}><Icon id="copy"/>{t('复制专属追问','Copy this follow-up')}</Btn>
 <p className="pv-status" role="status">{status}</p>
 {manual&&<label className="pv-field">{t('手动复制追问','Copy follow-up manually')}<textarea ref={manualField} readOnly value={instruction} onFocus={e=>e.currentTarget.select()}/></label>}
 <a className="pv-followup-import" href={withLang('/observe',lang)} target="_blank" rel="noopener noreferrer">{t('导入 AI 回复（新页面）','Import AI reply (new page)')}<Icon id="up"/></a>
 <p className="pv-small">{t('追问是可选的，不会替换当前报告。贴纸仍由你单独选择。','Follow-ups are optional and do not replace your report. Stickers remain your choice.')}</p>
 </div></div></dialog>
}
function Home({lang}:{lang:Lang}){
 const t=tr(lang),[i,set]=useState(()=>Math.max(0,observers.findIndex(o=>o.code==='SEIC'))),[chosen,choose]=useState<ObserverId|null>(null)
 const detailFocus=useRef<HTMLElement|null>(null),current=observers[i],report=observationExamples[lang],sample=withLang('/observe',lang,'example=1')
 function openDetail(id:ObserverId,trigger:HTMLElement){detailFocus.current=trigger;choose(id)}
 const samples=[
  {code:'SEIC',heading:t('AI 的坦诚观察','A candid observation'),body:report.truth.quote},
  {code:'BEDA',heading:t('你有哪些长板？','What are your strengths?'),body:report.strengths[0]?.text||t('证据不足时，诚实留空。','Unknowns stay blank when evidence is limited.')},
  {code:'SEIA',heading:t('什么工作值得试？','Work worth exploring?'),body:report.work[0]?.role||t('工作方向需要实践验证。','Work directions need real-world testing.')},
 ]
 return <main className="pv-home">
  <section className="hero pv-hero">
   <div className="intro"><div className="kicker"><span/>{t('AI 真话观察','AI INSIGHTS')}</div>
    <h1>{lang==='zh'?<>AI 眼里的你，<br/><em>到底什么样？</em></>:<>How does your AI<br/><em>really see you?</em></>}</h1>
    <p>{t('让熟悉你的 AI，从过去的对话里找出你的长板、盲区，以及值得尝试的方向。','Ask your usual AI to find strengths, blind spots and paths worth exploring in the chats it can access.')}</p>
    <CopyActions lang={lang}/><p className="pv-hero-note">{t('免注册 · 本机处理 · 分享由你决定','No account · On-device · You decide what to share')}{localPreview()&&<span className="pv-local-flag">{t('本地预览 · 未发布','LOCAL PREVIEW · UNPUBLISHED')}</span>}</p>
   </div>
   <div className="stage"><div className="art"><InkCharacter code={current.code} alt={current.name[lang]} eager/></div>
    <div className="pager"><button className="circle" aria-label={t('上一个','Previous')} onClick={()=>set((i+observers.length-1)%observers.length)}><Icon id="left"/></button>
    <button className="caption" onClick={e=>openDetail(current.id,e.currentTarget)} aria-live="polite">{current.name[lang]}</button>
    <button className="circle" aria-label={t('下一个','Next')} onClick={()=>set((i+1)%observers.length)}><Icon id="right"/></button></div>
    <p className="pv-stage-note">{t('真话观察团 · 换个角度看自己，不给你贴标签','Insight Crew · another perspective, not a label')}</p>
   </div>
  </section>
  <section className="examples"><div className="heading"><h2><Icon id="cards"/>{t('你能从 AI 那里看到什么？','What can you learn from your AI?')}</h2><a href={sample}>{t('阅读一个完整示例','Read a complete sample')}<Icon id="right"/></a></div>
   <p className="pv-crew-explanation">{t('从 AI 确实能看到的对话中提炼观察，整理成简明报告。证据不足，就留空。','One concise report grounded in chats your AI can actually access. Unknowns stay blank.')}</p>
   <div className="samples">{samples.map(item=><a key={item.code} href={sample}><div><img width="66" src="/gen2/logo.svg" alt="BIGE"/> / AI INSIGHT<small>{t('虚构示例','Fictional sample')}</small></div><span className="figure"><InkCharacter code={item.code}/></span><h3>{item.heading}</h3><p>{item.body}</p></a>)}</div>
  </section>
  <Promotions lang={lang}/>
  <section id="atlas"><h2><Icon id="grid"/>{t('BIGE 真话观察团','The BIGE Insight Crew')}</h2>
   <p className="pv-atlas-note">{t('想多了解自己？选一个观察员，把它的追问发给常聊的 AI。角色只是不同的提问角度，不是独立 AI，也不给你分类。','Curious to learn more? Choose an observer and send its follow-up to your usual AI. These are question angles, not separate AIs or assigned labels.')}</p>
   {observationGroups.map(g=><section className="pv-crew-group" data-crew-group={g} key={g}>
    <h3>{groupName(g,lang)}</h3>
    <div className="gallery">{groupMembers(g,lang).map(o=><button key={o.id} data-observer={o.id} onClick={e=>openDetail(o.id,e.currentTarget)}><InkCharacter code={o.code} small/><strong>{o.name[lang]}</strong><small className="pv-observer-action">{t('查看追问','See prompt')} ↗</small></button>)}</div></section>)}
  </section>
  <section className="pv-privacy-note"><div className="heading"><h2>{t('了解自己，不必交出隐私。','Know yourself without giving up your privacy.')}</h2></div><p>{t('BIGE 不读取你的聊天。你的 AI 只能根据它实际能看到的对话给出观察，无法判断的就留空。导入和阅读只在本机进行，分享只包含你确认的短句、栏目和贴纸。','BIGE does not read your chats. Your AI uses only the conversations it can actually access and leaves unknowns blank. Import and read locally; share only your approved line, topic and sticker.')}</p></section>
  {chosen&&<ObserverDetail key={chosen} id={chosen} lang={lang} close={()=>choose(null)} returnFocus={detailFocus.current}/>}
 </main>
}
function Empty({t}:{t:T}){return <p className="pv-unknown">{t('AI 能看到的信息不足，暂时无法可靠判断。','Not enough available evidence for a reliable observation yet.')}</p>}
function Basis({text,t}:{text:string;t:T}){return text.trim()?<details className="pv-details"><summary>{t('依据与不确定性','Basis and uncertainty')}</summary><p className="pv-basis">{text}</p></details>:null}
function PointList({items,t}:{items:Point[];t:T}){return items.length?<ul className="pv-point-list">{items.map((p,i)=><li key={i}><p className="pv-prose">{p.text}</p><Evidence value={p.evidence} t={t}/><Basis text={p.basis} t={t}/></li>)}</ul>:<Empty t={t}/>}
function ReportView({report,t,lang,share}:{report:ObservationReport;t:T;lang:Lang;share?:()=>void}){
 const alarm=observerByCode('SEIC'),[chosen,choose]=useState<ObserverId|null>(null),detailFocus=useRef<HTMLElement|null>(null)
 function openDetail(id:ObserverId,trigger:HTMLElement){detailFocus.current=trigger;choose(id)}
 useEffect(()=>{function restore(e:PageTransitionEvent){if(e.persisted)choose(null)}window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore)},[])
 return <article className="pv-report">
  <div className="pv-ticket"><span>{t('私人观察 / 不会自动公开','PRIVATE OBSERVATION / NOT AUTO-PUBLISHED')}</span><span>{report.status==='limited'?t('证据有限','LIMITED EVIDENCE'):t('AI 自述 · 未独立核实','AI-REPORTED · NOT VERIFIED')}</span></div>
  <p className="pv-report-method">{t('这是你自己的 AI 基于可见对话给出的观察与推测，未经独立核实；追问可选。','These are observations and inferences from your AI’s available chats. BIGE does not verify them; follow-ups are optional.')}</p>
  {report.status==='limited'&&<p className="pv-unknown pv-limited">{t('AI 了解有限，不知道的先留空。','Your AI has limited context; unknowns stay blank.')}</p>}
  <div className="pv-report-front"><div className="pv-report-heading"><div className="pv-kicker"><span>01</span>{t('AI 的坦诚观察','A CANDID OBSERVATION')}</div><h1 className="pv-report-title" tabIndex={-1}>{report.truth.quote||t('目前证据不足','Not enough evidence yet')}</h1><Evidence value={report.truth.evidence} t={t}/><Basis text={report.truth.basis} t={t}/></div>
   <figure className="pv-art-report"><div className="art pv-report-art"><InkCharacter code={alarm.code} eager/></div><figcaption>{t('真话观察团插画 · 每份报告相同，不代表你的身份','Insight Crew illustration · same on every report, not your identity')}</figcaption></figure>
  </div>
  {share&&<div className="pv-report-action pv-print-hide"><Btn primary onClick={share}>{t('制作公开卡片','Create a public card')}<Icon id="up"/></Btn><small>{t('挑一句分享，不公开整份报告','Choose one line; keep the full report private')}</small></div>}
  <div className="pv-reading">
   <ObserverFollowup group="unsaid" lang={lang} open={openDetail}/>
   <section className="pv-observation-block pv-patterns"><h2><span>02</span>{t('AI 眼中的做事习惯','Your habits, as seen by AI')}</h2><p className="pv-small">{t('对话中反复出现的行为与思考习惯，是观察，不是定性。','Recurring patterns of behavior and thought, not fixed labels.')}</p><PointList items={report.patterns} t={t}/><ObserverFollowup group="behavior" lang={lang} open={openDetail}/></section>
   <section className="pv-observation-block pv-strengths"><h2><span>03</span>{t('AI 观察到的长板','Strengths your AI notices')}</h2><PointList items={report.strengths} t={t}/></section>
   <section className="pv-observation-block pv-blind-spots"><h2><span>04</span>{t('值得留意的盲区','Blind spots worth noticing')}</h2><PointList items={report.blindSpots} t={t}/><ObserverFollowup group="strengths" lang={lang} open={openDetail}/></section>
   <section className="pv-observation-block pv-work"><h2><span>05</span>{t('值得尝试的工作方向','Work worth exploring')}</h2><p className="pv-small">{t('从现有观察出发，给你可尝试的方向。用小任务验证，不代表能力认证或就业保证。','These are possibilities suggested by current observations. Test them with small real tasks; not credentials or employment guarantees.')}</p>
    {report.work.length?<ul className="pv-point-list">{report.work.map((w,i)=><li key={i}><h3>{w.role}</h3><Evidence value={w.evidence} t={t}/><dl className="pv-work-facts"><dt>{t('建议环境','Environment')}</dt><dd>{w.environment}</dd><dt>{t('理由','Reason')}</dt><dd>{w.reason}</dd><dt>{t('试一个小任务','Try a small task')}</dt><dd>{w.experiment}</dd></dl></li>)}</ul>:<Empty t={t}/>}
    {report.actions.length>0&&<div className="pv-actions-check"><h3>{t('下一步可以做什么','What you can do next')}</h3><ol>{report.actions.map((a,i)=><li key={i}>{a}</li>)}</ol></div>}
    <ObserverFollowup group="work" lang={lang} open={openDetail}/>
   </section>
   {report.aiTips.length>0&&<aside className="pv-ai-tips"><h2>{t('让 AI 更好地帮你','Get more useful AI help')}</h2><ul>{report.aiTips.map((a,i)=><li key={i}>{a}</li>)}</ul></aside>}
   <p className="pv-small pv-disclaimer">{t('以上是你自己的 AI 根据可见对话给出的观察与推测。BIGE 未接触原始对话、未独立核实，不构成心理诊断或职业决定。你可以核对、修正或忽略。','Your AI reports these observations and inferences from available conversations. BIGE has not accessed or verified the source chats. This is not a diagnosis or a career decision. Check, correct or disregard as needed.')}</p>
  </div>
  {chosen&&<ObserverDetail key={chosen} id={chosen} lang={lang} close={()=>choose(null)} returnFocus={detailFocus.current}/>}
 </article>
}
function Field({label,value,onChange,area=false}:{label:string;value:string;onChange:(s:string)=>void;area?:boolean}){return <label className="pv-field">{label}{area?<textarea value={value} onChange={e=>onChange(e.target.value)}/>:<input value={value} onChange={e=>onChange(e.target.value)}/>}</label>}
function EvidenceSelect({value,change,t}:{value:Point['evidence'];change:(v:Point['evidence'])=>void;t:T}){return <label className="pv-field">{t('AI 自述证据','AI-reported evidence')}<select value={value} onChange={e=>change(e.target.value as Point['evidence'])}><option value="observed">{t('AI 称观察到','AI-reported observation')}</option><option value="inferred">{t('AI 推测','AI inference')}</option><option value="unknown">{t('未知','Unknown')}</option></select></label>}
function ReportEditor({report,t,save,cancel}:{report:ObservationReport;t:T;save:(r:ObservationReport)=>void;cancel:()=>void}){
 const [working,setWorking]=useState(()=>clone(report)),[error,setError]=useState('')
 function edit(fn:(r:ObservationReport)=>void){setWorking(p=>{const n=clone(p);fn(n);return n});setError('')}
 function apply(){try{const next=clone(working);if(next.truth.evidence==='unknown'||[next.patterns,next.strengths,next.blindSpots,next.work,next.actions,next.aiTips].some(items=>!items.length))next.status='limited';save(validateObservation(next))}catch(e){setError(t('无法保存，请检查内容与长度。','Cannot save; check the content and length.')+'\n'+message(e))}}
 return <div className="pv-editor pv-input-panel"><h1 className="pv-page-title">{t('编辑私人观察','Edit your private observation')}</h1><p className="pv-small">{t('只在本页修改，不上传。你可以删掉不合适的条目；不会修改自己 AI 的记忆。','Edits stay on this page. Remove anything that does not fit; this does not change your AI’s memory.')}</p>
 <div className="pv-form-grid">
  <fieldset><legend>{t('一句真话','An honest truth')}</legend><Field label={t('真话','The truth')} value={working.truth.quote} onChange={v=>edit(r=>r.truth.quote=v)} area/><Field label={t('依据','Basis')} value={working.truth.basis} onChange={v=>edit(r=>r.truth.basis=v)} area/><EvidenceSelect t={t} value={working.truth.evidence} change={v=>edit(r=>r.truth.evidence=v)}/></fieldset>
  {([{key:'patterns',label:t('做事习惯','Behavior')},{key:'strengths',label:t('长板','Strengths')},{key:'blindSpots',label:t('盲区','Blind spots')}] as const).map(({key,label})=><fieldset key={key}><legend>{label}</legend>{working[key].map((p,i)=><div className="pv-edit-entry" key={i}><Field label={label+' '+(i+1)} value={p.text} onChange={v=>edit(r=>r[key][i].text=v)} area/><Field label={t('依据','Basis')} value={p.basis} onChange={v=>edit(r=>r[key][i].basis=v)} area/><EvidenceSelect t={t} value={p.evidence} change={v=>edit(r=>r[key][i].evidence=v)}/><Btn onClick={()=>edit(r=>{r[key].splice(i,1)})}>{t('删除本条','Remove entry')}</Btn></div>)}{!working[key].length&&<Empty t={t}/>}</fieldset>)}
  <fieldset><legend>{t('工作探索','Work exploration')}</legend>{working.work.map((w,i)=><div className="pv-edit-entry" key={i}><Field label={t('方向','Role')} value={w.role} onChange={v=>edit(r=>r.work[i].role=v)}/><Field label={t('环境','Environment')} value={w.environment} onChange={v=>edit(r=>r.work[i].environment=v)} area/><Field label={t('理由','Reason')} value={w.reason} onChange={v=>edit(r=>r.work[i].reason=v)} area/><Field label={t('小任务','Test task')} value={w.experiment} onChange={v=>edit(r=>r.work[i].experiment=v)} area/><EvidenceSelect t={t} value={w.evidence} change={v=>edit(r=>r.work[i].evidence=v)}/><Btn onClick={()=>edit(r=>{r.work.splice(i,1)})}>{t('删除本条','Remove entry')}</Btn></div>)}{!working.work.length&&<Empty t={t}/>}</fieldset>
  {([{key:'actions',label:t('行动','Actions')},{key:'aiTips',label:t('AI 使用建议','AI tips')}] as const).map(({key,label})=><fieldset key={key}><legend>{label}</legend>{working[key].map((a,i)=><div className="pv-edit-entry" key={i}><Field label={label+' '+(i+1)} value={a} onChange={v=>edit(r=>r[key][i]=v)} area/><Btn onClick={()=>edit(r=>{r[key].splice(i,1)})}>{t('删除本条','Remove entry')}</Btn></div>)}</fieldset>)}
 </div>{error&&<ErrorNotice error={error} t={t}/>}<div className="pv-row"><Btn primary onClick={apply}>{t('保存本机修改','Save local changes')}</Btn><Btn onClick={cancel}>{t('取消修改','Cancel edits')}</Btn></div></div>
}
const blankDraft=(lang:Lang):ObservationDraft=>({lang,kind:'truth',text:'',sticker:'none'})
function candidates(report:ObservationReport):Candidate[]{
 const t=tr(report.lang),items:Candidate[]=[]
 if(report.truth.quote&&report.truth.evidence!=='unknown')items.push({kind:'truth',text:report.truth.quote,label:t('一句真话','Truth')})
 report.strengths.forEach(p=>{if(p.text&&p.evidence!=='unknown')items.push({kind:'strength',text:p.text,label:t('长板','Strength')})})
 report.work.forEach(w=>{if(w.role&&w.evidence!=='unknown')items.push({kind:'work',text:t('值得尝试：','Worth exploring: ')+w.role,label:t('工作方向','Work')})})
 return items
}
function SharePanel({initial,choices=[],lang,shareRoute=false}:{initial:ObservationDraft;choices?:Candidate[];lang:Lang;shareRoute?:boolean}){
 const t=tr(lang),[draft,setDraft]=useState(()=>clone(initial)),[source,setSource]=useState(''),[consent,setConsent]=useState(false),[preview,setPreview]=useState<{blob:Blob;url:string;signature:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[manual,setManual]=useState('')
 const generation=useRef(0),urlRef=useRef('')
 function clearPreview(){generation.current++;if(urlRef.current)URL.revokeObjectURL(urlRef.current);urlRef.current='';setPreview(null);setConsent(false);setBusy(false);setStatus('');setManual('')}
 useEffect(()=>()=>{generation.current++;if(urlRef.current)URL.revokeObjectURL(urlRef.current)},[])
 useEffect(()=>{
  if(!shareRoute)return
  function restore(e:PageTransitionEvent){if(e.persisted){clearPreview();setDraft(clone(initial));setSource('');setError('')}}
  window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore)
 },[shareRoute,initial])
 function update<K extends keyof ObservationDraft>(k:K,v:ObservationDraft[K]){clearPreview();setDraft(d=>({...d,[k]:v}));setError('')}
 function selectSource(v:string){setSource(v);clearPreview();setError('');if(v===''){setDraft(d=>({...d,text:''}));return}const item=choices[Number(v)];if(item)setDraft(d=>({...d,kind:item.kind,text:item.text}))}
 const signature=JSON.stringify(draft),ready=!!preview&&preview.signature===signature&&consent&&!busy
 async function render(){
  clearPreview();setBusy(true);setError('')
  const id=++generation.current,timeout=setTimeout(()=>{if(generation.current===id){generation.current++;setBusy(false);setError(t('绘制超时，请重试。','Rendering timed out; try again.'))}},15000)
  try{const checked=validateObservationDraft(draft),blob=await renderObservationCard(checked);if(generation.current!==id)return;const url=URL.createObjectURL(blob);urlRef.current=url;setPreview({blob,url,signature});setStatus(t('预览就绪。检查后再确认公开。','Preview ready. Review before approving public sharing.'))}
  catch(e){if(generation.current===id)setError(t('无法生成卡片，请缩短文字或移除敏感内容。','Could not make the card. Shorten the text or remove sensitive details.')+'\n'+message(e))}
  finally{clearTimeout(timeout);if(generation.current===id)setBusy(false)}
 }
 async function copyLink(){
  if(!ready)return
  try{if(localPreview()&&!loopback())throw new Error('Preview link is local only')
   const url=(localPreview()?location.origin:'https://bige.life')+'/observe/share'+encodeObservationDraft(validateObservationDraft(draft))
   try{await navigator.clipboard.writeText(url);setStatus(localPreview()?t('本机短链接已复制，仅当前设备可打开。','Local link copied; it opens on this device only.'):t('公开短链接已复制，只包含你核对的短句与贴纸。','Public link copied; it contains only your reviewed line and sticker.'))}
   catch{setManual(url);setStatus(t('请手动复制链接。','Copy the link manually.'))}
  }catch(e){setError(t('短链接不合规或过长。','The link is invalid or too long.')+'\n'+message(e))}
 }
 const sticker=observerById(draft.sticker)
 return <section className="pv-export pv-print-hide" aria-label={t('公开卡片','Public card')}><div className="pv-kicker">{t('分享由你决定','YOU CHOOSE WHAT TO SHARE')}</div><h2 tabIndex={-1}>{t('挑一句你愿意分享的观察。','Choose one observation to share.')}</h2>
 <p className="pv-small">{t('只公开你选择的短句、栏目和贴纸；报告全文、私人依据及聊天不公开。','Only your chosen line, topic and sticker are shared. The full report, private evidence and chats stay out.')}</p>
 <div className="pv-export-grid"><div><div className="pv-form-grid">
  {choices.length>0&&<label className="pv-field">{t('从观察报告挑一句（可修改）','Pick a line from your report (editable)')}<select value={source} onChange={e=>selectSource(e.target.value)}><option value="">{t('选择一句或手动填写','Choose a line or write your own')}</option>{choices.map((c,i)=><option key={i} value={i}>{c.label} · {Array.from(c.text).slice(0,50).join('')}</option>)}</select></label>}
  <div className="pv-choice" aria-label={t('分享栏目','Share topic')}>{([{kind:'truth',label:t('真话','Truth')},{kind:'strength',label:t('长板','Strength')},{kind:'work',label:t('工作探索','Work exploration')}] as const).map(k=><button key={k.kind} type="button" aria-pressed={draft.kind===k.kind} onClick={()=>{setSource('');update('kind',k.kind)}}>{k.label}</button>)}</div>
  <Field label={t('公开短句（单行，最多 180 字符）','Public line (one line, max 180 characters)')} value={draft.text} onChange={v=>update('text',v)} area/><p className="pv-small pv-character-count">{Array.from(draft.text).length} / 180</p>
  <details className="pv-details pv-sticker-picker"><summary>{t('选择贴纸（可选）','Choose a sticker (optional)')} · {sticker?.name[lang]||t('不使用','None')}</summary>
   <p className="pv-small">{t('只作装饰，不代表你的身份或分类。','Decoration only, not your identity or category.')}</p>
   <div className="pv-stickers"><button type="button" aria-pressed={draft.sticker==='none'} onClick={()=>update('sticker','none')}>{t('不使用贴纸','No sticker')}</button>{observers.map(o=><button type="button" key={o.id} aria-pressed={draft.sticker===o.id} onClick={()=>update('sticker',o.id)}><InkCharacter code={o.code} small/><span>{o.name[lang]}</span></button>)}</div>
  </details>
 </div><div className="pv-row"><Btn primary disabled={busy||!draft.text.trim()} onClick={()=>void render()}>{busy?t('正在本机绘制…','Drawing locally…'):t('生成本机预览','Generate local preview')}</Btn></div>
 {error&&<ErrorNotice error={error} t={t}/>}<p className="pv-status" role="status">{status}</p></div>
 <div className="pv-preview" aria-busy={busy}>{preview?<img src={preview.url} alt={t('公开观察卡预览','Public observation card preview')}/>:<div className="pv-preview-empty"><Icon id="cards"/><span>{busy?t('正在绘制','Drawing…'):t('先挑一句话，生成你的卡片','Pick a line and generate your card')}</span></div>}</div>
 <div className="pv-export-approval"><label className="pv-check"><input type="checkbox" disabled={!preview||busy} checked={consent} onChange={e=>{setConsent(e.target.checked);setManual('')}}/>{t('我已检查卡片与公开短句，确认可以分享。','I reviewed the card and public line, and approve sharing them.')}</label>
 <div className="pv-row"><Btn disabled={!ready} onClick={()=>{if(ready&&preview)saveBlob(preview.blob,'BIGE-observation.png')}}>{t('保存 PNG','Save PNG')}</Btn>{!shareRoute&&(!localPreview()||loopback())&&<Btn disabled={!ready} onClick={()=>void copyLink()}>{localPreview()?t('复制本机短链接（仅本机）','Copy local short link (this device only)'):t('复制公开短链接','Copy public short link')}</Btn>}</div>
 {manual&&<label className="pv-field">{t('手动复制公开链接','Copy public link manually')}<textarea value={manual} readOnly onFocus={e=>e.currentTarget.select()}/></label>}</div></div></section>
}
function privateDownload(value:ReportInput){if(value.kind==='structured')saveBlob(new Blob([serializeObservation(value.report)],{type:'application/json'}),'BIGE-private-observation.json');else saveBlob(new Blob([value.text],{type:'text/plain;charset=utf-8'}),'BIGE-private-observation.txt')}
function Workspace({lang}:{lang:Lang}){
 const t=tr(lang),[raw,setRaw]=useState(''),[value,setValue]=useState<ReportInput|null>(()=>isExample()?{kind:'structured',report:clone(observationExamples[lang])}:null),[error,setError]=useState(''),[editing,setEditing]=useState(false),[exportOpen,setExportOpen]=useState(false),[clearConfirm,setClearConfirm]=useState(false),[fileBusy,setFileBusy]=useState(false),[status,setStatus]=useState(''),[example,setExample]=useState(isExample)
 const page=useRef<HTMLDivElement>(null),fileVersion=useRef(0)
 useEffect(()=>{if(example&&!editing){setValue({kind:'structured',report:clone(observationExamples[lang])});setExportOpen(false)}},[lang])
 useEffect(()=>{const restore=(e:PageTransitionEvent)=>{if(e.persisted){fileVersion.current++;setFileBusy(false);setValue(null);setRaw('');setEditing(false);setExportOpen(false);setClearConfirm(false);setExample(false);setStatus('');setError('');history.replaceState(null,'',withLang('/observe',initialLang('workspace')))}};window.addEventListener('pageshow',restore);return()=>window.removeEventListener('pageshow',restore)},[])
 const focusTitle=()=>requestAnimationFrame(()=>page.current?.querySelector<HTMLElement>('h1')?.focus())
 function openShare(){setExportOpen(true);requestAnimationFrame(()=>requestAnimationFrame(()=>{const panel=page.current?.querySelector<HTMLElement>('.pv-export');panel?.scrollIntoView({block:'start'});panel?.querySelector<HTMLElement>('h2')?.focus({preventScroll:true})}))}
 function load(e?:React.FormEvent){e?.preventDefault();setError('');try{const parsed=parseObservation(raw,lang);fileVersion.current++;setFileBusy(false);setValue(parsed);setRaw('');setExample(false);setEditing(false);setExportOpen(false);setStatus('');history.replaceState(null,'',withLang('/observe',lang));focusTitle()}catch(e){setError(t('暂时读不了这份报告。请检查 AI 返回的内容或重新获取，原文仍在输入框内。','Could not read this report. Check the AI response or get a new one; your original input is still here.')+'\n'+message(e))}}
 async function file(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(!f)return;const id=++fileVersion.current;setFileBusy(true);setError('');try{const text=await readObservationFile(f);if(fileVersion.current===id){setRaw(text);setStatus(t('文件已读入本页，请确认后导入。','File loaded into this page. Review then import.'))}}catch(err){if(fileVersion.current===id)setError(t('无法读取本地文件。','Cannot read local file.')+'\n'+message(err))}finally{if(fileVersion.current===id)setFileBusy(false)}}
 function clear(){fileVersion.current++;setValue(null);setRaw('');setError('');setEditing(false);setExportOpen(false);setClearConfirm(false);setExample(false);setFileBusy(false);setStatus(t('已清除本页观察报告和所有公开预览。','This page’s observation and previews are cleared.'));history.replaceState(null,'',withLang('/observe',lang));focusTitle()}
 return <main className="pv-wrap"><div ref={page} className="pv-workspace">
 {!value?<><div className="pv-kicker">{t('只给自己看','PRIVATE IMPORT')}</div><h1 className="pv-page-title" tabIndex={-1}>{t('看看 AI 眼中的你。','See yourself through your AI’s eyes.')}</h1><p className="pv-lead">{t('将你自己的 AI 生成的观察报告粘贴进来。只在本页处理，不会上传。','Paste the observation report your own AI generated. It stays on this page and is not uploaded.')}</p>
 <form className="pv-input-panel" onSubmit={load}><label className="pv-label" htmlFor="pv-raw">{t('AI 观察报告原文','AI observation report')}</label><textarea id="pv-raw" className="pv-import-input" value={raw} onChange={e=>{fileVersion.current++;setFileBusy(false);setRaw(e.target.value);setError('')}} placeholder={t('粘贴 AI 返回的内容…','Paste your AI’s response…')} autoComplete="off" spellCheck={false}/>
 <details className="pv-details"><summary>{t('从本地文件导入','Import a local file')}</summary><label className="pv-label">{t('选择 JSON / TXT','Choose JSON / TXT')}<input type="file" accept=".json,.txt,text/plain,application/json" onChange={e=>void file(e)} disabled={fileBusy}/></label></details>
 {error&&<ErrorNotice error={error} t={t}/>}<div className="pv-row"><button className="pv-primary" type="submit" disabled={!raw.trim()||fileBusy}>{t('打开我的观察报告','Open my observation')}<Icon id="up"/></button><Btn onClick={()=>{fileVersion.current++;setRaw('');setError('');setFileBusy(false);setStatus('')}}>{t('清空输入','Clear input')}</Btn></div><p className="pv-status" role="status">{status}</p></form><div className="pv-row"><a className="pv-textlink" href={withLang('/observe',lang,'example=1')}>{t('先看看虚构示例','Read a fictional sample')}</a><a className="pv-textlink" href={withLang('/',lang)}>{t('还没拿到报告？获取指令','No report yet? Get the prompt')}</a></div></>:<>
 {example&&<div className="pv-sample-flag">{t('虚构示例 · 不是你的报告','FICTIONAL SAMPLE · NOT YOUR REPORT')}</div>}
 {editing&&value.kind==='structured'?<ReportEditor report={value.report} t={t} cancel={()=>setEditing(false)} save={r=>{setValue({kind:'structured',report:r});history.replaceState(null,'',withLang('/observe',lang));setExample(false);setEditing(false);setExportOpen(false);focusTitle()}}/>
 :editing&&value.kind==='text'?<div className="pv-editor pv-input-panel"><h1 className="pv-page-title">{t('编辑报告文字','Edit report text')}</h1><textarea className="pv-import-input" value={raw} onChange={e=>setRaw(e.target.value)}/><div className="pv-row"><Btn primary onClick={()=>{try{setValue(parseObservation(raw,lang));setRaw('');setEditing(false);setExportOpen(false);setError('');focusTitle()}catch(e){setError(t('无法保存修改，请检查内容。','Could not save the edits. Check the content.')+'\n'+message(e))}}}>{t('保存本机修改','Save local changes')}</Btn><Btn onClick={()=>{setRaw('');setEditing(false)}}>{t('取消','Cancel')}</Btn></div>{error&&<ErrorNotice error={error} t={t}/>}</div>
 :value.kind==='structured'?<ReportView report={value.report} t={t} lang={lang} share={!exportOpen?openShare:undefined}/>:<><div className="pv-ticket"><span>{t('私人阅读 / 普通文本','PRIVATE READING / PLAIN TEXT')}</span><span>{t('未结构化 · 证据未知','UNSTRUCTURED · EVIDENCE UNKNOWN')}</span></div><h1 className="pv-report-title" tabIndex={-1}>{t('你的 AI 观察报告','Your AI observation')}</h1><p className="pv-small">{t('保留普通文本原样，BIGE 不擅自解析、推断或虚构证据。','Plain text is retained without interpretation, inference or invented evidence from BIGE.')}</p><p className="pv-prose">{value.text}</p></>}
 {!editing&&<><div className="pv-private-tools pv-print-hide"><button onClick={()=>{if(value.kind==='text')setRaw(value.text);setEditing(true);setExportOpen(false)}}>{t('编辑本机报告','Edit local report')}</button><button onClick={()=>privateDownload(value)}>{t('保存私人报告','Save private report')}</button><button onClick={()=>window.print()}>{t('打印私人报告 / PDF','Print private report / PDF')}</button><button className="pv-danger" onClick={()=>setClearConfirm(true)}>{t('清除本页报告','Clear this report')}</button></div>
 {!exportOpen&&value.kind==='text'&&<div className="pv-row pv-print-hide"><Btn primary onClick={openShare}>{t('制作公开卡片','Create a public card')}<Icon id="up"/></Btn></div>}</>}
 {clearConfirm&&<div className="pv-input-panel pv-print-hide"><p>{t('确认清除本页报告、编辑内容和卡片预览？此前已下载或主动分享的内容无法撤回。','Clear this report, edits and previews? Previously saved or shared copies cannot be recalled.')}</p><div className="pv-row"><Btn primary onClick={clear}>{t('确认清除','Confirm clear')}</Btn><Btn onClick={()=>setClearConfirm(false)}>{t('保留','Keep')}</Btn></div></div>}
 {!editing&&exportOpen&&<SharePanel key={value.kind==='structured'?serializeObservation(value.report):value.text} initial={blankDraft(lang)} lang={lang} choices={value.kind==='structured'?candidates(value.report):[]}/>}
 </>}
 </div></main>
}
function Shared({lang}:{lang:Lang}){
 const t=tr(lang),[draft]=useState<ObservationDraft|null>(()=>{try{return decodeObservationDraft(location.hash)}catch{return null}})
 const sticker=draft?observerById(draft.sticker):null
 return <main className="pv-wrap"><div className="pv-workspace"><div className="pv-kicker">{t('用户选择公开的观察','USER-CHOSEN PUBLIC OBSERVATION')}</div><h1 className="pv-page-title">{t('来自 AI 的观察。','An observation from AI.')}</h1>
 {draft?<><div className="pv-truth"><span className="pv-kicker">{draft.kind==='truth'?t('真话','Truth'):draft.kind==='strength'?t('长板','Strength'):t('工作探索','Work exploration')}</span><blockquote>{draft.text}</blockquote>{sticker&&<figure className="pv-public-sticker"><InkCharacter code={sticker.code} small/><figcaption>{t('自选装饰贴纸','Chosen decoration')} · {sticker.name[lang]}</figcaption></figure>}</div><p className="pv-small">{t('这是用户主动选择分享的短句，不是完整报告，也未经独立核实；不是事实认证或职业结论。','The user chose this line to share. It is not a full report, independently verified fact or career conclusion.')}</p><div className="pv-row pv-shared-cta"><a className="pv-primary" href={withLang('/',lang)}>{t('也问问我的 AI','Ask my own AI')}<Icon id="up"/></a></div><SharePanel initial={draft} lang={lang} shareRoute/></>:<><p className="pv-error" role="alert">{t('无法读取公开短卡，链接可能不完整。','The public card link is invalid or incomplete.')}</p><div className="pv-row pv-shared-cta"><a className="pv-primary" href={withLang('/',lang)}>{t('也问问我的 AI','Ask my own AI')}<Icon id="up"/></a></div></>}</div></main>
}
export default function ObservationApp({route}:{route:Route}){
 const [lang,setLang]=useState<Lang>(()=>initialLang(route)),snapshot=useRef(safeLocation(route,lang))
 useLayoutEffect(()=>{
  function canonicalize(){const next=safeLocation(route,initialLang(route));history.replaceState(null,'',next);return next}
  snapshot.current=canonicalize()
  function refresh(){if(location.pathname.replace(/\/$/,'')!==routePath(route).replace(/\/$/,'')){location.reload();return}const next=canonicalize();if(next!==snapshot.current)location.reload()}
  window.addEventListener('popstate',refresh);window.addEventListener('hashchange',refresh)
  return()=>{window.removeEventListener('popstate',refresh);window.removeEventListener('hashchange',refresh)}
 },[route])
 useEffect(()=>{document.documentElement.lang=lang;document.title=lang==='zh'?'BIGE · AI 真话观察':'BIGE · AI Insights'},[lang])
 function choose(l:Lang){setLang(l);const next=safeLocation(route,l);snapshot.current=next;history.replaceState(null,'',next)}
 return <div className="observation-v4" lang={lang}><Mast lang={lang} choose={choose} route={route}/>{route==='home'?<Home lang={lang}/>:route==='share'?<Shared lang={lang}/>:<Workspace lang={lang}/>}<Footer lang={lang}/></div>
}
