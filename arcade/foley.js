import cues from '../soundtrack/cues.json' with {type:'json'}
const {sin,PI,exp}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const rings={chime:[0,7,12],chord:[0,4,7,14],fanfare:[0,7,12,16,19],fall:[7,3,0,-5]}
const timbres={glass:2.704,wood:3.87,knock:1.55,metal:2.41,pluck:2,shatter:3.17,creak:1.487}
const rate=24000

// Local, fixed-seed Foley. Pitch and panning are applied per instance.
export function printCue(name){
 const [kind,f,duration]=cues[name]
 const pcm=new Float32Array(Math.round(duration*rate))
 const chord=rings[kind],ratio=timbres[kind],w=2*PI*f
 let seed=701,air=0,last=0,peak=.01
 for(let i=0;i<pcm.length;i++){
   const t=i/rate,u=t/duration,p=t*w
   const n=(seed=seed*16807%2147483647)/1073741824-1
   air+=(n-air)*.16
   const hiss=n-last
   last=n
   let x=0
   if(chord){
     for(let j=0;j<chord.length;j++){
       const a=u-.56*j/chord.length
       if(a<=0)continue
       const q=w*2**(chord[j]/12)*a*duration
       x+=(sin(q)+.27*sin(2.01*q)+.1*sin(3.91*q))*(1-exp(-135*a))*exp(-5*a)
     }
   }else if(ratio){
     const q=p+(kind==='creak'?sin(74*t)*2:0)
     x=(sin(q)+.62*sin(q*ratio)*exp(-3*u)+.33*sin(q*4.23)*exp(-8*u))*exp(-5*u)
     x+=air*exp(-30*u)
     if(kind==='shatter')x+=hiss*(.4+.36*sin(93*t))*exp(-3*u)+sin(p*1.518)*sin(t*71)*exp(-4*u)
     if(kind==='metal')x+=.61*sin(p*1.33)*exp(-3*u)
   }else switch(kind){
     case 'crash':case 'impact':
       x=(1.3*sin(p*.56+w*.034*(1-exp(-58*t)))+air*2.3)*exp(-5*u)
       x+=n*.67*exp(-30*u)+sin(2.6*p)*exp(-18*u)
       if(kind==='crash')x+=air*sin(p*.43)*2*exp(-2.3*u)
       break
     case 'rise':case 'down':case 'zap':
       x=sin(kind==='rise'?p*(.52+u*.81):p*(.97-u*.46))*sin(PI*u)**.43*exp(-1.9*u)
       x+=air*exp(-4*u)
       break
     case 'servo':
       x=(.7*sin(p*(.5+u*.51))+air)*(.7+.3*sin(361*t))*sin(PI*u)+.6*hiss*exp(-40*u)
       break
     case 'sonar':
       x=(sin(p)+.31*sin(p*1.51))*exp(-6*u)
       if(u>.31)x+=.36*sin(w*(t-.31*duration))*exp(-6*(u-.31))
       break
     case 'swoosh':case 'splash':case 'paper':case 'skid':case 'static':
       x=(air+.18*n)*sin(PI*u)**1.5
       if(kind==='splash')x+=.17*sin(p*(1+u))*sin(92*t)*exp(-2*u)
       if(kind==='skid')x+=.18*sin(p+.6*sin(99*t))*sin(PI*u)
       if(kind==='paper'||kind==='static')x+=hiss*(.19+.16*sin(t*f))*exp(-3*u)
       break
     default:throw Error(kind)
   }
   pcm[i]=x*clamp(t/.002)*clamp((duration-t)/.035)
   peak=Math.max(peak,Math.abs(pcm[i]))
 }
 for(let i=0;i<pcm.length;i++)pcm[i]/=peak
 return pcm
}

