import {coach,paceMenu,recordFor,titles,modeIndex} from '../arcade/pace.js'
import {portrait} from '../arcade/portrait.js'
import {prewarm} from '../arcade/warm.js'
import {flight,flightAxes,tracking} from '../arcade/flight-input.js'
import {locks} from '../arcade/locks.js'
import {Inputs,phaseAfter} from '../arcade/inputs.js'
import {handlePlayFocus} from '../arcade/play-focus.js'
import '../arcade/glass.js'
import {journey} from '../arcade/archive.js'
import {score} from '../arcade/audio.js'
const lesson=journey('starfall'),music=score('starfall')
import {instruments} from './instruments.js'
import {Pilot,incoming,bossNames,powerNames} from './pilot.js'
import * as rules from './pilot.js'
import {laurels} from '../arcade/laurels.js'
import {capture} from '../arcade/share.js'
import {archive} from '../arcade/archive.js'
import {pulseFor,awake} from '../arcade/grip.js'
import {World} from './world.js'
import {TouchFlight} from './touch-flight.js'
const $=s=>document.querySelector(s)
const flightKeys=new Inputs()
let keys=new Set()
const world=new World(),glass=$('#glass'),g=instruments(glass)
const touch=new TouchFlight(() => state==='play', () => { flip=true })
let state='ready',game=new Pilot(effect),best=0,muted=false
let clock=0,prev=0,acc=0,bank=0,w,h,drag=null,flip=false
const choice=paceMenu('starfall',()=>music.ui('select'),()=>{
  menu(phaseAfter(state,'leave'))
  $('#start').focus({preventScroll:true})
})
let mode='arcade'
const suggest=coach(touch.controls,()=>mode)
// Medals, challenge links, the share card and handheld settings, shared with the cabinets.
const honors=laurels({id:'starfall',game:{medals:rules.medals,feats:rules.feats},entry:archive.find(e=>e.id==='starfall'),controls:touch.controls,focus:.7,
  sound:()=>music.ui('select'),snapshot:()=>{try{world.render(game,clock,0,bank,portraits);return capture($('#game'))}catch{return null}}})
function loadBest(){
  best=0
  try{best=Number(localStorage.getItem(recordFor('meridianBest',mode)))||0}catch{}
}
loadBest()
const portraits=portrait(world.scene,[
 {label:'駕駛員',size:8,place(point,camera){
   if(world.jet.visible)world.jet.localToWorld(point.set(0,3,0))
   else point.set(-.55,.045,.6).unproject(camera)
 }},
 {label:'敵方指揮官',size:61,place(point){
   const target=game.enemies.find(e=>e.i===10)||game.enemies[0]
   if(!target)return false
   point.copy(target.p)
 }}
])
// Campaign events borrow existing Foley prints. Every name here exists in soundtrack/cues.json.
const sounds={fire:'fire',kill:'kill',crash:'rock',chip:'chip',dash:'dash',gate:'gate',hit:'damage',shield:'guard',guard:'protect',
  graze:'pass',pickup:'collect',drop:'drop',saucer:'radio',split:'shell',break:'pierce',rock:'rock',clear:'wave',
  perfect:'perfect',boss:'heavy',phase:'critical',burst:'burst',bossdown:'burst',intercept:'counter',dive:'rush',fade:'fade'}
