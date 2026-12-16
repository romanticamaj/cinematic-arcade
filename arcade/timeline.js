import {wrapIndex} from './inputs.js'
import './glass.js'
import {hangar} from './hangar.js'
import {archive,recovered} from './archive.js'
import {preview} from './audio.js'
const $=id=>document.getElementById(id)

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
 cancel=()=>{release();clearTimeout(handle);setTimeout(()=>out.disconnect(),130)}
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
 '<div class="lesson"><div><img loading="lazy" src="'+e.id+'.jpg" alt="'+e.title+' 遊戲實景"><aside>挑戰　'+e.goal+'<p></p><a href="'+e.href+'">進入 '+e.title+' →</a></aside></div>'+
 '<div><b>遊戲設計</b><p>'+e.design+'</p><b>聲音設計</b><p>'+e.sound+'</p><button>試聽</button>　<a target="_blank" rel="noopener" href="'+e.source+'">Wikipedia 史料</a></div></div>'
 detail.querySelector('button').onclick=ev=>play(ev.currentTarget,[e.id])
 const section=document.createElement('button')
 section.textContent='看本章'
 section.onclick=()=>watch((i+1)*10)
 const links=detail.querySelector('.lesson > div:last-child')
 links.append('　',section)
 if(e.id==='cloudline'){
   const origin=document.createElement('a')
   origin.href='https://en.wikipedia.org/wiki/Dance_Dance_Revolution_(1998_video_game)'
   origin.textContent='初代史料'
   links.append('　',origin)
 }
 $('chapters').append(detail)
 return node
})
function select(i,save=true){
 stop()
 active=wrapIndex(i,archive.length)
 const entry=archive[active],node=tabs[active]
 tabs.forEach((t,j)=>{t.tabIndex=j===active?0:-1;t.setAttribute('aria-selected',String(j===active))})
 document.documentElement.style.setProperty('--accent',entry.color)
 $('chapter').textContent='CH. '+entry.number+'　/　'+entry.year
 $('genre').textContent=entry.genre
 $('yearmark').textContent=entry.year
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
   tabs[i].querySelector('span').textContent=e.name+(done?' 已藏':'')
   $(e.id+'-history').querySelector('aside p').textContent=done?e.insight:'完成任務，解鎖手記。'
   const link=document.createElement('a')
   const task=document.createElement('span')
   task.textContent=e.goal
   link.append((done?'已藏 ':'待藏 ')+e.year+'　'+e.name,task)
   link.href=e.href
   $('stamps').append(link)
 })
}
function locate(){
 const hash=location.hash.slice(1)
 if(hash!=='passport'&&document.querySelector('dialog').open)document.querySelector('dialog').close()
 const i=archive.findIndex(e=>hash===e.id||hash===e.id+'-history')
 if(i>=0)select(i,false)
 if(hash==='passport'&&!document.querySelector('dialog').open)$('passport').click()
 if(hash==='history'||hash==='timeline')$(hash).scrollIntoView()
 if(hash.endsWith('-history')&&i>=0){
   $(hash).open=true
   requestAnimationFrame(()=>$(hash).scrollIntoView())
 }
}
$('passport').onclick=()=>{passport();document.querySelector('dialog').showModal()}
$('close').onclick=()=>document.querySelector('dialog').close()
document.querySelector('dialog').onclose=()=>{stop();if(location.hash==='#passport')history.replaceState(null,'',location.pathname)}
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
document.addEventListener('visibilitychange',()=>{if(document.hidden){film.pause();stop()}})
addEventListener('pageshow',passport)
select(location.hash?0:6,false);locate();passport()

try{display=hangar(archive,archive[active])}catch(error){console.warn('Static exhibit',error)}
