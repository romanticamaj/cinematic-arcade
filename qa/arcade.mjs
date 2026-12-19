import {T,random} from '../games/stage.js'
import {tunnel,vault} from '../games/depth.js'
import {tidal} from '../games/tidal.js'
import {foundry} from '../games/foundry.js'
import {crystal} from '../games/crystal.js'
import {courier} from '../games/courier.js'
import {orbit} from '../games/redline.js'
import {rhythm} from '../games/cloudline.js'
import {tideway} from '../games/tideway.js'
export const games={echo:tunnel,prism:vault,drift:foundry,sunward:tidal,bloom:crystal,'night-shift':courier,'redline-orbit':orbit,cloudline:rhythm,tideway}

// Exercise actual scenes with a simulation clock. No renderer or privileged moves.
export function run(id,mode='arcade',fps=60,aspect=1.6,seed=1972){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,aspect,.08,120)
 const g={id,mode,scene,camera,dt:1/fps,frames:0,time:0,sounds:[],events:[],cue:'',stats:'',feedback:''}
 const api={
   rng:random(seed),
   get mode(){return g.mode},
   clock:()=>g.time,
   stats(v){g.stats=v},
   cue(v){g.cue=v},
   suggest(v){g.suggested=v},
   feedback(v){g.feedback=v},
   learn(){g.learned=true},
   sound(v){g.sounds.push(v);g.events.push([g.time,v])},
   finish(...result){if(g.result)throw Error('duplicate finish');g.result=result}
 }
 const s=g.session=games[id].create({camera,scene,api})
 s.reset()
 g.press=k=>{if(!g.result)s.press(k)}
 g.tick=(keys=[],dt=g.dt)=>{
   if(g.result)return
   g.frames++;g.time+=dt
   s.update(dt,true,new Set(keys),g.time)
 }
 g.wait=(seconds,keys=[])=>{
   const until=g.time+seconds
   while(!g.result&&g.time<until-1e-7)g.tick(keys,Math.min(g.dt,until-g.time))
 }
 g.count=k=>g.sounds.filter(v=>v===k).length
 return g
}
