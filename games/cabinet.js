import {Inputs, phaseAfter} from '../arcade/inputs.js'
import {handlePlayFocus} from '../arcade/play-focus.js'
import {echo as oldEcho,prism as oldPrism} from './court.js'
import {drift as oldDrift} from './drift.js'
import {bloom as oldBloom} from './bloom.js'
import {sunward as oldSunward} from './sunward.js'
import {handheld} from './handheld.js'
import '../arcade/glass.js'
import {gallery} from './gallery.js'
import {lens} from './lens.js'
import {T} from './stage.js'
import {courier} from './courier.js'
import {orbit} from './redline.js'
import {rhythm} from './cloudline.js'

import {archive,journey} from '../arcade/archive.js'
import {score} from '../arcade/audio.js'
import {tunnel as echo,vault as prism} from './depth.js'
import {foundry as drift} from './foundry.js'
import {tideway} from './tideway.js'
import {tidal as sunward} from './tidal.js'
import {crystal as bloom} from './crystal.js'
import {bindings} from './bindings.js'

const config = new Map([
 ...[echo,prism,drift,tideway,sunward,bloom].map(game=>[game.art,{game,keys:bindings.directions}]),
 ['night-shift', {game:courier, keys:bindings['night-shift']}],
 ['redline-orbit', {game:orbit, keys:bindings['redline-orbit']}],
 ['cloudline', {game:rhythm, keys:bindings['cloudline']}],
])
const $ = id => document.getElementById(id)
const params=new URLSearchParams(location.search)
const original={echo:oldEcho,prism:oldPrism,drift:oldDrift,sunward:oldSunward,bloom:oldBloom}[params.get('game')]
const chosen=config.get(params.get('game'))
const backup=chosen&&original&&params.has('classic')
if(backup)chosen.game=original
const launch = $('start')
if (!chosen) {
  $('title').textContent='找不到遊戲'
  $('description').textContent='從上方 Cinematic Arcade 返回年代時間軸。'
  launch.hidden=true
} else {
  try { cabinet(chosen) }
  catch (error) {
    console.error(error)
    $('description').textContent='遊戲需要可使用 WebGL 2 的瀏覽器。'
    launch.hidden=true
  }
}

