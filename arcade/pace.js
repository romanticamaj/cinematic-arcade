// Only new runs read the selector. A suspended run always keeps its own rules.
export const modes=['practice','arcade','expert']
export const titles=['練習','街機','挑戰']
export const rhythmRules=[{hits:52,accuracy:45},{hits:100,accuracy:60},{hits:210,accuracy:75}]
const plans={
 echo:['三幕：直球、曲球，再剝 10 片光圈，5 次耐久','四幕：加入分裂球，前壓對 18 片光圈一次剝兩片','四幕：曲球開局，反相球翻面，光圈 20 片'],
 prism:['外環、鏡環與 4 血核心，錯擊不扣秒','四環：鉚釘外殼、哨環守衛，核心 8 血會長封殼','32 秒起跳：守衛提早巡邏，暗環只照三面，核心 10 血'],
 drift:['兩區加逃脫，送進 4 枚礦芯','三區含衝壓與旋臂，送進 8 枚再逃出','四區加飄移熔渣，送進 14 枚，熔流更快'],
 sunward:['三段公路穿 1 道門，對手只在終點前現身','四段含雨幕陣風，穿 2 道門','五段含雨幕與夜幕對向車，穿 3 道門並搶在對手前進港'],
 bloom:['四個花期，慢速落子，開兩個花苞','五個花期含爆晶與灰晶，開四個花苞','六個花期會落灰結冰，六苞各開兩次'],
 'night-shift':['兩層 10 枚核心，倒數只算獎金','三層 19 枚核心，頂樓總管與封鎖倒數','四層 27 枚核心，四架追兵與停電層'],
 tideway:['三趟含朽木與潮汐，5 命，岸地可重生','四趟，最後一趟暴風，4 命','五趟含夜潮與暴風，朽木沉得快，只有 3 命'],
 'redline-orbit':['兩戰天梯，防守時間加長','三戰天梯，頭目半血暴走','四戰含熔核形態，假動作更多'],
 cloudline:rhythmRules.map(({hits,accuracy},i)=>['三段曲只打正拍','四段曲加入滑軌與半拍','五段曲含疾速安可'][i]+'，命中 '+hits+' 拍且準度達 '+accuracy+'%'),
 starfall:['小編隊六波，頭目弱點常開','六波兩頭目，弱點會開合','首波即包抄，多一場總攻擊']
}
export const modeIndex=mode=>modes.includes(mode)?modes.indexOf(mode):1
export const recordFor=(key,mode)=>mode==='arcade'?key:key+'.'+mode
export const plan=(id,mode)=>plans[id][modeIndex(mode)]
export const chooseMode=(phase,current,mode)=>
 (phase==='ready'||phase==='over')&&modes.includes(mode)?mode:current
export const exitAction=(phase,armed)=>phase==='pause'?(armed?'leave':'confirm'):'ignore'
// A cue only paints the control. It never calls press or changes the hit area.
// Practice shows opportunities. Arcade only prompts an immediate defence.
export function coach(root,getMode){
 let painted=''
 const urgent=new Set(['roll','parry','dodge','pulse'])
 return function suggest(keys=''){
   const mode=getMode()
   const next=mode==='practice'||mode==='arcade'&&urgent.has(keys)?keys:''
   if(next===painted)return
   painted=next
   const lit=next.split(' ')
   for(const el of root.querySelectorAll('button')){
     const key=el.dataset.key||el.dataset.action||(el.id==='touch-lock'?'lock':null)
     el.toggleAttribute('data-guide',!!key&&lit.includes(key))
   }
 }
}
export function paceMenu(id,selectSound,onLeave){
 const menu=document.getElementById('menu')
 const manual=document.createElement('a')
 manual.id='playtest'
 manual.textContent='試玩手冊'
 manual.href=(location.protocol==='file:'?'https://romanticamaj.github.io/cinematic-arcade/':'')+'playtest.html#'+id
 manual.target='_blank';manual.rel='noopener'
 document.querySelector('#notes nav').append(manual)
 const group=document.createElement('div')
 group.className='pace'
 group.setAttribute('role','group')
 group.setAttribute('aria-label','遊戲難度')
 const note=document.createElement('span')
 note.id='paceNote';note.setAttribute('aria-live','polite')
 let selected='arcade'
 const buttons=modes.map((mode,i)=>{
   const b=document.createElement('button')
   b.type='button'
   b.textContent=titles[i]
   b.dataset.mode=mode
   b.onclick=()=>{
     const next=chooseMode(menu.dataset.phase,selected,mode)
     if(next!==selected){choose(next);selectSound()}
   }
   group.append(b)
   return b
 })
 function choose(mode){
   selected=mode
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
   note.textContent=plan(id,mode)
 }
 choose(selected)
 group.append(note)
 document.getElementById('description').after(group)
 const leave=document.createElement('button')
 leave.type='button'
 leave.id='endRun'
 leave.setAttribute('aria-live','polite')
 leave.title='結束本局，回到難度選單'
 let timer,armedAt
 function disarm(){
   clearTimeout(timer)
   armedAt=null
   leave.textContent='結束本局'
   leave.removeAttribute('data-confirm')
 }
 leave.onkeydown=e=>{if(e.repeat)e.preventDefault()}
 leave.onclick=()=>{
   const action=exitAction(menu.dataset.phase,armedAt!==null)
   if(action==='confirm'){
     selectSound()
     armedAt=performance.now()
     leave.textContent='確認結束'
     leave.toggleAttribute('data-confirm',true)
     timer=setTimeout(disarm,4000)
   }else if(action==='leave'&&performance.now()-armedAt>=300){
     disarm();selectSound();onLeave()
   }
 }
 document.getElementById('start').after(leave)
 disarm()
 return {active:()=>selected,disarm}
}
