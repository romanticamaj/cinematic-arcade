import '../arcade/glass.js'
import {gallery} from './gallery.js'
import {T} from './stage.js'
import {courier} from './courier.js'
import {orbit} from './redline.js'
import {rhythm} from './cloudline.js'

import {archive,journey} from '../arcade/archive.js'
import {score} from '../arcade/audio.js'
import {echo,prism} from './court.js'
import {drift} from './drift.js'
import {tideway} from './tideway.js'
import {sunward} from './sunward.js'
import {bloom} from './bloom.js'
import {directions} from './terminal.js'

const config = new Map([
 ...[echo,prism,drift,tideway,sunward,bloom].map(game=>[game.art,{game,keys:directions}]),
 ['night-shift', {game:courier, keys:{ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',KeyQ:'turn',KeyV:'map',Space:'pulse',ShiftLeft:'vault',ShiftRight:'vault'}}],
 ['redline-orbit', {game:orbit, keys:{KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',KeyJ:'hit',KeyK:'parry',KeyL:'dodge',Space:'burst'}}],
 ['cloudline', {game:rhythm, keys:{KeyD:'lane0',KeyF:'lane1',KeyJ:'lane2',ArrowLeft:'lane0',ArrowDown:'lane1',ArrowRight:'lane2'}}]
])
const $ = id => document.getElementById(id)
const chosen = config.get(new URLSearchParams(location.search).get('game'))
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
  document.documentElement.style.setProperty('--accent',game.theme)
  const id=new URLSearchParams(location.search).get('game')
  const chapter=archive.find(e=>e.id===id)
  const lesson=journey(id),music=score(game.art)
  $('era').textContent=chapter.year+' · '+chapter.reference+'　/　'+chapter.genre
  $('task').textContent='✦ '+chapter.goal
  $('read').href='./#'+id+'-history'
  $('next').href='./#'+archive[(archive.indexOf(chapter)+1)%archive.length].id
  document.querySelector('header a').href='./#'+id
  if(game.art===id)document.body.style.setProperty('--cover','url('+id+'.jpg)')
  $('title').textContent=game.title
  $('description').textContent=game.description
  $('guide').textContent=game.guide+' 拖曳環視，雙指或滾輪縮放，雙擊復位。'
  $('keys').textContent=game.keys
  const pause=$('pause'), controls=$('controls'), menu=$('menu')
  const renderer=new T.WebGLRenderer({canvas:$('field'),antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.08,120)
  const keyboard=new Map(), pointers=new Map(), buttons=new Map()
  let state='ready',audio,bus,muted=false,elapsed=0,previous=performance.now()

  function changed(id,value) {
    const element=$(id)
    if(element.textContent!==value)element.textContent=value
  }
  const recordKey='arcade.best.'+game.art
  let record=0
  try{record=Number(localStorage.getItem(recordKey))||0}catch{}
  const api={
    learn:()=>lesson.unlock(),
    stats:text=>changed('stats',text),
    cue:text=>changed('cue',text),
    finish(title,description,score){
      if(Number.isFinite(score)){
        const improved=score>record
        record=Math.max(record,score)
        try{localStorage.setItem(recordKey,String(record))}catch{}
        description+=' · '+(improved?'新紀錄':'最佳')+' '+record
      }
      show('over')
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
    cast.open()
  }
  $('closeCast').onclick=()=>{
    cast.close()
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
    if(!['orbit','courier'].includes(game.art))view.yaw=T.MathUtils.clamp(view.yaw,-.42,.42)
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
    keyboard.clear();pointers.clear();touches.clear()
    for(const button of buttons.values())delete button.dataset.held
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
    show('play')
  }

  function togglePause(){if(state==='play')show('pause');else if(state==='pause')start()}
  launch.disabled=false
  launch.onclick=start
  pause.onclick=togglePause
  $('mute').onclick=event=>{
    muted=!muted
    if(bus)bus.gain.value=muted?0:1
    event.currentTarget.setAttribute('aria-pressed',String(muted))
    event.currentTarget.textContent=muted?'開聲音':'靜音'
  }

  const primary=document.createElement('div'), actions=document.createElement('div')
  primary.className=game.art==='courier'||game.art==='tideway'?'pad':game.art==='rhythm'?'cluster rhythm':'cluster'
  actions.className='cluster'
  controls.append(primary)
  if(game.art!=='rhythm') controls.append(actions)
  for(const [action,label,accessible] of game.buttons){
    const button=document.createElement('button')
    button.textContent=label
    button.setAttribute('aria-label',accessible||label)
    buttons.set(action,button)
    const movement=(game.art==='tideway'?['up','left','down','right']:['left','right']).includes(action)
    const group=movement||game.art==='rhythm'?primary:actions
    group.append(button)
    button.addEventListener('pointerdown',event=>{
      if(state!=='play'||event.button!==0)return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId,action)
      button.dataset.held=''
      session.press(action)
    })
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(type,event=>{
        pointers.delete(event.pointerId)
        if(![...pointers.values()].includes(action))delete button.dataset.held
      })
    }
    button.addEventListener('click',event=>{
      if(event.detail===0&&state==='play')session.press(action)
    })
  }

  if(game.art!=='rhythm'&&!game.step){
    const stick=document.createElement('div')
    stick.className='stick'
    stick.innerHTML='<span></span>'
    primary.replaceChildren(stick)
    const knob=stick.firstChild
    let owner=null
    function steer(event){
      if(owner!==event.pointerId)return
      const rect=stick.getBoundingClientRect()
      const x=event.clientX-rect.left-rect.width/2
      const y=game.art!=='courier'?0:event.clientY-rect.top-rect.height/2
      const length=Math.hypot(x,y),scale=Math.min(1,34/length)
      knob.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
      if(length<9){session.throttle=1;pointers.delete(owner);return}
      session.throttle=.32+.68*Math.min(1,(length-9)/25)
      const direction=Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up')
      if(pointers.get(owner)!==direction)session.press(direction)
      pointers.set(owner,direction)
    }
    stick.onpointerdown=event=>{
      if(owner!==null)return
      owner=event.pointerId
      stick.setPointerCapture(owner)
      steer(event)
    }
    stick.onpointermove=steer
    stick.onlostpointercapture=event=>{
      if(owner!==event.pointerId)return
      pointers.delete(owner)
      session.throttle=1
      owner=null
      knob.style.transform=''
    }
  }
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
    const action=keys[event.code]
    if(!action)return
    event.preventDefault()
    if(!keyboard.has(event.code)){
      keyboard.set(event.code,action)
      session.press(action)
    }
  })
  addEventListener('keyup',event=>keyboard.delete(event.code))
  addEventListener('blur',()=>{if(state==='play')show('pause')})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')show('pause')})
  function resize(){
    renderer.setSize(innerWidth,innerHeight,false)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener('resize',resize)
  resize()
  show('ready')
  renderer.setAnimationLoop(now=>{
    const realDelta=Math.max(0,(now-previous)/1000)
    previous=now
    if(cast.visible){cast.render(now/1000);return}
    if(state!=='play')return
    elapsed+=realDelta
    session.yaw=view.yaw
    session.update(Math.min(.08,realDelta),true,new Set([...keyboard.values(),...pointers.values()]),elapsed)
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
    renderer.render(scene,camera)
  })
}
