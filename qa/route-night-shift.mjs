import {delivery} from '../games/courier.js'

// A scripted courier for Night Shift. It reads the scene's telemetry and only ever presses buttons.
// `secrets` vaults into the bricked-up rooms; `hunt` takes overcharge cells and chases the pack.
// `stop(view)` ends the script early so a test can take over from a known position.
const {neighbor,size,reach}=delivery
const keys=['up','right','down','left']
const compass=[[0,-1],[1,0],[0,1],[-1,0]]
const gap=(a,b)=>Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))

// Breadth-first walk. `safe(cell,k)` rejects a cell the pack could reach about when we would.
function path(open,from,goal,safe){
 if(from===goal)return []
 const prev=new Map([[from,-1]]),depth=new Map([[from,0]]),queue=[from]
 for(let i=0;i<queue.length;i++)for(const way of compass){
   const next=neighbor(queue[i],way),k=depth.get(queue[i])+1
   if(!open.has(next)||prev.has(next)||(safe&&!safe(next,k)))continue
   prev.set(next,queue[i]);depth.set(next,k)
   if(next===goal){
     const cells=[]
     for(let cell=next;cell!==from;cell=prev.get(cell))cells.unshift(cell)
     return cells
   }
   queue.push(next)
 }
 if(goal!==undefined)return null
 return {prev,depth}
}
function spread(open,sources){
 const far=new Map(),queue=[]
 for(const cell of sources)if(!far.has(cell)){far.set(cell,0);queue.push(cell)}
 for(let i=0;i<queue.length;i++)for(const way of compass){
   const next=neighbor(queue[i],way)
   if(open.has(next)&&!far.has(next)){far.set(next,far.get(queue[i])+1);queue.push(next)}
 }
 return far
}

