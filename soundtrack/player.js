import {effects} from '../arcade/foley.js'
import {record} from '../arcade/audio.js'
import album from './album.json' with {type:'json'}
import loops from './loops.json' with {type:'json'}
import catalogue from './events.json' with {type:'json'}
const $=id=>document.getElementById(id)
const player=$('audio'),group=$('group')
const labels=['Echo','Prism','Starfall','Drift','Night Shift','Tideway','Sunward','Sunward','Bloom','Redline Orbit','Cloudline']
const slugs={'coast':'sunward','courier':'night-shift','orbit':'redline-orbit','rhythm':'cloudline'}
// Two tracks sit outside the ten exhibits: the flagship theme in Starfall and the gallery theme.
const extras={boss:['守門者甦醒',126,'Starfall','starfall'],menu:['薄暮畫廊',90,'共用','tideway']}
const tracks=[...Object.keys(album),...Object.keys(extras)]
for(const [key,[title,bpm,label,cover]] of Object.entries(extras)){album[key]=[title,bpm];labels.push(label);slugs[key]=cover}
const pad=i=>String(i).padStart(2,'0')
let current=0,ac,fx
const engines=new Map()
let manifest={}
fetch('sfx/credits.json').then(r=>r.ok?r.json():[]).then(rows=>{
 for(const row of rows){
   const item=document.createElement('li'),sound=document.createElement('a'),terms=document.createElement('a'),note=document.createElement('small')
   sound.textContent=row.title;sound.href=row.url;sound.rel=terms.rel='noopener'
   terms.textContent=row.licence;terms.href=row.terms
   note.textContent='　'+row.file
   item.append(sound,'　—　'+row.author+'　·　',terms,note)
   $('credits').append(item)
 }
}).catch(()=>{})
fetch('sfx/manifest.json').then(r=>r.ok?r.json():{}).then(list=>{manifest=list;showBank()}).catch(()=>{})
const spaces={Echo:'echo',Prism:'prism',Starfall:'starfall',Drift:'drift','Night Shift':'courier',Tideway:'tideway',Sunward:'sunward',Bloom:'bloom','Redline Orbit':'orbit',Cloudline:'rhythm'}
function showBank(){
 $('bank').replaceChildren()
 // A game that has its own recording of a shared event (its own crash, its own hit) lists it here too.
 const own=Object.keys(manifest.games?.[spaces[group.value]]||{}).filter(key=>!(key in catalogue[group.value])&&catalogue['共用'][key])
 const bank={...catalogue[group.value],...Object.fromEntries(own.map(key=>[key,catalogue['共用'][key]]))}
 for(const [key,label] of Object.entries(bank)){
   const button=document.createElement('button')
   button.className='cue';button.textContent=label
   button.onclick=()=>{
     // Each game is heard in its own room with its own recordings, as it is in play.
     ac||=new AudioContext()
     const space=spaces[group.value]
     if(!engines.has(space)){
       const made=effects(ac,ac.destination,space||'room')
       record(ac,made,space||'shared');engines.set(space,made)
     }
     fx=engines.get(space)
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
 $('game').href=key==='menu'?'./':key==='starfall'||key==='boss'?'starfall.html':'cabinet.html?game='+slug
 $('download').href=player.src='music/'+key+'.mp3'
 group.value=labels[i];showBank()
 for(const [n,button] of [...$('tracks').children].entries())button.setAttribute('aria-current',String(n===i))
 if(play)player.play().catch(()=>{})
}
tracks.forEach((key,i)=>{
 const [title,bpm]=album[key],seconds=Math.round(loops[key][1]*240/bpm)
 const button=document.createElement('button')
 button.className='track'
 button.innerHTML='<small>'+pad(i+1)+'</small><span>'+title+'</span><small>'+labels[i]+'　'+Math.floor(seconds/60)+':'+pad(seconds%60)+'</small>'
 button.onclick=()=>select(i)
 $('tracks').append(button)
})
player.onended=()=>{if(current<tracks.length-1)select(current+1)}
addEventListener('pagehide',()=>{player.pause();for(const made of engines.values())made.clear()})
select(0,false)
