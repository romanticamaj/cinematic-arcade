// Effects, bursts and later stages sit hidden in the scene until their moment. A renderer compiles a
// shader the first time it draws with it, and on a phone or an integrated GPU that first draw can
// freeze the picture for half a second. While the menu is up, everything hidden is shown for one
// draw into a tiny off-screen target, so those shaders exist before play starts.
// Lights keep their state: the number of lights is part of every lit shader.
// `paint` is the page's own draw call. A driver ties a compiled shader to the kind of target it draws
// into, so the warm-up has to go through the same pipeline as play, not a stand-in target.
import {WebGLRenderTarget} from 'three'
export function prewarm(renderer,scene,camera,paint){
 const hidden=[],culled=[],empty=[],ranges=[],veiled=[]
 scene.traverse(o=>{
   if(o.isLight)return
   if(!o.visible){hidden.push(o);o.visible=true}
   if(o.frustumCulled){culled.push(o);o.frustumCulled=false}
   // A pool with nothing live draws nothing, and a driver may build its shader variant only on a real draw.
   if(o.isInstancedMesh&&o.count===0){empty.push(o);o.count=1}
   const range=o.geometry?.drawRange
   if(range&&range.count===0){ranges.push(range);range.count=3}
   for(const m of [].concat(o.material||[]))if(m.visible===false){veiled.push(m);m.visible=true}
 })
 const target=paint?null:prewarm.target||(prewarm.target=new WebGLRenderTarget(32,32))
 const before=renderer.getRenderTarget()
 try{
   renderer.compile(scene,camera)
   if(paint)paint()
   else{renderer.setRenderTarget(target);renderer.render(scene,camera)}
 }finally{
   renderer.setRenderTarget(before)
   for(const o of hidden)o.visible=false
   for(const o of culled)o.frustumCulled=true
   for(const o of empty)o.count=0
   for(const r of ranges)r.count=0
   for(const m of veiled)m.visible=false
 }
}
