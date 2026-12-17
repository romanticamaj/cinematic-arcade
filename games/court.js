import {anchor as photoAnchor} from '../arcade/portrait.js'
import {blocked} from '../arcade/locks.js'
import {T,box,mesh,ring,glow,alloy,neon,clamp,artifact,axis,game,stage,overhead} from './terminal.js'
export const echo=game('echo','左右移動底線的球拍，按空白鍵發球。金環可充能一次，接球前按 X 打出加速曲球。先得 5 分獲勝。','← → 移動　Space 發球　X 曲球',[['action','發球'],['alt','曲球']],ctx=>court(ctx,false))
export const prism=game('prism','左右移動，空白鍵發球。擊破四片可按 X 釋放穿透球，霓虹核心會震碎相鄰護片。三次失誤前清空兩層。','← → 移動　Space 發球　X 穿透',[['action','發球'],['alt','穿透']],ctx=>court(ctx,true))
function court({scene,camera,api},bricks){
 const field=stage(scene,bricks?'prism':'echo',10,14)
 const pivot=new T.Vector3(),bat=artifact(scene,'Baton',0,.01,5.89)
 const ai=artifact(scene,'Baton',0,.01,-5.89)
 ai.rotation.y=Math.PI;ai.visible=!bricks
 const hot=neon(0xff5734),gold=neon(0xffb934)
 const orb=mesh(scene,new T.SphereGeometry(.235,24,16),neon(0xfbfff3),0,.34,0)
 glow(orb,0x7dffff,1.9,0,.05,0)
 orb.name="Resonator"
 const trail=Array.from({length:13},(_,i)=>mesh(scene,new T.SphereGeometry(.16-i*.011,8,6),i%2?field.accent:field.gold,0,.3,0))
 const gate=ring(scene,gold,.82,.066,0,.16,0)
 gate.rotation.x=Math.PI/2;gate.visible=!bricks
 if(!bricks)for(let i=-9;i<=9;i++)box(scene,field.accent,i*.5,.01,0,.26,.012,.034)
 const tiles=[]
 if(bricks)for(let j=0;j<5;j++)for(let i=0;i<7;i++){
   if((j===1||j===3)&&i%3===0)continue
   const core=i===3&&(j===2||j===4)
   const obj=new T.Group()
   scene.add(obj)
   obj.position.set((i-3)*1.34,.26,-5.6+j*1.13)
   const color=[0xff4466,0xff9222,0xffca47,0x3efabe,0x4399ff][j]
   box(obj,alloy(color,.45),0,0,0,1.23,.48,.86)
   box(obj,neon(color,1.25),0,.246,0,1.14,.019,.066)
   if(core)ring(obj,hot,.247,.061,0,.29,0).rotation.x=Math.PI/2
   tiles.push({obj,core,j})
 }
 let x,z,vx,vz,t,score,life,level,waiting,charge,spin,rally,us,them,lock,broken
 function serve(){
   x=bat.position.x;z=5.3;vx=vz=0;waiting=true;rally=spin=0;lock=false
   trail.forEach(o=>o.position.set(x,.34,z))
 }
 function reset(){
   t=score=charge=us=them=broken=0;life=3;level=1
   bat.position.x=ai.position.x=0
   for(const tile of tiles){tile.obj.visible=true;tile.obj.position.z=-5.6+tile.j*1.13}
   serve()
 }
 reset()
 function press(a){
   if(a==='action'&&!blocked(api,'serve',{flying:!waiting})){
     waiting=false;vx=clamp(-bat.position.x*1.4+1.3,-5,5);vz=-8-level
     api.sound?.('serve')
   }
   if(a==='alt'&&!blocked(api,'spin',{low:charge<(bricks?4:1)})){
     charge=0;spin=bricks?3.5:5;api.sound?.('spin')
   }
 }
 function crack(tile){
   const p=tile.obj.position
   tile.obj.visible=false;broken++;charge=Math.min(4,charge+1);score+=40+10*rally++
   field.pop(p.x,p.z);api.sound?.('shell',x*.14,1.3-tile.j*.05)
   if(broken>=3)api.learn?.()
   if(tile.core)for(const other of tiles)if(other.obj.visible&&other.obj.position.distanceTo(p)<1.5)crack(other)
 }
 function update(dt,active,h){
   overhead(camera,pivot,10,14,.49)
   if(!active)return
   field.tick(dt);t+=dt;spin=Math.max(0,spin-dt)
   const move=axis(h)
   bat.position.x=clamp(bat.position.x+move*dt*11*(this.throttle||1),-3.9,3.9)
   bat.rotation.z=move*-.07
   gate.position.x=Math.sin(t*1.48)*3.45
   if(waiting){x=bat.position.x;orb.position.set(x,.34,z)}
   const chase=dt*(4.6+them*.32)
   ai.position.x=clamp(ai.position.x+clamp((vz<0?x:0)-ai.position.x+Math.sin(t*2.7)*.48,-chase,chase),-3.9,3.9)
   for(let i=trail.length-1;i>=0;i--)trail[i].position.copy(i?trail[i-1].position:orb.position)
   const steps=Math.ceil(dt*140)
   for(let i=0;i<steps&&!waiting;i++){
     const prev=z
     x+=vx*dt/steps;z+=vz*dt/steps
     if(Math.abs(x)>4.76){x=Math.sign(x)*4.76;vx*=-1;api.sound?.('wall',x*.14)}
     if(Math.abs(z)>1)lock=false
     if(!bricks&&!lock&&Math.hypot(x-gate.position.x,z)<.82){
       charge=1;lock=true;score+=75;api.sound?.('collect');field.pop(x,z)
     }
     if(vz>0&&z>=5.48&&prev<5.48&&Math.abs(x-bat.position.x)<1.36){
       const edge=x-bat.position.x
       if(!bricks&&Math.abs(edge)>.46)api.learn?.()
       const speed=Math.min(18,9+level+rally*.49)
       vx=clamp(edge*6.9+move*1.68,-speed*.8,speed*.8)
       vz=-Math.sqrt(speed*speed-vx*vx)
       if(!bricks&&spin>0){vx+=move*3;vz*=1.55;spin=0}
       z=5.46;rally++;score+=10;field.pop(x,z);api.sound?.('catch',x*.14)
     }
     if(!bricks&&vz<0&&z<=-5.48&&prev> -5.48&&Math.abs(x-ai.position.x)<1.29){
       z=-5.45;vz=Math.min(15,9.6+rally*.58);vx=(x-ai.position.x)*5+Math.sin(t*3)*3;api.sound?.('rival',x*.14)
     }
     if(bricks){
       if(z< -6.75){z=-6.75;vz=Math.abs(vz)}
       for(const tile of tiles){
         const p=tile.obj.position
         if(!tile.obj.visible||Math.abs(x-p.x)>.83||Math.abs(z-p.z)>.65)continue
         crack(tile)
         if(spin<=0){if(Math.abs(prev-p.z)>.65)vz*=-1;else vx*=-1}
         break
       }
       if(tiles.every(b=>!b.obj.visible)){
         if(level===2){api.finish('金庫開啟',score+' 分',score,true);return}
         level++;tiles.forEach((o,k)=>{o.obj.visible=true;o.obj.position.z+=k%2?.41:.18});serve()
       }
     }
     if(Math.abs(z)>7){
       if(z<0){us++;score+=300}else{them++;life--}
       api.sound?.(z<0?'collect':'damage')
       if(bricks?life===0:Math.max(us,them)===5){
         api.finish(us===5?'訊號送達':'回合結束',(bricks?'稜鏡 '+broken:us+' : '+them)+' · '+score+' 分',score,us===5);return
       }
       serve()
     }
   }
   for(const bead of trail)bead.visible=!waiting
   orb.position.set(x,.34,z);orb.material.color.setHex(spin>0?0xff6037:0xffffff)
   api.stats((bricks?'第 '+level+' 層　命 '+life+'　充能 '+charge+'/4':us+' : '+them+'　'+(charge?'曲球就緒':'穿過金環'))+'　'+score+' 分')
   api.cue(waiting?'發球　·　SPACE':spin>0?(bricks?'穿透 '+spin.toFixed(1):'曲球待發'):'')
 }
 return {portraits:[photoAnchor(bat,.18,1.35),...bricks?[]:[photoAnchor(ai,.18,1.35,'對手')]],reset,press,update,pivot}
}
