import {effects} from '../arcade/foley.js'
import album from './album.json' with {type:'json'}
import catalogue from './events.json' with {type:'json'}
const $=id=>document.getElementById(id)
const player=$('audio'),group=$('group')
const labels=['Echo','Prism','Starfall','Drift','Night Shift','Tideway','Sunward','Sunward','Bloom','Redline Orbit','Cloudline']
const slugs={'coast':'sunward','courier':'night-shift','orbit':'redline-orbit','rhythm':'cloudline'}
const tracks=Object.keys(album)
const pad=i=>String(i).padStart(2,'0')
let current=0,ac,fx
function showBank(){
 $('bank').replaceChildren()
 for(const [key,label] of Object.entries(catalogue[group.value])){
   const button=document.createElement('button')
   button.className='cue';button.textContent=label
   button.onclick=()=>{
     if(!ac){ac=new AudioContext();fx=effects(ac,ac.destination)}
     ac.resume();fx.play(key)
     button.classList.add('live')
     setTimeout(()=>button.classList.remove('live'),210)
   }
   $('bank').append(button)
 }
}
for(const name of Object.keys(catalogue))group.add(new Option(name,name))
group.onchange=showBank
function select(i,play=true){
 current=i
 const key=tracks[i],slug=slugs[key]||key
 const [title,bpm]=album[key]
 $('cover').src='exhibition/'+slug+'.webp'
 $('info').textContent=pad(i+1)+'　/　'+labels[i].toUpperCase()+'　 ·　'+bpm+' BPM'
 $('title').textContent=title
 $('game').href=key==='starfall'?'starfall.html':'cabinet.html?game='+slug
 $('download').href=player.src='music/'+key+'.mp3'
 group.value=labels[i];showBank()
 for(const [n,button] of [...$('tracks').children].entries())button.setAttribute('aria-current',String(n===i))
 if(play)player.play().catch(()=>{})
}
tracks.forEach((key,i)=>{
 const [title,bpm]=album[key],seconds=Math.round(3840/bpm)
 const button=document.createElement('button')
 button.className='track'
 button.innerHTML='<small>'+pad(i+1)+'</small><span>'+title+'</span><small>'+labels[i]+'　0:'+pad(seconds)+'</small>'
 button.onclick=()=>select(i)
 $('tracks').append(button)
})
player.onended=()=>{if(current<tracks.length-1)select(current+1)}
addEventListener('pagehide',()=>{player.pause();fx?.clear()})
select(0,false)
