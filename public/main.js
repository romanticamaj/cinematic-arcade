import {flight,flightAxes} from '../arcade/flight-input.js'
import {locks} from '../arcade/locks.js'
import {Inputs,phaseAfter} from '../arcade/inputs.js'
import {handlePlayFocus} from '../arcade/play-focus.js'
import '../arcade/glass.js'
import {journey} from '../arcade/archive.js'
import {score} from '../arcade/audio.js'
const lesson=journey('starfall'),music=score('starfall')
import {instruments} from './instruments.js'
import {Pilot} from './pilot.js'
import {World} from './world.js'
import {TouchFlight} from './touch-flight.js'
const $=s=>document.querySelector(s)
const flightKeys=new Inputs()
let keys=new Set()
const world=new World(),glass=$('#glass'),g=instruments(glass)
const touch=new TouchFlight(() => state==='play', () => { flip=true })
let state='ready',game=new Pilot(effect),best=0,muted=false,audio,mix,engine,hum
let clock=0,prev=0,acc=0,bank=0,w,h,drag=null,flip=false
try{best=Number(localStorage.meridianBest)||0}catch{}
function sound(){
  if(!window.AudioContext)return
  if(!audio){
    audio=new AudioContext()
    mix=audio.createGain();mix.connect(audio.destination);mix.gain.value=muted?0:1
    engine=audio.createOscillator();engine.type='triangle'
    hum=audio.createGain();hum.gain.value=0
    engine.connect(hum).connect(mix);engine.start()
  }
  audio.resume()
}
function tone(f,end,d,type='square'){
  if(!audio||muted)return
  const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
  a.gain.setValueAtTime(.045,t);a.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(a).connect(mix);o.start();o.stop(t+d)
}
function effect(type,p){
  const sounds={gate:[270,1240,.46,'triangle'],fire:[980,90,.18],kill:[240,24,.6,'sawtooth'],chip:[130,45,.17],dash:[100,840,.54,'triangle'],hit:[155,20,.65,'sawtooth'],end:[240,30,1.4]}
  tone(...sounds[type])
  if(type==='kill'||type==='chip')world.burst(p,type==='kill'?68:14)
  if(type==='end')menu('over')
}
function menu(next){
  flightKeys.reset();keys.clear();drag=null;flip=false;state=next
  touch.show(next==='play')
  $('main').hidden=next==='play'
  $('main').dataset.phase=next
  $('#notes').open=false
  $('main').scrollTop=0
  $('#description').textContent=next==='ready'?'鎖定敵艦持續射擊，或開啟鎖定再按住衝刺穿過光環，換取六秒雙倍得分。':'第 '+game.wave+' 波　 ·　 得分 '+game.score+'　 ·　 最佳 '+Math.max(best,game.score)
  $('#pause').disabled=next==='ready'||next==='over'
  $('#pause').ariaLabel=next==='pause'?'Resume':'Pause'
  $('#pause').textContent=next==='pause'?'繼續':'暫停'
  if(next==='play')return
  lesson.hide()
  if(hum)hum.gain.setTargetAtTime(0,audio.currentTime,.05)
  $('h1').textContent={pause:'遊戲暫停',over:'航程結束',ready:'Starfall Meridian'}[next]
  $('#start').textContent=({pause:'繼續遊戲',over:'再玩一次',ready:'開始遊戲'}[next])
}
function start(){
  sound()
  if(state==='over'){inputHintUntil=0;music.reset();lesson.reset();game=new Pilot(effect);world.debris=[];bank=acc=0}
  document.activeElement.blur();menu(phaseAfter(state,'start'));tone(250,900,.4)
}
$('#start').onclick=start
$('#pause').onclick=()=>state==='pause'?start():menu('pause')
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#sound').onclick=()=>{
  muted=!muted
  if(mix)mix.gain.value=muted?0:1
  $('#sound').textContent=muted?'開聲':'靜音'
  $('#sound').ariaLabel=muted?'Unmute sound':'Mute sound'
}
$('#view').onclick=()=>{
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
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.code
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
function resize(){
  w=glass.clientWidth;h=glass.clientHeight
  if(!w||!h)return
  g.resize(w,h)
  world.resize(w,h)
}
new ResizeObserver(resize).observe(glass)
matchMedia('(orientation: portrait)').addEventListener('change',()=>{
  flightKeys.reset();keys.clear()
  const lock=touch.locked
  touch.reset();touch.locked=lock;touch.updateLock()
  drag=null;flip=false
})
function hud(){
  if(game.score>best){best=game.score;try{localStorage.meridianBest=best}catch{}}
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
  if(state==='play'){
    if(game.streak>0)text('連擊 '+game.streak+'   /   '+(game.streak%3===0?'修復':game.window.toFixed(1)+'s'),mid,h*.21,amber)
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
    const mode=inputHintUntil>game.time?inputHint:edge?'返回航道':game.delay>0?'清空艦隊':game.hit>0?'受損':game.route?'穿環導航':game.charge>0?'雙倍得分　'+game.charge.toFixed(1)+' 秒':(key('lock')||touch.locked&&!touch.steering)?'追蹤':game.boost?'衝刺':key('drift')?'漂移':''
    if(mode)text(mode,mid,h*.29,amber)
  }
  const y=h*.692
  for(const s of [-1,1]){
    const x=mid+s*w*.245,r=Math.max(44,w*.045),n=s<0?game.health:game.energy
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
    if(reason){inputHint=reason;inputHintUntil=game.time+.6}
    while(acc>=1/120){
      game.step(1/120,input);flip=input.flip=false;acc-=1/120
    }
    if(game.wave>1||game.enemies.length<=26)lesson.unlock()
    bank+=((input.side*.55+input.yaw)-bank)*(1-Math.exp(-dt*5))
    if(audio&&state==='play'){
      music.tick(audio,mix,game.time,1-game.enemies.length/28)
      engine.frequency.setTargetAtTime(43+game.vel.length()*.35,audio.currentTime,.08)
      hum.gain.setTargetAtTime(.04+game.vel.length()*.00024,audio.currentTime,.07)
    }
  }
  const delta=state==='pause'?0:dt
  clock+=delta
  world.render(game,clock,delta,bank);hud()
  requestAnimationFrame(frame)
}
resize();menu('ready');$('#start').disabled=false;requestAnimationFrame(frame)



