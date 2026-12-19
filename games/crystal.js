import {anchor as photoAnchor} from '../arcade/portrait.js'
import {T,mesh,box,ring,artifact,game,neon,alloy,glow,weld} from './terminal.js'
import {atmosphere} from './cinema.js'
import {modeIndex} from '../arcade/pace.js'
import {wrapIndex} from '../arcade/inputs.js'
const {sin,cos,PI}=Math
const slot=n=>wrapIndex(n,8)
// A shuffled bag ensures every colour can be played, even on a bad streak.
export function seeds(rng=Math.random){
 const bag=[]
 return ()=>{
   if(!bag.length)bag.push(0,1,2,3)
   return bag.splice(Math.floor(rng()*bag.length),1)[0]
 }
}
export function clearCrystal(stacks){
 const remove=new Set()
 for(let i=0;i<8;i++)for(let y=0;y<stacks[i].length;y++){
   for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
     const line=[0,1,2].map(k=>stacks[slot(i+k*dx)][y+dy*k])
     if(line.every(x=>x&&x.color===line[0].color))line.forEach(x=>remove.add(x))
   }
 }
 return remove
}
export const crystal=game('bloom','左右旋轉溫室，A 放入晶種。上下切換內外環，B 與下一顆交換。環向、垂直或斜向三連都能消除，白圈預告落點，紅圈代表已滿。交替在兩環開花可加時 4 秒，得分加倍。','← → 旋轉　↑ ↓ 切環　X 交換　Space 落下',[['left','←'],['right','→'],['up','內環'],['down','外環'],['alt','交換'],['action','落下']],({scene,camera,api})=>{
 atmosphere(scene,'courier','bloom')
 const atrium=new T.Group()
 const frame=alloy(0x7b4421,.69,.31),trim=alloy(0xffc36c),jade=alloy(0x063524,.31,.51)
 scene.add(atrium)
 for(const r of [5.3,5.38,5.75,7.4])ring(atrium,trim,r,.049,0,-.81,0).rotation.x=PI/2
 for(let j=0;j<20;j++){
   const a=j*PI/10
   const x=sin(a),z=cos(a)
   box(atrium,frame,x*5.85,-.88,z*5.85,.19,.2,3.44).rotation.y=a
   if(z<.5){
     if(j%2===0)artifact(scene,'Herbarium',x*7.36,-.93,z*7.36,.65+(j%3)*.19)
     box(atrium,trim,x*8,4,z*8,.074,14,.074)
   }
   for(let k=0;k<4;k++){
     const leaf=mesh(atrium,new T.SphereGeometry(1,8,5),jade,(5.2+.47*k)*x,-.75+.18*k,(5.2+.47*k)*z)
     leaf.scale.set(.29,.084,1.48)
     leaf.rotation.order='YXZ';leaf.rotation.y=a+k*.24;leaf.rotation.x=.18-k*.16
   }
 }
 mesh(atrium,new T.CylinderGeometry(4.5,4.95,.47,64),jade,0,-.47,0)
 const petals=[0xee5669,0xffafb1,0xffe7b2].map(c=>alloy(c,.07,.38))
 for(let i=0;i<9;i++){
   const a=i*2*PI/9,x=5.92*sin(a),z=5.92*cos(a)
   for(let j=0;j<18;j++){
     const b=j*2.4,r=.54-.024*j
     const petal=mesh(atrium,new T.IcosahedronGeometry(1,0),petals[Math.floor(j/6)],x+r*sin(b),-.24+j*.029,z+r*cos(b))
     petal.scale.set(.213,.094,r+.12)
     petal.rotation.set(-.27-.049*j,b,0,'YXZ')
   }
 }
 weld(atrium)
 const pivot=new T.Group();scene.add(pivot)
 const dark=alloy(0x33223d),brass=alloy(0xb67d45),white=neon(0x98fefe)
 const colors=[0xea0f50,0x12cbff,0xff9d09,0x37d952]
 const forms=[new T.OctahedronGeometry(.435),new T.LatheGeometry([[0,-.36],[.41,-.1],[.41,.19],[.27,.34],[0,.34]].map(p=>new T.Vector2(...p)),4,PI/4),new T.DodecahedronGeometry(.41),new T.LatheGeometry([[0,-.35],[.39,-.15],[.24,.19],[0,.46]].map(p=>new T.Vector2(...p)),6)]
 const cuts=forms.map(f=>new T.EdgesGeometry(f))
 const edgeMaterial=new T.LineBasicMaterial({color:0xffeac4,transparent:true,opacity:.51})
 const surfaces=colors.map(c=>new T.MeshPhysicalMaterial({color:c,metalness:.24,roughness:.19,clearcoat:1,clearcoatRoughness:.09,flatShading:true,emissive:c,emissiveIntensity:.09}))
 const selected=surfaces.map(m=>{const v=m.clone();v.emissiveIntensity=.61;v.clearcoat=1;return v})
 const subdued=surfaces.map(m=>{const v=m.clone();v.color.multiplyScalar(.47);v.emissiveIntensity=.026;return v})
 const pools=[new T.Group(),new T.Group()]
 const flower=artifact(scene,'Sage',0,1.1,0,.92)
 const aura=glow(scene,0xff61cb,5,0,1.7,0)
 for(const [i,group] of pools.entries()){
   pivot.add(group)
   const r=2.15+i*1.83
   for(const k of [-1,1])ring(group,brass,r+k*.47,.07,0,-.1,0).rotation.x=PI/2
   for(let j=0;j<8;j++){
     const a=j*PI/4
     box(group,dark,r*sin(a),-.26,r*cos(a),1.17,.34,1.12).rotation.y=a
     box(group,white,r*sin(a),-.04,r*cos(a),.64,.03,.08).rotation.y=a
   }
   weld(group)
 }
 const column=mesh(scene,new T.CylinderGeometry(.57,.57,5.6,12,1,true),new T.MeshBasicMaterial({color:0x9affec,opacity:.033,transparent:true,depthWrite:false}),0,2.8,0)
 const cursor=ring(scene,neon(0xffe8a1,3),.62,.056,0,0,0);cursor.rotation.x=PI/2
 const baseGlow=mesh(scene,new T.CylinderGeometry(.59,.65,.11,36),neon(0xffae38,1.7),0,.024,0)
 const notch=mesh(scene,new T.ConeGeometry(.16,.33,3),neon(0xffdf99),0,.15,0)
 notch.rotation.x=-PI/2
 const halo=artifact(scene,'Dock',0,-.6,0,1.1)
 halo.rotation.x=PI/2
 const preview=[new T.Group(),new T.Group()]
 preview.forEach((g,i)=>{g.name=i?'Next seed':'Current seed';scene.add(g);forms.forEach((geo,i)=>mesh(g,geo,surfaces[i],0,0,0))})
 const blooming=[]
 let previous,relay
 let stacks,idx,level,current,next,total,time,points,flash,combo,timer
 let pick,difficulty,quota,full
 const interval=()=>[8,5,4][difficulty]-Math.min(2,Math.floor(total/9)) * [0,.35,.65][difficulty]
 const guide=ring(scene,new T.MeshBasicMaterial({color:0xffedba}),.49,.036,0,0,0)
 guide.name='Landing'
 guide.rotation.x=-PI/2
 function add(l,j,color){
   const obj=mesh(pools[l],forms[color],surfaces[color],0,5,0)
   const wire=new T.LineSegments(cuts[color],edgeMaterial)
   obj.add(wire)
   const a=j*PI/4
   obj.position.set((2.15+l*1.83)*sin(a),.45+stacks[l][j].length*.95,(2.15+l*1.83)*cos(a))
   stacks[l][j].push({color,obj})
 }
 function reset(){
   for(const {obj} of blooming)obj.removeFromParent()
   blooming.length=0
   pivot.rotation.y=0
   pools.forEach(g=>g.rotation.y=0)
   if(stacks)for(const c of stacks.flat(2))c.obj.removeFromParent()
   stacks=pools.map(()=>Array.from({length:8},()=>[]))
   previous=-1;relay=false
   difficulty=modeIndex(api.mode);quota=[15,24,36][difficulty]
   pick=seeds(api.rng)
   idx=total=points=flash=combo=full=0;time=[120,95,76][difficulty];timer=interval();level=1;current=0;next=2
   for(let l=0;l<2;l++)for(let j=0;j<8;j++){add(l,j,(l+j)%4);add(l,j,(l+j)%4)}
 }
 function drop(){
   const row=stacks[level],j=slot(idx)
   if(row[j].length>=6){time-=difficulty?3:0;timer=interval();full=1;api.sound?.('empty');return}
   add(level,j,current)
   row[j].at(-1).obj.position.y=6.2
   current=next;next=pick();combo=0;flash=full=0
   for(;;){
     const cleared=clearCrystal(row)
     if(!cleared.size)break
     // Resolve the board now, but keep each winning stone until the
     // falling seed touches its stack. Cascade waves open in sequence.
     row.forEach(col=>col.forEach((cell,i)=>{
       if(cleared.has(cell))blooming.push({obj:cell.obj,y:.45+i*.95,t:-combo*.13})
     }))
     row.forEach((col,k)=>row[k]=col.filter(c=>!cleared.has(c)))
     if(combo===0){
       relay=previous>=0&&previous!==level
       if(relay)api.sound?.('relay')
       if(relay)time+=4
       previous=level
     }
     combo++;total+=cleared.size;points+=combo*cleared.size*(relay?200:100);flash=.8
     api.learn();api.sound?.('flower',0,1+combo*.11,.09*combo)
   }
   timer=interval()
   api.sound?.('seed')
 }
 function press(a){
   if(a==='left'||a==='right')api.sound?.('facet',a==='left'?-.45:.45)
   if(a==='up'&&level===1)api.sound?.('inner')
   if(a==='down'&&level===0)api.sound?.('outer')
   if(a==='alt')api.sound?.('swap')
   if(a==='left')idx--
   if(a==='right')idx++
   if(a==='up')level=0
   if(a==='down')level=1
   if(a==='alt')[current,next]=[next,current]
   if(a==='action')drop()
 }
 reset()
 function update(dt,active){
   if(active){
     time-=dt;timer-=dt;flash-=dt;full-=dt
     if(timer<=0)drop()
     const col=stacks[level][slot(idx)]
     const match=col.length>=2&&col.slice(-2).every(c=>c.color===current)
     api.suggest?.(match&&col.length<6?'action':'')
     api.stats('開花 '+total+'/'+quota+'　'+(level?'外環':'內環')+' '+(slot(idx)+1)+'/8　'+Math.max(0,Math.ceil(time))+'s')
     api.cue(full>0?(difficulty?'滿柱 −3 秒，請換位':'滿柱，請換位'):col.length>=6?'已滿，左右換位':flash>0?(relay?'雙環開花　加 4 秒':'晶花 ×'+combo):timer<2?'自動落下 '+Math.ceil(timer):match?'落下可三連':previous>=0?(previous?'內環雙倍':'外環雙倍'):'對齊兩顆同色晶體')
     if(total>=quota||time<=0)api.finish(total>=quota?'溫室甦醒':'日照結束',total+' 顆晶體',points,total>=quota)
   }
   for(let k=blooming.length-1;k>=0;k--){
     const b=blooming[k],obj=b.obj
     b.t+=dt
     obj.position.y+=(b.y-obj.position.y)*Math.min(1,dt*22)
     obj.rotation.y+=dt*3
     if(b.t>.18){
       const t=Math.min(1,(b.t-.18)/.22)
       obj.scale.setScalar((1-t)*(1+1.4*Math.sin(t*Math.PI)))
       obj.children[0].visible=true
       if(t===1){obj.removeFromParent();blooming.splice(k,1)}
     }
   }
   pivot.rotation.y+=(-idx*PI/4-pivot.rotation.y)*Math.min(1,dt*14)
   for(let l=0;l<2;l++){
     pools[l].visible=l===0||level===1
     pools[l].rotation.y+=( (level===1&&l===0?PI/8:0)-pools[l].rotation.y)*Math.min(1,dt*15)
     stacks[l].forEach((col,j)=>col.forEach(({obj,color},k)=>{
       const activeColumn=l===level&&j===slot(idx)
       obj.material=(activeColumn?selected:l===level?surfaces:subdued)[color]
       obj.children[0].visible=activeColumn
       obj.position.y+=(k*.95+.45-obj.position.y)*Math.min(1,dt*15)
       obj.rotation.y+=dt*.42
     }))
   }
   const r=2.15+level*1.83
   const turn=pivot.rotation.y+idx*PI/4
   cursor.position.set(sin(turn)*r,.154,cos(turn)*r)
   const height=stacks[level][slot(idx)].length
   guide.position.copy(cursor.position).y=.3+.95*height
   guide.material.color.setHex(height>=6?0xff5544:0xffedba)
   baseGlow.position.set(cursor.position.x,.036,cursor.position.z)
   notch.position.set(cursor.position.x,.149,cursor.position.z+.91)
   column.position.x=cursor.position.x;column.position.z=cursor.position.z
   preview.forEach((g,i)=>{
     g.position.set(i?1.76:cursor.position.x,7.42,i?1:cursor.position.z)
     g.children.forEach((obj,k)=>obj.visible=k===(i?next:current))
     g.rotation.y+=dt
   })
   flower.rotation.y+=dt*.82;aura.material.opacity=.33+Math.max(0,flash)*.65
   camera.position.set(0,11.8,Math.max(12.2,10.55/camera.aspect));camera.lookAt(0,2.15,0)
 }
 return {portraits:[photoAnchor(flower,.46,2.3)],press,reset,update}
},true)
