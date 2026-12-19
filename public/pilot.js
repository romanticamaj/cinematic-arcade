import {locks} from '../arcade/locks.js'
import {modeIndex} from '../arcade/pace.js'
import * as T from 'three'
const V=T.Vector3
const clamp=T.MathUtils.clamp
export function solid(p,r=0){
  return Math.abs(p.y-160)>1000-r||Math.abs(p.x)>1350-r||Math.abs(p.z)>1600-r
}
export const forward=new V(0,0,-1)
const rotation=new T.Euler(),direction=new V(),up=new V(0,1,0)
const axis=new V(),aim=new T.Quaternion()
// Closest approach to a moving pilot, in seconds. Ignore shots passing wide or receding.
export function incoming({pos,vel,shots},horizon=1.15){
  let soon=Infinity
  for(const shot of shots){
    if(shot.friend)continue
    const r=shot.p.clone().sub(pos),v=shot.v.clone().sub(vel)
    const t=-r.dot(v)/v.lengthSq()
    if(t>0&&t<=horizon&&t<=shot.life&&t<soon&&r.addScaledVector(v,t).lengthSq()<14*14)soon=t
  }
  return soon
}
export class Pilot{
  constructor(event=()=>{},mode='arcade'){
    this.event=event
    this.difficulty=modeIndex(mode)
    this.pos=new V(0,160,0)
    this.vel=new V()
    this.q=new T.Quaternion()
    this.time=this.score=this.wave=this.cool=this.immune=this.hit=this.roll=this.dash=this.delay=0
    this.streak=this.window=0
    this.health=this.energy=100
    this.shots=[]
    this.spawn()
  }
  spawn(){
    this.wave++
    this.volley=0
    this.pattern=['橫列推進','雙翼包抄','重甲前鋒'][(this.wave-1)%3]
    this.charge=0
    this.route=null
    this.attack=2.5
    this.travel=0;this.gates=[-155,-302,-468].map((z,i)=>({p:new V([-66,68,-76][i],160+i*24,z),done:false}))
    this.health=Math.min(100,this.health+[30,14,6][this.difficulty])
    this.energy=100
    this.shots=[]
    this.enemies=Array.from({length:28},(_,i)=>{
      const row=Math.floor(i/7)
      const p=new V((i%7-3)*74,160+row*64,-600-row*32)
      const armored=this.wave%3===0&&row===0
      return {p,base:p.clone(),i,row,hp:armored?2:1}
    })
    this.blocks=[]
    for(const x of [-305,-108,108,305]){
      for(let i=-5;i<=5;i++)for(let j=0;j<4;j++){
        if(Math.abs(i)>3+j||j>1&&Math.abs(i)<j)continue
        this.blocks.push(new V(x+i*8,111-j*9,-365))
      }
    }
  }
  focus(){
    const dir=forward.clone().applyQuaternion(this.q)
    let best=-Infinity,target
    for(const e of this.enemies){
      const delta=e.p.clone().sub(this.pos)
      const score=dir.dot(delta.normalize())-.0002*e.p.distanceTo(this.pos)
      if(score>best){best=score;target=e}
    }
    return target
  }
  hurt(amount){
    if(this.immune>0)return
    this.health=Math.max(0,this.health-amount)
    this.streak=this.window=0
    this.hit=1;this.immune=1.35
    this.event('hit',this.pos)
    if(!this.health){this.over=true;this.event('end',this.pos)}
  }
  step(dt,input){
    if(this.over)return
    const {pos,vel,q}=this
    this.time+=dt
    this.charge=Math.max(0,this.charge-dt)
    this.window-=dt
    if(this.window<=0)this.streak=0
    this.hit=Math.max(0,this.hit-dt*2)
    this.immune-=dt;this.cool-=dt;this.dash-=dt
    const active=input.boost&&!locks.thrust({empty:this.energy<=0,exhausted:this.exhausted})
    this.boost=!!active
    this.energy=clamp(this.energy+dt*(active?-30:15),0,100)
    if(!this.energy)this.exhausted=true
    if(this.energy>18)this.exhausted=false
    if(input.flip&&!locks.roll({cool:this.dash>0})){
      this.dash=1.2;this.roll=Math.PI*2
      this.immune=Math.max(this.immune,[.72,.46,.32][this.difficulty])
      vel.addScaledVector(axis.set(input.side<0?-1:1,0,0).applyQuaternion(q),130)
      this.event('dash',pos)
    }
    // Holding both controls trades target tracking for a guided slingshot.
    this.route=active&&input.track&&!input.center&&this.enemies.length
      ? this.gates.find(g=>!g.done) : null
    if(this.route){
      const toGate=this.route.p.clone().sub(pos)
      aim.setFromRotationMatrix(new T.Matrix4().lookAt(pos,this.route.p,up))
      q.rotateTowards(aim,dt*4)
      const alignment=forward.clone().applyQuaternion(q).dot(toGate.normalize())
      if(alignment>.96)vel.lerp(toGate.multiplyScalar(340),1-Math.exp(-dt*14))
      else vel.multiplyScalar(Math.exp(-dt*9))
    }else if((input.center||input.track)&&this.enemies.length){
      const target=input.center?{p:new V(0,240,-650+this.travel)}:this.focus()
      aim.setFromRotationMatrix(new T.Matrix4().lookAt(pos,target.p,up))
      q.rotateTowards(aim,dt*2.8)
    }else{
      rotation.set((input.pitch||0)*dt*1.65,-(input.yaw||0)*dt*1.9,(input.roll||0)*dt*2.4,'YXZ')
      q.multiply(aim.setFromEuler(rotation)).normalize()
    }
    this.roll=Math.max(0,this.roll-dt*10)
    const speed=active?340:128
    direction.set(input.side||0,input.lift||0,active?-1:-(input.thrust||0)).clampLength(0,1).applyQuaternion(q)
    if(input.drift&&!input.brake&&!this.route)vel.addScaledVector(direction,dt*230).clampLength(0,speed)
    else if(!this.route)vel.lerp(direction.multiplyScalar(input.brake?0:speed),1-Math.exp(-dt*(input.brake?10:3.3)))
    const next=pos.clone().addScaledVector(vel,dt)
    if(solid(next,4)){
      vel.multiplyScalar(-.65)
      this.hurt(18)
      if(this.over)return
    }else pos.copy(next)
    for(const gate of this.gates){
      if(!gate.done&&Math.abs(pos.z-gate.p.z)<7&&pos.distanceTo(gate.p)<39){
        this.route=null
        this.charge=6
        this.immune=Math.max(this.immune,1.5)
        this.energy=Math.min(100,this.energy+35)
        this.event('gate',pos)
        gate.done=true;this.score+=500;this.health=Math.min(100,this.health+15)
      }
    }
    const rate=1+Math.min(1.7,this.wave*.09)+(28-this.enemies.length)*.045
    this.travel+=dt*rate*4
    const wings=this.wave%3===2
    for(const e of this.enemies){
      e.p.copy(e.base)
      e.p.x+=Math.sin(this.travel*.095)*72
      e.p.y+=Math.sin(this.time*1.7+e.row)*3
      e.p.z+=Math.min(720,this.travel)+Math.sin(this.time*.55+e.i)*28
      if(wings){
        const wing=e.i%7-3
        e.p.z+=Math.abs(wing)*32
        e.p.y+=wing*14*Math.sin(this.time*.72)
      }
    }
    if(input.fire&&this.cool<=0){
      this.cool=.115
      const dir=forward.clone().applyQuaternion(q)
      const e=this.focus()
      if(e){
        const toward=e.p.clone().sub(pos).normalize()
        if(toward.dot(dir)>[.984,.994,.997][this.difficulty]){
          const lead=Math.min(.9,e.p.distanceTo(pos)/940)
          const x=e.base.x+Math.sin((this.travel+lead*rate*4)*.095)*72
          dir.copy(e.p).setX(x)
          if(wings)dir.y=e.base.y+(e.i%7-3)*14*Math.sin((this.time+lead)*.72)
          dir.sub(pos).normalize()
        }
      }
      this.shots.push({p:pos.clone().addScaledVector(up.clone().applyQuaternion(q),-1.8),v:dir.multiplyScalar(940),life:3,friend:true})
      this.event('fire',pos)
    }
    if(this.enemies.length&&(this.attack-=dt)<=0){
      this.attack=Math.max(.86,2.4-this.wave*.14)*[1.35,1,.82][this.difficulty]
      const n=this.enemies.length
      const i=(this.wave*3+this.volley++*11)%n
      const count=this.difficulty===2||this.wave>2&&this.difficulty===1?2:1
      for(let j=0;j<Math.min(n,count);j++){
        const p=this.enemies[(i+j*Math.ceil(n/2))%n].p
        const speed=[141,185,219][this.difficulty]+j*38
        const aim=pos.clone().addScaledVector(vel,j*.46)
        this.shots.push({p:p.clone(),v:aim.sub(p).normalize().multiplyScalar(speed),life:9})
      }
    }
    this.shots=this.shots.filter(s=>{
      s.p.addScaledVector(s.v,dt)
      if((s.life-=dt)<0||solid(s.p))return false
      if(Math.abs(s.p.z+365)<8){
        const block=this.blocks.find(b=>b.distanceToSquared(s.p)<100)
        if(block){
          this.blocks=this.blocks.filter(b=>b.distanceToSquared(block)>145)
          this.event('chip',block)
          return false
        }
      }
      if(!s.friend){
        if(s.p.distanceTo(pos)<10){this.hurt([9,14,21][this.difficulty]);return false}
      }else{
        const e=this.enemies.find(o=>o.p.distanceTo(s.p)<15)
        if(e){
          if((e.hp-=this.charge>0?2:1)<=0){
            this.enemies.splice(this.enemies.indexOf(e),1)
            this.streak++;this.window=3
            if(this.streak%3===0){
              this.energy=Math.min(100,this.energy+24)
              this.health=Math.min(100,this.health+[6,2,0][this.difficulty])
            }
            this.score+=(100+e.row*50)*(this.charge>0?2:1);this.event('kill',e.p)
            if(!this.enemies.length)this.delay=2.5
          }else this.event('chip',e.p)
          return false
        }
      }
      return true
    })
    if(!this.enemies.length&&(this.delay-=dt)<=0)this.spawn()
  }
}


