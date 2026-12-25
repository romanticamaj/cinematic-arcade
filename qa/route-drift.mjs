// Drift pilot: reads only what a player can see (tug, ore, hooks, hazards and
// their motion) and answers with stick and button input. It never writes state.
// `graze` hugs cargo edges, `sling` rides the magnetic cable for bonus pickups.
export function driftRoute(g,style={}){
 style={graze:false,sling:false,skip:0,limit:165,...style}
 const scene=g.scene,p=scene.getObjectByName('Winch').position
 const named=name=>scene.children.filter(o=>o.name===name)
 const marks=named('Gate'),ores=named('Ore'),mouths=named('Furnace'),doors=named('Exit'),rocks=named('Slag')
 const at=(list,z,slack=3)=>list.find(o=>Math.abs(o.position.z-z)<slack)
 let lastZ=p.z,speed=10,top=0,held=false,waiting=false,side=1,passed=0
 let lastX=p.x,lastY=p.y,vx=0,vy=0
 const wrap=x=>((x+9)%18+18)%18-9
 const step=.05
 g.tick();speed=top=(lastZ-p.z)/g.dt;lastZ=p.z
 while(!g.result&&g.time<style.limit&&!style.until?.(g)){
   const gate=marks.filter(m=>m.userData.kind&&m.position.z<p.z+3.2).sort((a,b)=>b.position.z-a.position.z)[0]
   const keys=[]
   if(gate){
     const {kind,cy,angle,spin}=gate.userData,z=gate.position.z
     // Arrival time if the tug stops braking now and climbs back to cruise.
     const eta=Math.max(0,p.z-z)/top+Math.max(0,top-speed)/(3*top)
     const ore=at(ores,z-2,1)
     let tx=p.x,ty=p.y
     if(kind==='wall'||kind==='press'){
       const up=Math.sign(ore.position.y)
       tx=ore.position.x
       ty=style.graze&&kind==='wall'?up*2.72:kind==='press'?up*Math.max(4.5,up*cy+3.5):up*4.5
       if(passed<style.skip)ty=-ty
     }else if(kind==='arm'||kind==='girder'){
       // Predict where the beam will be on arrival. Take the ore when it is clear,
       // otherwise cross at right angles to the beam on the ore's side.
       const a=angle+spin*eta,clear=q=>Math.abs(q.x*Math.sin(a)-q.y*Math.cos(a))
       const up=Math.sign(ore.position.y)||1
       const normal={x:-Math.sin(a),y:Math.cos(a)},flip=Math.sign(normal.y*up)||1
       const safe={x:normal.x*flip*4.6,y:normal.y*flip*4.6}
       const room=clear(ore.position),far=p.z-z>7
       // Brake until the ore is well clear of the beam, as a player waits for the arm.
       waiting=!!spin&&ore.visible&&far&&room<(waiting?3.4:2.8)
       if(waiting)keys.push('alt')
       const pick=ore.visible&&(far||room>2.3)?ore.position:safe
       tx=pick.x;ty=pick.y
     }else if(kind==='furnace'){const m=at(mouths,z);tx=m.position.x;ty=m.position.y}
     else if(kind==='exit'){tx=0;ty=0}
     // Stay on the current side until drifting slag in this gap is behind the tug.
     // Only a rock that will meet the tug matters. Predict where it will be.
     const rock=rocks.find(r=>{
       if(!r.visible||r.position.z>p.z+1.6||r.position.z<z)return false
       const wait=Math.max(0,p.z-r.position.z)/Math.max(4,speed)
       return Math.abs(wrap(r.position.x+r.userData.vx*wait)-(wait>.5?tx:p.x))<3.4
     })
     if(rock&&Math.sign(ty)!==side)ty=side*Math.max(3.6,Math.abs(p.y))
     else if(Math.abs(p.y)>2.4)side=Math.sign(p.y)
     // Lead the stick by the tug's own drift so it settles instead of overshooting.
     const ex=tx-(p.x+vx*.24),ey=ty-(p.y+vy*.24)
     if(Math.abs(ex)>.3)keys.push(ex>0?'right':'left')
     if(Math.abs(ey)>.25)keys.push(ey>0?'up':'down')
     if(style.sling&&ore?.visible&&(kind==='wall'||kind==='press')){
       // Hold while the hook is in reach, let go once to re-arm for the next one.
       const hookZ=z+9
       held=p.z-hookZ<21.5&&p.z>hookZ-3
       if(held)keys.push('action')
     }
     if(gate.userData.passed)passed=marks.filter(m=>m.userData.passed).length
   }
   g.wait(step,keys)
   speed=(lastZ-p.z)/step;lastZ=p.z
   vx=(p.x-lastX)/step;vy=(p.y-lastY)/step;lastX=p.x;lastY=p.y
   top=Math.max(top*.995,speed,4)
 }
}
