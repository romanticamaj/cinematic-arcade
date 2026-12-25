import {splits,surface,width,courses,stageLength} from '../games/tidal.js'

// A driving strategy for Sunward that only presses keys and reads the scene.
// Ten times a second it reads the car, the traffic and the rival from their meshes,
// measures their speeds from the last look, and rolls each candidate line forward
// 1.6 s with the published road width and steering rate. It takes the first line
// that touches nothing, brakes only when none is free, and spends battery on the
// turbo when the boosted line is also free. A 0.1 s grid keeps 30, 60 and 120 Hz
// runs on the same decisions.
//  line   1 gold gate on the wall (default), 0 cyan gate under the bridge, -1 no gate,
//         or a function of the stage index
//  high   ride the wall after a gold gate and through the last stage
//  graze  brush past traffic at 3.1 m for the chain multiplier
//  tail   sit in the rival's slipstream instead of passing it
export function cruise(g,{line=1,boost=true,graze=false,high=true,tail=false,limit=170}={}){
 const p=g.scene.getObjectByName('Vector').position
 const cars=g.scene.children.filter(o=>o.name==='Comet')
 const rival=g.scene.getObjectByName('Rival')
 const course=courses[['practice','arcade','expert'].indexOf(g.mode)]
 const lanes=[-4,0,4],strips=Array.from({length:181},(_,i)=>i/4-15),track=new Map()
 const nearest=(d,x,list)=>list.reduce((a,u)=>Math.abs(surface(d,u).x-x)<Math.abs(surface(d,a).x-x)?u:a)
 const pace=(o,at,fallback)=>{
   const was=track.get(o)
   track.set(o,{at,time:g.time})
   return was&&g.time>was.time&&Math.abs(at-was.at)<12?(at-was.at)/(g.time-was.time):fallback
 }
 let home=0,lastBoost=-9,prev=null
 while(!g.result&&g.time<limit){
   const d=Math.max(0,-p.z),sector=Math.min(course.length-1,Math.floor(d/stageLength)),t=d%stageLength
   const u=nearest(d,p.x,strips)
   const speed=prev&&g.time>prev.time?(d-prev.d)/(g.time-prev.time):30
   const slide=prev&&g.time>prev.time?(u-prev.u)/(g.time-prev.time):0
   prev={d,u,time:g.time}
   const others=[]
   for(const o of cars){
     if(!o.visible){track.delete(o);continue}
     const at=-o.position.z
     others.push({at,u:nearest(at,o.position.x,lanes),speed:pace(o,at,14),wide:2.7,long:5})
   }
   let draft=null
   if(rival?.visible){
     const at=-rival.position.z,across=nearest(at,rival.position.x,strips)
     const foe={at,u:across,speed:pace(rival,at,speed),wide:2.5,long:4.8}
     if(tail&&at-d>5&&at-d<45&&Math.abs(across)<6&&u<7)draft=foe
     else others.push(foe)
   }
   const grip=course[sector]==='rain'?.5:1
   // Seconds until this line touches something, or Infinity.
   function free(target,brake,push=0){
     let su=u,sdx=slide,sd=d,sv=speed+push
     for(let k=1;k<=96;k++){
       if(brake)sv+=(13-sv)*(1-Math.exp(-2.4/60))
       const steer=Math.abs(target-su)<.4?0:Math.sign(target-su)
       sdx+=(steer*16-sdx)*Math.min(1,9*grip/60)
       sd+=sv/60
       su=Math.min(width(sd,1)-1.19,Math.max(width(sd,-1)+1.19,su+sdx/60))
       for(const o of others)if(Math.abs(o.at+o.speed*k/60-sd)<o.long&&Math.abs(o.u-su)<o.wide)return k/60
     }
     return Infinity
   }
   const gated=sector<course.length-1,pick=typeof line==='function'?line(sector):line
   const gate=gated&&t<372&&pick>=0?splits[sector][pick]:null
   let want=home
   if(t>138&&t<470&&(gated?pick===1:high))want=gate??19
   else if(gate!==null&&pick===0&&t>112)want=gate
   else if(u>6.5)want=4
   const options=[]
   if(draft)options.push(draft.u)
   if(graze&&Math.abs(want)<=4)for(const o of [...others].sort((a,b)=>a.at-b.at)){
     const gap=o.at-d
     if(o.wide<2.7||gap<0||gap>(o.speed<0?120:50))continue
     for(const side of [o.u-3.1,o.u+3.1].sort((a,b)=>Math.abs(a-u)-Math.abs(b-u)))if(Math.abs(side)<=5.5)options.push(side)
     break
   }
   options.push(want,...[...lanes].sort((a,b)=>Math.abs(a-want)-Math.abs(b-want)))
   const keys=[]
   let target=options.find(o=>free(o,false)===Infinity)
   if(target===undefined){
     keys.push('down')
     target=options.find(o=>free(o,true)===Infinity)??options.reduce((a,o)=>free(o,true)>free(a,true)?o:a)
   }
   if(lanes.includes(target))home=target
   else if(Math.abs(target)<=5.6)home=nearest(d,surface(d,target).x,lanes)
   // Hold station behind the rival: ease off before the bumpers meet.
   if(draft&&target===draft.u&&draft.at-d<9&&!keys.length)keys.push('down')
   const battery=Number(g.stats.match(/電量 (\d+)/)?.[1]||0)
   const sprint=sector===course.length-1
   if(boost&&!keys.length&&!draft&&battery>=(sprint?30:60)&&g.time-lastBoost>1.75&&free(target,false,16)===Infinity){
     g.press('action');lastBoost=g.time
   }
   const error=surface(d,target).x-p.x
   if(Math.abs(error)>=(lanes.includes(target)||target===want?.5:.3))keys.push(error>0?'right':'left')
   g.wait(.1,keys)
 }
 return g
}
