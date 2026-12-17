import {anchor as photoAnchor} from '../arcade/portrait.js'
import {T,box,mesh,ring,neon,alloy,artifact,game,stage,overhead} from './terminal.js'
const width=6,rows=10
const offsets=[[1,0],[0,1],[-1,0],[0,-1]]
export function blooms(grid){
 const found=new Set()
 for(let x=0;x<width;x++)for(let y=0;y<grid[x].length;y++)for(const dx of [0,1]){
   const cell=grid[x][y],a=grid[x+dx]?.[y+1-dx],b=grid[x+dx*2]?.[y+2-2*dx]
   if(cell.kind===a?.kind&&a.kind===b?.kind)[cell,a,b].forEach(o=>found.add(o))
 }
 return found
}
export const bloom=game('bloom','方向鍵左右移動，↑ 旋轉，↓ 加快，空白鍵落下，X 對調顏色。橫直三顆同色消除，落下連鎖加倍，清除 36 顆過關。','← → 移動　↑ 旋轉　↓ 加速　Space 落下　X 交換',[['left','←'],['right','→'],['up','旋轉'],['down','加速'],['alt','交換'],['action','落下']],({scene,camera,api})=>{
 const field=stage(scene,'bloom',8,12),pivot=new T.Vector3()
 const sage=artifact(scene,'Sage',-3.53,.04,-4,.95)
 const colors=[0xff225e,0x29e1ff,0xffb80d,0x76ff4d]
 const mats=colors.map(c=>alloy(c,.28,.2)),lines=colors.map(c=>neon(c,1.6))
 const forms=[new T.OctahedronGeometry(.54),new T.BoxGeometry(.73,.55,.73),new T.CylinderGeometry(.41,.41,.52,6),new T.IcosahedronGeometry(.47,1)]
 for(let i=0;i<=width;i++)box(scene,field.frame,i-3,.015,0,.021,.02,10)
 for(let i=0;i<=rows;i++)box(scene,field.frame,0,.015,i-5,6,.02,.022)
 const shadow=[0,1].map(()=>{const o=ring(scene,field.accent,.36,.021,0,.06,0);o.rotation.x=Math.PI/2;return o})
 let grid,pair,x,y,dir,fall,score,total,combo,until,over,next,turn
 const preview=new T.Group();scene.add(preview)
 function make(kind,parent=scene){
   const obj=mesh(parent,forms[kind],mats[kind],0,.4,0)
   obj.name="Crystal"+kind
   ring(obj,lines[kind],.285,.03,0,.215,0).rotation.x=Math.PI/2
   return {kind,obj}
 }
 const cells=(a=x,b=y,r=dir)=>[[a,b],[a+offsets[r][0],b+offsets[r][1]]]
 const fits=(a,b,r)=>cells(a,b,r).every(([u,v])=>u>=0&&u<width&&v>=grid[u].length&&v<rows)
 function spawn(){
   x=2;y=9;dir=fall=0;turn++
   if(!fits(x,y,0)){over=true;pair=[];return}
   pair=next.map(k=>make(k))
   next=[Math.floor(Math.random()*4),Math.floor(Math.random()*4)]
   preview.clear()
   next.forEach((k,i)=>{const o=make(k,preview).obj;o.scale.setScalar(.77);o.position.set(3.51,.35,-4+i*.92)})
 }
 function reset(){
   for(const cell of [...(grid||[]).flat(),...(pair||[])])scene.remove(cell.obj)
   grid=Array.from({length:width},()=>[])
   score=total=combo=until=turn=0;over=false;next=[0,1];spawn()
 }
 reset()
 function lock(){
   const joined=cells().map(([u,v],i)=>({u,v,cell:pair[i]})).sort((a,b)=>a.v-b.v)
   for(const {u,cell} of joined)grid[u].push(cell)
   combo=0
   for(let hit=blooms(grid);hit.size;hit=blooms(grid)){
     combo++;score+=hit.size*50*combo;total+=hit.size;until=1.08
     grid=grid.map(col=>col.filter(o=>!hit.has(o)))
     for(const c of hit)scene.remove(c.obj)
     field.pop(x-2.5,4.5-y);api.learn?.()
     api.sound?.('flower',0,1+combo*.11,combo*.064)
   }
   api.sound?.('seed')
   spawn()
 }
 function press(a){
   if(over||total>=36)return
   let dx=Number(a==='right')-Number(a==='left')
   if(dx&&fits(x+dx,y,dir))x+=dx
   if(a==='up'){
     const r=(dir+1)%4
     for(const [u,v] of [[x,y],[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
       if(fits(u,v,r)){x=u;y=v;dir=r;api.sound?.('facet');break}
     }
   }
   if(a==='alt'){pair.reverse();api.sound?.('swap')}
   if(a==='action'){while(fits(x,y-1,dir))y--;lock()}
 }
 function update(dt,active,h){
   overhead(camera,pivot,8,12,.19)
   if(!active)return
   field.tick(dt);until-=dt;fall+=dt*(h.has('down')?10:1)
   if(!over&&fall>Math.max(.29,.98-turn*.016)){
     fall=0
     if(fits(x,y-1,dir))y--;else lock()
   }
   grid.forEach((col,u)=>col.forEach(({obj},v)=>{
     obj.position.x=u-2.5
     obj.position.z+=(4.5-v-obj.position.z)*Math.min(1,dt*22)
   }))
   if(!over){
     let bottom=y
     while(fits(x,bottom-1,dir))bottom--
     cells().forEach(([u,v],i)=>{
       pair[i].obj.position.set(u-2.5,.5,4.5-v)
       shadow[i].position.set(u-2.5,.08,4.5-(v-y+bottom))
     })
   }
   sage.rotation.z=until>0?.24*Math.sin(until*17):0
   api.stats('開花 '+total+'/36　'+score+' 分　右上預告')
   api.cue(until>0?combo+' 連鎖':'')
   if(total>=36||over)api.finish(total>=36?'溫室甦醒':'晶體溢出',total+' 顆 · '+score+' 分',score,total>=36)
 }
 return {portraits:[photoAnchor(sage,.52,1.56)],reset,press,update,pivot,get intensity(){return Math.min(1,total/36)}}
},true)
