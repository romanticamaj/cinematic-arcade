export const flight={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'fire',ShiftLeft:'boost',ShiftRight:'boost',KeyB:'roll',KeyT:'lock',KeyW:'forward',KeyS:'reverse',KeyR:'rise',KeyC:'dive',KeyQ:'bankL',KeyE:'bankR',KeyX:'brake',KeyZ:'drift',KeyG:'center',KeyA:'strafeL',KeyD:'strafeR'}
export function tracking(keys,stick,locked){
 // Aim input has priority over the target assist. Strafing does not break a lock.
 return (keys.has('lock')||locked)&&!stick&&
   keys.has('right')===keys.has('left')&&keys.has('up')===keys.has('down')
}
export function flightAxes(keys,buttons,stick,locked,flip){
 const key=action=>Number(keys.has(action))
 return {
   side:key('strafeR')-key('strafeL'),lift:key('rise')-key('dive'),thrust:key('forward')-key('reverse'),
   roll:key('bankL')-key('bankR'),pitch:stick?.pitch??(key('up')-key('down')),
   yaw:stick?.yaw??(key('right')-key('left')),fire:key('fire')||buttons.has('fire'),
   boost:key('boost')||buttons.has('boost'),brake:key('brake'),track:tracking(keys,stick,locked),
   center:key('center'),drift:key('drift'),flip
 }
}