function cabinet({game,keys}) {
  document.title=game.title+' | Cinematic Arcade'
  document.body.dataset.art=game.art
  document.body.toggleAttribute('data-classic',!!backup)
  document.documentElement.style.setProperty('--accent',game.theme)
  const id=new URLSearchParams(location.search).get('game')
  const chapter=archive.find(e=>e.id===id)
  const lesson=journey(id),music=score(game.art)
  const order=['sunward','drift','starfall','night-shift','tideway','echo','prism','bloom','redline-orbit','cloudline']
  const index=order.indexOf(id)
  const print=$('menu')
  print.style.setProperty('--painting','url(prints/'+id+'.webp)')
  print.dataset.id=id
  $('home').href='./#'+id
  $('era').textContent='PLATE '+String(index+1).padStart(2,'0')+'　 ───　 '+chapter.year
  $('work').textContent=chapter.name+'　／　'+chapter.genre
  $('task').textContent=chapter.goal
  $('read').href='archive.html#'+id+'-history'
  $('next').href='./#'+order[(index+1)%order.length]
  const back=document.querySelector('header a')
  back.href='./#'+id
  back.setAttribute('aria-label','回到畫展 · '+chapter.name)
  back.innerHTML='<span>←</span>'+chapter.title

  $('title').textContent=chapter.title
  $('description').textContent=game.description
  if(original){
    const link=document.createElement('a')
    link.textContent=backup?'新版':'初版'
    link.href='cabinet.html?game='+id+(backup?'':'&classic')
    $('read').after(link)
    if(backup){
      $('description').textContent='初版典藏 · '+game.title
      $('task').textContent='經典模式 · 獨立紀錄'
    }
  }
  $('guide').textContent=game.guide
  $('keys').textContent=game.keys
  const pause=$('pause'), controls=$('controls'), menu=$('menu')
  const renderer=new T.WebGLRenderer({canvas:$('field'),antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const draw=lens(renderer)
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.08,120)
  const keyboard=new Inputs(), touchInput=new Inputs(), pointers=new Map()
  let hint='',hintUntil=0
  let state='ready',audio,bus,muted=false,elapsed=0,previous=performance.now()

  function changed(id,value) {
    const element=$(id)
    if(element.textContent!==value)element.textContent=value
  }
  const recordKey=(backup?'arcade.best.':'arcade.orbit.best.')+game.art
  let record=0
  try{record=Number(localStorage.getItem(recordKey))||0}catch{}
  const api={
    learn:()=>{if(!backup)lesson.unlock()},
    stats:text=>{
      const row=$('stats')
      if(row.dataset.value===text)return
      row.dataset.value=text
      row.replaceChildren(...text.split('　').filter(Boolean).map(v=>{
        const cell=document.createElement('span')
        cell.textContent=v
        return cell
      }))
    },
    actionLabel(value){
      const action=controls.querySelector('[data-key=action]')
      if(action&&action.textContent!==value){
        action.textContent=value
        action.setAttribute('aria-label',value)
      }
    },
    feedback(text){hint=text;hintUntil=elapsed+.75;changed('cue',text)},
    cue:text=>changed('cue',elapsed<hintUntil?hint:text),
    finish(title,description,score){
      if(Number.isFinite(score)){
        const improved=score>record
        record=Math.max(record,score)
        try{localStorage.setItem(recordKey,String(record))}catch{}
        description+=' · '+(improved?'新紀錄':'最佳')+' '+record
      }
      show(phaseAfter(state,'finish'))
      changed('title',title)
      changed('description',description)
    },
    tone(frequency,duration,wave='triangle',delay=0,volume=.055){
      if(!audio||muted||state!=='play')return
      const oscillator=audio.createOscillator(),gain=audio.createGain()
      const at=audio.currentTime+delay
      oscillator.type=wave
      oscillator.frequency.value=frequency
      gain.gain.setValueAtTime(0,at)
      gain.gain.linearRampToValueAtTime(volume,at+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
      oscillator.connect(gain).connect(bus)
      oscillator.start(at);oscillator.stop(at+duration+.01)
    }
  }
  const session=game.create({scene,camera,api})
  const cast=gallery(renderer,scene,game.art)
  $('showCast').onclick=()=>{
    menu.hidden=true
    pause.disabled=true
    cast.open()
  }
  $('closeCast').onclick=()=>{
    cast.close()
    pause.disabled=state!=='pause'
    menu.hidden=false
    $('showCast').focus()
  }
  const view={yaw:0,pitch:0,zoom:1}
  const surface=renderer.domElement
  const touches=new Map()
  const span=()=>{
    const [a,b]=touches.values()
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
  }
  surface.onpointerdown=event=>{
    if(state!=='play'||touches.size>=2)return
    surface.setPointerCapture(event.pointerId)
    touches.set(event.pointerId,{x:event.clientX,y:event.clientY})
  }
  surface.onpointermove=event=>{
    const drag=touches.get(event.pointerId)
    if(!drag)return
    if(touches.size===2){
      const old=span()
      drag.x=event.clientX;drag.y=event.clientY
      view.zoom=T.MathUtils.clamp(view.zoom*old/span(),.7,1.25)
      return
    }
    view.yaw+=(event.clientX-drag.x)/innerWidth*3
    if(game.art!=='courier')view.yaw=T.MathUtils.clamp(view.yaw,-.42,.42)
    view.pitch=T.MathUtils.clamp(view.pitch+(event.clientY-drag.y)/innerHeight,-.35,.48)
    drag.x=event.clientX;drag.y=event.clientY
  }
  surface.onlostpointercapture=event=>touches.delete(event.pointerId)
  surface.onwheel=event=>{
    if(cast.visible)return
    view.zoom=T.MathUtils.clamp(view.zoom+event.deltaY*.001,.7,1.25)
  }
  surface.ondblclick=()=>Object.assign(view,{yaw:0,pitch:0,zoom:1})

  function show(next){
    state=next
    menu.dataset.phase=next
    $('notes').open=false
    menu.scrollTop=0
    if(next==='pause')changed('description',$('stats').dataset.value||game.description)
    session.cancelInput?.()
    hintUntil=0;keyboard.reset();pad.reset();touches.clear()
    menu.hidden=next==='play'
    controls.hidden=next!=='play'
    $('keys').hidden=next!=='play'
    pause.disabled=next==='ready'||next==='over'
    pause.textContent=next==='pause'?'繼續':'暫停'
    launch.textContent={ready:'開始遊戲',pause:'繼續遊戲',over:'再玩一次'}[next]||'開始遊戲'
    if(next==='pause')changed('title','遊戲暫停')
    if(next!=='play'){lesson.hide();api.cue('');if(audio)audio.suspend().catch(()=>{})}
  }
  function start(){
    if(state!=='pause'){
      elapsed=0
      Object.assign(view,{yaw:0,pitch:0,zoom:1})
      session.reset()
      music.reset();lesson.reset()
      api.stats('')
    }
    const Context=window.AudioContext||window.webkitAudioContext
    if(Context){
      if(!audio){audio=new Context();bus=audio.createGain();bus.connect(audio.destination)}
      bus.gain.value=muted?0:1
      audio.resume().catch(()=>{})
    }
    previous=performance.now()
    launch.blur()
    show(phaseAfter(state,'start'))
  }

  function togglePause(){if(state==='play')show(phaseAfter(state,'pause'));else if(state==='pause')start()}
  launch.disabled=false
  document.addEventListener('click',e=>{
    if(e.detail)e.target.closest('button')?.blur()
  })
  launch.onclick=start
  pause.onclick=togglePause
  $('mute').onclick=event=>{
    muted=!muted
    if(bus)bus.gain.value=muted?0:1
    event.currentTarget.setAttribute('aria-pressed',String(muted))
    event.currentTarget.textContent=muted?'開聲音':'靜音'
  }

  const available=new Set(game.buttons.map(([key])=>key))
  if(game.art!=='rhythm'){available.add('left');available.add('right')}
  if(game.art==='drift'){available.add('up');available.add('down')}
  const pad=handheld(controls,game,session,pointers,()=>state==='play',touchInput)
  addEventListener('keydown',event=>{
    if(cast.visible){
      if(event.code==='Escape')$('closeCast').click()
      if(event.code==='ArrowRight')$('nextCast').click()
      if(event.code==='ArrowLeft')$('prevCast').click()
      return
    }
    if(event.altKey||event.ctrlKey||event.metaKey)return
    if(event.code==='Escape'||event.code==='KeyP'){
      if(!event.repeat)togglePause()
      return
    }
    if(state!=='play')return
    if(event.code==='Space'&&document.activeElement.matches('button,summary,a'))return
    const action=keys[event.code]
    if(!action||!available.has(action))return
    event.preventDefault()
    if(!event.repeat){
      keyboard.down(event.code,action)
      session.press(action)
    }
  })
  addEventListener('keyup',event=>keyboard.up(event.code))
  handlePlayFocus(controls,()=>{
    if(state==='play')show(phaseAfter(state,'pause'))
  },()=>keyboard.reset())
  function resize(){
    const w=surface.clientWidth,h=surface.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(surface)
  matchMedia('(orientation: portrait)').addEventListener('change',()=>{
    session.cancelInput?.()
    keyboard.reset();pad.reset();touches.clear()
  })
  resize()
  show('ready')
  renderer.setAnimationLoop(now=>{
    const realDelta=Math.max(0,(now-previous)/1000)
    previous=now
    if(cast.visible){cast.render(now/1000);return}
    if(state!=='play')return
    elapsed+=realDelta
    pad.tick(Math.min(.08,realDelta))
    session.yaw=view.yaw
    const dt=Math.min(.08,realDelta)
    session.update(dt,true,new Set([...keyboard.sample(dt),...touchInput.sample(dt)]),elapsed)
    music.tick(audio,bus,elapsed-(game.art==='rhythm'?3:0),session.intensity)
    const pivot=session.pivot
    if(pivot){
      const offset=camera.position.clone().sub(pivot)
      const orbit=new T.Spherical().setFromVector3(offset)
      orbit.theta+=view.yaw
      orbit.phi=T.MathUtils.clamp(orbit.phi+view.pitch,.09,game.art==='courier'?1.22:1.49)
      orbit.radius*=view.zoom
      camera.position.setFromSpherical(orbit).add(pivot)
      camera.lookAt(pivot)
      camera.rotateZ(session.bank||0)
    }
    draw(scene,camera)
  })
}
