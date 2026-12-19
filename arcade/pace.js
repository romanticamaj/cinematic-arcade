// Only new runs read the selector. A suspended run always keeps its own rules.
export const modes=['practice','arcade','expert']
export const titles=['練習','街機','挑戰']
export const rhythmRules=[{hits:32,accuracy:45},{hits:49,accuracy:60},{hits:60,accuracy:75}]
const plans={
 echo:['5 次耐久，慢球練習','接滿 7 球，前壓得雙倍','接滿 9 球，後半改變球路'],
 prism:['90 秒，錯擊不扣秒','60 秒，交替換層可貫穿','32 秒，亮點錯位排列'],
 drift:['船速較慢，採 3 枚礦芯','採 5 枚，放開再接下一索','採 7 枚，切換高低航線'],
 sunward:['穿 1 道門再抵港','穿 2 道門再抵港','3 道全中，限時 53 秒'],
 bloom:['慢速落子，消除 15 顆','消除 24 顆，雙環接力加時','消除 36 顆，落子逐段加速'],
 'night-shift':['追兵減速，脈衝冷卻縮短','收齊 7 枚核心再到出口','急件限時縮短，追兵提早夾擊'],
 tideway:['送 1 盞燈，中島可重生','送 3 盞，逐趟加快水流','急流送 3 盞，只有 3 命'],
 'redline-orbit':['防守時間加長，先勝一局','直拳格擋，重擊閃身，搶兩勝','變化拳序，縮短反擊時間'],
 cloudline:rhythmRules.map(({hits,accuracy},i)=>['只打正拍','雙環擇一','判定更嚴'][i]+'，命中 '+hits+' 拍且準度達 '+accuracy+'%'),
 starfall:['敵火減速，追蹤範圍加大','穿環補血，翻滾甩開敵火','敵艦齊射，翻滾時機更短']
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
