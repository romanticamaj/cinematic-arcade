import {effects} from './foley.js'
import loops from '../soundtrack/loops.json' with {type:'json'}

// Each recorded loop is a whole number of bars at its listed tempo.
export const loopSeconds=key=>loops[key][1]*240/loops[key][0]

const ids={'night-shift':'courier','redline-orbit':'orbit',cloudline:'rhythm'}
const clamp=n=>Math.min(1,Math.max(0,n||0))
const ramp=(param,value,ac,duration=.024)=>param.setTargetAtTime(value,ac.currentTime,duration)
function bus(ac,out,volume=1){
 const g=ac.createGain()
 g.gain.value=volume;g.connect(out)
 return g
}
// Recorded one-shots are optional. The manifest lists, per cue name, a file for every game ("shared")
// and overrides for one game; a missing manifest or file leaves the synthesized cue in place.
export async function record(ac,fx,id){
 try{
   const response=await fetch('sfx/manifest.json')
   if(!response.ok)return
   const list=await response.json()
   // The listening room asks for every game's effects at once; cue names are unique across games.
   const get=(file,name,layer)=>{
     if(typeof file!=='string'||!/^[\w.+-]+$/.test(file))return
     fetch('sfx/'+encodeURIComponent(file)).then(r=>r.ok?r.arrayBuffer():null).then(data=>data&&ac.decodeAudioData(data))
       .then(buffer=>buffer&&fx.sample(name,buffer,layer)).catch(()=>{})
   }
   // A game's own recording of an event replaces the shared one together with its alternates and layers.
   // The listening room asks for every game's effects at once; there the last game to name an event wins.
   const groups=id?['shared',id]:['shared',...Object.keys(list.games||{})]
   const origin={}
   for(const group of groups)for(const name of Object.keys((group==='shared'?list.shared:list.games?.[group])||{}))origin[name]=group
   for(const [name,group] of Object.entries(origin)){
     get((group==='shared'?list.shared:list.games[group])[name],name)
     const more=list.extra?.[group]?.[name]
     for(const file of more?.alternates||[])get(file,name)
     for(const [layer,files] of Object.entries(more?.layers||{}))for(const file of files)get(file,name,layer)
   }
 }catch{}
}
async function load(ac,key,signal){
 const uri=key==='starfall'&&globalThis.__starfallMusic||'music/'+key+'.mp3'
 const response=await fetch(uri,{signal})
 if(!response.ok)throw Error(response.status)
 return ac.decodeAudioData(await response.arrayBuffer())
}
function stop(ac,track,fade=.08){
 if(!track)return
 ramp(track.fade.gain,0,ac,fade/4)
 track.src.stop(ac.currentTime+fade)
}
function startTrack(ac,out,key,buffer,seconds,preview=false){
 // Cloudline charts span several passes of the 64-beat loop. The run ends the music.
 const duration=loopSeconds(key)
 // Some decoders keep the silence an MP3 encoder puts before the first sample. The loop starts on a
 // sounding downbeat, so the first audible sample marks where beat one really is.
 let lead=0
 const data=buffer.getChannelData(0),limit=Math.min(data.length,buffer.sampleRate>>3)
 while(lead<limit&&Math.abs(data[lead])<.0004)lead++
 if(lead===limit)lead=0
 const head=Math.min(lead/buffer.sampleRate,Math.max(0,buffer.duration-duration))
 const src=ac.createBufferSource(),fade=bus(ac,out,0)
 src.buffer=buffer;src.loop=true;src.loopStart=head;src.loopEnd=Math.min(head+duration,buffer.duration)
 const at=ac.currentTime+Math.max(0,-seconds)
 fade.gain.setTargetAtTime(1,at,preview?.08:.025)
 src.connect(fade)
 src.start(at,head+Math.max(0,seconds)%duration)
 return {src,fade}
}

export function preview(id,ac,out){
 const key=ids[id]||id,request=new AbortController()
 const level=bus(ac,out,.76)
 let track
 load(ac,key,request.signal).then(buffer=>{
   if(!request.signal.aborted)track=startTrack(ac,level,key,buffer,960/loops[key][0],true)
 }).catch(err=>{if(!request.signal.aborted)console.warn('Preview unavailable',err)})
 return ()=>{request.abort();stop(ac,track)}
}

