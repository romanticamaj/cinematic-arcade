// Menu furniture shared by the cabinets and Starfall: medals, feats, challenge
// links, the share sheet and handheld settings. Game rules stay in the games.
import {modes,titles,modeIndex} from './pace.js'
import {award,read,nextGoal,tierNames,judge} from './merit.js'
import {seal,unseal,link,baseUrl,duel,caption,signature,daily,dayKey,logDay,streak,maxName} from './challenge.js'
import {paint,toBlob,loadImage,copyText,send,download,cardSize} from './share.js'
import * as grip from './grip.js'

export const order=['sunward','drift','starfall','night-shift','tideway','echo','prism','bloom','redline-orbit','cloudline']
const number=n=>Number(n).toLocaleString('en-US')
const el=(tag,props={},...children)=>{
 const node=document.createElement(tag)
 for(const [k,v] of Object.entries(props)){
   if(k==='text')node.textContent=v
   else if(k in node&&k!=='list')node[k]=v
   else node.setAttribute(k,v)
 }
 node.append(...children)
 return node
}
function readJson(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function writeJson(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}

export function gripSheet(root,sound=()=>{},onChange=()=>{}){
 let prefs=grip.load()
 grip.apply(prefs,root)
 const sheet=el('dialog',{id:'gripSheet'})
 sheet.setAttribute('aria-labelledby','gripTitle')
 const groups=[
   ['hand','按鍵位置',[['right','右手按鍵'],['left','左手按鍵']]],
   ['size','按鍵大小',[['s','小'],['m','標準'],['l','大']]],
   ['reach','浮動搖桿',[[true,'開'],[false,'關']],'在搖桿旁落指時，搖桿會移到手指下方。'],
   ['haptics','震動回饋',[[true,'開'],[false,'關']],navigator.vibrate?'按鍵、受傷與得分時短震。':'這個瀏覽器不支援震動。']
 ]
 const body=el('div',{className:'gripRows'})
 const paintRows=()=>{
   for(const b of body.querySelectorAll('button[data-field]')){
     b.setAttribute('aria-pressed',String(String(prefs[b.dataset.field])===b.dataset.value))
   }
 }
 for(const [field,label,options,note] of groups){
   const row=el('div',{className:'gripRow',role:'group'})
   row.setAttribute('aria-label',label)
   row.append(el('b',{text:label}))
   const set=el('span')
   for(const [value,text] of options){
     const b=el('button',{type:'button',text})
     b.dataset.field=field;b.dataset.value=String(value)
     b.onclick=()=>{
       prefs=grip.save({...prefs,[field]:value})
       grip.apply(prefs,root);paintRows();sound()
       if(field==='haptics'&&value)grip.buzz('confirm',prefs)
       onChange(prefs)
     }
     set.append(b)
   }
   row.append(set)
   if(note)row.append(el('small',{text:note}))
   body.append(row)
 }
 const full=el('button',{type:'button',id:'gripFull',text:'全螢幕'})
 const canFull=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled)
 full.hidden=!canFull
 full.onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else{
       await document.documentElement.requestFullscreen({navigationUI:'hide'})
       try{await screen.orientation?.lock?.(screen.orientation.type.startsWith('portrait')?'portrait':'landscape')}catch{}
     }
   }catch{}
   full.textContent=document.fullscreenElement?'離開全螢幕':'全螢幕'
 }
 const done=el('button',{type:'button',id:'gripDone',text:'完成'})
 done.onclick=()=>sheet.close()
 sheet.append(el('h2',{id:'gripTitle',text:'操作設定'}),body,el('div',{className:'sheetActions'},full,done))
 sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()})
 document.body.append(sheet)
 paintRows()
 return {
   get prefs(){return prefs},
   open(){sound();sheet.showModal()},
   buzz(kind){return grip.buzz(kind,prefs)}
 }
}

