// Repeat only grid movement. Never repeat a toggle, jump ability or attack.
export function stepRepeat(game,press){
 const allowed=k=>game.step && (k==='left'||k==='right'||game.art!=='bloom'&&(k==='up'||k==='down'))
 let direction,remaining
 function start(key){
   if(!allowed(key))return
   direction=key;remaining=.29
 }
 function tick(dt,held){
   if(!direction||!held(direction)){direction=null;return}
   remaining-=dt
   if(remaining<=0){
     press(direction)
     remaining+=game.art==='bloom'?.115:.22
   }
 }
 return {start,tick,reset(){direction=null}}
}
