import {resolve,WILD,BOMB} from '../games/crystal.js'

// Bloom planner: copy the visible board, settle one candidate seed with the game's
// own rules and score the outcome. It reads the scene and never writes to it.
export function appraiseBloom(board,kind,layer,j,last,style){
 const live=board.rings[layer]
 if(live[j].length>=6)return {value:-1e9,blooms:false}
 const row=live.map(col=>col.map(c=>({color:c.color,locked:c.locked})))
 const height=row[j].length,below=row[j].slice(-2).map(c=>c.color)
 const out=resolve(row,j,kind)
 const blooms=out.blast.length+out.waves.length>0
 const bud=board.buds.some(b=>b.left>0&&b.ring===layer&&b.slot===j)
 let value
 if(blooms){
   value=60+out.removed*10+out.waves.length*12+out.ash*3+out.thawed*5
   if(style.relay&&last>=0&&last!==layer)value+=6
   for(const b of board.buds)if(b.left>0&&b.ring===layer&&out.columns.has(b.slot))value+=300
 }else{
   if(kind===BOMB)return {value:-40-height,blooms}
   value=-height*2.2-(kind===WILD?4:0)-(bud?20:0)
   if(below.at(-1)===kind)value+=7
   value+=[-1,1].filter(d=>live[(j+d+8)%8][height]?.color===kind).length*5
   if(below.length===2&&below[0]===below[1]&&below[1]!==kind&&below[1]<WILD)value-=9
 }
 return {value,blooms}
}
// The same presses a player makes: swap, pick a ring, rotate, drop.
// `pause` is the thinking time between seeds, `relay` prefers alternating rings,
// `until` stops early so a test can take over.
export function bloomRoute(g,style={}){
 style={relay:true,pause:.28,limit:165,...style}
 const board=g.scene.getObjectByName('Board').userData
 const seedOf=name=>g.scene.getObjectByName(name).children.findIndex(c=>c.visible)
 let last=-1
 g.wait(.3)
 let moves=0
 while(!g.result&&g.time<style.limit&&!style.until?.(g,board)){
   if(board.busy){g.tick();continue}
   // `waste` models a misplaced seed every few moves, which breaks the streak.
   const spoil=style.waste&&++moves%style.waste===0
   let best=null,fallback=null
   for(const [swap,kind] of [seedOf('Current seed'),seedOf('Next seed')].entries())for(const layer of [0,1])for(let j=0;j<8;j++){
     const turn=(j-board.slot+12)%8-4
     const move={...appraiseBloom(board,kind,layer,j,last,style),swap,layer,turn}
     move.value-=Math.abs(turn)*.6+swap*.2
     if(!fallback||move.value>fallback.value)fallback=move
     if(spoil&&move.blooms)continue
     if(!best||move.value>best.value)best=move
   }
   best??=fallback
   if(best.swap)g.press('alt')
   if(best.layer!==board.ring)g.press(best.layer?'down':'up')
   for(let i=0;i<Math.abs(best.turn);i++){g.press(best.turn>0?'right':'left');g.wait(.21)}
   g.wait(style.pause);g.press('action');g.wait(.55)
   if(best.blooms)last=best.layer
 }
}
