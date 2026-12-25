import {frameView,zoomFor,slices} from './view.js'
import {coach,paceMenu,recordFor,titles,modeIndex} from '../arcade/pace.js'
import {stepRepeat} from '../arcade/repeat.js'
import {portrait} from '../arcade/portrait.js'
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
import {prewarm} from '../arcade/warm.js'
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
import {laurels} from '../arcade/laurels.js'
import {capture} from '../arcade/share.js'
import {pulseFor,awake} from '../arcade/grip.js'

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
  $('guide').textContent=game.guide+(backup?'':'　按 C 或畫面上方的視野鍵，切換廣角並回正鏡頭。練習時，青色雙框提示可以按的鍵。')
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
  let state='ready',muted=false,elapsed=0,previous=performance.now()

  function changed(id,value) {
    const element=$(id)
    if(element.textContent!==value)element.textContent=value
  }
  const choice=backup?null:paceMenu(id,()=>music.ui('select'),()=>{
    show(phaseAfter(state,'leave'))
    changed('title',chapter.title)
    changed('description',game.description)
    api.stats('')
    launch.focus({preventScroll:true})
  })
  const honors=backup?null:laurels({id,game,entry:chapter,controls,focus:.7,sound:()=>music.ui('select'),snapshot:()=>{
    // Paint the closing frame now. The loop stops drawing once the run is over.
    try{draw(scene,camera);return capture(renderer.domElement)}catch{return null}
  }})
  let mode='arcade'
  const recordBase=(backup?'arcade.best.':'arcade.orbit.best.')+game.art
  const api={
    get mode(){return mode},
    clock:()=>music.time(elapsed),
    suggest:coach(controls,()=>mode),
    learn:()=>{if(!backup&&lesson.unlock())music.cue('unlock')},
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
    feedback(text,duration=.62,blocked=true){if(blocked)music.cue('blocked');hint=text;hintUntil=elapsed+duration;changed('cue',text)},
    cue(text,priority=false){
      if(priority)hintUntil=0
      changed('cue',elapsed<hintUntil?hint:text)
    },
    finish(title,description,score,won,facts){
      music.finish(won)
      if(Number.isFinite(score)){
        const recordKey=recordFor(recordBase,mode)
        let record=0
        try{record=Number(localStorage.getItem(recordKey))||0}catch{}
        const improved=score>record
        record=Math.max(record,score)
        try{localStorage.setItem(recordKey,String(record))}catch{}
        if(!description.includes(score+' 分'))description+=' · '+score+' 分'
        description+=' · '+(backup?'':titles[modeIndex(mode)])+(improved?'新紀錄':'最佳')+' '+record
      }
      show(phaseAfter(state,'finish'))
      if(Number.isFinite(score))honors?.finish({won:!!won,score,mode},facts)
      changed('title',title)
      changed('description',description)
    },
    sound(name,pan,pitch,delay){
      if(state!=='play')return
      music.cue(name,pan,pitch,delay)
      const pulse=pulseFor(name)
      if(pulse)honors?.buzz(pulse)
    }
  }
  const session=game.create({scene,camera,api})
  const repeats=stepRepeat(game,k=>session.press(k))
  const photos=portrait(scene,session.portraits)
  const cast=gallery(renderer,scene,game.art)
  $('showCast').onclick=()=>{
    menu.hidden=true
    pause.disabled=true
    music.ui('open');cast.open()
  }
  $('closeCast').onclick=()=>{
    music.ui('close');cast.close()
    pause.disabled=state!=='pause'
    menu.hidden=false
    $('showCast').focus()
  }
  for(const key of ['prevCast','nextCast'])$(key).addEventListener('click',()=>music.ui('select'))
  $('notes').querySelector('summary').addEventListener('click',()=>music.ui($('notes').open?'close':'open'))
  const view={yaw:0,pitch:0,zoom:1}
  const surface=renderer.domElement
  const touches=new Map()
  const wide=document.createElement('button')
  wide.id='wide'
  wide.title='切換視野並回正鏡頭 (C)'
  wide.textContent='廣角'
  wide.setAttribute('aria-pressed','false')
  if(!backup) $('mute').before(wide)
  let panorama=false
  function resetView(){Object.assign(view,{yaw:0,pitch:0,zoom:1});touches.clear()}
  wide.onclick=()=>{
    panorama=!panorama
    resetView()
    wide.textContent=panorama?'標準':'廣角'
    wide.setAttribute('aria-pressed',String(panorama))
    music.ui('select')
  }
  surface.classList.toggle('orbitable',!!session.pivot)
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
      view.zoom=T.MathUtils.clamp(view.zoom*old/span(),.9,1.25)
      return
    }
    if(!session.pivot)return
    view.yaw+=(event.clientX-drag.x)/innerWidth*3
    if(game.art!=='courier')view.yaw=T.MathUtils.clamp(view.yaw,-.42,.42)
    const pitchLimit=game.art==='courier'?.28:game.art==='orbit'?.13:.16
    view.pitch=T.MathUtils.clamp(view.pitch+(event.clientY-drag.y)/innerHeight,-pitchLimit,pitchLimit)
    drag.x=event.clientX;drag.y=event.clientY
  }
  surface.onlostpointercapture=event=>touches.delete(event.pointerId)
  surface.onwheel=event=>{
    if(cast.visible||state!=='play'||event.ctrlKey)return
    view.zoom=T.MathUtils.clamp(view.zoom+event.deltaY*.001,.9,1.25)
  }
  surface.ondblclick=()=>Object.assign(view,{yaw:0,pitch:0,zoom:1})

  function show(next){
    choice?.disarm();api.suggest()
    if(state==='over'&&next!=='over')honors?.leave()
    state=next
    awake(next==='play')
    menu.dataset.phase=next
    $('notes').open=false
    menu.scrollTop=0
    if(next==='pause')changed('description',(backup?'':titles[modeIndex(mode)]+' · ')+($('stats').dataset.value||game.description))
    session.cancelInput?.();repeats.reset()
    hintUntil=0;keyboard.reset();pad.reset();touches.clear()
    menu.hidden=next==='play'
    controls.hidden=next!=='play'
    $('keys').hidden=next!=='play'
    pause.disabled=next==='ready'||next==='over'
    pause.textContent=next==='pause'?'繼續':'暫停'
    launch.textContent={ready:'開始遊戲',pause:'繼續遊戲',over:'再玩一次'}[next]||'開始遊戲'
    if(next==='pause')changed('title','遊戲暫停')
    if(next!=='play'){lesson.hide();api.cue('');if(next==='pause')music.pause()}
  }
  function start(){
    if(state!=='pause'){
      mode=choice?.active()??'arcade'
      elapsed=0
      Object.assign(view,{yaw:0,pitch:0,zoom:1})
      camera.zoom=zoomFor(panorama)
      session.reset()
      lesson.reset()
      api.stats('')
    }
    music.start(elapsed,state==='pause')
    previous=performance.now()
    launch.blur()
    show(phaseAfter(state,'start'))
    // The portrait control deck changes the canvas height as soon as it opens.
    // Size it before the first draw so ResizeObserver cannot erase that frame.
    resize()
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
    music.mute(muted)
    event.currentTarget.setAttribute('aria-pressed',String(muted))
    event.currentTarget.textContent=muted?'開聲音':'靜音'
  }

  const available=new Set(game.buttons.map(([key])=>key))
  if(game.art!=='rhythm'){available.add('left');available.add('right')}
  if(game.art==='drift'){available.add('up');available.add('down')}
  const pad=handheld(controls,game,session,pointers,()=>state==='play',touchInput,honors&&{prefs:()=>honors.sheet.prefs,buzz:kind=>honors.buzz(kind)})
  addEventListener('keydown',event=>{
    if(photos.open)return
    if(cast.visible){
      if(event.code==='Escape')$('closeCast').click()
      if(event.code==='ArrowRight')$('nextCast').click()
      if(event.code==='ArrowLeft')$('prevCast').click()
      return
    }
    if(event.altKey||event.ctrlKey||event.metaKey)return
    // A settings or share sheet owns the keyboard. Escape closes it without resuming play.
    if(document.querySelector('dialog[open]'))return
    if(event.code==='Escape'||event.code==='KeyP'){
      if(!event.repeat)togglePause()
      return
    }
    if(state!=='play')return
    if(!backup&&event.code==='KeyC'){if(!event.repeat)wide.click();return}
    if(event.code==='Space'&&document.activeElement.matches('button,summary,a'))return
    const action=keys[event.code]
    if(!action||!available.has(action))return
    event.preventDefault()
    if(!event.repeat){
      keyboard.down(event.code,action)
      repeats.start(action)
      session.press(action)
    }
  })
  addEventListener('keyup',event=>keyboard.up(event.code))
  handlePlayFocus(controls,()=>{
    if(state==='play')show(phaseAfter(state,'pause'))
  },()=>keyboard.reset())
  let drawnWidth=0,drawnHeight=0
  function resize(){
    const w=surface.clientWidth,h=surface.clientHeight
    if(!w||!h||w===drawnWidth&&h===drawnHeight)return
    drawnWidth=w;drawnHeight=h
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(surface)
  addEventListener('resize',resize)
  matchMedia('(orientation: portrait)').addEventListener('change',()=>{
    session.cancelInput?.()
    keyboard.reset();pad.reset();repeats.reset();resetView()
  })
  resize()
  show('ready')
  // Compile every shader while the player reads the menu, so the first frame of play does not stall.
  // Models and painted backdrops arrive later, so the warm-up repeats while the menu is still up.
  // A repeat with nothing new to compile costs one hidden frame.
  let warmups=0
  const warm=()=>{
    if(state==='ready'&&!backup&&!cast.visible)try{prewarm(renderer,scene,camera,()=>draw(scene,camera));draw(scene,camera)}catch{}
    if(++warmups<16)setTimeout(warm,warmups<4?600:1500)
  }
  warm()
  renderer.setAnimationLoop(now=>{
    const realDelta=Math.max(0,(now-previous)/1000)
    previous=now
    if(cast.visible){cast.render(now/1000);return}
    if(state!=='play')return
    const rhythm=game.art==='rhythm'
    const delta=Math.min(.1,realDelta)
    // Integrate steering and collision in short slices. Score notes once, on the audio clock.
    const count=slices(delta,!rhythm&&!backup)
    const dt=delta/count
    session.yaw=view.yaw
    for(let i=0;i<count;i++){
      elapsed=rhythm?music.time(elapsed+realDelta):elapsed+dt
      pad.tick(dt)
      const keys=keyboard.sample(dt)
      repeats.tick(dt,k=>keys.has(k))
      session.update(dt,true,new Set([...keys,...touchInput.sample(dt)]),elapsed)
      if(state!=='play')return
    }
    music.tick(elapsed,session.intensity,session.ambience)
    frameView(camera,session,game.art,view,panorama,delta)
    photos.update(camera)
    draw(scene,camera)
  })
}
