import {Vector3,MathUtils} from 'three'
import {solid} from './pilot.js'

export const baseFov=aspect=>MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(.59/aspect)),67,105)

export function flightCamera(cam,game,t,dt,bank,chase,steady){
  cam.position.copy(game.pos)
  cam.quaternion.copy(game.q)
  if(!steady){
    cam.rotateZ(-bank*.12+game.hit*.018*Math.sin(t*53))
    cam.position.y+=Math.sin(t*1.3)*.45
  }
  if(chase){
    const offset=new Vector3(0,15,49).applyQuaternion(cam.quaternion)
    // The flight volume is convex, so a valid endpoint also clears the segment.
    if(solid(cam.position.clone().add(offset),1))chase=false
    else{
      cam.position.add(offset)
      const distance=game.focus()?.p.distanceTo(game.pos)??500
      cam.rotateX(-Math.atan2(15,49+Math.max(70,distance)))
    }
  }
  if(!chase&&!steady)cam.rotateZ(game.roll)
  const target=baseFov(cam.aspect)+(game.boost&&!steady?10:0)
  cam.fov+=(target-cam.fov)*(1-Math.exp(-dt*6))
  cam.updateProjectionMatrix()
  return chase
}
