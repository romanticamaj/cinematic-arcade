/* Render the game itself at deterministic intervals and schedule its sound graph offline. */
window.framesToRun=[]
window.requestAnimationFrame=cb=>framesToRun.push(cb)
window.simulated=0
performance.now=()=>simulated*1000
window.AudioContext=class extends OfflineAudioContext{
 constructor(){super(1,44100*11,44100);window.track=this}
 get currentTime(){return simulated}
 resume(){return Promise.resolve()}
 suspend(){return Promise.resolve()}
}
window.getAudio=async()=>{
 const samples=(await track.startRendering()).getChannelData(0)
 const bytes=new Int16Array(samples.length)
 for(let i=0;i<samples.length;i++)bytes[i]=Math.round(32760*Math.tanh(samples[i]*3.5))
 const view=new Uint8Array(bytes.buffer)
 let str=''
 for(let i=0;i<view.length;i+=8192)str+=String.fromCharCode(...view.subarray(i,i+8192))
 return btoa(str)
}
window.prepare=async e=>{
 const canvas=document.createElement('canvas')
 canvas.width=1280;canvas.height=720
 const ctx=canvas.getContext('2d',{alpha:false})
 const game=document.querySelector('#field,#game')
 let held=new Set()
 const say=(s,x,y,size,c,w=700)=>{ctx.fillStyle=c;ctx.font=w+' '+size+'px Space, Microsoft JhengHei, sans-serif';ctx.fillText(s,x,y)}
 const clip=(str,y)=>{
   let line=''
   ctx.font='600 25px Microsoft JhengHei, sans-serif'
   for(const ch of str){
     if(ctx.measureText(line+ch).width>396){
       say(line,53,y,25,'#e2eef3',600);line='';y+=42
     }
     line+=ch
   }
   say(line,53,y,25,'#e2eef3',600)
 }
 const key=(code,on)=>dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
 if(!e.intro)document.querySelector('#start').click()
 else window.track=new AudioContext()
 await document.fonts.ready
 window.drawFrame=(frame)=>{
   const t=frame/20
   simulated=t
   const keys=new Set()
   const tap=code=>{key(code,true);key(code,false)}
   if(!e.intro){
     const cue=document.querySelector('#cue')?.textContent||''
     if(e.id==='echo'||e.id==='prism'){
       if(cue.includes('發球')||frame===0)tap('Space')
       if(frame%44<8)keys.add(frame%88<44?'ArrowRight':'ArrowLeft')
       if(frame%23===0)tap('KeyX')
     }
     if(e.id==='starfall'){keys.add('Space');keys.add('KeyT');if(frame===68)tap('KeyV')}
     if(e.id==='drift'){
       keys.add('Space');keys.add('ArrowRight')
       if(frame%30<7)keys.add('ArrowUp')
       if(frame%80===2)tap('KeyX')
     }
     if(e.id==='night-shift'){
       if(frame<18||frame>72)keys.add('ArrowRight')
       else keys.add('ArrowDown')
       if(frame===16)tap('Space')
       if(frame===19||frame===82)tap('ShiftLeft')
       if(frame===60||frame===105)tap('KeyV')
     }
     if(e.id==='tideway'){
       if(frame%7===3)tap('ArrowUp')
       if(frame===34)tap('Space')
     }
     if(e.id==='sunward'){
       if(frame%46<13)keys.add(frame%92<46?'ArrowRight':'ArrowLeft')
       if(frame%64===10)tap('Space')
       if(frame===88)tap('KeyX')
     }
     if(e.id==='bloom'){
       if(frame%16===0)tap('ArrowUp')
       if(frame%16===3||frame%16===5)tap(Math.floor(frame/16)%3===1?'ArrowRight':'ArrowLeft')
       if(frame%16===11)tap('Space')
     }
     if(e.id==='redline-orbit'){
       if(cue==='現在格擋')tap('KeyK')
       if(cue==='現在閃身')tap('KeyL')
       if(cue.includes('出拳'))tap('KeyJ')
       if(document.querySelector('#stats').textContent.includes('超載就緒'))tap('Space')
     }
     if(e.id==='cloudline'){
       const n=Math.floor((t-3)/(60/112))
       if(n>=0)keys.add(['KeyD','KeyF','KeyJ'][[0,1,2,1,0,2,1,2,1,0,1,2,1,2,0,2][n]])
     }
     for(const k of keys)if(!held.has(k))key(k,true)
     for(const k of held)if(!keys.has(k))key(k,false)
     held=keys
     for(const cb of framesToRun.splice(0))cb(t*1000)
   }
   ctx.fillStyle='#060d17';ctx.fillRect(0,0,1280,720)
   ctx.save()
   ctx.beginPath();ctx.roundRect(482,32,768,648,22);ctx.clip()
   if(e.intro){
     const grad=ctx.createRadialGradient(866,356,15,866,356,440)
     grad.addColorStop(0,'#124640');grad.addColorStop(1,'#010910')
     ctx.fillStyle=grad;ctx.fillRect(482,32,768,648)
     ctx.strokeStyle='#aaffcf19';ctx.lineWidth=1
     for(let j=0;j<20;j++){ctx.strokeRect(482+48*j,32,48,648);ctx.strokeRect(482,32+48*j,768,48)}
     ctx.shadowColor='#5fffba';ctx.shadowBlur=19
     ctx.fillStyle='#b8ffd0';ctx.fillRect(555,527,620,4);ctx.fillRect(864,416,4,111)
     for(let j=0;j<45;j++){
       const f=1-Math.abs(((t-j*.007+4)%4)/2-1)
       ctx.globalAlpha=(1-j/45)**2;ctx.beginPath()
       ctx.arc(566+600*f,516-303*4*f*(1-f),7,0,7);ctx.fill()
     }
     ctx.globalAlpha=1;say('OSCILLOSCOPE    /    1958',713,613,21,'#93ffce')
   }else{
     ctx.drawImage(game,482,32,768,648)
     if(e.id==='starfall')ctx.drawImage(document.querySelector('#glass'),482,32,768,648)
   }
   ctx.restore()
   say('CINEMATIC    /    ARCADE',53,80,22,e.color)
   say('一段可以玩的街機史',53,120,22,'#839bae')
   say(String(e.year),46,267,121,e.color)
   say(e.reference,53,321,e.reference.length>23?20:27,'white')
   const second=t>=5
   say(second?'02    聲音設計':'01    遊戲設計',53,395,19,e.color)
   clip(second?e.b:e.a,450)
   say(e.intro?'序章    /    電子網球':'遊戲實景    /    '+e.title,53,651,20,'#a4bbc7')
   ctx.fillStyle=e.color;ctx.fillRect(0,712,1280*(e.index+t/10)/11,8)
   ctx.fillStyle='rgba(4,10,18,'+Math.max(0,1-t*4,1-(10-t)*4)+')';ctx.fillRect(0,0,1280,720)
   return canvas.toDataURL('image/jpeg',.94).split(',')[1]
 }
}