let banner='',bannerUntil=0
function effect(type,p,extra){
  if(sounds[type])music.cue(sounds[type],p?Math.tanh((p.x-game.pos.x)/105):0)
  world.cue(type,p,extra,game)
  const line={boss:'警報　'+bossNames[extra]+'接近',phase:'第 '+extra+' 階段　弱點轉移',bossdown:bossNames[extra]+'擊沉',
    saucer:'神秘母艦出現',pickup:'取得　'+powerNames[extra],perfect:'完美波次',break:'護盾瓦解',
    intercept:'迎擊　雙倍',guard:'護盾抵銷',split:'敵艦分裂'}[type]
  if(line){banner=line;bannerUntil=game.time+(type==='boss'?2.6:1.8)}
  const pulse=type==='hit'?'hurt':type==='kill'||type==='pickup'||type==='bossdown'?'hit':pulseFor(type)
  if(pulse&&state==='play')honors.buzz(pulse)
  if(type==='kill'||type==='chip'||type==='crash')world.burst(p,type==='chip'?14:68)
  if(type==='end'||type==='win')menu('over')
}
// After the final flagship the run is settled as a win. This button resumes the same run without an end.
const endless=document.createElement('button')
endless.id='endless';endless.type='button';endless.textContent='繼續無盡模式';endless.hidden=true
$('#start').after(endless)
endless.onclick=()=>{
  if(!game.hold)return
  honors.leave()
  game.proceed();state='pause';start()
}
function menu(next){
  choice.disarm();suggest()
  const wasLocked=touch.locked
  const restoreLock=next==='pause'||next==='play'&&state==='pause'
  flightKeys.reset();keys.clear();drag=null;flip=false
  if(state==='over'&&next!=='over')honors.leave()
  const ended=next==='over'&&state!=='over'
  state=next
  awake(next==='play')
  touch.show(next==='play')
  if(restoreLock){touch.locked=wasLocked;touch.updateLock()}
  $('main').hidden=next==='play'
  $('main').dataset.phase=next
  $('#notes').open=false
  $('main').scrollTop=0
  $('#description').textContent=next==='ready'?'鎖定敵艦持續射擊，或開啟鎖定再按住衝刺穿過光環，換取六秒雙倍得分。六波艦隊之後是兩艘頭目。':titles[modeIndex(mode)]+' 第 '+game.wave+' 波　 ·　 得分 '+game.score+'　 ·　 最佳 '+Math.max(best,game.score)+'　 ·　 連殺 '+game.maxStreak+'　 ·　 擦彈 '+game.grazes
  $('#pause').disabled=next==='ready'||next==='over'
  $('#pause').ariaLabel=next==='pause'?'Resume':'Pause'
  $('#pause').textContent=next==='pause'?'繼續':'暫停'
  if(next==='play')return
  lesson.hide()
  if(next==='pause')music.pause()
  if(next==='over')music.finish(game.won)
  endless.hidden=!(next==='over'&&game.hold)
  $('h1').textContent={pause:'遊戲暫停',over:game.won?'子午線守住了':'航程結束',ready:'Starfall Meridian'}[next]
  $('#start').textContent=({pause:'繼續遊戲',over:'再玩一次',ready:'開始遊戲'}[next])
  if(ended)honors.finish({won:!!game.won,score:game.score,mode},game.facts?.()||{})
}
function start(){
  if(state!=='pause'){
    mode=choice.active();loadBest()
    inputHintUntil=bannerUntil=0;lesson.reset();game=new Pilot(effect,mode);for(const a of world.debris)a.life=0;bank=acc=0
  }
  prev=performance.now()
  music.start(game.time,state==='pause')
  document.activeElement.blur();menu(phaseAfter(state,'start'));resize()
}
$('#start').onclick=start
$('#pause').onclick=()=>state==='pause'?start():menu('pause')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#sound').onclick=()=>{
  muted=!muted
  music.mute(muted)
  $('#sound').textContent=muted?'開聲':'靜音'
  $('#sound').ariaLabel=muted?'Unmute sound':'Mute sound'
}
$('#view').onclick=()=>{
  music.ui('select')
  world.chase=!world.chase
  $('#seat').hidden=world.chase
  $('#view').textContent=world.chase?'座艙':'追尾'
}
let resume=false
$('#help').onclick=()=>{
  resume=state==='play'
  if(resume)menu('pause')
  $('dialog').showModal()
}
$('#close').onclick=()=>$('dialog').close()
$('dialog').onclose=()=>{if(resume&&!document.hidden)start();resume=false}
document.addEventListener('click',e=>{
  if(e.detail&&e.target.closest('button'))e.target.closest('button').blur()
})
onkeydown=e=>{
  if(portraits.open)return
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.code
  // A share or settings sheet owns the keyboard, including Space and Enter in the name field.
  const sheet=document.querySelector('dialog[open]')
  if(sheet&&sheet!==$('dialog'))return
  if($('dialog').open){if(k==='KeyH')$('dialog').close();return}
  if((k==='Enter'||k==='Space')&&document.activeElement.matches('button,summary,a'))return
  if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
  if(e.repeat)return
  const action={KeyV:'view',KeyP:'pause',Escape:'pause',KeyF:'full',KeyH:'help',KeyM:'sound'}[k]
  if(action){$('#'+action).click();return}
  if((k==='Enter'||k==='Space')&&state!=='play'){start();return}
  if(state==='play'&&flight[k]){flightKeys.down(k,flight[k]);if(flight[k]==='roll')flip=true}
}
onkeyup=e=>flightKeys.up(e.code)
handlePlayFocus(touch.controls,()=>{
  resume=false
  if(state==='play')menu(phaseAfter(state,'hide'))
},()=>{flightKeys.reset();keys.clear();drag=null;flip=false})
$('#game').onpointerdown=e=>{
  if(state!=='play'||e.pointerType==='touch'||drag)return
  e.target.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:0,pitch:0}
}
$('#game').onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const limit=x=>Math.max(-1,Math.min(1,x/(Math.min(w,h)*.18)))
  drag.yaw=limit(e.clientX-drag.x);drag.pitch=limit(drag.y-e.clientY)
}
$('#game').onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
const key=k=>Number(keys.has(k))
function controls(dt){
  keys=flightKeys.sample(dt)
  const buttons=touch.inputs.sample(dt)
  const stick=touch.steering ? touch : touch.flick||drag
  if(dt>0){touch.unsampled=false;touch.flick=null}
  return flightAxes(keys,buttons,stick,touch.locked,flip)
}
let density
function resize(){
  const width=glass.clientWidth,height=glass.clientHeight
  if(!width||!height||w===width&&h===height&&density===devicePixelRatio)return
  w=width;h=height;density=devicePixelRatio
  g.resize(w,h)
  world.resize(w,h)
}
new ResizeObserver(resize).observe(glass)
addEventListener('resize',resize)
matchMedia('(orientation: portrait)').addEventListener('change',()=>{
  flightKeys.reset();keys.clear()
  const lock=touch.locked
  touch.reset();touch.locked=lock;touch.updateLock()
  drag=null;flip=false
})
function hud(){
  if(state==='play'&&game.score>best){best=game.score;try{localStorage.setItem(recordFor('meridianBest',mode),String(best))}catch{}}
  for(const [sel,n,size] of [['#points',game.score,6],['#best',best,6],['#wave',game.wave,2]]){
    const s=String(n).padStart(size,'0')
    if($(sel).textContent!==s)$(sel).textContent=s
  }

  const {cam}=world,mid=w/2,cy=h/2,cyan='#cce7dc',amber='#ffcf79'
  const unit=Math.max(11,Math.min(w*.026,h*.017))
  const text=(s,x,y,c=cyan)=>g.text(s,x,y,c,unit)
  const line=(x,y,a,b,c=cyan,d=1.5,opacity=1)=>g.line(x,y,a,b,c,d,opacity)
  if(state==='pause'||state==='over')g.rect(0,0,w,h,'#06121e',.69)
  const target=game.route||game.focus()
  const scene=game.intro>0&&!world.steady.matches
  if($('#seat').hidden!==(world.chase||scene))$('#seat').hidden=world.chase||scene
  if(state==='play'&&game.boss&&!game.boss.dead){
    // Flagship hull bar: amber while the weak point is exposed, steel while it is shut.
    const b=game.boss,bw=Math.min(w*.56,420),bx=mid-bw/2,by=h*.135,left=b.core?b.core.hp/b.max:0
    g.rect(bx-3,by-3,bw+6,12,'#0a2031',.85)
    g.rect(bx,by,bw*left,6,b.open?'#ffb347':'#8fa4c8')
    for(const k of b.marks)g.rect(bx+bw*k-1,by-3,2,12,'#06121e')
    text(b.name+'　'+b.phase+' / '+b.phases+'　'+(b.open?'弱點外露':game.enemies.some(e=>e.kind==='pod')?'先毀砲塔':'裝甲閉合'),mid,by-6,b.open?amber:cyan)
  }
  if(state==='play'&&scene&&bannerUntil>game.time)text(banner,mid,h*.29,amber)
  if(state==='play'&&!scene){
    if(game.streak>0)text('連擊 '+game.streak+'　×'+game.mult().toFixed(2)+'   /   '+(game.streak%3===0?(mode==='expert'?'回充':'修復'):game.window.toFixed(1)+'s'),mid,h*.21,amber)
    const kit=[game.spread>0&&'散射 '+game.spread.toFixed(0),game.rapid>0&&'速射 '+game.rapid.toFixed(0),game.guard>0&&'護盾',game.grazes>0&&'擦彈 '+game.grazes].filter(Boolean).join('　')
    if(kit)text(kit,mid,h*.25,'#9dff8a')
    if(target){
      const v=target.p.clone().project(cam)
      const x=mid+v.x*mid,y=cy-v.y*cy
      if(v.z<1&&v.z>0&&x>25&&x<w-25&&y>h*.09&&y<h*.72){
        const size=Math.max(14,Math.min(60,22*h/target.p.distanceTo(game.pos)))
        for(const a of [-1,1])for(const b of [-1,1]){
          line(x+size*a,y+size*b,x+.65*size*a,y+size*b,amber)
          line(x+size*a,y+size*b,x+size*a,y+.65*size*b,amber)
        }
      }else{
        const d=cam.worldToLocal(target.p.clone())
        const a=Math.atan2(-d.y,d.x)
        const dx=mid+Math.cos(a)*w*.29,dy=cy+Math.sin(a)*h*.17
        const u=Math.cos(a),v=Math.sin(a)
        for(const k of [-7,7])line(dx-8*u-k*v,dy-8*v+k*u,dx+3*u,dy+3*v)
        text(game.route?'光環':'艦隊',dx,dy+23)
      }
    }
    world.drawSight(h,game.charge,game.route)
    if(game.boost){
      for(let i=0;i<38;i++){
        const a=i*2.4,f=(i*.38+clock*1.8)%1
        const x=Math.cos(a)*w,y=Math.sin(a)*h
        line(mid+x*(.23+.45*f),cy+y*(.23+.45*f),mid+x*(.25+.5*f),cy+y*(.25+.5*f),'#defaff',1,.47)
      }
    }
    const edge=Math.abs(game.pos.x)>1260||Math.abs(game.pos.z)>1500||Math.abs(game.pos.y-160)>920
    const danger=incoming(game)
    const warning=danger<Infinity&&game.immune<danger
    suggest(warning&&danger<.52&&game.dash<=0?'roll':game.time<4&&!touch.locked&&!touch.steering&&!key('lock')?'lock':'')
    const evade=game.dash>0?'敵火接近，移動閃避':danger<.52?'現在翻滾':'敵火接近'
    const hint=warning?evade:edge?'返回航道':bannerUntil>game.time?banner:game.delay>0?'清空艦隊':game.hit>0?'受損':inputHintUntil>game.time?inputHint:game.route?'穿環導航':game.charge>0?'雙倍得分　'+game.charge.toFixed(1)+' 秒':game.travel<10?game.pattern:tracking(keys,touch.steering||drag,touch.locked)?'追蹤':game.boost?'衝刺':key('drift')?'漂移':''
    if(hint)text(hint,mid,h*.29,warning?'#ff9671':amber)
  }
  const compact=w<700&&w>h
  const y=h*(compact?.8:.692)
  for(const s of [-1,1]){
    const x=mid+s*w*(compact?.148:.245),r=compact?37:Math.max(44,w*.045),n=s<0?game.health:game.energy
    g.rect(x-r-8,y-unit*2.8,2*r+16,unit*2.8+16,'#0a2031',.85)
    text((s<0?'船體　':'推力　')+Math.round(n)+'%',x,y,n<24?'#ff7951':cyan)
    line(x-r,y+8,x+r,y+8,'#071929',5)
    line(x-r,y+8,x-r+2*r*n/100,y+8,s<0?cyan:amber,3)
    text(s<0?Math.round(game.vel.length())+' m/s':'餘艦　'+game.enemies.length,x,y-1.6*unit,'white')
  }
  if(!world.chase){
    const ry=h*(w<=h?.918:.891)
    for(const p of game.enemies.map(e=>e.p)){
      const a=cam.worldToLocal(p.clone())
      const f=Math.max(340,Math.hypot(a.x,a.z))
      g.rect(mid+a.x/f*w*.047-2,ry+a.z/f*h*.066-2,4,4,p===target?.p?cyan:'#ff6045')
    }
  }
  if(game.hit>0)g.rect(0,0,w,h,'#ff3700',game.hit*.36)
  g.flush()
}
let inputHint='',inputHintUntil=0
function frame(now){
  const dt=Math.min(.09,(now-prev)/1000);prev=now
  if(state==='play'){
    acc+=dt
    const input=controls(Math.floor(acc*120)/120)
    const reason=(input.flip&&locks.roll({cool:game.dash>0}))||
      (input.boost&&locks.thrust({empty:game.energy<=0,exhausted:game.exhausted}))
    if(reason&&inputHintUntil<=game.time){music.cue('blocked');inputHint=reason;inputHintUntil=game.time+.6}
    while(acc>=1/120){
      game.step(1/120,input);flip=input.flip=false;acc-=1/120
    }
    if(game.kills>=2&&lesson.unlock())music.cue('unlock')
    bank+=((input.side*.55+input.yaw)-bank)*(1-Math.exp(-dt*5))
    if(state==='play')music.tick(game.time,game.boss?1:Math.max(0,1-game.enemies.length/game.total),{
      speed:game.vel.length()/340,track:input.track,boost:game.boost,
      route:game.route,clear:game.delay>0,brake:input.brake,boss:!!game.boss
    })
  }
  const delta=state==='pause'?0:dt
  clock+=delta
  world.render(game,clock,delta,bank,portraits);hud()
  requestAnimationFrame(frame)
}
resize();menu('ready');$('#start').disabled=false;requestAnimationFrame(frame)
// Flagships, generators and pickups stay hidden until their wave. Compile their shaders during the menu
// so neither the launch nor a boss entrance stalls a frame.
for(let k=0;k<16;k++)setTimeout(()=>{if(state==='ready')try{prewarm(world.r,world.scene,world.cam,()=>world.render(game,clock,0,bank,portraits))}catch{}},k<4?k*600:k*1500)



