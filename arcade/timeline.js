import '../arcade/glass.js'
import * as T from 'three'
import {archive,recovered} from './archive.js'
import {preview} from './audio.js'
import {artifact} from './artifact.js'
import {mesh,ring} from '../games/stage.js'
import {neon,glow} from '../games/cinema.js'

const $=id=>document.getElementById(id)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let active=0,display=()=>{},audio,cancel,playing,timeout
function stop(){
 clearTimeout(timeout)
 cancel?.()
 if(playing)playing.textContent=playing.dataset.label
 playing=null
}
const film=$('film')
film.onplay=stop
let localFilm
async function watch(seconds){
 stop()
 film.scrollIntoView({block:'center'})
 try{
   film.currentTime=seconds
   await film.play()
   // Some static development servers only allow seeks within the buffered portion.
   if(seconds && !film.paused && (!film.seekable.length || film.seekable.end(film.seekable.length-1)<seconds)){
     localFilm??=fetch('history.mp4?full=1').then(r=>r.blob()).then(blob=>URL.createObjectURL(blob))
     const url=await localFilm
     if(film.paused)return
     film.src=url
     film.currentTime=seconds
     await film.play()
   }
 }catch{film.focus()}
}
$('watch').onclick=e=>{e.preventDefault();watch(0)}
function play(button,ids){
 film.pause()
 const same=playing===button
 stop()
 if(same)return
 audio??=new AudioContext()
 audio.resume()
 const out=audio.createGain()
 out.connect(audio.destination)
 playing=button
 button.dataset.label=button.textContent
 button.textContent='■　停止播放'
 let cursor=0,release,handle
 const next=()=>{
   release?.()
   release=preview(ids[cursor++],audio,out)
   if(cursor<ids.length)handle=setTimeout(next,3400)
 }
 next()
 cancel=()=>{release();clearTimeout(handle);out.disconnect()}
 timeout=setTimeout(stop,(ids.length-1)*3400+8550)
}
const tabs=archive.map((e,i)=>{
 const node=document.createElement('button')
 node.setAttribute('role','tab');node.id='era-'+e.year
 node.setAttribute('aria-controls','era-info')
 node.innerHTML='<b>'+e.year+'</b><span>'+e.name+'</span>'
 node.onclick=()=>select(i)
 $('timeline').append(node)
 const detail=document.createElement('details')
 detail.id=e.id+'-history'
 detail.style.setProperty('--ink',e.color)
 detail.innerHTML='<summary><strong>'+e.year+'</strong><span>'+e.headline+'<small>'+e.reference+'</small></span></summary>'+
 '<div class="lesson"><div><img loading="lazy" src="'+e.id+'.jpg" alt="'+e.title+' 遊戲實景"><aside>✦ '+e.goal+'<p></p><a href="'+e.href+'">進入 '+e.title+' →</a></aside></div>'+
 '<div><b>遊戲設計</b><p>'+e.design+'</p><b>聲音設計</b><p>'+e.sound+'</p><button>♫　試聽</button>　<a target="_blank" rel="noopener" href="'+e.source+'">Wikipedia 史料 ↗</a></div></div>'
 detail.querySelector('button').onclick=ev=>play(ev.currentTarget,[e.id])
 const section=document.createElement('button')
 section.textContent='▶ 看本章'
 section.onclick=()=>watch((i+1)*10)
 const links=detail.querySelector('.lesson > div:last-child')
 links.append('　',section)
 if(e.id==='cloudline'){
   const origin=document.createElement('a')
   origin.href='https://en.wikipedia.org/wiki/Dance_Dance_Revolution_(1998_video_game)'
   origin.textContent='初代史料 ↗'
   links.append('　',origin)
 }
 $('chapters').append(detail)
 return node
})
function select(i,save=true){
 stop()
 active=(i+archive.length)%archive.length
 const entry=archive[active],node=tabs[active]
 tabs.forEach((t,j)=>{t.tabIndex=j===active?0:-1;t.setAttribute('aria-selected',String(j===active))})
 document.documentElement.style.setProperty('--accent',entry.color)
 $('chapter').textContent='CH. '+entry.number+'　/　'+entry.year
 $('genre').textContent=entry.genre
 $('title').textContent=entry.title
 $('subtitle').textContent=entry.name
 $('story').textContent=entry.story
 $('era-play').href=entry.href
 $('read').textContent='從 '+entry.reference+' 談起　↓'
 $('read').href='#'+entry.id+'-history'
 $('fallback').src=entry.id+'.jpg'
 $('era-info').setAttribute('aria-labelledby',node.id)
 $('timeline').scrollLeft=node.offsetLeft-$('timeline').offsetLeft-($('timeline').clientWidth-node.clientWidth)/2
 if(save)history.replaceState(null,'','#'+entry.id)
 display(entry)
}
function passport(){
 const collected=archive.filter(e=>recovered(e.id)).length
 $('count').textContent=collected+' / 10'
 $('stampTitle').textContent=collected===10?'末班車再次發車':'找回 '+collected+' 段聲音'
 $('stampIntro').textContent='達成每站的小任務，解鎖設計手記。集滿十站可聽終章串燒。進度保存在這台裝置。'
 $('encore').hidden=collected!==10
 $('stamps').replaceChildren()
 archive.forEach((e,i)=>{
   const done=recovered(e.id)
   tabs[i].querySelector('span').textContent=e.name+(done?' ✦':'')
   $(e.id+'-history').querySelector('aside p').textContent=done?e.insight:'完成任務，解鎖手記。'
   const link=document.createElement('a')
   const task=document.createElement('span')
   task.textContent=e.goal
   link.append((done?'✦ ':'◇ ')+e.year+'　'+e.name,task)
   link.href=e.href
   $('stamps').append(link)
 })
}
function locate(){
 const hash=location.hash.slice(1)
 const i=archive.findIndex(e=>hash===e.id||hash===e.id+'-history')
 if(i>=0)select(i,false)
 if(hash==='history'||hash==='timeline')$(hash).scrollIntoView()
 if(hash.endsWith('-history')&&i>=0){
   $(hash).open=true
   requestAnimationFrame(()=>$(hash).scrollIntoView())
 }
}
$('passport').onclick=()=>{passport();document.querySelector('dialog').showModal()}
$('close').onclick=()=>document.querySelector('dialog').close()
document.querySelector('dialog').onclose=stop
$('encore').onclick=e=>play(e.currentTarget,archive.map(x=>x.id))
$('listen').onclick=e=>play(e.currentTarget,[archive[active].id])
$('previous').onclick=()=>select(active-1)
$('next').onclick=()=>select(active+1)
addEventListener('keydown',e=>{
 if(e.target===film||e.altKey||e.ctrlKey||document.querySelector('dialog').open)return
 const index={ArrowLeft:active-1,ArrowRight:active+1,Home:0,End:archive.length-1}[e.key]
 if(index===undefined||scrollY>innerHeight*.78)return
 e.preventDefault();select(index);tabs[active].focus({preventScroll:true})
})
addEventListener('hashchange',locate)
addEventListener('pagehide',()=>{film.pause();stop()})
addEventListener('pageshow',passport)
select(0,false);locate();passport()

