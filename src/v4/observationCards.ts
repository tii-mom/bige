// V4: the old BIGE ink-card visual system, with a single explicitly public
// observation and an optional user-selected brand sticker. No profile inference.
import * as QRCode from 'qrcode'
import {validateObservationDraft, type ObservationDraft} from './observation.ts'
import {observers} from './observers.ts'

const W=1080,H=1350
const ink='#14121b',acid='#deff19',pink='#ff378b',aqua='#22f3df',paper='#faf9f2'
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
 ctx.fillStyle=paper;fit(ctx,zh?'让你的 AI 说句真话。':'Ask your AI for a candid view.',54,y+139,x-92,70,{max:43,min:29,family:sans,weight:'700',leading:1.2})
 ctx.fillStyle='#e7e2f0';fit(ctx,zh?'AI 观察 · 非人格或职业判定':'AI observation · not a career verdict',54,y+220,x-92,55,{max:29,min:23,family:sans,weight:'700',leading:1.16})
 rect(ctx,'#fff',x,top,size,size);ctx.fillStyle=ink
 for(let r=0;r<qr.size;r++)for(let c=0;c<qr.size;c++)if(qr.get(r,c))ctx.fillRect(x+(c+4)*q,top+(r+4)*q,q,q)
}

// Cache at most five locally decoded assets. The user can switch all sixteen
// stickers; do not retain sixteen high-resolution decoded bitmaps on a phone.
type ImageAssets={art:HTMLImageElement|null;logo:HTMLImageElement|null;splash:HTMLImageElement|null}
const images=new Map<string,Promise<HTMLImageElement|null>>()
function image(url:string):Promise<HTMLImageElement|null>{
 const existing=images.get(url)
 if(existing){images.delete(url);images.set(url,existing);return existing}
 const pending=new Promise<HTMLImageElement|null>(resolve=>{
  const img=new Image();img.referrerPolicy='no-referrer'
  let done=false
  const finish=(result:HTMLImageElement|null)=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;if(!result){img.removeAttribute('src');if(images.get(url)===pending)images.delete(url)}resolve(result)}
  const timer=setTimeout(()=>finish(null),2200)
  img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?img:null)
  img.onerror=()=>finish(null);img.src=url
 })
 images.set(url,pending)
 while(images.size>5){const oldest=images.keys().next().value;if(oldest===undefined)break;images.delete(oldest)}
 return pending
}
// The reporter's content is never used as a URL. The only selectable artwork
// is one member of the fixed local, sixteen-entry observer registry. 'none'
// uses the existing eye-B brand mark only, and never loads a character.
async function assets(selected:ObservationDraft):Promise<ImageAssets>{
 const chosen=selected.sticker==='none'?null:observers.find(o=>o.id===selected.sticker)
 if(selected.sticker!=='none'&&!chosen)throw Error('Unknown observation sticker')
 const art=chosen?'/gen2/characters/'+chosen.code+'.png':'/eye-b.svg'
 const [picture,logo,splash]=await Promise.all([(async()=>await image(art)||(chosen?await image(art.replace('.png','.svg')):null))(),image('/gen2/logo.svg'),image('/splash.svg')])
 return {art:picture,logo,splash}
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
function masthead(ctx:CanvasRenderingContext2D,a:ImageAssets,zh:boolean){
 tilted(ctx,42,48,-.055,()=>{
  rect(ctx,ink,-5,-12,256,102);rect(ctx,'white',-11,-20,256,102)
  if(a.logo)ctx.drawImage(a.logo,7,-1,216,69)
  else {ctx.fillStyle=ink;text(ctx,'BIGE',16,-2,64,sans,'900')}
 })
 label(ctx,zh?'AI 真话观察':'AI CANDID NOTES',700,34,321,79,ink,acid,.055)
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

const themes={
 truth:{zh:'AI 的坦诚观察',en:'A CANDID OBSERVATION',bg:acid},
 strength:{zh:'擅长点观察',en:'OBSERVED STRENGTH',bg:aqua},
 work:{zh:'可尝试的工作方向',en:'WORK IDEAS TO EXPLORE',bg:'#ff70b5'}
} as const

/** Only the explicit reviewed public draft is consumed; not a report or an identity.
 *  No long article, type label, rarity, scoring, real name, evidence or payment.
 */
export async function renderObservationCard(draft:ObservationDraft):Promise<Blob>{
 const selected=validateObservationDraft(draft)
 const zh=selected.lang==='zh',a=await assets(selected),theme=themes[selected.kind]
 const {c,ctx}=makeCanvas(H);ctx.imageSmoothingQuality='high';ctx.lineJoin='round'
 const neutral=selected.sticker==='none',bottom=H-326
 // A brand-only card gives more room to the actual short observation. All
 // sticker selections have the same layout; no layout encodes a user type.
 const band=neutral?465:562
 printField(ctx,theme.bg,band)
 sticker(ctx,a.art,a.splash,(band+105)/2-12,neutral?286:Math.min(900,band-85))
 slashEdge(ctx,band,H);masthead(ctx,a,zh)
 label(ctx,theme[zh?'zh':'en'],48,band-61,482,79,aqua,ink,-.065)
 const note=neutral?(zh?'AI 观察 · 非人格判断':'AI OBSERVATION / NOT A TYPE'):a.art?(zh?'自选贴纸 · 非人格判断':'SELF-SELECTED STICKER / NOT A TYPE'):(zh?'贴纸未加载 · 非人格判断':'STICKER UNAVAILABLE / NOT A TYPE')
 label(ctx,note,570,band-62,446,62,pink,ink,-.045)
 drawQuote(ctx,selected.text,zh,band,bottom)
 qrFooter(ctx,bottom,zh)
 return asBlob(c)
}
