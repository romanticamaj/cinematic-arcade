import {Spherical,MathUtils} from 'three'

export const zoomFor=(wide,zoom=1)=>(wide?.79:1)/MathUtils.clamp(zoom,.9,1.25)
export const slices=(delta,continuous)=>continuous?Math.max(1,Math.ceil(delta*30-1e-6)):1

// Apply gestures to the newly computed gameplay pose. Never feed the previous
// orbit back into the simulation, which would accumulate rotation every frame.
export function frameView(camera,session,art,view,wide,dt){
 const {pivot}=session
 if(pivot){
   const orbit=new Spherical().setFromVector3(camera.position.clone().sub(pivot))
   orbit.theta+=view.yaw
   const overhead=art==='courier'&&orbit.phi<.16
   orbit.phi=MathUtils.clamp(orbit.phi+(overhead?0:view.pitch),.06,art==='courier'?1.22:1.49)
   camera.position.setFromSpherical(orbit).add(pivot)
   camera.lookAt(pivot)
   camera.rotateZ(session.bank||0)
 }
 camera.zoom+=(zoomFor(wide,view.zoom)-camera.zoom)*(1-Math.exp(-dt*13))
 camera.updateProjectionMatrix()
}
