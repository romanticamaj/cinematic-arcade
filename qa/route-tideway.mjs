// A crossing strategy for Tideway that only presses keys and reads the scene.
// It waits on safe ground until every row up to the next safe row lines up in one
// column, freezes the tide, then hops straight through. Decisions fall on a 0.1 s
// grid so 30, 60 and 120 Hz runs see the same world.
// io: {scene, press(key), wait(seconds), stats (string), over() -> boolean, time() -> seconds}
export function ferry(io,{pearls=false,gateFirst=false,limit=160,patience=5}={}){
 const pip=io.scene.getObjectByName('Pip').position
 const pieces=io.scene.children.filter(o=>['traffic','raft','sinker','sandbar'].includes(o.name))
 const gems=io.scene.children.filter(o=>o.name==='Pearl')
 const gates=io.scene.children.filter(o=>o.name.startsWith('Lantern gate'))
 const hop=key=>{io.press(key);io.wait(.2)}
 const seen=new Map()
 let waited=0,segment=''
 // Rows by kind, plus each piece's drift measured between two looks.
 function scan(){
   const rows=Array.from({length:13},()=>({kind:'_',list:[]})),now=io.time()
   for(const o of pieces){
     if(!o.visible){seen.delete(o);continue}
     const row=rows[Math.round(6-o.position.z)],was=seen.get(o)
     const step=was?o.position.x-was.x:0
     const drift=was&&now>was.at&&Math.abs(step)<3?step/(now-was.at):was?.drift||0
     seen.set(o,{x:o.position.x,at:now,drift})
     row.kind=o.name;row.list.push(o)
   }
   return rows
 }
 const drift=o=>seen.get(o).drift
 // Every row strictly between two safe rows can be crossed in this column right now.
 function open(rows,from,to,x,pad,ahead=0){
   let lift=0
   const off=o=>{
     const at=o.position.x+drift(o)*ahead
     return Math.abs(x-(at>7.5?at-15:at< -7.5?at+15:at))
   }
   for(let k=from+1;k<to;k++){
     const {kind,list}=rows[k]
     if(kind==='traffic'){
       if(list.some(o=>off(o)<1.12+pad))return false
       lift=0
     }else if(kind==='raft'){
       const y=list[0].position.y
       if(!ahead&&y>lift+.57||!list.some(o=>off(o)<1.68-pad))return false
       lift=y
     }else if(kind==='sinker'){
       if(!list.some(o=>o.position.y>.15&&off(o)<1.4-pad))return false
       lift=.24
     }else if(kind==='sandbar'){
       if(!list.some(o=>o.position.y> -.04&&Math.abs(x-o.position.x)<.95))return false
       lift=.07
     }
   }
   return true
 }
 while(!io.over()&&io.time()<limit){
   const n=Math.round(6-pip.z),x=Math.round(pip.x),rows=scan()
   const gate=gates.find(o=>o.visible)
   if(!gate){io.wait(.1);continue}
   if(n>=11){
     const delta=gate.position.x-pip.x
     hop(Math.abs(delta)<.55?'up':delta>0?'right':'left')
     continue
   }
   if(rows[n].kind!=='_'){io.wait(.1);continue}
   let goal=n+1
   while(goal<11&&rows[goal].kind!=='_')goal++
   const key=n+'>'+goal+'@'+gate.name
   if(key!==segment){segment=key;waited=0}
   const ready=io.stats.includes('凝時 就緒')
   // A pearl on this safe row is a free detour. One between here and the goal picks the column.
   const loose=pearls?gems.find(o=>o.visible&&Math.round(6-o.position.z)===n):null
   if(loose){hop(loose.position.x>pip.x?'right':'left');continue}
   const wanted=pearls&&waited<patience?gems.find(o=>o.visible&&6-o.position.z>n&&6-o.position.z<goal):null
   const last=goal===11
   const fits=c=>wanted?Math.abs(c-wanted.position.x)<.5:gateFirst&&last&&waited<patience?Math.abs(c-gate.position.x)<.55:true
   if(ready&&fits(x)&&open(rows,n,goal,x,.12)){
     io.press('action')
     // With the gate straight ahead, carry the run of hops through the door.
     const hops=goal-n+(last&&gateFirst&&Math.abs(x-gate.position.x)<.55?1:0)
     for(let k=0;k<hops;k++)hop('up')
     continue
   }
   // Walk toward the nearest column that fits and would be open with room to spare.
   const columns=[-5,-4,-3,-2,-1,0,1,2,3,4,5].filter(c=>c!==x&&fits(c)).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))
   const target=wanted||gateFirst&&last&&waited<patience?columns[0]:columns.find(c=>open(rows,n,goal,c,.3,Math.abs(c-x)*.2))
   if(target!==undefined&&ready)hop(target>x?'right':'left')
   else io.wait(.1)
   waited+=.1
 }
}

// The other way across: never freeze, trust the landing ring and keep hopping.
// It is faster and chains longer, and it gets wet now and then. Same io as ferry.
export function wade(io,{limit=160}={}){
 const pip=io.scene.getObjectByName('Pip').position,ring=io.scene.getObjectByName('Next landing')
 const pieces=io.scene.children.filter(o=>['traffic','raft','sinker','sandbar'].includes(o.name))
 const gates=io.scene.children.filter(o=>o.name.startsWith('Lantern gate'))
 const hop=key=>{io.press(key);io.wait(.2)}
 while(!io.over()&&io.time()<limit){
   const n=Math.round(6-pip.z),gate=gates.find(o=>o.visible)
   const kind=row=>pieces.find(o=>o.visible&&Math.round(6-o.position.z)===row)?.name||'bank'
   if(!gate){io.wait(.05);continue}
   if(n>=11){
     const delta=gate.position.x-pip.x
     hop(Math.abs(delta)<.55?'up':delta>0?'right':'left')
   }else if(n===10||kind(n+1)==='bank')hop('up')
   else if(ring.visible&&ring.children[0].visible)hop('up')
   // Riding a raft toward the edge: step back toward the middle.
   else if(['raft','sinker'].includes(kind(n))&&Math.abs(pip.x)>4.2)hop(pip.x>0?'left':'right')
   else io.wait(.05)
 }
}
