import {transition,wrapIndex,screenHeading,phaseAfter} from '../arcade/inputs.js'
import {chooseMode,exitAction,modes,recordFor} from '../arcade/pace.js'
import {bindings} from '../games/bindings.js'
import {tierFor,merge,blank} from '../arcade/merit.js'
import {duel} from '../arcade/challenge.js'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const cases=[]
const manifest={}
const layouts={
  'echo':'left right action alt','prism':'left right action alt',
  drift:'left right up down action alt',sunward:'left right down action alt',
  tideway:'left right up down action',bloom:'left right up down action alt',
  'night-shift':'left right up down turn map pulse vault',
  'redline-orbit':'left right hit parry dodge burst',cloudline:'lane0 lane1 lane2',
  starfall:'left right up down fire boost roll lock forward reverse rise dive bankL bankR brake drift center strafeL strafeR'
}
import {flight,flightAxes} from '../arcade/flight-input.js'
import {locks} from '../arcade/locks.js'
for(const [id,layout] of Object.entries(layouts)){
 for(const suffix of ['','&classic']){
   if(suffix&&!['echo','prism','drift','bloom','sunward'].includes(id))continue
   const slug=id+suffix
   const keys=id==='starfall'?flight:bindings[id]||bindings.directions
   const actions=layout.split(' ')
   const keyboard=Object.fromEntries(Object.entries(keys).filter(([,v])=>actions.includes(v)))
   const touch=id==='starfall'?actions.slice(0,8):actions
   const extraStick=slug==='drift&classic'?['up','down']:[]
   manifest[slug]={keyboard,touch,extraStick}
   for(const action of extraStick)cases.push([slug,'stick-'+action,action])
   for(const action of actions){
     if(!Object.values(keyboard).includes(action))throw Error(slug+action)
     for(const [code,v] of Object.entries(keyboard))if(v===action)cases.push([slug,code,v])
     if(touch.includes(action))cases.push([slug,'pad-'+action,action])
   }
 }
}
const old=process.argv.includes('--legacy')
const cwd=resolve('playproof/tlc',old?'legacy':'current')
mkdirSync(cwd,{recursive:true})
writeFileSync(resolve(cwd,'buttons.json'),JSON.stringify(manifest,null,2))
for(const f of ['Controls.tla','Controls.cfg','Navigation.tla','Navigation.cfg','Social.tla','Social.cfg'])copyFileSync('formal/'+f,resolve(cwd,f))
const record=(keys,value)=>'['+keys.map(k=>k+' |-> '+value(k)).join(', ')+']'
const seq=xs=>'<<'+xs.join(', ')+'>>'
const q=JSON.stringify
const guards={
 'sunward':{action:'boost'},'sunward&classic':{action:'boost'},
 'echo':{action:'echo'},'prism':{action:'launch'},
 'echo&classic':{action:'serve',alt:'spin'},'prism&classic':{action:'serve',alt:'spin'},
 'drift&classic':{alt:'magnet'},tideway:{action:'freeze'},
 'night-shift':{pulse:'pulse',vault:'vault'},
 'redline-orbit':{hit:'hit',burst:'burst',dodge:'dodge',parry:'parry'},
 starfall:{roll:'roll',boost:'thrust'}
}
const flags={
 boost:['active','low'],echo:['forward','focus','empty'],launch:['cool','moving'],
 parry:['recover','evading'],dodge:['cool','guarding'],burst:['low'],hit:['cool'],
 serve:['flying'],spin:['low'],magnet:['cool'],freeze:['cool'],pulse:['cool'],
 vault:['cool'],roll:['cool'],thrust:['empty','exhausted']
}
// Product of bindings with all boolean combinations of their boundary conditions.
// Keep the blocker count independent of the runtime's choice of feedback.
const contexts=cases.flatMap(([slug,code,action])=>{
 const kind=guards[slug]?.[action]
 const bits=flags[kind]||[]
 return Array.from({length:2**bits.length},(_,mask)=>{
   const state=Object.fromEntries(bits.map((k,i)=>[k,!!(mask&(1<<i))]))
   const reason=kind?locks[kind](state):''
   if(typeof reason!=='string')throw Error(kind)
   return seq([q(slug),q(code),q(action),q(kind||'free'),mask,reason.trim()?'TRUE':'FALSE'])
 })
})
const angles=Array.from({length:33},(_,i)=>i-16)
const axisTable=Array.from({length:16},(_,mask)=>{
 const keys=new Set(['up','right','down','left'].filter((_,i)=>mask&(1<<i)))
 const {yaw,pitch}=flightAxes(keys,new Set(),null,false,false)
 return seq([yaw,pitch])
})
const phases=['ready','play','pause','over']
const need=[1,2,4]
const table=[
 '---- MODULE Runtime ----','EXTENDS Integers',
 'Buttons == {'+contexts.join(',\n')+'}',
 'Move == '+record(['idle','held','seen','tap'],s=>record(['down','up','cancel','sample'],e=>q(old&&s==='held'&&e==='up'?'idle':transition(s,e)))),
 'Phases == '+record(phases,p=>record(['start','pause','finish','hide','rotate','leave'],e=>q(phaseAfter(p,e)))),
 'Selected == '+record(phases,p=>record(modes,a=>record(modes,b=>q(chooseMode(p,a,b))))),
 'ExitChoice == '+record(phases,p=>seq([q(exitAction(p,false)),q(exitAction(p,true))])),
 'Records == '+record(modes,m=>q(recordFor('score',m))),
 'Flight == '+seq(axisTable),
 'Prev == '+seq(Array.from({length:10},(_,i)=>wrapIndex(i-1,10))),
 'NextIndex == '+seq(Array.from({length:10},(_,i)=>wrapIndex(i+1,10))),
 'Angles == '+seq(angles.map(a=>seq([0,1,2,3].map(i=>screenHeading(i,a*Math.PI/8))))),
 'Quadrants == '+seq(angles.map(a=>Math.floor((a+2)/4)+4)),
 // Medal and challenge rules as the shipped functions compute them, on a small score grid.
 'Need == '+seq(need),
 'Tier == '+seq([0,1,2,3,4].map(score=>tierFor(need,score))),
 'Kept == '+seq([-1,0,1,2].map(old=>seq([-1,0,1,2].map(tier=>{
   const start=blank();if(old>=0)start.medals.arcade=old
   return merge(start,{won:tier>=0,score:0,mode:'arcade'},{tier,feats:[]}).next.medals.arcade??-1
 })))),
 'Duel == '+seq([0,1,2,3,4].map(target=>seq([0,1,2,3,4].map(score=>{
   const d=duel({score:target},score)
   return q(d.beaten?'beaten':d.tied?'tied':'short')
 })))),
 '===='
]
writeFileSync(resolve(cwd,'Runtime.tla'),table.join('\n')+'\n')
console.log(cases.length,'bindings across',Object.keys(manifest).length,'games and editions')
if(process.argv.includes('--manifest'))process.exit(0)
const jar=resolve(process.env.TLA_JAR||'playproof/tlc/tla2tools.jar')
for(const model of old?['Controls']:['Controls','Navigation','Social']){
const result=spawnSync(process.env.JAVA||'java',['-Xmx1g','-XX:+UseParallelGC','-cp',jar,'tlc2.TLC','-workers','3','-metadir',resolve(cwd,'states-'+model),'-config',model+'.cfg',model+'.tla'],{cwd,stdio:'inherit'})
if(result.error)throw result.error
if(result.status!==0)process.exit(result.status??1)
}
