export class Fleet {
  constructor(effect=()=>{},random=Math.random){
    this.effect=effect
    this.random=random
    this.score=0
    this.lives=3
    this.wave=0
    this.next()
  }
  next(){
    this.wave++
    this.x=600
    this.direction=1
    this.immune=this.cool=this.delay=0
    this.attack=1
    this.shots=[]
    this.enemies=Array.from({length:36},(_,i)=>({
      x:600+(i%9-4)*103,y:143+Math.floor(i/9)*62,row:Math.floor(i/9)
    }))
    this.blocks=[]
    for(const x of [174,458,742,1026]){
      for(let i=-7;i<=7;i++)for(let j=0;j<6;j++){
        if(Math.abs(i)>5+j || (Math.abs(i)<2+j-3 && j>=4))continue
        this.blocks.push({x:x+i*9,y:648+j*9,j})
      }
    }
  }
  end(){
    this.over=true
    this.effect('end',this.x,771)
  }
  step(dt,move,fire){
    if(this.over)return
    if(this.delay>0){
      this.delay-=dt
      if(this.delay<=0)this.next()
      return
    }
    this.x=Math.max(32,Math.min(1168,this.x+move*510*dt))
    this.immune-=dt
    this.cool-=dt
    if(fire && this.cool<=0){
      this.shots.push({x:this.x,y:745,v:-900})
      this.cool=.235
      this.effect('fire',this.x,745)
    }
    const speed=39+Math.min(90,(this.wave-1)*10)+200*(1-this.enemies.length/36)**2
    const dx=speed*dt*this.direction
    const drop=this.enemies.some(e=>Math.abs(e.x+dx-600)>570)
    if(drop)this.direction*=-1
    for(const e of this.enemies){
      if(drop)e.y+=24
      else e.x+=dx
      if(e.y>=733)return this.end()
      if(e.y>620)this.blocks=this.blocks.filter(b=>Math.abs(b.x-e.x)>31||Math.abs(b.y-e.y)>23)
    }
    this.attack-=dt
    if(this.attack<=0){
      const target=this.enemies[Math.floor(this.random()*this.enemies.length)]
      const e=this.enemies.filter(o=>o.x===target.x).at(-1)
      this.shots.push({x:e.x,y:e.y+21,v:Math.min(510,255+this.wave*18)})
      this.attack=(.58+.55*this.random())/Math.min(2.3,1+.14*(this.wave-1))
    }
    this.shots=this.shots.filter(s=>{
      s.y+=s.v*dt
      const hits=(o,w,h)=>Math.abs(o.x-s.x)<w&&Math.abs(o.y-s.y)<h
      if(this.blocks.some(b=>hits(b,6,9))){
        this.blocks=this.blocks.filter(b=>!hits(b,14,16))
        this.effect('chip',s.x,s.y)
        return false
      }
      if(s.v<0){
        const e=this.enemies.find(o=>hits(o,25,19))
        if(e){
          this.score+=(4-e.row)*10
          this.enemies.splice(this.enemies.indexOf(e),1)
          this.effect('kill',e.x,e.y,e.row)
          return false
        }
      }else if(hits({x:this.x,y:771},27,20)){
        if(this.immune<=0){
          this.lives--
          this.immune=2
          this.effect('hit',this.x,771)
          if(!this.lives)this.end()
        }
        return false
      }
      return s.y>0&&s.y<840
    })
    if(!this.enemies.length&&!this.over){
      this.delay=1.45
      this.effect('clear',600,400)
    }
  }
}
