// V2.3 original ink/character visual grammar, applied to the V3 portrait protocol.
// A decorative brand character is fixed by layout, never classified from the user.
import * as QRCode from 'qrcode'
import { validateShareDraft, type ShareDraft } from './portrait'
import { premiumPortraitExamples } from './editorial'

type CardKind='quote'|'cover'
type CardStyle='classic'|'journal'|'feature'
type LongStyle='folio'|'archive'
const W=1080,H=1350
// The exact V2.3 ink system; system fonts, fixed same-origin art, never report-controlled resources.
const ink='#14121b',acid='#deff19',pink='#ff378b',aqua='#22f3df',violet='#6328f8',paper='#faf9f2'
const sans='Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
const display=sans
function makeCanvas(height:number){
 const c=document.createElement('canvas');c.width=W;c.height=height
 const ctx=c.getContext('2d');if(!ctx) throw new Error('Canvas unavailable')
 return {c,ctx}
}
function asBlob(c:HTMLCanvasElement):Promise<Blob>{
 return new Promise((resolve,reject)=>{c.toBlob(b=>b?resolve(b):reject(new Error('PNG export unavailable')),'image/png')})
}
function wrap(ctx:CanvasRenderingContext2D,text:string,maxWidth:number){
 const lines:string[]=[];let line=''
 const units=text.match(/[a-zA-Z0-9]+(?:['’-][a-zA-Z0-9]+)*|[^a-zA-Z0-9]/gu)||[]
 const tokens:string[]=[]
 for(const unit of units){if(tokens.length&&/^[，。！？；：、）》】」』…,.!?;:]$/u.test(unit))tokens[tokens.length-1]+=unit;else tokens.push(unit)}
 for(const token of tokens){
   if(ctx.measureText(line+token).width<=maxWidth){line+=token;continue}
   if(line.trim())lines.push(line.trimEnd());line=''
   if(!token.trim())continue
   for(const ch of Array.from(token)){
     if(ctx.measureText(line+ch).width>maxWidth&&line){lines.push(line);line=''}
     line+=ch
   }
 }
 if(line.trim())lines.push(line.trimEnd())
 return lines
}
function fit(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,w:number,h:number,opt:{max:number,min:number,family:string,weight?:string,leading?:number,balanced?:boolean,centerY?:boolean,measureOnly?:boolean}){
 const leading=opt.leading??1.21
 let size=opt.max,lines:string[]=[],firstFit:number|undefined
 for(;size>=opt.min;size-=2){
   ctx.font=`${opt.weight||'400'} ${size}px ${opt.family}`
   lines=wrap(ctx,text,w)
   if(lines.length*size*leading<=h){
     firstFit??=size
     const widths=lines.map(l=>ctx.measureText(l).width)
     // Avoid an isolated short word/character at either edge of a display headline.
     if(!opt.balanced||lines.length<2||Math.min(...widths)>=Math.max(...widths)*.43)break
   }
 }
 if(size<opt.min&&firstFit!==undefined)size=firstFit
 size=Math.max(size,opt.min);ctx.font=`${opt.weight||'400'} ${size}px ${opt.family}`;lines=wrap(ctx,text,w)
 if(lines.length*size*leading>h)throw new Error('Selected public text does not fit this card. Shorten it and retry.')
 const height=lines.length*size*leading,top=y+(opt.centerY?(h-height)/2:0)
 ctx.textBaseline='top'
 if(!opt.measureOnly)lines.forEach((l,i)=>ctx.fillText(l,x,top+i*size*leading))
 return {height,size,top}
}
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,size:number,family=sans,weight='400'){
 ctx.textBaseline='top';ctx.font=`${weight} ${size}px ${family}`;ctx.fillText(s,x,y)
}
function rect(ctx:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function tilted(ctx:CanvasRenderingContext2D,x:number,y:number,a:number,draw:()=>void){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.transform(1,0,-.08,1,0,0);draw();ctx.restore()
}
function label(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,w:number,h:number,bg:string,fg=ink,angle=-.055){
 tilted(ctx,x,y,angle,()=>{
  rect(ctx,ink,7,8,w,h);rect(ctx,bg,0,0,w,h)
  ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(0,0,w,h)
  ctx.fillStyle=fg;fit(ctx,s,14,8,w-28,h-16,{max:38,min:21,family:sans,weight:'900',leading:1.08,centerY:true})
 })
}
function qrFooter(ctx:CanvasRenderingContext2D,y:number,zh:boolean){
 // The old V2.3 integer q=9 / M / fixed mask 0 QR with true white 4-module quiet zone.
 const qr=QRCode.create('https://bige.life',{errorCorrectionLevel:'M',maskPattern:0}).modules
 const q=9,size=(qr.size+8)*q,x=1020-size,top=y+Math.floor((H-y-size)/2)
 rect(ctx,ink,0,y,W,H-y);rect(ctx,'#494553',54,y,972,2)
 ctx.fillStyle=acid;text(ctx,'bige.life',54,y+45,66,sans,'900')
 ctx.fillStyle=paper;fit(ctx,zh?'让自己的 AI 写一篇人物志。':'Ask your AI to write about you.',54,y+139,x-92,70,{max:43,min:29,family:sans,weight:'700',leading:1.2})
 ctx.fillStyle='#e7e2f0';fit(ctx,zh?'AI 观察作品 · 非心理测验':'AI observation · not an assessment',54,y+220,x-92,55,{max:29,min:23,family:sans,weight:'700',leading:1.16})
 rect(ctx,'#fff',x,top,size,size);ctx.fillStyle=ink
 for(let r=0;r<qr.size;r++)for(let c=0;c<qr.size;c++)if(qr.get(r,c))ctx.fillRect(x+(c+4)*q,top+(r+4)*q,q,q)
}
// Use the actual archived characters, logo, splash and original print silhouette.
// BEIC/BEDA are layout constants only; no profile, type code, score or inferred
// identity is shown or used to choose these brand illustrations.
const assetPaths={logo:'/gen2/logo.svg',splash:'/splash.svg',quote:'/gen2/characters/BEIC.png',cover:'/gen2/characters/BEDA.png',folio:'/gen2/characters/SVDA.png',archive:'/gen2/characters/SEDC.png'} as const
type ArtKind=keyof typeof assetPaths
type Assets={art:HTMLImageElement|null;logo:HTMLImageElement|null;splash:HTMLImageElement|null}
const images=new Map<string,Promise<HTMLImageElement|null>>()
function image(url:string):Promise<HTMLImageElement|null>{
 const existing=images.get(url);if(existing)return existing
 const pending=new Promise<HTMLImageElement|null>(resolve=>{
  const img=new Image();img.referrerPolicy='no-referrer'
  let done=false
  const finish=(result:HTMLImageElement|null)=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;if(!result){img.removeAttribute('src');images.delete(url)}resolve(result)}
  const timer=setTimeout(()=>finish(null),2200)
  img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?img:null)
  img.onerror=()=>finish(null);img.src=url
 })
 images.set(url,pending);return pending
}
async function assets(kind:Exclude<ArtKind,'logo'|'splash'>):Promise<Assets>{
 const path=assetPaths[kind]
 const [art,logo,splash]=await Promise.all([(async()=>await image(path)||await image(path.replace('.png','.svg')))(),image(assetPaths.logo),image(assetPaths.splash)])
 return {art,logo,splash}
}
function printField(ctx:CanvasRenderingContext2D,bg:string,band:number){
 rect(ctx,bg,0,0,W,band+24)
 // The halftone field and offset ink strokes are the original V2.3 poster construction.
 ctx.fillStyle='#14121b28';ctx.beginPath()
 for(let y=0;y<band+100;y+=17)for(let x=y%34?8:0;x<W;x+=17){
  const r=4*Math.max(0,1-Math.abs(y-.37*x-155)/360)
  ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2)
 }
 ctx.fill()
 for(const mirror of [false,true]){
  ctx.save();if(mirror){ctx.translate(W,band);ctx.rotate(Math.PI)}
  ctx.translate(0,band*.65);ctx.fillStyle=ink
  for(let i=0;i<5;i++){ctx.fill(new Path2D('M0 0 L'+(140-i*19)+' -48 L0 16Z'));ctx.translate(0,25)}
  ctx.restore()
 }
}
function slashEdge(ctx:CanvasRenderingContext2D,band:number,h:number){
 ctx.fillStyle=ink;ctx.fill(new Path2D('M0 '+(band+12)+' l130 -22 -35 18 398 -40 -48 16 470 -49 -65 19 230 -22 V'+h+' H0Z'))
}
function sticker(ctx:CanvasRenderingContext2D,art:HTMLImageElement|null,splash:HTMLImageElement|null,mid:number,size:number){
 const left=W/2-size/2,top=mid-size/2
 if(splash){
  const side=size*1.15;ctx.drawImage(splash,W/2-side*.65,mid-side*.51,side*1.3,side*1.02)
 }else{
  // Same ink treatment if the original splash cannot load, not a new character.
  ctx.save();ctx.translate(W/2,mid);ctx.fillStyle=pink;ctx.beginPath()
  for(let i=0;i<24;i++){const a=i*Math.PI/12,r=(i%2?size*.32:size*.55);const x=Math.cos(a)*r,y=Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
  ctx.closePath();ctx.fill();ctx.restore()
 }
 if(!art)return
 // White sticker silhouette, black hard offset shadow, exactly the old share-card method.
 const c=document.createElement('canvas');c.width=c.height=Math.ceil(size)+40
 const mask=c.getContext('2d')!
 const scale=Math.min(size/art.naturalWidth,size/art.naturalHeight),dw=art.naturalWidth*scale,dh=art.naturalHeight*scale,dx=(size-dw)/2,dy=(size-dh)/2
 mask.drawImage(art,20+dx,20+dy,dw,dh);mask.globalCompositeOperation='source-in';mask.fillStyle='white';mask.fillRect(0,0,c.width,c.height)
 ctx.save();ctx.shadowOffsetX=11;ctx.shadowOffsetY=17;ctx.shadowColor=ink;ctx.drawImage(c,left-20,top-20);ctx.restore()
 for(let a=0;a<Math.PI*2;a+=Math.PI/10)ctx.drawImage(c,left-20+Math.cos(a)*11,top-20+Math.sin(a)*11)
 ctx.drawImage(art,left+dx,top+dy,dw,dh)
}
function masthead(ctx:CanvasRenderingContext2D,a:Assets,zh:boolean,watermark?:string){
 tilted(ctx,42,48,-.055,()=>{
  rect(ctx,ink,-5,-12,256,102);rect(ctx,'white',-11,-20,256,102)
  if(a.logo)ctx.drawImage(a.logo,7,-1,216,69)
  else {ctx.fillStyle=ink;text(ctx,'BIGE',16,-2,64,sans,'900')}
 })
 label(ctx,watermark||(zh?'AI 人物志':'AI PORTRAITS'),700,34,321,79,ink,acid,.055)
}
function artCaption(ctx:CanvasRenderingContext2D,a:Assets,zh:boolean,y:number){
 const note=a.art?(zh?'旧版品牌插画 · 非人格判断':'BRAND ART / NOT A TYPE RESULT'):(zh?'插画未加载 · 非人格判断':'ART UNAVAILABLE / NOT A TYPE')
 label(ctx,note,570,y,446,62,pink,ink,-.045)
}
function drawQuote(ctx:CanvasRenderingContext2D,quote:string,zh:boolean,band:number,bottom:number){
 // Retain V2.3's tilted punchline and acid-highlighted closing line.
 tilted(ctx,W/2,band+(bottom-band)/2+15,-.045,()=>{
  const w=938,h=bottom-band-94
  ctx.fillStyle='white'
  const m=fit(ctx,quote,0,0,w,h-18,{max:zh?86:92,min:25,family:display,weight:'900',leading:1.17,balanced:true,measureOnly:true})
  ctx.font='900 '+m.size+'px '+display
  const lines=wrap(ctx,quote,w),step=m.size*1.17
  ctx.textAlign='center';ctx.textBaseline='top'
  lines.forEach((l,i)=>{
   const last=i===lines.length-1,y=-m.height/2-7+i*step+(last&&lines.length>1?15:0)
   // Allow the real ascender metrics and rotated edges breathing room.
   if(last)rect(ctx,acid,-493,y-13,986,step+21)
   ctx.fillStyle=last?ink:'white';ctx.fillText(l,0,y)
  })
 })
}
function coverText(ctx:CanvasRenderingContext2D,selected:ShareDraft,band:number,bottom:number,zh:boolean){
 const hasSub=Boolean(selected.coverSubtitle.trim())
 const sub=hasSub?fit(ctx,selected.coverSubtitle,0,0,938,134,{max:38,min:22,family:sans,weight:'700',leading:1.25,measureOnly:true}):null
 const headOpts={max:zh?91:92,min:27,family:display,weight:'900',leading:1.13,balanced:true}
 const maxHead=bottom-band-85-(sub?sub.height+24:0),head=fit(ctx,selected.coverTitle,0,0,938,maxHead,{...headOpts,measureOnly:true})
 const y=band+37+Math.max(5,(bottom-band-69-head.height-(sub?sub.height+24:0))/2)
 tilted(ctx,70,y,-.035,()=>{
  ctx.fillStyle=pink;fit(ctx,selected.coverTitle,5,6,938,head.height+1,headOpts)
  ctx.fillStyle='white';fit(ctx,selected.coverTitle,0,0,938,head.height+1,headOpts)
  if(sub){rect(ctx,aqua,0,head.height+10,140,5);ctx.fillStyle='white';fit(ctx,selected.coverSubtitle,0,head.height+24,938,sub.height+1,{max:38,min:22,family:sans,weight:'700',leading:1.25})}
 })
}
export async function renderPortraitCard(draft:ShareDraft,kind:CardKind,style:CardStyle='classic'):Promise<Blob>{
 // Unchanged consent/schema boundary: no report body, name, evidence or identity consumed.
 const selected=validateShareDraft(draft),zh=selected.lang==='zh',a=await assets(kind)
 const {c,ctx}=makeCanvas(H);ctx.imageSmoothingQuality='high';ctx.lineJoin='round'
 const bottom=H-326,band=kind==='quote'?578:565
 const bg=style==='journal'?pink:style==='feature'?acid:kind==='quote'?acid:aqua
 printField(ctx,bg,band);sticker(ctx,a.art,a.splash,(band+105)/2-12,Math.min(900,band-85))
 slashEdge(ctx,band,H);masthead(ctx,a,zh)
 label(ctx,zh?(kind==='quote'?'一句真话':'人物封面'):(kind==='quote'?'ONE CANDID TRUTH':'PORTRAIT COVER'),48,band-61,482,79,aqua,ink,-.065)
 artCaption(ctx,a,zh,band-62)
 if(kind==='quote')drawQuote(ctx,selected.quote,zh,band,bottom)
 else coverText(ctx,selected,band,bottom,zh)
 qrFooter(ctx,bottom,zh)
 return asBlob(c)
}

/** Premium is display-only rehearsal; cannot consume a real report or entitlement. */
export async function renderPremiumSampleLongImage(lang:'zh'|'en',style:LongStyle):Promise<Blob>{
 const zh=lang==='zh',archive=style==='archive',sample=premiumPortraitExamples[lang],a=await assets(style)
 const measure=makeCanvas(1).ctx,bodyFont=zh?36:35,leading=1.56,bodyWidth=archive?840:926
 measure.font='400 '+bodyFont+'px '+sans
 const content=[{title:zh?'导语':'LEAD',body:sample.article.lead},...sample.article.sections.map(s=>({title:s.title,body:s.body})),...sample.manual.map(m=>({title:m.title,body:m.action+' '+m.reason})),{title:zh?'编辑手记':'EDITOR’S NOTE',body:sample.article.closing}]
 const chunks=content.map(s=>({title:s.title,lines:wrap(measure,s.body,bodyWidth)}))
 const opening=archive?1450:1160,sectionPad=archive?157:162
 const h=Math.ceil(opening+chunks.reduce((sum,ch)=>sum+sectionPad+ch.lines.length*bodyFont*leading,0)+300)
 if(h>16000)throw new Error('Synthetic sample exceeds safe canvas size')
 const {c,ctx}=makeCanvas(h);ctx.imageSmoothingQuality='high';ctx.lineJoin='round'
 rect(ctx,paper,0,0,W,h)
 const band=archive?905:660,bg=archive?acid:violet
 printField(ctx,bg,band);sticker(ctx,a.art,a.splash,(band+105)/2-10,band-100)
 slashEdge(ctx,band,opening-34)
 masthead(ctx,a,zh)
 label(ctx,zh?(archive?'02 / 档案版':'01 / 人物专刊'):(archive?'02 / ARCHIVE':'01 / FEATURE FOLIO'),48,band-63,482,79,archive?aqua:acid,ink,-.065)
 artCaption(ctx,a,zh,band-62)
 // The subtitle comes from the same synthetic editorial fixture, never inferred
 // from the decorative character. Balance the actual title/subtitle in the ink field.
 const subOpts={max:zh?35:37,min:24,family:sans,weight:'700',leading:1.18}
 const sub=fit(ctx,sample.subtitle,0,0,950,92,{...subOpts,measureOnly:true})
 const titleOpts={max:zh?91:97,min:32,family:display,weight:'900',leading:1.14,balanced:true}
 const titleField=opening-band-237,head=fit(ctx,sample.title,0,0,950,titleField-sub.height-25,{...titleOpts,measureOnly:true})
 const textY=band+68+(titleField-head.height-sub.height-25)/2
 tilted(ctx,64,textY,-.04,()=>{
  ctx.fillStyle=pink;fit(ctx,sample.title,6,7,950,head.height+1,titleOpts)
  ctx.fillStyle='white';fit(ctx,sample.title,0,0,950,head.height+1,titleOpts)
  rect(ctx,archive?aqua:acid,0,head.height+10,145,5)
  ctx.fillStyle='white';fit(ctx,sample.subtitle,0,head.height+25,950,sub.height+1,subOpts)
 })
 label(ctx,zh?'合成预演 · 未实际解锁':'SYNTHETIC PREVIEW · NOT UNLOCKED',54,opening-148,972,77,archive?aqua:acid,ink,-.018)
 let y=opening
 for(let i=0;i<chunks.length;i++){
  const ch=chunks[i],x=archive?120:76,n=String(i+1).padStart(2,'0'),emphasis=!archive&&i%3===0
  rect(ctx,ink,x,y,1080-2*x,3)
  label(ctx,n,x,y+20,68,62,emphasis?pink:archive?aqua:acid,ink,-.05)
  ctx.fillStyle=ink;fit(ctx,ch.title,x+86,y+20,1080-2*x-86,83,{max:40,min:26,family:display,weight:'900',leading:1.12})
  ctx.fillStyle=ink;ctx.font='400 '+bodyFont+'px '+sans;ctx.textBaseline='top';ctx.textAlign='left'
  ch.lines.forEach((l,i)=>ctx.fillText(l,x,y+110+i*bodyFont*leading))
  y+=sectionPad+ch.lines.length*bodyFont*leading
 }
 rect(ctx,ink,0,h-270,W,270)
 label(ctx,zh?'合成预演 · 未实际解锁':'SYNTHETIC PREVIEW · NOT UNLOCKED',54,h-247,972,62,archive?aqua:acid,ink,-.015)
 ctx.fillStyle=acid;text(ctx,'bige.life',54,h-165,58,display,'900')
 ctx.fillStyle=paper;text(ctx,zh?'仅展示版式，不提供高级权益。':'Layout demo only; no premium entitlement.',54,h-87,29,sans)
 return asBlob(c)
}