function showroom(){
 const canvas=$('orbit'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,35)
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
 const group=new T.Group()
 scene.add(group)
 const cabinet=artifact(group,'Cabinet',0,-1.7,0)
 const env=new T.TextureLoader().load('terminal.png')
 env.mapping=T.EquirectangularReflectionMapping
 env.colorSpace=T.SRGBColorSpace
 scene.environment=env
 scene.environmentIntensity=1.65
 const key=new T.DirectionalLight(0xfff3da,3.2),rim=new T.DirectionalLight(0xffa564,5)
 key.position.set(-3,6,4);rim.position.set(3,2,-2)
 scene.add(key,rim,new T.HemisphereLight(0xc3e3ff,0x874632,1.8))
 const glowColor=neon(0x83ffe0)
 const disk=ring(scene,glowColor,1.65,.015,0,-1.73,0);disk.rotation.x=Math.PI/2
 const aura=glow(scene,0x83ffe0,6,0,-1.77,0,.43)
 const screen=new T.MeshBasicMaterial(),sign=new T.MeshBasicMaterial()
 mesh(group,new T.PlaneGeometry(1.77,1.34),screen,0,.57,.786)
 mesh(group,new T.PlaneGeometry(1.89,.32),sign,0,1.514,1.037)
 const label=document.createElement('canvas');label.width=768;label.height=132
 const ctx=label.getContext('2d')
 sign.map=new T.CanvasTexture(label);sign.map.colorSpace=T.SRGBColorSpace
 const images=new Map()
 let yaw=-.38,drag,transition=0
 function change(e){
   if(!images.has(e.id)){
     const map=new T.TextureLoader().load(e.id+'.jpg')
     map.colorSpace=T.SRGBColorSpace
     images.set(e.id,map)
   }
   screen.map=images.get(e.id);screen.needsUpdate=true
   ctx.fillStyle=e.color;ctx.fillRect(0,0,768,132)
   ctx.fillStyle='#07111c';ctx.font='bold 75px Space, sans-serif';ctx.textAlign='center'
   ctx.fillText(e.title.toUpperCase(),384,93,728)
   sign.map.needsUpdate=true;glowColor.color.set(e.color);aura.material.color.set(e.color)
   transition=reduced.matches?0:1
 }
 display=change;change(archive[active])
 document.fonts.ready.then(()=>change(archive[active]))
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
 canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.01;drag=e.clientX}}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.ondblclick=()=>{yaw=-.38}
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
   camera.position.set(0,1.18,Math.max(7.78,5.52/camera.aspect))
   camera.lookAt(0,-.17,0)
 }
 resize();new ResizeObserver(resize).observe(canvas)
 let seen=true
 new IntersectionObserver(([entry])=>seen=entry.isIntersecting).observe(canvas)
 renderer.setAnimationLoop(time=>{
   if(!seen||!cabinet.userData.ready||!screen.map.image)return
   $('fallback').hidden=true
   transition*=.89
   group.rotation.y=yaw+transition*.57+(reduced.matches?0:Math.sin(time*.00063)*.105)
   group.position.y=reduced.matches?0:.043*Math.sin(time*.0014)
   renderer.render(scene,camera)
 })
}
try{showroom()}catch(error){console.warn('Static exhibit',error)}