// Rooms the effects are heard in: [decay seconds, damping Hz, pre-delay seconds, send level].
const spaces={
 sunward:[1.5,5200,.018,.26],starfall:[3.2,3400,.03,.3],echo:[2.6,4200,.024,.34],prism:[2.2,7000,.016,.3],
 drift:[2.9,3600,.026,.32],courier:[1.3,4600,.014,.22],tideway:[1.2,6000,.012,.2],bloom:[1.6,6500,.014,.24],
 orbit:[1.9,4400,.02,.28],rhythm:[1.8,7000,.016,.24],room:[1.4,5200,.015,.22]
}
// A stereo impulse response: a few early reflections that differ between the ears, then a diffuse tail
// that loses its highs as it decays. The two channels never share a sample, which is what makes it wide.
export function impulse(sampleRate,[seconds,damping,predelay]){
 const length=Math.round(sampleRate*(seconds+predelay)),start=Math.round(sampleRate*predelay)
 const channels=[new Float32Array(length),new Float32Array(length)]
 let seed=9029
 const random=()=>(seed=seed*16807%2147483647)/1073741824-1
 for(let c=0;c<2;c++){
   const data=channels[c]
   let low=0
   for(let i=start;i<length;i++){
     const t=(i-start)/sampleRate,u=t/seconds
     // The filter closes from the damping frequency to a fifth of it across the tail.
     const k=1-exp(-2*PI*damping*(1-.8*u)/sampleRate)
     low+=(random()-low)*k
     data[i]=low*exp(-6.9*u)*clamp(t/.004)
   }
   for(let j=0;j<7;j++){
     const at=start+Math.round(sampleRate*(.007+.011*j+.0043*((j*5+c*3)%7)))
     if(at<length)data[at]+=(j%2?-1:1)*.9*exp(-j*.42)*(c===j%2?1:.45)
   }
 }
 let energy=0
 for(const data of channels)for(let i=0;i<length;i++)energy+=data[i]*data[i]
 const scale=1/Math.sqrt(energy/2)
 for(const data of channels)for(let i=0;i<length;i++)data[i]*=scale
 return channels
}
// The weight under a hard hit: a sine that falls from chest to floor, with a short knock on top.
export function thump(sampleRate){
 const pcm=new Float32Array(Math.round(sampleRate*.62))
 let phase=0
 for(let i=0;i<pcm.length;i++){
   const t=i/sampleRate
   phase+=2*PI*(36+74*exp(-t*17))/sampleRate
   pcm[i]=Math.tanh(1.6*sin(phase))*exp(-t*6.4)*clamp(t/.003)*clamp((.62-t)/.05)
 }
 return pcm
}
const quiet=new Set(['select','open','close','pause','resume','blocked','ready','count'])
const wide=new Set(['crash','impact','shatter','splash','swoosh','zap','rise','down','skid','static'])
const heavy=new Set(['crash','impact'])
const lag={glass:.028,debris:.085,ring:.012,bubbles:.11,tail:.06,rumble:.02,skid:0,scrape:.03,shards:.06,rattle:.08,horn:0,alarm:.15}
// A skid under a crash is the road, not the event.
const share={skid:.5}

