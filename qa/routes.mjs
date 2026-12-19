import {run} from './arcade.mjs'
import {splits,surface} from '../games/tidal.js'
import {chart} from '../games/cloudline.js'
import {delivery} from '../games/courier.js'
import {Pilot,incoming} from '../public/pilot.js'

// Strategies issue the same actions as the player, never write to the world.
// They establish feasibility. They are not a substitute for human difficulty ratings.
export const routes={
 echo(g){
   const pad=g.scene.getObjectByName('Baton'),aim=g.scene.getObjectByName('Intercept')
   g.press('action')
   while(!g.result&&g.time<40){
     const d=Math.atan2(aim.position.x,-aim.position.y)-pad.rotation.z
     const turn=Math.atan2(Math.sin(d),Math.cos(d))
     g.tick(aim.visible&&Math.abs(turn)>.2?[turn>0?'right':'left']:[])
   }
 },
 prism(g){
   for(let face=0;face<8&&!g.result;face++){
     if(face){g.press('right');g.wait(.26)}
     if(g.cue.includes('尋找')||g.cue.includes('清空')){g.press('alt');g.wait(.25)}
     g.press('action');g.wait(.32)
     if(g.cue.includes('再次')){g.press('action');g.wait(.32)}
     g.wait(.6)
   }
 },
 drift(g){
   const p=g.scene.getObjectByName('Winch').position,ore=g.scene.children.filter(o=>o.name==='Ore')
   while(!g.result&&g.time<78){
     const next=ore.find(o=>o.position.z<=p.z)
     const keys=[]
     if(next){
       const dx=next.position.x-p.x,dy=next.position.y-p.y
       if(Math.abs(dx)>.4)keys.push(dx>0?'right':'left')
       if(Math.abs(dy)>.4)keys.push(dy>0?'up':'down')
     }
     g.wait(.1,keys)
   }
 },
 sunward(g){
   const p=g.scene.getObjectByName('Vector').position
   let nextBoost=1
   while(!g.result&&g.time<80){
     if(g.time>=nextBoost){g.press('action');nextBoost+=6}
     const d=Math.max(0,-p.z),sector=Math.min(2,Math.floor(d/600))
     const error=surface(d,splits[sector][1]).x-p.x
     g.wait(.1,Math.abs(error)<.62?[]:[error>0?'right':'left'])
   }
 },
 bloom(g){
   const seed=g.scene.getObjectByName('Current seed')
   const taken=new Set()
   let slot=0
   g.wait(.3)
   for(let i=0;i<26&&!g.result;i++){
     const color=seed.children.findIndex(c=>c.visible)
     const choices=[]
     for(const layer of [0,1])for(let j=0;j<8;j++){
       if((layer+j)%4!==color||taken.has(layer*8+j))continue
       const turn=(j-slot+12)%8-4
       choices.push({turn,layer,j})
     }
     const best=choices.sort((a,b)=>Math.abs(a.turn)-Math.abs(b.turn))[0]
     if(!best)break
     taken.add(best.layer*8+best.j);slot=best.j
     g.press(best.layer?'down':'up')
     for(let i=0;i<Math.abs(best.turn);i++){g.press(best.turn>0?'right':'left');g.wait(.21)}
     g.wait(.28);g.press('action');g.wait(.55)
   }
 },
 'night-shift'(g){
   const {route,start,exit,parcelCells}=delivery
   let player=start,life
   const step={1:'right','-1':'left',13:'down','-13':'up'}
   for(const goal of [...parcelCells,exit]){
     for(let n=0;n<70&&goal!==player&&!g.result;n++){
       const to=route(player,goal)
       if(!step[to-player])throw Error('disconnected maze')
       if(g.cue.includes('追兵靠近')||(!life&&g.mode!=='expert'))g.press('pulse')
       g.press(step[to-player]);g.wait(.18)
       const remaining=Number(g.stats.match(/命 (\d)/)[1])
       player=life&&life!==remaining?start:to
       life=remaining
     }
   }
 },
 'redline-orbit'(g){
   let prev=''
   while(!g.result&&g.time<150){
     if(g.cue!==prev){
       if(g.cue==='現在格擋')g.press('parry')
       if(g.cue==='現在閃身')g.press('dodge')
       if(g.cue.includes('出拳')&&!prev.includes('出拳'))g.press('hit')
     }
     prev=g.cue
     g.tick(g.cue.includes('出拳')?['hit']:[])
   }
 },
 cloudline(g){
   for(const note of chart){
     const beat=(note.time-3)*112/60
     if(g.mode==='practice'&&Math.abs(beat-Math.round(beat))>.1)continue
     while(g.time<note.time-1e-6)g.tick()
     const action='lane'+note.lane
     g.press(action)
     g.wait(Math.round(beat)%8===3?.42:.09,[action])
   }
   g.wait(2)
 },
 tideway(g){
   const pip=g.scene.getObjectByName('Pip')
   const lanes=g.scene.children.filter(o=>['traffic','raft'].includes(o.name))
   const hop=k=>{g.press(k);g.wait(.2)}
   let nextMove=2
   g.tick()
   while(!g.result&&g.time<95){
     const {x,z}=pip.position,n=Math.round(6-z)
     if(n>=11){
       const delta=[-3,3,0][Number(g.stats.match(/送達 (\d)/)[1])]-x
       hop(Math.abs(delta)<.55?'up':delta>0?'right':'left')
     }else if(n===0||n===5){
       const align=n===0?lanes.filter(o=>o.name==='traffic').every(o=>Math.abs(x-o.position.x)>1.12):
         [6,7,8,9,10].every(k=>lanes.some(o=>o.position.z===6-k&&Math.abs(x-o.position.x)<1.68&&(k!==6||o.position.y<=.59)))
       if(align&&g.stats.includes('凝時 就緒')){
         g.press('action')
         for(let i=0;i<(n===0?5:6);i++)hop('up')
       }else if(g.time+1e-7>=nextMove){
         hop(x>=3?'left':'right')
         while(nextMove<=g.time+1e-7)nextMove+=2.2
       }else g.tick()
     }else g.tick()
   }
 }
}

export function clearRoute(id,mode,fps,seed){
 if(id==='starfall'){
   const p=new Pilot(()=>{},mode)
   const goal=4
   const step=1/120
   let next=0,roll=false
   while(p.time<130&&!p.over&&p.wave<goal){
     if(p.time>=next){next+=1/fps;roll=incoming(p)<.22&&p.dash<=0}
     p.step(step,{track:true,fire:true,flip:roll});roll=false
   }
   return {time:p.time,result:[p.pattern,p.wave+' 波',p.score,p.wave===goal]}
 }
 const g=run(id,mode,fps,1.6,seed)
 routes[id](g)
 return g
}
