import * as T from 'three'

// A fixed pool of additive motes for hits, pickups and splashes. Purely
// visual: its own seed keeps the simulation and its random stream untouched.
export function sparks(scene,count=96,size=.3){
 const position=new Float32Array(count*3).fill(1e5),color=new Float32Array(count*3)
 const velocity=new Float32Array(count*3),life=new Float32Array(count),span=new Float32Array(count).fill(1)
 const tint=new Float32Array(count*3)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(position,3))
 geometry.setAttribute('color',new T.BufferAttribute(color,3))
 const points=new T.Points(geometry,new T.PointsMaterial({size,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 points.name='Sparks'
 points.frustumCulled=false
 scene.add(points)
 const paint=new T.Color()
 let head=0,seed=4177,gravity=9
 const rnd=()=>(seed=seed*16807%2147483647)/1073741824-1
 return {
  points,
  get live(){let n=0;for(const v of life)if(v>0)n++;return n},
  set gravity(v){gravity=v},
  // spread is a speed in metres per second, lift biases the burst upward.
  emit(p,hex,n=12,spread=4,lift=2,seconds=.6){
   paint.setHex(hex)
   for(let k=0;k<n;k++){
     const i=head++%count,j=i*3
     position[j]=p.x+rnd()*.15;position[j+1]=p.y+rnd()*.15;position[j+2]=p.z+rnd()*.15
     velocity[j]=rnd()*spread;velocity[j+1]=Math.abs(rnd())*spread*.6+lift;velocity[j+2]=rnd()*spread
     tint[j]=paint.r;tint[j+1]=paint.g;tint[j+2]=paint.b
     life[i]=span[i]=seconds*(.6+.4*Math.abs(rnd()))
   }
  },
  update(dt){
   let any=false
   for(let i=0;i<count;i++){
     if(life[i]<=0)continue
     any=true
     const j=i*3
     life[i]-=dt
     if(life[i]<=0){position[j+1]=1e5;color[j]=color[j+1]=color[j+2]=0;continue}
     velocity[j+1]-=gravity*dt
     position[j]+=velocity[j]*dt;position[j+1]+=velocity[j+1]*dt;position[j+2]+=velocity[j+2]*dt
     const fade=life[i]/span[i]
     color[j]=tint[j]*fade;color[j+1]=tint[j+1]*fade;color[j+2]=tint[j+2]*fade
   }
   if(any||points.userData.dirty){
     geometry.attributes.position.needsUpdate=geometry.attributes.color.needsUpdate=true
     points.userData.dirty=any
   }
  },
  reset(){
   life.fill(0);position.fill(1e5);color.fill(0);head=0;seed=4177
   geometry.attributes.position.needsUpdate=geometry.attributes.color.needsUpdate=true
  }
 }
}