export function score(id){
 let ac,master,duck,filter,fx,room,engine,bed,track,request,selected
 let playing=false,origin=0,muted=false,previous={},clock=0,pulse=0,beat=0,retryAt=0
 const decoded=new Map()
 const rhythm=id==='rhythm'
 const time=(fallback=clock)=>ac?.state==='running'?ac.currentTime-origin:fallback
 function init(){
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext
   if(!Context)return false
   if(!ac){
     try{ac=new Context({latencyHint:'interactive'})}catch{return false}
     master=bus(ac,ac.destination,muted?0:.92)
     const limiter=ac.createDynamicsCompressor()
     limiter.threshold.value=-9;limiter.knee.value=8;limiter.ratio.value=10
     limiter.attack.value=.004;limiter.release.value=.14;limiter.connect(master)
     fx=effects(ac,limiter,id)
     record(ac,fx,id)
     filter=ac.createBiquadFilter();filter.frequency.value=17000;filter.connect(limiter)
     duck=bus(ac,filter,rhythm?.78:.57)
     room=bus(ac,limiter,0)
     engine=ac.createOscillator();engine.type='triangle';engine.connect(room);engine.start()
     // Wind and road noise differ between the ears, so the bed surrounds the listener instead of sitting in the middle.
     const noise=ac.createBuffer(2,ac.sampleRate*3,ac.sampleRate)
     for(let c=0;c<2;c++){
       const data=noise.getChannelData(c)
       for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
     }
     const wind=ac.createBufferSource()
     wind.loop=true;wind.buffer=noise;bed=ac.createBiquadFilter();bed.type='bandpass'
     bed.Q.value=.61;wind.connect(bed).connect(room);wind.start()
     addEventListener('pagehide',()=>{silence();ac.suspend().catch(()=>{})})
   }
   ac.resume().catch(()=>{})
   return true
 }
 function choose(key){
   if(key===selected)return
   selected=key
   request?.abort()
   const job=request=new AbortController()
   function attach(buffer){
     if(job.signal.aborted||!playing)return
     decoded.set(key,buffer)
     const next=startTrack(ac,duck,key,buffer,time()-(rhythm?3:0))
     stop(ac,track,.18);track=next
   }
   if(decoded.has(key))attach(decoded.get(key))
   else load(ac,key,job.signal).then(attach).catch(error=>{
     if(!job.signal.aborted){selected=null;console.warn('Music unavailable',error)}
   })
 }
 function cue(name,pan,pitch,wait){
   if(!ac||muted||document.hidden)return
   const vol=fx.play(name,pan,pitch,wait)
   if(vol>=.21&&!rhythm){
     const g=duck.gain
     g.cancelScheduledValues(ac.currentTime)
     ramp(g,.275,ac,.013)
     g.setTargetAtTime(.57,ac.currentTime+.13,.14)
   }
 }
 function silence(){
   playing=false;request?.abort();selected=null
   if(!ac)return
   stop(ac,track);track=null
   ramp(room.gain,0,ac,.022)
   fx.clear()
 }
 function start(elapsed,resume){
   if(!init())return
   silence()
   filter.frequency.cancelScheduledValues(ac.currentTime);filter.frequency.value=17000;previous.low=false
   playing=true;clock=elapsed;origin=ac.currentTime-elapsed
   if(!resume){previous={};pulse=beat=0}
   retryAt=elapsed+8
   choose(id==='sunward'&&previous.radio?'coast':id)
   cue(resume?'resume':'start')
   if(rhythm)for(let i=4;i>=1;i--){
     const left=3-i*60/112-elapsed
     if(left>0)fx.play('count',0,i===1?1.4:1,left)
   }
 }
 function edge(k,v,on,off,pan=0){
   const now=!!v
   if(now!==!!previous[k]&&(now?on:off))cue(now?on:off,pan)
   previous[k]=now
 }
 function tick(seconds,level=0,params={}){
   if(!playing)return
   clock=seconds
   if(id==='sunward'){
     if(!!level!==!!previous.radio)choose(level?'coast':'sunward')
     previous.radio=!!level
   }
   // The flagship fights bring their own theme. Offline copies carry only the main theme and keep it.
   if(id==='starfall'){
     const boss=!!params.boss
     if(boss!==!!previous.theme)choose(boss?'boss':'starfall')
     previous.theme=boss
   }
   edge('brake',params.brake,'brake')
   edge('strain',id==='drift'&&level>.74,'strain')
   edge('push',params.push,'push')
   edge('track',params.track,'lock','release')
   edge('boost',params.boost,'boost')
   edge('route',params.route,'route')
   edge('clear',params.clear,'wave')
   if(!selected&&seconds>=retryAt){
     retryAt=seconds+8
     choose(id==='sunward'&&previous.radio?'coast':id)
   }
   if((id==='drift'||id==='starfall')&&seconds>=beat){
     cue('foot',0,[.68,.51,.61,.45][pulse++%4])
     beat=seconds+.71-clamp(level)*.44
   }
   const speed=clamp(params.speed)
   const settings={
     sunward:[44+speed*99,490+speed*1800,.035+.054*speed],
     starfall:[38+speed*89,410+speed*1230,.025+.036*speed],
     drift:[52+clamp(level)*113,340+clamp(level)*920,.024+.036*clamp(level)],
     tideway:[48,level?1340:470,level?.022:.011],
     courier:[59,700,.011],orbit:[46,920,.021]
   }[id]
   if(settings){
     ramp(engine.frequency,settings[0],ac,.095);ramp(bed.frequency,settings[1],ac,.14)
     ramp(room.gain,settings[2],ac,.07)
   }
   const low=!!params.focus||!!params.frozen
   if(low!==!!previous.low)ramp(filter.frequency,low?690:17000,ac,.078)
   previous.low=low
 }
 return {start,tick,cue,time,
   ui(name){if(init())cue(name)},
   pause(){silence();cue('pause')},
   finish(won){silence();cue(won?'win':'loss')},
   mute(value){muted=value;if(ac)ramp(master.gain,value?0:.92,ac,.009)}
 }
}
