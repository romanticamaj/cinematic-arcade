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
const axis=new V(),aim=new T.Quaternion(),spare=new V()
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
const wave=(name,o)=>({name,...o})
// Each mode plays its own campaign. Waves introduce one idea each, bosses close both halves.
export const campaigns={
  practice:[
    wave('橫列推進',{rows:3,saucer:[6]}),
    wave('俯衝突襲',{rows:2,wings:true,dive:{every:5,pair:1},saucer:[9]}),
    wave('重甲前鋒',{rows:3,armored:true,saucer:[8]}),
    wave('鐵幕旗艦',{boss:1}),
    wave('分裂群',{split:6,shards:2,saucer:[8]}),
    wave('護盾陣列',{rows:2,gens:2,saucer:[10]}),
    wave('隕石帶',{rows:2,rocks:6,saucer:[8]}),
    wave('子午線母艦',{boss:2,final:true})
  ],
  arcade:[
    wave('橫列推進',{rows:4,saucer:[7]}),
    wave('俯衝突襲',{rows:3,wings:true,dive:{every:3.4,pair:1},saucer:[9]}),
    wave('重甲前鋒',{rows:3,armored:true,saucer:[8]}),
    wave('鐵幕旗艦',{boss:1}),
    wave('分裂群',{split:8,shards:2,saucer:[8]}),
    wave('護盾陣列',{rows:3,gens:3,saucer:[10]}),
    wave('隕石帶',{rows:3,rocks:10,drift:true,dive:{every:5,pair:1},saucer:[8]}),
    wave('子午線母艦',{boss:2,final:true})
  ],
  expert:[
    wave('雙翼包抄',{rows:3,wings:true,saucer:[6]}),
    wave('俯衝突襲',{rows:3,wings:true,dive:{every:2.6,pair:2},saucer:[9]}),
    wave('重甲護盾',{rows:3,armored:true,gens:2,saucer:[9]}),
    wave('鐵幕旗艦',{boss:1}),
    wave('分裂群',{split:10,shards:3,saucer:[8]}),
    wave('隕石帶',{rows:3,rocks:12,drift:true,dive:{every:4,pair:2},saucer:[8]}),
    wave('總攻擊',{rows:2,armored:true,split:4,shards:3,gens:3,rocks:6,drift:true,saucer:[9]}),
    wave('子午線母艦',{boss:2,final:true})
  ]
}
export const bossNames=['','鐵幕旗艦','子午線母艦']
export const powerNames={spread:'散射砲',rapid:'速射砲',shield:'偏導護盾',repair:'船體修復'}
const drops={practice:['shield','spread','rapid','repair'],arcade:['spread','shield','rapid','repair'],expert:['rapid','spread','repair']}
const radius={ship:15,splitter:20,shard:11,gen:18,pod:18,core:30,drone:13}
const worth={splitter:200,shard:80,gen:400,pod:500,drone:150,core:0}
const batteries=[[-150,0],[150,0],[0,108],[0,-108]]
// Score thresholds. Bronze is a bare clear, silver a clean one, gold needs the ring runs or sustained grazing.
export const medals={practice:[40000,48000,60000],arcade:[36000,62000,88000],expert:[44000,76000,104000]}
export const feats=[
  {id:'meridian-held',name:'守住子午線',hint:'任一難度擊破最終頭目',test:(facts,run)=>!!run.won&&facts.bosses>=2},
  {id:'chain-storm',name:'連殺風暴',hint:'連殺達到 24，倍率升到最高',test:facts=>facts.maxStreak>=24},
  {id:'graze-ace',name:'擦彈王牌',hint:'單局擦彈 12 次以上並過關',test:(facts,run)=>!!run.won&&facts.grazes>=12},
  {id:'saucer-hunter',name:'母艦獵手',hint:'單局擊落 3 艘神秘母艦',test:facts=>facts.saucers>=3},
  {id:'flawless-flagship',name:'無傷斬艦',hint:'挑戰難度不受傷擊破任一頭目',test:(facts,run)=>run.mode==='expert'&&facts.flawless>=1}
]
export class Pilot{
  constructor(event=()=>{},mode='arcade'){
    this.event=event
    this.difficulty=modeIndex(mode)
    this.mode=['practice','arcade','expert'][this.difficulty]
    this.pos=new V(0,160,0)
    this.vel=new V()
    this.q=new T.Quaternion()
    this.time=this.score=this.wave=this.cool=this.immune=this.hit=this.roll=this.dash=this.delay=0
    this.streak=this.window=0
    this.kills=this.maxStreak=this.grazes=this.hits=this.pickupsTaken=this.saucers=this.intercepts=0
    this.rings=this.perfect=this.bosses=this.flawless=this.cleared=this.drops=this.blockedShots=0
    this.spread=this.rapid=this.guard=this.evade=this.intro=0
    this.won=this.hold=this.endless=false
    this.health=this.energy=100
    this.shots=[]
    this.spawn()
  }
  get plans(){return campaigns[this.mode]}
  get loop(){return Math.floor((this.wave-1)/this.plans.length)}
  mult(){return 1+Math.min(6,Math.floor(this.streak/4))*.25}
  gain(base){
    const points=Math.round(base*(this.charge>0?2:1)*this.mult())
    this.score+=points
    return points
  }
  spawn(){
    this.wave++
    const plan=this.plan=this.plans[(this.wave-1)%this.plans.length]
    this.volley=this.dives=this.stageTime=this.sent=this.intro=0
    this.pattern=plan.name
    this.charge=0
    this.route=null
    this.attack=2.5
    this.clean=true
    this.diveIn=plan.dive?plan.dive.every+1.5:Infinity
    this.travel=0;this.gates=[-155,-302,-468].map((z,i)=>({p:new V([-66,68,-76][i],160+i*24,z),done:false}))
    this.health=Math.min(100,this.health+[30,14,6][this.difficulty])
    this.energy=100
    this.shots=[]
    this.pickups??=[]
    this.rocks=[]
    this.saucer=this.boss=null
    this.enemies=[]
    const rows=plan.rows||0
    for(let i=0;i<rows*7;i++){
      const row=Math.floor(i/7)
      const p=new V((i%7-3)*74,160+row*64,-600-row*32)
      this.enlist('ship',p,{base:p.clone(),i,row,hp:plan.armored&&row===0?2:1})
    }
    const split=plan.split||0,cols=Math.ceil(split/2)
    for(let k=0;k<split;k++){
      const row=Math.floor(k/cols),col=k%cols
      const p=new V((col-(cols-1)/2)*118,160+rows*64+18+row*86,-600-(rows+row)*32)
      this.enlist('splitter',p,{base:p.clone(),i:rows*7+k,row:(rows+row+1)%4,hp:2})
    }
    for(let k=0;k<(plan.gens||0);k++)this.enlist('gen',new V(0,160,-600),{k,row:3,hp:[3,4,5][this.difficulty]})
    for(let k=0;k<(plan.rocks||0);k++){
      const n=plan.rocks,size=16+k*7%4*5
      this.rocks.push({
        p:new V(-480+(k+.5)*960/n,160+((k*37)%5-2)*44,-185-k%3*46),
        v:new V((k%2?1:-1)*(22+k%4*9),0,plan.drift&&k%3===0?[0,26,38][this.difficulty]:0),
        r:size,hp:size>25?3:2,gold:k%Math.max(2,n>>1)===1,spin:k*1.7
      })
    }
    if(plan.boss)this.raise(plan.boss)
    this.total=this.enemies.length
    this.advance(0)
    this.blocks=[]
    for(const x of [-305,-108,108,305]){
      for(let i=-5;i<=5;i++)for(let j=0;j<4;j++){
        if(Math.abs(i)>3+j||j>1&&Math.abs(i)<j)continue
        this.blocks.push(new V(x+i*8,111-j*9,-365))
      }
    }
  }
  enlist(kind,p,more){
    const e={kind,p,prev:p.clone(),v:new V(),a:new V(),seen:0,r:radius[kind],hp:1,row:0,i:this.enemies.length,...more}
    this.enemies.push(e)
    return e
  }
  raise(kind){
    const d=this.difficulty,tough=1+.5*this.loop
    const b=this.boss={kind,name:bossNames[kind],p:new V(0,820,kind===1?-540:-560),t:0,phase:1,
      phases:kind===1?[2,2,3][d]:[2,3,4][d],marks:kind===1?[[],[],[.4]][d]:[[],[.45],[.45,.2]][d],fire:2,volley:0,salvo:0,cycle:0,open:false,wind:0,state:'wind',turn:0,spin:0,launch:3,aimed:1.2}
    this.intro=2.6
    this.bossClean=true
    const count=kind===1?[3,4,4][d]:[2,2,4][d]
    for(let k=0;k<count;k++)this.enlist('pod',b.p.clone(),{k,row:kind===1?0:2,hp:Math.round((kind===1?[3,4,5]:[5,8,9])[d]*tough)})
    const hp=Math.round((kind===1?[24,36,44]:[36,60,72])[d]*tough)
    b.max=hp
    b.core=this.enlist('core',b.p,{hp,r:kind===1?30:36,row:1,shielded:true})
    this.event('boss',b.p,kind)
  }
  focus(){
    const dir=forward.clone().applyQuaternion(this.q)
    let best=-Infinity,target,spare=-Infinity,fallback
    const rate=e=>{
      const delta=e.p.clone().sub(this.pos)
      const score=dir.dot(delta.normalize())-.0002*e.p.distanceTo(this.pos)
      if(e.shielded){if(score>spare){spare=score;fallback=e}}
      else if(score>best){best=score;target=e}
    }
    for(const e of this.enemies)rate(e)
    if(this.saucer)rate(this.saucer)
    return target||fallback
  }
  hurt(amount){
    if(this.immune>0)return
    if(this.guard>0){
      this.guard=0;this.immune=.9
      this.event('guard',this.pos)
      return
    }
    this.health=Math.max(0,this.health-amount)
    this.streak=this.window=0
    this.hits++;this.clean=this.bossClean=false
    this.hit=1;this.immune=1.35
    this.event('hit',this.pos)
    if(!this.health){this.over=true;this.event('end',this.pos)}
  }
  bolt(from,target,speed,x=0,y=0){
    const dir=target.clone().sub(from).normalize()
    if(x||y){
      const right=dir.clone().cross(up).normalize(),rise=right.clone().cross(dir)
      dir.addScaledVector(right,x).addScaledVector(rise,y).normalize()
    }
    this.shots.push({p:from.clone(),v:dir.multiplyScalar(speed*(1+.12*this.loop)),life:9})
  }
  drop(p){
    const order=drops[this.mode],type=order[this.drops++%order.length]
    this.pickups.push({p:p.clone(),type,age:0})
    this.event('drop',p,type)
  }
  graze(shot,through){
    this.grazes++
    this.gain(through?100:50)
    this.energy=Math.min(100,this.energy+(through?10:6))
    if(this.streak)this.window=Math.max(this.window,3)
    this.event('graze',shot.p,through)
  }
  kill(e){
    const at=this.enemies.indexOf(e)
    if(at>=0)this.enemies.splice(at,1)
    this.streak++;this.window=3;this.kills++
    this.maxStreak=Math.max(this.maxStreak,this.streak)
    if(this.streak%3===0){
      this.energy=Math.min(100,this.energy+24)
      this.health=Math.min(100,this.health+[6,2,0][this.difficulty])
    }
    let base=e.kind==='ship'?100+e.row*50:worth[e.kind]
    if(e.dive){base*=2;this.intercepts++;this.event('intercept',e.p)}
    this.gain(base);this.event('kill',e.p,e.kind)
    if(e.kind==='splitter'){
      const n=this.plan.shards||2
      for(let k=0;k<n;k++)this.enlist('shard',e.p.clone(),{base:e.base,i:e.i,row:e.row,k,n,age:0})
      this.event('split',e.p)
    }
    if(e.kind==='gen'&&!this.enemies.some(o=>o.kind==='gen'))this.event('break',e.p)
    if(e.kind==='pod'&&!this.enemies.some(o=>o.kind==='pod')){
      this.drop(e.p);this.event('phase',this.boss.p,Math.min(this.boss.phases,this.boss.phase+1))
    }
    if(e.kind==='core')this.fell()
    else if(!this.enemies.length){
      this.delay=2.5;this.cleared++
      if(this.clean){this.perfect++;this.score+=[300,600,1000][this.difficulty];this.event('perfect',this.pos)}
      this.event('clear',this.pos)
    }
  }
  fell(){
    const b=this.boss
    b.dead=true;b.core=null
    for(const e of this.enemies)this.event('crash',e.p,e.kind)
    this.enemies=[];this.shots=[]
    this.bosses++;this.cleared++
    if(this.bossClean){this.flawless++;this.score+=[500,1000,2000][this.difficulty];this.event('perfect',this.pos)}
    this.gain(b.kind===1?3000:6000)
    this.event('bossdown',b.p,b.kind)
    this.delay=3.6
    if(this.plan.final&&!this.endless){
      this.won=true;this.clearTime=this.time
      this.score+=2000+Math.round(this.health)*20
    }
  }
  proceed(){
    if(!this.hold)return
    this.hold=false;this.endless=true
    this.spawn()
  }
  facts(){
    return {wave:this.wave,cleared:this.cleared,bosses:this.bosses,kills:this.kills,maxStreak:this.maxStreak,
      grazes:this.grazes,damage:this.hits,pickups:this.pickupsTaken,saucers:this.saucers,intercepts:this.intercepts,
      gates:this.rings,perfect:this.perfect,flawless:this.flawless,
      time:Math.round((this.clearTime??this.time)*10)/10,won:this.won,endless:this.endless}
  }
  slot(e,out){
    out.copy(e.base)
    out.x+=Math.sin(this.travel*.095)*72
    out.y+=Math.sin(this.time*1.7+e.row)*3
    out.z+=Math.min(720,this.travel)+Math.sin(this.time*.55+e.i)*28
    if(this.plan.wings){
      const wing=e.i%7-3
      out.z+=Math.abs(wing)*32
      out.y+=wing*14*Math.sin(this.time*.72)
    }
    return out
  }
  pursue(e,dt,speed){
    const to=this.pos.clone().sub(e.p),distance=to.length()||1
    e.dv.lerp(to.multiplyScalar(speed/distance),1-Math.exp(-dt*2.4))
    e.p.addScaledVector(e.dv,dt)
    return distance
  }
  ram(e,amount){
    if(this.immune>0)return false
    this.enemies.splice(this.enemies.indexOf(e),1)
    this.event('crash',e.p,e.kind)
    this.hurt(amount)
    if(!this.enemies.length&&!this.over){this.delay=2.5;this.cleared++;this.event('clear',this.pos)}
    return true
  }
  // Formation ships keep the original drift. Everything else moves relative to it.
  advance(dt){
    const d=this.difficulty,{pos}=this
    const shield=this.enemies.some(e=>e.kind==='gen')
    const rows=this.plan.rows||0,gens=this.plan.gens||1
    for(const e of [...this.enemies]){
      if(e.kind==='pod'||e.kind==='core')continue
      if(e.kind==='ship'||e.kind==='splitter'){
        e.shielded=shield
        if(e.dive){
          const speed=[150,190,228][d]
          e.dive.t+=dt
          if(e.dive.back){
            const home=this.slot(e,spare).sub(e.p),far=home.length()
            if(far<14)e.dive=null
            else e.p.addScaledVector(home,Math.min(1,speed*1.3*dt/far))
          }else{
            const distance=this.pursue(e,dt,speed)
            if(!e.dive.shot&&distance<280){e.dive.shot=true;this.bolt(e.p,pos,[141,185,219][d]+40)}
            if(distance<15&&this.ram(e,[10,16,22][d]))continue
            if(e.p.z>pos.z+50||e.dive.t>6)e.dive.back=true
          }
        }else this.slot(e,e.p)
      }else if(e.kind==='shard'){
        e.shielded=shield
        e.age+=dt
        const a=e.age*.9+e.k*Math.PI*2/e.n,r=Math.min(56,e.age*40)
        this.slot(e,e.p)
        e.p.x+=Math.cos(a)*r;e.p.y+=Math.sin(a)*r*.8;e.p.z+=Math.min(60,e.age*14)
      }else if(e.kind==='gen'){
        const a=this.time*[.5,.62,.8][d]+e.k*Math.PI*2/gens
        e.p.set(Math.sin(this.travel*.095)*72+Math.cos(a)*300,160+(rows-1)*32+Math.sin(a)*(96+rows*24),-600-(rows-1)*16+Math.min(720,this.travel)+20)
      }else if(e.kind==='drone'){
        e.age+=dt
        const distance=this.pursue(e,dt,[130,150,185][d])
        if(distance<14&&this.ram(e,[8,12,18][d]))continue
        if(e.age>12){this.enemies.splice(this.enemies.indexOf(e),1);this.event('crash',e.p,e.kind);continue}
      }
      this.motion(e,dt)
    }
  }
  // Velocity and acceleration feed the tracking lead, so curved paths stay hittable.
  motion(e,dt){
    if(dt>0){
      spare.copy(e.p).sub(e.prev).divideScalar(dt)
      if(++e.seen>2)e.a.copy(spare).sub(e.v).divideScalar(dt)
      if(e.seen>1)e.v.copy(spare)
    }
    e.prev.copy(e.p)
  }
  // Boss scripts. Mode decides how many phases and which attacks exist at all.
  command(dt){
    const b=this.boss,d=this.difficulty,{pos}=this
    if(b.dead)return
    b.t+=dt
    const enter=Math.max(0,this.intro)/2.6
    if(b.kind===1)b.p.set(Math.sin(b.t*.5)*[120,170,210][d],200+Math.sin(b.t*.8)*30,-540)
    else b.p.set(Math.sin(b.t*.35)*140,220+Math.sin(b.t*.6)*40,-560+Math.sin(b.t*.2)*40)
    b.p.y+=620*enter*enter
    const pods=this.enemies.filter(e=>e.kind==='pod'),core=b.core
    for(const e of pods){
      if(b.kind===1){
        const a=b.t*[.7,1,1.3][d]+e.k*Math.PI*2/[3,4,4][d]
        e.p.set(b.p.x+Math.cos(a)*85,b.p.y+Math.sin(a)*85,b.p.z+26)
      }else e.p.set(b.p.x+batteries[e.k][0],b.p.y+batteries[e.k][1]+Math.sin(b.t*1.3+e.k)*8,b.p.z+24)
    }
    for(const e of this.enemies)if(e.kind==='pod'||e.kind==='core')this.motion(e,dt)
    if(this.intro>0)return
    const speed=[141,185,219][d],left=core.hp/b.max
    const drones=this.enemies.filter(e=>e.kind==='drone').length
    const launch=()=>{
      const e=this.enlist('drone',b.p.clone().add(spare.set(drones?60:-60,-50,30)),{row:3,age:0,dv:new V(0,-40,60)})
      this.event('dive',e.p)
    }
    // Arcade and expert flagships alternate direct fire with a true intercept, so a steady strafe is not safe.
    const aimed=from=>this.bolt(from,d&&b.salvo++%2?pos.clone().addScaledVector(this.vel,from.distanceTo(pos)/speed):pos,speed)
    if(b.phase===1){
      if(!pods.length){b.phase=2;b.fire=1.4;b.cycle=0;b.state='wind';b.wind=1.4}
      else{
        if((b.fire-=dt)<=0){
          b.fire=(b.kind===1?[2.2,1.7,1.45]:[1.9,1.5,1.3])[d]
          const from=pods[b.volley++%pods.length].p
          aimed(from)
          if(b.kind===2&&d===2)this.bolt(from,pos.clone().addScaledVector(this.vel,.5),speed+38)
        }
        core.shielded=true;b.open=false
        return
      }
    }
    if(b.kind===1){
      if(d===2&&b.phase===2&&left<=.4){
        b.phase=3;b.fire=1.2
        for(let k=0;k<2;k++)this.enlist('pod',b.p.clone(),{k:k*2,row:0,hp:4})
        this.event('phase',b.p,3)
      }
      const locked=this.enemies.some(e=>e.kind==='pod')
      b.cycle+=dt
      b.open=!locked&&(d===0||b.phase===3||b.cycle%(3.4+[0,1.6,2][d])<3.4)
      if((b.fire-=dt)<=0){
        if(locked){b.fire=1.3;if(pods.length)aimed(pods[b.volley++%pods.length].p)}
        else{
          b.fire=b.phase===3?1.5:[2.6,2.1,1.8][d]
          const n=[1,3,5][d]
          for(let k=0;k<n;k++)this.bolt(b.p,pos,speed,(k-(n-1)/2)*.055)
        }
      }
      if(d===2&&!locked&&(b.launch-=dt)<=0){b.launch=5;if(drones<2)launch()}
    }else{
      if(d>0&&b.phase===2&&left<=.45){b.phase=3;b.fire=1;this.event('phase',b.p,3)}
      if(d===2&&b.phase===3&&left<=.2){b.phase=4;b.fire=1.6;b.wind=0;this.event('phase',b.p,4)}
      if(b.phase===2){
        if(b.state==='wind'){
          b.open=d===0
          if((b.wind-=dt)<=0){
            const n=[6,10,14][d]
            for(let k=0;k<n;k++){
              const a=k*Math.PI*2/n
              this.bolt(b.p,pos,speed,Math.cos(a)*.045,Math.sin(a)*.045)
              if(d===2)this.bolt(b.p,pos,speed-30,Math.cos(a+.2)*.1,Math.sin(a+.2)*.1)
            }
            if(d>0)aimed(b.p)
            b.state='open';b.wind=[4.2,3.4,3][d];b.aimed=[2.6,1.7,1.4][d]
            this.event('burst',b.p)
          }
        }else{
          b.open=true
          if((b.aimed-=dt)<=0){b.aimed=[2.6,1.7,1.4][d];aimed(b.p)}
          if((b.wind-=dt)<=0){b.state='wind';b.wind=1.4}
        }
      }else{
        b.open=b.phase===3||b.wind<=0
        if((b.spin-=dt)<=0){
          b.spin=.3;b.turn+=.9
          this.bolt(b.p,pos,speed-20,Math.cos(b.turn)*.07,Math.sin(b.turn)*.07)
        }
        if(b.phase===3){
          if((b.fire-=dt)<=0){b.fire=[0,1.6,1.35][d];aimed(b.p)}
        }else if(b.wind>0){
          if((b.wind-=dt)<=0){
            for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)this.bolt(b.p,pos,speed+20,i*.034,j*.034)
            this.event('burst',b.p)
          }
        }else if((b.fire-=dt)<=0){b.fire=2.8;b.wind=.7}
        if((b.launch-=dt)<=0){b.launch=[0,6,4.5][d];if(drones<d)launch()}
      }
    }
    core.shielded=!b.open
  }
  step(dt,input){
    if(this.over||this.hold)return
    const {pos,vel,q}=this
    this.time+=dt
    this.stageTime+=dt
    if(this.intro>0){
      // The flagship descends before either side may act.
      this.intro-=dt
      this.hit=Math.max(0,this.hit-dt*2)
      vel.multiplyScalar(Math.exp(-dt*4))
      pos.addScaledVector(vel,dt)
      this.command(dt)
      return
    }
    this.charge=Math.max(0,this.charge-dt)
    this.window-=dt
    if(this.window<=0)this.streak=0
    this.hit=Math.max(0,this.hit-dt*2)
    this.immune-=dt;this.cool-=dt;this.dash-=dt
    this.spread=Math.max(0,this.spread-dt);this.rapid=Math.max(0,this.rapid-dt);this.evade-=dt
    const active=input.boost&&!locks.thrust({empty:this.energy<=0,exhausted:this.exhausted})
    this.boost=!!active
    this.energy=clamp(this.energy+dt*(active?-30:15),0,100)
    if(!this.energy)this.exhausted=true
    if(this.energy>18)this.exhausted=false
    if(input.flip&&!locks.roll({cool:this.dash>0})){
      this.dash=1.2;this.roll=Math.PI*2
      this.evade=[.72,.46,.32][this.difficulty]
      this.immune=Math.max(this.immune,this.evade)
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
        gate.done=true;this.score+=500;this.health=Math.min(100,this.health+15);this.rings++
      }
    }
    const rate=1+Math.min(1.7,this.wave*.09)+Math.max(0,this.total-this.enemies.length)*.045
    this.travel+=dt*rate*4
    const wings=this.plan.wings
    this.advance(dt)
    if(this.over)return
    if(this.boss)this.command(dt)
    const dive=this.plan.dive
    if(dive&&(this.diveIn-=dt)<=0){
      this.diveIn=dive.every
      const ready=this.enemies.filter(e=>e.kind==='ship'&&!e.dive)
      for(let k=0;k<Math.min(dive.pair,ready.length);k++){
        const e=ready[(this.dives*5+2+k*Math.ceil(ready.length/2))%ready.length]
        if(e.dive)continue
        e.dive={t:0,shot:false,back:false};e.dv=new V(0,-30,70)
        this.event('dive',e.p)
      }
      this.dives++
    }
    const due=this.plan.saucer?.[this.sent]
    if(due<=this.stageTime&&!this.saucer&&this.enemies.length){
      const side=(this.wave+this.sent)%2?1:-1
      this.sent++
      this.saucer={kind:'saucer',r:24,hp:3,row:1,p:new V(-600*side,160+(this.plan.rows||2)*64+96,-580+Math.min(720,this.travel)),
        v:new V(side*[70,95,125][this.difficulty],0,0),a:new V(),t:0}
      this.event('saucer',this.saucer.p)
    }
    if(this.saucer){
      const s=this.saucer
      s.t+=dt
      s.p.x+=s.v.x*dt;s.p.y+=Math.cos(s.t*2.2)*14*dt
      if(Math.abs(s.p.x)>620||!this.enemies.length){this.saucer=null;this.event('fade',s.p)}
    }
    if(input.fire&&this.cool<=0){
      this.cool=this.rapid>0?.07:.115
      const dir=forward.clone().applyQuaternion(q)
      const e=this.focus()
      if(e){
        const toward=e.p.clone().sub(pos).normalize()
        if(toward.dot(dir)>[.984,.994,.997][this.difficulty]){
          const lead=Math.min(.9,e.p.distanceTo(pos)/940)
          if(e.kind==='ship'&&!e.dive){
            const x=e.base.x+Math.sin((this.travel+lead*rate*4)*.095)*72
            dir.copy(e.p).setX(x)
            if(wings)dir.y=e.base.y+(e.i%7-3)*14*Math.sin((this.time+lead)*.72)
          }else dir.copy(e.p).addScaledVector(e.v,lead).addScaledVector(e.a,lead*lead/2)
          dir.sub(pos).normalize()
        }
      }
      const muzzle=pos.clone().addScaledVector(up.clone().applyQuaternion(q),-1.8)
      this.shots.push({p:muzzle,v:dir.clone().multiplyScalar(940),life:3,friend:true})
      if(this.spread>0){
        const lift=up.clone().applyQuaternion(q)
        for(const a of [-.075,.075])this.shots.push({p:muzzle.clone(),v:dir.clone().applyAxisAngle(lift,a).multiplyScalar(940),life:3,friend:true})
      }
      this.event('fire',pos)
    }
    const crews=this.boss?[]:this.enemies.filter(e=>e.kind!=='gen')
    if(crews.length&&(this.attack-=dt)<=0){
      this.attack=Math.max(.86,2.4-this.wave*.14)*[1.35,1,.82][this.difficulty]
      const n=crews.length
      const i=(this.wave*3+this.volley++*11)%n
      const count=this.difficulty===2||this.wave>2&&this.difficulty===1?2:1
      for(let j=0;j<Math.min(n,count);j++){
        const p=crews[(i+j*Math.ceil(n/2))%n].p
        const speed=([141,185,219][this.difficulty]+j*38)*(1+.12*this.loop)
        const aim=pos.clone().addScaledVector(vel,j*.46)
        this.shots.push({p:p.clone(),v:aim.sub(p).normalize().multiplyScalar(speed),life:9})
      }
    }
    for(const rock of [...this.rocks]){
      rock.p.addScaledVector(rock.v,dt)
      if(Math.abs(rock.p.x)>560)rock.p.x=-Math.sign(rock.p.x)*560
      if(rock.p.z>pos.z+140)rock.p.z=-260
      if(rock.p.distanceTo(pos)<rock.r+7&&this.immune<=0){
        this.rocks.splice(this.rocks.indexOf(rock),1)
        this.event('rock',rock.p,rock.r)
        this.hurt([8,12,18][this.difficulty])
        if(this.over)return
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
      const rock=this.rocks.find(o=>o.p.distanceTo(s.p)<o.r+2)
      if(rock){
        if(s.friend&&(rock.hp-=this.charge>0?2:1)<=0){
          this.rocks.splice(this.rocks.indexOf(rock),1)
          this.score+=rock.gold?150:30
          if(rock.gold)this.drop(rock.p)
          this.event('rock',rock.p,rock.r)
        }else this.event('chip',s.p)
        return false
      }
      if(!s.friend){
        const distance=s.p.distanceTo(pos)
        if(distance<10){
          if(this.evade>0&&this.immune>0)this.graze(s,true)
          else this.hurt([9,14,21][this.difficulty])
          return false
        }
        if(distance<30)s.near=true
        else if(s.near){s.near=false;s.life=Math.min(s.life,2);this.graze(s,false)}
      }else{
        const e=this.enemies.find(o=>o.p.distanceTo(s.p)<o.r)||(this.saucer&&this.saucer.p.distanceTo(s.p)<this.saucer.r&&this.saucer)
        if(e){
          if(e.shielded){this.blockedShots++;this.event('shield',e.p,e.kind);return false}
          if((e.hp-=this.charge>0?2:1)<=0){
            if(e===this.saucer){
              this.saucer=null;this.saucers++;this.streak++;this.window=3
              this.maxStreak=Math.max(this.maxStreak,this.streak)
              this.gain(1000);this.drop(e.p);this.event('kill',e.p,'saucer')
            }else this.kill(e)
          }else{
            if(e.kind==='core'&&this.streak)this.window=Math.max(this.window,3)
            this.event('chip',e.p)
          }
          return false
        }
      }
      return true
    })
    if(this.boss?.dead&&!this.boss.swept){this.boss.swept=true;this.shots=[]}
    if(this.over)return
    this.pickups=this.pickups.filter(o=>{
      o.age+=dt
      const to=pos.clone().sub(o.p),distance=to.length()
      if(distance<22){
        this.pickupsTaken++;this.score+=200
        if(o.type==='spread')this.spread=12
        if(o.type==='rapid')this.rapid=12
        if(o.type==='shield')this.guard=1
        if(o.type==='repair')this.health=Math.min(100,this.health+30)
        this.event('pickup',pos,o.type)
        return false
      }
      o.p.addScaledVector(to,Math.min(1,(110+o.age*60)*dt/distance))
      return true
    })
    if(!this.enemies.length&&(this.delay-=dt)<=0){
      if(this.won&&!this.endless){this.hold=true;this.event('win',pos)}
      else this.spawn()
    }
  }
}