export function pilot(g,{secrets=false,hunt=false,pace=.18,limit=165,horizon=2,ratio=.5,narrow=.3,broad=1.3,trigger=2,patience=5,reachFor=12,lure=7,need=3,stop}={}){
 const view=g.scene.userData.shift
 const key=(from,to)=>keys[compass.findIndex(way=>neighbor(from,way)===to)]
 let idle=0
 while(!g.result&&g.time<limit){
   if(stop?.(view))return
   if(view.busy){g.wait(.1);continue}
   const L=view.layout,me=view.player
   const walk=new Set([...L.open].filter(cell=>cell===me||view.passable(cell)))
   const far=reach(walk,me)
   const close=h=>far.get(h.cell)??gap(h.cell,me)
   if(view.pulse&&view.surge<=0&&view.hunters.some(h=>h.danger&&h.kind!=='warden'&&close(h)<=trigger))g.press('pulse')
   // A stunned hunter that is about to wake is as dangerous as one that never stopped.
   const left=Math.max(view.surge,view.stun)
   const threats=view.hunters.filter(h=>h.danger||(h.weak&&left<.7))
   const wide=!view.pulse&&left<=0
   // How many steps the pack needs to reach each cell, set against how many we need.
   const heat=spread(L.open,threats.map(h=>h.cell))
   const boss=spread(L.open,threats.filter(h=>h.kind==='warden').map(h=>h.cell))
   const margin=wide?broad:narrow
   const cool=(cell,k)=>k>horizon||((heat.get(cell)??99)>ratio*k+margin&&(boss.get(cell)??99)>ratio*k+broad)
   const avoid={has:cell=>!cool(cell,1)}
   const lanes=[0,1,2,3].flatMap(way=>{
     const wall=neighbor(me,compass[way]),land=wall<0?-1:neighbor(wall,compass[way])
     return wall>=0&&!view.passable(wall)&&land>=0&&view.passable(land)?[{way,land}]:[]
   })
   // Inside the bricked-up room the only way out is back over a wall, away from the pack.
   if(me===L.secret){
     if(!view.vault){g.wait(.1);continue}
     const out=lanes.filter(lane=>!avoid.has(lane.land)).sort((a,b)=>
       Math.min(...threats.map(h=>gap(h.cell,b.land)),99)-Math.min(...threats.map(h=>gap(h.cell,a.land)),99))[0]
     if(!out){if(view.pulse)g.press('pulse');g.wait(.1);continue}
     g.press(keys[out.way]);g.press('vault');g.wait(.4)
     continue
   }
   const weak=view.hunters.filter(h=>h.weak&&far.has(h.cell)&&far.get(h.cell)*pace<view.surge-.25&&far.get(h.cell)<=reachFor)
   let goal
   if(hunt&&weak.length)goal=weak.sort((a,b)=>far.get(a.cell)-far.get(b.cell))[0].cell
   else if(secrets&&view.secret!==null&&view.rush===null){
     const doors=compass.map(way=>neighbor(neighbor(view.secret,way),way)).filter(cell=>far.has(cell))
     goal=doors.sort((a,b)=>far.get(a)-far.get(b))[0]
     if(goal===me){
       if(!view.vault){g.wait(.1);continue}
       g.press(keys[compass.findIndex(way=>neighbor(neighbor(me,way),way)===view.secret)]);g.press('vault');g.wait(.4)
       continue
     }
   }
   const nearest=list=>list.filter(cell=>far.has(cell)).sort((a,b)=>far.get(a)-far.get(b)||a-b)[0]
   if(goal===undefined&&hunt&&view.power.length&&view.surge<=0){
     const cell=nearest(view.power)
     // Save an overcharge for the moment the pack is close enough to be caught.
     const prey=view.hunters.filter(h=>!h.rest&&gap(h.cell,cell)<=lure)
     if(cell!==undefined&&far.get(cell)<=8&&(view.armor?prey.some(h=>h.kind==='warden'):prey.length>=need))goal=cell
   }
   // Without a pulse in hand, an overcharge cell is the way out of a closing net.
   if(goal===undefined&&wide&&view.power.length&&threats.filter(h=>close(h)<=5).length>=2){
     const cell=nearest(view.power)
     if(cell!==undefined&&far.get(cell)<=7)goal=cell
   }
   if(goal===undefined)goal=view.rush??nearest(view.cores)
   if(goal===undefined)goal=view.cores.length?view.cores[0]:L.exit
   let way=path(walk,me,goal,cool)
   if(!way){
     // No safe line to the job. Drift to the coolest cell in reach, vault clear, or wait a beat.
     const {prev,depth}=path(walk,me,undefined,cool)
     let best=me,score=(heat.get(me)??99)
     for(const [cell,k] of depth){
       if(cell===me||cell===L.secret)continue
       const value=(heat.get(cell)??99)-.75*k+(view.power.includes(cell)?6:0)
       if(value>score+.01){score=value;best=cell}
     }
     const hot=(heat.get(me)??99)<=3
     const jump=lanes.filter(lane=>lane.land!==L.secret&&(heat.get(lane.land)??99)>(heat.get(me)??99)+1)
       .sort((a,b)=>heat.get(b.land)-heat.get(a.land))[0]
     if(best!==me&&(hot||++idle>patience)){
       idle=0
       let cell=best
       while(prev.get(cell)!==me)cell=prev.get(cell)
       g.press(key(me,cell));g.wait(pace);continue
     }
     if(hot&&view.vault&&jump&&view.grounded){g.press(keys[jump.way]);g.press('vault');g.wait(.4);continue}
     if(hot&&best===me){
       const step=compass.map(w=>neighbor(me,w)).filter(cell=>walk.has(cell)&&!threats.some(h=>h.cell===cell))
         .sort((a,b)=>(heat.get(b)??99)-(heat.get(a)??99))[0]
       if(step!==undefined&&(heat.get(step)??99)>(heat.get(me)??99)){g.press(key(me,step));g.wait(pace);continue}
     }
     g.wait(.06);continue
   }
   idle=0
   if(!way.length){g.wait(.06);continue}
   g.press(key(me,way[0]));g.wait(pace)
 }
}
