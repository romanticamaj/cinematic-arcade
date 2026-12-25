// Medals and feats are judged from what a finished run reports. Nothing here
// touches the DOM, so the same rules run in the cabinet, the trophy room and tests.
import {modes} from './pace.js'
export const tierNames=['銅章','銀章','金章']
export const ranks=[[0,'初次入館'],[12,'展場常客'],[36,'夜班館員'],[70,'策展人'],[110,'街機館長'],[140,'典藏傳奇']]
export function tierFor(thresholds,score){
 if(!Array.isArray(thresholds)||!Number.isFinite(score))return -1
 let tier=-1
 thresholds.forEach((need,i)=>{if(score>=need)tier=i})
 return tier
}
// A medal belongs to a completed run. Endless games earn it on score alone.
export function judge(game,run,facts={}){
 const tier=run.won||game.endless?tierFor(game.medals?.[run.mode],run.score):-1
 const feats=[]
 for(const feat of game.feats||[]){
   let passed=false
   try{passed=feat.test(facts||{},run)===true}catch{}
   if(passed)feats.push(feat.id)
 }
 return {tier,feats}
}
export function blank(){return {medals:{},feats:[],plays:0,wins:0}}
export function sanitize(value,game){
 const clean=blank()
 if(!value||typeof value!=='object')return clean
 for(const mode of modes){
   const tier=value.medals?.[mode]
   if(Number.isInteger(tier)&&tier>=0&&tier<=2)clean.medals[mode]=tier
 }
 const known=game?.feats?new Set(game.feats.map(f=>f.id)):null
 if(Array.isArray(value.feats))for(const id of value.feats){
   if(typeof id==='string'&&(!known||known.has(id))&&!clean.feats.includes(id))clean.feats.push(id)
 }
 for(const key of ['plays','wins'])if(Number.isInteger(value[key])&&value[key]>0)clean[key]=value[key]
 return clean
}
// Records only ever grow. A worse run never takes a medal or feat away.
export function merge(old,run,verdict){
 const next=sanitize(old)
 next.plays++
 if(run.won)next.wins++
 const before=next.medals[run.mode]??-1
 const upgraded=verdict.tier>before
 if(upgraded)next.medals[run.mode]=verdict.tier
 const fresh=verdict.feats.filter(id=>!next.feats.includes(id))
 next.feats.push(...fresh)
 return {next,upgraded,fresh}
}
const key=id=>'arcade.merit.'+id
export function read(id,game,store=globalThis.localStorage){
 try{return sanitize(JSON.parse(store.getItem(key(id))),game)}catch{return blank()}
}
export function write(id,data,store=globalThis.localStorage){
 try{store.setItem(key(id),JSON.stringify(data));return true}catch{return false}
}
export function award(id,game,run,facts,store=globalThis.localStorage){
 const verdict=judge(game,run,facts)
 const result=merge(read(id,game,store),run,verdict)
 write(id,result.next,store)
 return {...verdict,...result}
}
// One point per medal step in each difficulty, one per feat.
export function standing(catalog,records){
 let points=0,max=0,medals=[0,0,0],feats=0,featTotal=0
 for(const game of catalog){
   const record=sanitize(records[game.id],game)
   for(const mode of modes){
     max+=3
     const tier=record.medals[mode]??-1
     points+=tier+1
     if(tier>=0)medals[tier]++
   }
   featTotal+=game.feats.length;max+=game.feats.length
   feats+=record.feats.length;points+=record.feats.length
 }
 let rank=ranks[0][1],next=null
 for(const [need,name] of ranks){
   if(points>=need)rank=name
   else if(next===null)next={need,name}
 }
 return {points,max,medals,feats,featTotal,rank,next}
}
export function nextGoal(thresholds,tier){
 if(!Array.isArray(thresholds)||tier>=2)return null
 return {tier:tier+1,name:tierNames[tier+1],score:thresholds[tier+1]}
}
