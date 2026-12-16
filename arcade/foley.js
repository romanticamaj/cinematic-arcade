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

export function effects(ac,out){
 const buffers=new Map(),recent=new Map(),voices=new Set()
 const delay=ac.createDelay(.25),send=ac.createGain(),dark=ac.createBiquadFilter()
 delay.delayTime.value=.097;send.gain.value=.14;dark.frequency.value=3150
 send.connect(delay).connect(dark).connect(out)
 let variation=0
 function play(name,pan=0,pitch=1,wait=0){
   const time=ac.currentTime,at=time+wait
   if((recent.get(name)??-1)>at||voices.size>=24)return
   recent.set(name,time+({blocked:.36,foot:.07,fire:.055,facet:.045,good:.018,exact:.018,select:.07}[name]??.056))
   if(!buffers.has(name)){
     const pcm=printCue(name),buffer=ac.createBuffer(1,pcm.length,rate)
     buffer.copyToChannel(pcm,0)
     buffers.set(name,buffer)
   }
   const source=ac.createBufferSource(),gain=ac.createGain(),pos=ac.createStereoPanner()
   source.buffer=buffers.get(name)
   const [kind,,,volume]=cues[name]
   source.playbackRate.value=pitch*(rings[kind]?1:1+.019*sin(++variation*2.4))
   gain.gain.value=volume
   pan=Math.max(-.85,Math.min(.85,pan))
   pos.pan.value=pan
   if(kind==='swoosh'){
     pos.pan.setValueAtTime(pan,at)
     pos.pan.linearRampToValueAtTime(name==='pass'?pan*.35:-pan,at+source.buffer.duration)
   }
   source.connect(gain).connect(pos).connect(out)
   pos.connect(send)
   voices.add(source)
   source.onended=()=>voices.delete(source)
   source.start(at)
   return volume
 }
 function clear(){
   for(const s of voices)s.stop()
   voices.clear();recent.clear()
 }
 return {play,clear}
}
