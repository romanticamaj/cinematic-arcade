// Original phrases. Short event tones, pulse voices, FM pairs and a tiny PCM drum bank.
const pitch=m=>440*2**((m-69)/12)
const kits=new WeakMap()
function kit(ac){
 if(kits.has(ac))return kits.get(ac)
 const samples=[.23,.17,.065].map((duration,voice)=>{
   const b=ac.createBuffer(1,Math.floor(duration*22050),22050),data=b.getChannelData(0)
   let phase=0,seed=3271,previous=0
   for(let i=0;i<data.length;i++){
     const t=i/22050
     phase+=(48+142*Math.exp(-t*48))*Math.PI*2/22050
     const noise=(seed=seed*16807%2147483647)/1073741824-1
     const signal=[Math.sin(phase),noise*.68+.32*Math.sin(t*1120),(noise-previous)*.46][voice]
     data[i]=Math.round(signal*Math.exp(-5*t/duration)*127)/127
     previous=noise
   }
   return b
 })
 kits.set(ac,samples)
 return samples
}
function note(ac,out,at,m,duration,wave,volume){
 const env=ac.createGain()
 const source=typeof wave==='number'?ac.createBufferSource():ac.createOscillator()
 if(typeof wave==='number')source.buffer=kit(ac)[wave]
 else{
   const hz=pitch(m)
   source.frequency.value=hz
   if(wave==='fm'){
     const mod=ac.createOscillator(),depth=ac.createGain()
     mod.frequency.value=hz*2
     depth.gain.setValueAtTime(hz*1.5,at)
     depth.gain.exponentialRampToValueAtTime(1,at+duration)
     mod.connect(depth).connect(source.frequency)
     mod.start(at);mod.stop(at+duration)
   }else source.type=wave
 }
 env.gain.setValueAtTime(0,at)
 env.gain.linearRampToValueAtTime(volume,at+.004)
 env.gain.exponentialRampToValueAtTime(.0001,at+duration)
 source.connect(env).connect(out);source.start(at);source.stop(at+duration+.01)
}
const patterns={
 tideway:[0,4,7,9,7,4,2,7,5,9,12,14,12,9,5,2],
 river:[12,9,4,2,5,4,2,-3,0,4,9,7,4,2,-1,2],
 sunward:[7,11,14,16,14,9,12,11,7,6,9,14,16,14,11,4],
 coast:[12,7,3,5,10,12,7,5,3,7,10,15,14,10,7,5],
 bloom:[0,7,12,15,19,15,12,7,3,10,14,17,22,17,14,10],
 orbit:[0,0,7,3,0,10,7,6,12,12,7,6,5,3,2,-2],
 rhythm:[0,7,3,10,0,12,7,15,2,9,5,12,2,14,9,17]
}
export function score(id){
 let step=0,next=0
 return {
  reset(){step=next=0},
  tick(ac,out,time,level=0){
   if(!ac||!out||time<0)return
   const rate={tideway:126,sunward:level?132:114,bloom:94,orbit:142,rhythm:112}[id]
   if(!rate&&id!=='drift'&&id!=='starfall')return
   const interval=rate?30/rate:id==='starfall' ? .68-.46*level : .61-.37*level
   if(next<time-.18){
     const skipped=Math.ceil((time-next)/interval)
     step+=skipped;next+=skipped*interval
   }
   while(next<time+.105){
     const at=ac.currentTime+Math.max(0,next-time),n=step++,i=n%16
     next+=interval
     const play=(m,d,w,v)=>note(ac,out,at,m,d,w,v)
     if(id==='drift'||id==='starfall'){
       play(id==='drift'?[40,35][n%2]:[41,34,38,31][n%4],interval*.59,'square',.031)
       continue
     }
     const tune=id==='tideway'&&level?'river':id==='sunward'&&level?'coast':id
     const p=patterns[tune][i],root=[0,-5,3,-2][Math.floor(n/16)%4]
     if(id==='tideway'){
       play(69+p+root,.135,'square',.025)
       if(i%2===0)play(45+root+(i%4?7:0),.21,'triangle',.066)
       if(i%4===3)play(81+root+p,.055,'square',.013)
     }else if(id==='bloom'){
       play(59+p+root,.53,'fm',.058)
       if(i%4===0)play(35+root,.94,'triangle',.092)
     }else{
       if(id!=='rhythm'){
         if(i%4!==1)play(62+p+root,id==='orbit' ? .18 : .34,'fm',.062)
         if([0,3,6,8,11,14].includes(i))play(38+root+(i===6?7:0),.28,'triangle',.113)
         if(i%4===3)for(const k of [0,7,10])play(53+k+root,.18,'fm',.029)
       }
       if(i%4===0||i===7)play(0,.23,0,.145)
       if(i%4===2)play(0,.17,1,.085)
       if(i%2)play(0,.063,2,.046)
     }
   }
  }
 }
}
export function preview(id,ac,out){
 id=({'night-shift':'courier','redline-orbit':'orbit',cloudline:'rhythm'})[id]||id
 const sound=score(id)
 if(['echo','prism','courier'].includes(id)){
   const seq={echo:[76,57,76,67],prism:[57,61,66,69,76,81],courier:[71,79,71,79,76,72,67,83]}[id]
   seq.forEach((m,i)=>note(ac,out,ac.currentTime+i*(id==='echo'?.39:.17),m,.119,'square',.048))
 }
 if(id==='rhythm')patterns.rhythm.forEach((p,i)=>note(ac,out,ac.currentTime+i*60/112,48+p,.24,'triangle',.09))
 const start=ac.currentTime
 const timer=setInterval(()=>{
   const t=ac.currentTime-start
   if(t>8.4){clearInterval(timer);return}
   sound.tick(ac,out,t,['drift','starfall'].includes(id)?t/9:Number(t>4))
 },28)
 return ()=>clearInterval(timer)
}
