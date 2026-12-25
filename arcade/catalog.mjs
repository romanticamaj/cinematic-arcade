// Names and thresholds for the trophy room, gathered from the game modules at build time.
import {games} from '../qa/arcade.mjs'
import * as pilot from '../public/pilot.js'
import {archive} from './archive.js'
export const order=['sunward','drift','starfall','night-shift','tideway','echo','prism','bloom','redline-orbit','cloudline']
export function catalog(){
 return order.map(id=>{
   const game=id==='starfall'?pilot:games[id],entry=archive.find(e=>e.id===id)
   return {
     id,number:entry.number,year:entry.year,title:entry.title,name:entry.name,href:entry.href,color:entry.color,
     medals:game.medals||null,
     feats:(game.feats||[]).map(({id,name,hint})=>({id,name,hint}))
   }
 })
}
