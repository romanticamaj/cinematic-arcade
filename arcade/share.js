// The result card is painted on a 2D canvas from the last rendered frame.
// Medals and ornaments are vector strokes. No emoji, no remote fonts.
import {titles,modeIndex} from './pace.js'
import {tierNames} from './merit.js'
export const cardSize={width:1080,height:1350}
const metal=[['#f0b78a','#a8623a'],['#f1f5fa','#8d9aab'],['#ffe7a3','#c98f24']]
const number=n=>Number(n).toLocaleString('en-US')
function cover(ctx,image,x,y,w,h,focus=.5){
 const iw=image.naturalWidth||image.videoWidth||image.width,ih=image.naturalHeight||image.videoHeight||image.height
 if(!iw||!ih)return false
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale
 ctx.drawImage(image,(iw-sw)*focus,(ih-sh)/2,sw,sh,x,y,w,h)
 return true
}
export function drawMedal(ctx,x,y,r,tier){
 const [light,dark]=metal[tier]
 ctx.save()
 ctx.translate(x,y)
 for(const side of [-1,1]){
   ctx.beginPath()
   ctx.moveTo(side*r*.18,r*.5);ctx.lineTo(side*r*.82,r*1.95);ctx.lineTo(side*r*.42,r*1.72);ctx.lineTo(side*r*.2,r*2.08);ctx.lineTo(-side*r*.1,r*.7)
   ctx.closePath();ctx.fillStyle=side<0?'#b6483a':'#d86a4c';ctx.fill()
 }
 const g=ctx.createLinearGradient(-r,-r,r,r)
 g.addColorStop(0,light);g.addColorStop(1,dark)
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill()
 ctx.lineWidth=r*.07;ctx.strokeStyle='#fff6dcb0';ctx.beginPath();ctx.arc(0,0,r*.78,0,Math.PI*2);ctx.stroke()
 ctx.fillStyle='#12233599'
 ctx.beginPath()
 for(let i=0;i<10;i++){
   const a=-Math.PI/2+i*Math.PI/5,d=r*(i%2?.24:.56)
   ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d)
 }
 ctx.closePath();ctx.fill()
 ctx.restore()
}
function fit(ctx,text,max,size,font){
 let px=size
 do{ctx.font=font(px);px-=2}while(ctx.measureText(text).width>max&&px>18)
 return px+2
}
function wrap(ctx,text,max,lines){
 const out=[]
 let line=''
 for(const ch of [...text]){
   if(ch==='\n'||ctx.measureText(line+ch).width>max){out.push(line);line=ch==='\n'?'':ch}
   else line+=ch
 }
 if(line)out.push(line)
 if(out.length>lines){out.length=lines;out[lines-1]=out[lines-1].slice(0,-1)+'…'}
 return out
}
// data: {image,focus,plate,year,title,name,score,mode,tier,won,feats,featTotal,rival,result,day,signature,url}
export function paint(canvas,data){
 const {width:W,height:H}=cardSize
 canvas.width=W;canvas.height=H
 const ctx=canvas.getContext('2d')
 const sans='"Space Grotesk",Space,"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif'
 const serif='"Times New Roman","Songti TC","PMingLiU","Noto Serif TC",serif'
 ctx.fillStyle='#102030';ctx.fillRect(0,0,W,H)
 const top=780
 let drawn=false
 try{drawn=!!data.image&&cover(ctx,data.image,0,0,W,top,data.focus??.5)}catch{}
 if(!drawn){
   const sky=ctx.createLinearGradient(0,0,W,top)
   sky.addColorStop(0,'#27506b');sky.addColorStop(.6,'#d98a5b');sky.addColorStop(1,'#f3c98b')
   ctx.fillStyle=sky;ctx.fillRect(0,0,W,top)
 }
 const fade=ctx.createLinearGradient(0,top-330,0,top)
 fade.addColorStop(0,'#10203000');fade.addColorStop(1,'#102030')
 ctx.fillStyle=fade;ctx.fillRect(0,top-330,W,331)
 const shade=ctx.createLinearGradient(0,0,0,190)
 shade.addColorStop(0,'#071523c0');shade.addColorStop(1,'#07152300')
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,190)
 const cream='#fff5dc',accent=data.accent||'#f7d492',pad=72
 ctx.textBaseline='alphabetic'
 ctx.fillStyle=cream;ctx.font='700 30px '+sans
 ctx.fillText('Cinematic Arcade',pad,86)
 ctx.textAlign='right';ctx.font='700 24px '+sans
 ctx.fillText('PLATE '+data.plate+'　───　'+data.year,W-pad,84)
 ctx.textAlign='left'
 // Title block
 const titleSize=fit(ctx,data.title,W-pad*2,132,px=>'italic 400 '+px+'px '+serif)
 ctx.font='italic 400 '+titleSize+'px '+serif
 ctx.fillStyle=cream;ctx.shadowColor='#071523a0';ctx.shadowBlur=18
 ctx.fillText(data.title,pad-4,top-58)
 ctx.shadowBlur=0
 ctx.font='600 38px '+serif;ctx.fillStyle=cream
 ctx.fillText(data.name+'　／　'+titles[modeIndex(data.mode)]+'模式',pad,top+18)
 // Score
 ctx.fillStyle=accent;ctx.font='700 26px '+sans
 ctx.fillText(data.won?'過關得分':'本局得分',pad,top+112)
 const scoreText=number(data.score)
 const scoreSize=fit(ctx,scoreText,W-pad*2-(data.tier>=0?250:0),190,px=>'700 '+px+'px '+sans)
 ctx.font='700 '+scoreSize+'px '+sans;ctx.fillStyle=cream
 ctx.fillText(scoreText,pad-6,top+112+scoreSize*.86)
 if(data.tier>=0){
   drawMedal(ctx,W-pad-92,top+150,78,data.tier)
   ctx.textAlign='center';ctx.font='700 30px '+sans;ctx.fillStyle=metal[data.tier][0]
   ctx.fillText(tierNames[data.tier],W-pad-92,top+358)
   ctx.textAlign='left'
 }
 // Lines under the score
 let y=top+330
 ctx.font='500 34px '+sans;ctx.fillStyle=cream
 const lines=[]
 if(data.rival&&data.result){
   const who=data.rival.name||'挑戰書'
   lines.push(data.result.beaten?'超過 '+who+' 的 '+number(data.rival.score)+' 分':data.result.tied?'與 '+who+' 的 '+number(data.rival.score)+' 分平手':'距離 '+who+' 的 '+number(data.rival.score)+' 分還差 '+number(-data.result.margin))
 }
 if(data.featTotal)lines.push('成就 '+data.feats+' / '+data.featTotal+(data.day?'　·　'+data.day+' 今日展品':''))
 else if(data.day)lines.push(data.day+' 今日展品')
 for(const text of lines.slice(0,2)){
   for(const row of wrap(ctx,text,W-pad*2-(data.tier>=0?230:0),1)){ctx.fillText(row,pad,y);y+=50}
 }
 // Footer
 ctx.fillStyle='#fff4dc66';ctx.fillRect(pad,H-150,W-pad*2,2)
 ctx.fillStyle=cream;ctx.font='600 34px '+serif
 ctx.fillText((data.signature?data.signature+'　下戰帖：':'')+'換你來挑戰',pad,H-92)
 ctx.font='500 24px '+sans;ctx.fillStyle='#fff5dcc8'
 ctx.fillText((data.url||'').replace(/^https?:\/\//,'').replace(/[?&]vs=.*$/,''),pad,H-52)
 // Printed frame
 ctx.strokeStyle='#fff5dc';ctx.lineWidth=6;ctx.strokeRect(21,21,W-42,H-42)
 ctx.strokeStyle='#fff5dc59';ctx.lineWidth=2;ctx.strokeRect(34,34,W-68,H-68)
 return canvas
}
export function toBlob(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('card')),'image/png'))
}
export function loadImage(src){
 return new Promise(resolve=>{
   const image=new Image()
   image.onload=()=>resolve(image)
   image.onerror=()=>resolve(null)
   image.src=src
 })
}
// Copy the WebGL frame right after it is drawn. The drawing buffer is not preserved.
export function capture(source){
 try{
   if(!source?.width||!source?.height)return null
   const copy=document.createElement('canvas')
   const scale=Math.min(1,1600/Math.max(source.width,source.height))
   copy.width=Math.round(source.width*scale);copy.height=Math.round(source.height*scale)
   copy.getContext('2d').drawImage(source,0,0,copy.width,copy.height)
   return copy
 }catch{return null}
}
export async function copyText(text){
 try{await navigator.clipboard.writeText(text);return true}catch{}
 try{
   const area=document.createElement('textarea')
   area.value=text;area.setAttribute('readonly','');area.style.cssText='position:fixed;opacity:0;inset:0 auto auto 0'
   document.body.append(area);area.select()
   const ok=document.execCommand('copy');area.remove();return ok
 }catch{return false}
}
// Native share with the picture when the browser can, otherwise report what is left to offer.
export async function send({blob,text,url,name}){
 const file=blob&&typeof File==='function'?new File([blob],name,{type:'image/png'}):null
 // A picture the system refuses must not cost the player the plain text share.
 if(file&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],text:text+'\n'+url});return 'shared'}
   catch(error){if(error?.name==='AbortError')return 'cancelled'}
 }
 if(navigator.share){
   try{await navigator.share({text,url});return 'shared'}
   catch(error){if(error?.name==='AbortError')return 'cancelled'}
 }
 return 'manual'
}
export function download(blob,name){
 const a=document.createElement('a'),href=URL.createObjectURL(blob)
 a.href=href;a.download=name;a.hidden=true
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(href),4000)
}