export function effects(ac,out,space='room'){
 const buffers=new Map(),recent=new Map(),voices=new Set()
 const [,, ,wetness]=spaces[space]||spaces.room
 const room=ac.createConvolver(),wet=ac.createGain()
 const ir=impulse(ac.sampleRate,spaces[space]||spaces.room),tail=ac.createBuffer(2,ir[0].length,ac.sampleRate)
 tail.copyToChannel(ir[0],0);tail.copyToChannel(ir[1],1)
 room.buffer=tail;wet.gain.value=1
 room.connect(wet).connect(out)
 const low=thump(ac.sampleRate),sub=ac.createBuffer(1,low.length,ac.sampleRate)
 sub.copyToChannel(low,0)
 let variation=0,hushed=false
 // name -> {main:[buffers],layers:Map(layer -> [buffers]),last:Map}
 const recorded=new Map(),heads=new WeakMap()
 function pick(list,key,memory){
   if(list.length<2)return list[0]
   let i=Math.floor(Math.random()*list.length)
   if(i===memory.get(key))i=(i+1)%list.length
   memory.set(key,i)
   return list[i]
 }
 function voice(buffer,at,level,pan,rate,send,sweep){
   const source=ac.createBufferSource(),gain=ac.createGain(),pos=ac.createStereoPanner()
   source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=level
   const head=heads.get(buffer)||0
   pan=Math.max(-1,Math.min(1,pan))
   pos.pan.value=pan
   if(sweep!==undefined){
     pos.pan.setValueAtTime(pan,at)
     pos.pan.linearRampToValueAtTime(Math.max(-1,Math.min(1,sweep)),at+buffer.duration/rate)
   }
   source.connect(gain).connect(pos).connect(out)
   if(send>0){
     const share=ac.createGain()
     share.gain.value=send
     pos.connect(share).connect(room)
   }
   voices.add(source)
   source.onended=()=>voices.delete(source)
   source.start(at,head)
 }
 function play(name,pan=0,pitch=1,wait=0){
   const time=ac.currentTime,at=time+wait
   if((recent.get(name)??-1)>at||voices.size>=40)return
   recent.set(name,time+({blocked:.36,foot:.07,fire:.055,facet:.045,good:.018,exact:.018,select:.07}[name]??.056))
   const takes=recorded.get(name)
   if(!buffers.has(name)&&!takes?.main.length){
     const pcm=printCue(name),buffer=ac.createBuffer(1,pcm.length,rate)
     buffer.copyToChannel(pcm,0)
     buffers.set(name,buffer)
   }
   // A recorded one-shot replaces the synthesized print of the same cue; pitch, pan and gain rules stay.
   const buffer=takes?.main.length?pick(takes.main,'',takes.last):buffers.get(name)
   const [kind,,,volume]=cues[name]
   const speed=pitch*(rings[kind]?1:1+.019*sin(++variation*2.4))
   const hard=heavy.has(kind),level=volume*(hard?1.3:1)
   // After a pause or the end of a run the room is shut, so the menu is not washed by the last crash.
   // Interface sounds leave it shut; the next sound of play opens it again.
   if(hushed&&!quiet.has(name)){hushed=false;wet.gain.cancelScheduledValues(time);wet.gain.setTargetAtTime(1,time,.01)}
   const send=hushed?0:wetness*(quiet.has(name)?.3:hard?1.25:1)
   pan=Math.max(-1,Math.min(1,pan))
   // A stereo recording of a pass already moves across the field; only a mono one is swept.
   voice(buffer,at,level,pan,speed,send,kind==='swoosh'&&buffer.numberOfChannels===1?(name==='pass'?pan*.35:-pan):undefined)
   // A one-microphone recording sits on a point. A second, later and slightly detuned copy on the
   // other side opens it out without moving where it seems to come from.
   if(buffer.numberOfChannels===1&&wide.has(kind))voice(buffer,at+.013,level*.4,pan>0?pan-.9:pan+.9,speed*.985,send*1.4)
   if(hard&&volume>=.16)voice(sub,at,Math.min(.6,volume*1.3),pan*.2,1,0)
   if(takes){
     let n=0
     for(const [layer,list] of takes.layers){
       const side=(n++%2?-1:1)*.45
       voice(pick(list,layer,takes.last),at+(lag[layer]??.02*n),level*.8*(share[layer]??1),pan+side,speed,send*1.2)
     }
   }
   globalThis.__cueLog?.push(name)
   return volume
 }
 function clear(){
   for(const s of voices)s.stop()
   voices.clear();recent.clear()
   hushed=true;wet.gain.cancelScheduledValues(ac.currentTime);wet.gain.setTargetAtTime(0,ac.currentTime,.012)
 }
 function sample(name,buffer,layer){
   if(!cues[name])return
   // A compressed file may decode with a few milliseconds of silence in front. Start at the first sound.
   let first=0
   const limit=Math.min(buffer.length,Math.round(buffer.sampleRate*.12))
   scan:for(;first<limit;first++)for(let c=0;c<buffer.numberOfChannels;c++)if(Math.abs(buffer.getChannelData(c)[first])>.002)break scan
   if(first<limit)heads.set(buffer,Math.max(0,first/buffer.sampleRate-.002))
   let takes=recorded.get(name)
   if(!takes)recorded.set(name,takes={main:[],layers:new Map(),last:new Map()})
   if(!layer)takes.main.push(buffer)
   else takes.layers.set(layer,[...(takes.layers.get(layer)||[]),buffer])
 }
 return {play,clear,sample}
}