export function laurels({id,game,entry,sound=()=>{},snapshot=()=>null,controls,focus=.5}){
 const menu=document.getElementById('menu'),label=menu.querySelector('.labelText')
 const description=document.getElementById('description'),actions=menu.querySelector('.actions')
 const params=new URLSearchParams(location.search)
 const rival=unseal(id,params.get('vs'))
 // The exhibit is the one this page opened with; a run that ends after midnight still counts for it.
 const today=daily(order)
 const isDaily=params.has('daily')&&today.game===id
 const pace=()=>menu.querySelector('.pace [aria-pressed=true]')?.dataset.mode||'arcade'
 let last=null,shot=null

 // Challenge banner
 const banner=el('p',{id:'rival'})
 banner.hidden=!rival&&!isDaily
 if(rival)banner.textContent='挑戰書　'+(rival.name||'朋友')+'在'+titles[modeIndex(rival.mode)]+'模式拿下 '+number(rival.score)+' 分'
 else if(isDaily)banner.textContent='今日展品　'+today.key+'　'+titles[modeIndex(today.mode)]+'模式'
 description.after(banner)

 // Medal row
 const row=el('div',{id:'laurel'})
 row.setAttribute('aria-live','polite')
 const chips=[0,1,2].map(tier=>{
   const chip=el('i',{className:'medal'})
   chip.dataset.tier=tier
   row.append(chip)
   return chip
 })
 const note=el('span',{id:'laurelNote'})
 row.append(note)
 // Sit beside the difficulty keys when the label is wide enough, on its own line when not.
 const paceNote=menu.querySelector('#paceNote')
 if(paceNote)paceNote.before(row)
 else banner.after(row)

 // Feats inside the notes drawer
 const notes=document.getElementById('notes'),nav=notes.querySelector('nav')
 const featHead=el('p',{id:'featHead'}),featList=el('ul',{id:'feats'})
 nav.before(featHead,featList)
 const trophy=el('a',{id:'trophies',text:'獎章室',href:'trophies.html#'+id})
 const settings=el('a',{id:'gripOpen',text:'操作設定',href:'#',role:'button'})
 nav.append(trophy,settings)
 const sheet=gripSheet(controls,sound)
 settings.onclick=e=>{e.preventDefault();sheet.open()}

 function paintRecord(mode,fresh=[]){
   const record=read(id,game)
   const tier=record.medals[mode]??-1
   chips.forEach((chip,i)=>{
     chip.toggleAttribute('data-earned',i<=tier)
     const need=game.medals?.[mode]?.[i]
     chip.title=tierNames[i]+(need==null?'':' '+number(need)+' 分')
   })
   featHead.textContent='成就 '+record.feats.length+' / '+(game.feats?.length||0)
   featList.replaceChildren(...(game.feats||[]).map(f=>{
     const li=el('li',{},el('b',{text:f.name}),el('span',{text:f.hint}))
     li.toggleAttribute('data-earned',record.feats.includes(f.id))
     li.toggleAttribute('data-fresh',fresh.includes(f.id))
     return li
   }))
   return {record,tier}
 }
 function refresh(){
   const mode=pace()
   const {tier}=paintRecord(mode)
   row.hidden=!game.medals?.[mode]
   const goal=nextGoal(game.medals?.[mode],tier)
   note.textContent=goal?titles[modeIndex(mode)]+'　下一枚 '+goal.name+' '+number(goal.score)+' 分':titles[modeIndex(mode)]+'　三枚獎章到手'
 }
 menu.querySelector('.pace')?.addEventListener('click',()=>queueMicrotask(refresh))

 // Share button and sheet
 const share=el('button',{type:'button',id:'share',text:'分享戰績'})
 share.hidden=true
 actions.append(share)
 const sheetEl=el('dialog',{id:'shareSheet'})
 sheetEl.setAttribute('aria-labelledby','shareTitle')
 const preview=el('img',{id:'sharePreview',alt:'戰績卡預覽',width:cardSize.width,height:cardSize.height})
 const nameInput=el('input',{id:'shareName',type:'text',maxLength:maxName,placeholder:'署名（可不填）',autocomplete:'nickname',enterKeyHint:'done'})
 nameInput.setAttribute('aria-label','署名')
 const status=el('p',{id:'shareStatus'})
 status.setAttribute('aria-live','polite')
 const go=el('button',{type:'button',id:'shareSend',text:'分享'})
 const save=el('button',{type:'button',id:'shareSave',text:'下載圖片'})
 const copy=el('button',{type:'button',id:'shareCopy',text:'複製挑戰連結'})
 const close=el('button',{type:'button',id:'shareClose',text:'關閉'})
 sheetEl.append(
   el('h2',{id:'shareTitle',text:'分享戰績'}),preview,
   el('label',{className:'shareName'},el('span',{text:'署名'}),nameInput),
   el('div',{className:'sheetActions'},go,save,copy,close),status,
   el('small',{id:'shareNote',text:'朋友打開連結會看到你的分數並在同一難度挑戰。分數隨連結傳遞，沒有經過伺服器驗證。'})
 )
 document.body.append(sheetEl)
 sheetEl.addEventListener('click',e=>{if(e.target===sheetEl)sheetEl.close()})
 close.onclick=()=>sheetEl.close()
 try{nameInput.value=signature(localStorage.getItem('arcade.name')||'')}catch{}
 let blob=null,url='',text='',painting=0
 const canvas=document.createElement('canvas')
 async function render(){
   if(!last)return
   const turn=++painting
   // Never leave the previous card attached to the new caption and link.
   blob=null
   const name=signature(nameInput.value)
   const token=seal(id,{mode:last.mode,score:last.score,name})
   url=link(id,token,baseUrl())
   const result=duel(rival&&rival.mode===last.mode?rival:null,last.score)
   const shown=rival&&rival.mode===last.mode?rival:null
   text=caption({name,title:entry.title,score:last.score,mode:last.mode,tier:last.tier,won:last.won,rival:shown,result,day:last.day})
   const image=shot||await loadImage('prints/'+id+'.webp')
   if(turn!==painting)return
   paint(canvas,{
     image,focus:shot?.5:focus,plate:entry.number,year:entry.year,title:entry.title,name:entry.name,
     score:last.score,mode:last.mode,tier:last.tier,won:last.won,feats:last.earned,featTotal:game.feats?.length||0,
     rival:shown,result,day:last.day,signature:name,url,accent:entry.color
   })
   try{blob=await toBlob(canvas)}catch{blob=null}
   if(turn!==painting)return
   if(preview.dataset.href)URL.revokeObjectURL(preview.dataset.href)
   if(blob){preview.dataset.href=preview.src=URL.createObjectURL(blob)}
   sheetEl.dataset.ready=blob?'card':'link'
 }
 let typing
 nameInput.oninput=()=>{
   try{localStorage.setItem('arcade.name',signature(nameInput.value))}catch{}
   clearTimeout(typing);typing=setTimeout(render,180)
 }
 const file=()=>'cinematic-arcade-'+id+'-'+last.score+'.png'
 share.onclick=async()=>{
   sound()
   status.textContent=''
   delete sheetEl.dataset.ready
   sheetEl.showModal()
   await render()
 }
 go.onclick=async()=>{
   const outcome=await send({blob,text,url,name:file()})
   if(outcome==='manual'){
     const copied=await copyText(text+'\n'+url)
     status.textContent=copied?'這個瀏覽器不能直接分享。文字與連結已複製，可以貼給朋友。':'這個瀏覽器不能直接分享，請用下載圖片或複製連結。'
   }else status.textContent=outcome==='shared'?'已送出。':''
 }
 save.onclick=()=>{if(blob){download(blob,file());status.textContent='圖片已下載。'}else status.textContent='圖片還沒準備好。'}
 copy.onclick=async()=>{status.textContent=await copyText(url)?'挑戰連結已複製。':'無法複製，請長按網址手動複製：'+url}

 // Preselect the difficulty a challenge or the daily exhibit asks for.
 const wanted=rival?.mode||(isDaily?today.mode:null)
 if(wanted)queueMicrotask(()=>{menu.querySelector('.pace [data-mode="'+wanted+'"]')?.click();refresh()})
 refresh()

 return {
   rival,today:isDaily?today:null,sheet,refresh,
   buzz:kind=>sheet.buzz(kind),
   // Called once per finished run. Returns short lines for the result label.
   finish(run,facts={}){
     shot=snapshot()
     const outcome=award(id,game,run,facts)
     const lines=[]
     if(outcome.tier>=0)lines.push((outcome.upgraded?'獲得':'')+tierNames[outcome.tier])
     const names=outcome.fresh.map(f=>game.feats.find(x=>x.id===f)?.name).filter(Boolean)
     if(names.length)lines.push('新成就　'+names.join('、'))
     const result=duel(rival&&rival.mode===run.mode?rival:null,run.score)
     if(result)lines.push(result.beaten?'超過'+(rival.name||'挑戰書')+' '+number(result.margin)+' 分':result.tied?'與'+(rival.name||'挑戰書')+'平手':'距離'+(rival.name||'挑戰書')+'還差 '+number(-result.margin)+' 分')
     let day
     if(isDaily&&run.mode===today.mode){
       const log=logDay(readJson('arcade.daily',null),today.key,run.score)
       writeJson('arcade.daily',log)
       day=today.key
       lines.push('今日展品　連續 '+streak(log.days,today.key)+' 天')
     }
     last={...run,tier:outcome.tier,earned:outcome.next.feats.length,day}
     paintRecord(run.mode,outcome.fresh)
     note.textContent=lines.join('　·　')||(run.won?titles[modeIndex(run.mode)]+'　過關':'再試一次，銅章 '+number(game.medals?.[run.mode]?.[0]??0)+' 分')
     share.hidden=!Number.isFinite(run.score)
     sheet.buzz(run.won?'win':'lose')
     return {lines,outcome,result}
   },
   // Leaving the result screen hides the stale share entry.
   leave(){share.hidden=true;last=null;refresh()}
 }
}
export {judge}
