import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {printCue} from './arcade/foley.js'
import cues from './soundtrack/cues.json' with {type:'json'}
import album from './soundtrack/album.json' with {type:'json'}
import loops from './soundtrack/loops.json' with {type:'json'}
import {existsSync} from 'node:fs'

test('stereo soundtrack prints are present and Cloudline fits the chart',()=>{
 assert.equal(Object.keys(album).length,11)
 assert.equal(album.rhythm[1],112)
 for(const [id,[,bpm]] of Object.entries(album)){
   const bytes=readFileSync('docs/music/'+id+'.mp3').length
   assert.equal(loops[id][0],bpm,id)
   assert.ok(Math.abs(bytes/20000-loops[id][1]*240/bpm)<.3,id)
 }
 // Cloudline's chart is cut in 32-beat sections, so its loop must be a whole number of them.
 assert.equal(loops.rhythm[1]*4%32,0)
 for(const extra of ['boss','menu'])assert.ok(existsSync('docs/music/'+extra+'.mp3'),extra)
})
test('every recorded effect names a known cue and its file is published',()=>{
 const manifest=JSON.parse(readFileSync('docs/sfx/manifest.json','utf8'))
 const keys=new Set(['shared',...Object.keys(manifest.games)])
 for(const game of Object.keys(manifest.games))assert.ok(loops[game],game)
 const covered=new Set()
 let files=0
 const check=file=>{
   assert.match(file,/^[\w.+-]+\.mp3$/)
   const bytes=readFileSync('docs/sfx/'+file)
   // An MPEG audio frame or an ID3 tag opens the file; a one-shot is between a few hundred bytes and 200 kB.
   assert.ok(bytes[0]===0xff&&(bytes[1]&0xe0)===0xe0||bytes.toString('latin1',0,3)==='ID3',file)
   assert.ok(bytes.length>600&&bytes.length<200000,file+' '+bytes.length)
   files++
 }
 for(const [name,group] of [['shared',manifest.shared],...Object.entries(manifest.games)]){
   for(const [event,file] of Object.entries(group)){
     assert.ok(cues[event],event)
     covered.add(event)
     check(file)
   }
   // Alternates and layers belong to a main take in the same group.
   for(const [event,more] of Object.entries(manifest.extra?.[name]||{})){
     assert.ok(group[event],name+' '+event)
     for(const file of more.alternates)check(file)
     for(const [layer,list] of Object.entries(more.layers)){
       assert.match(layer,/^[a-z]+$/)
       for(const file of list)check(file)
     }
   }
 }
 assert.equal(covered.size,Object.keys(cues).length)
 assert.equal(files,readdirSync('docs/sfx').filter(f=>f.endsWith('.mp3')).length)
 assert.ok(keys.size>=11)
})
test('all cue prints have finite samples, taper at both ends and have signal',()=>{
 for(const [id,[,,duration,gain]] of Object.entries(cues)){
   const pcm=printCue(id)
   assert.equal(pcm.length,Math.round(duration*24000))
   assert.ok(gain>0&&gain<.4)
   assert.ok(Math.abs(pcm[0])<.001&&Math.abs(pcm.at(-1))<.005,id)
   let power=0
   for(const x of pcm){power+=x*x;assert.ok(Math.abs(x)<=1,id)}
   assert.ok(power/pcm.length>.0001,id)
 }
})
import catalog from './soundtrack/events.json' with {type:'json'}
import {T} from './games/stage.js'
import {tunnel,vault} from './games/depth.js'
import {orbit} from './games/redline.js'
import {rhythm} from './games/cloudline.js'
import {foundry} from './games/foundry.js'

test('the audition room lists every cue exactly once',()=>{
 const names=Object.values(catalog).flatMap(group=>Object.keys(group))
 assert.deepEqual(names.sort(),Object.keys(cues).sort())
})
function probe(game){
 const events=[]
 const api={stats(){},cue(){},learn(){},feedback(){},finish(){},
   sound(id,pan=0,pitch=1){
     assert.ok(cues[id],String(id))
     assert.ok(Number.isFinite(pan)&&Number.isFinite(pitch)&&pitch>0)
     events.push(id)
   }}
 const player=game.create({api,scene:new T.Scene(),camera:new T.PerspectiveCamera(52,1,.08,120)})
 player.reset()
 let frames=0
 return {events,press:player.press,step(n,...buttons){
   for(let i=0;i<n;i++)player.update(1/60,true,new Set(buttons),++frames/60)
 }}
}
test('echo distinguishes return and slow, Prism distinguishes moving and docking',()=>{
 const e=probe(tunnel)
 e.press('action');e.step(73);e.press('action')
 assert.deepEqual(e.events,['serve','return','slow'])
 const g=probe(vault)
 g.press('alt');g.step(28)
 assert.deepEqual(g.events,['layer','dock'])
 g.press('right');g.step(35)
 assert.equal(g.events.filter(e=>e==='facet').length,1)
})
test('magnetic cable sounds on attachment and release, not on every frame',()=>{
 const g=probe(foundry)
 g.press('action')
 assert.deepEqual(g.events,['cast'])
 g.step(70,'action');g.step(6)
 assert.deepEqual(g.events.filter(e=>['link','unlink'].includes(e)),['link','unlink'])
})
test('defence, enemy telegraph and beat judgements are separate events',()=>{
 const g=probe(orbit)
 g.press('parry');g.step(48)
 assert.equal(g.events[0],'guard')
 assert.ok(g.events.includes('light')||g.events.includes('heavy'))
 const r=probe(rhythm)
 r.step(180);r.press('lane0');r.step(48)
 assert.ok(r.events.includes('exact'));assert.ok(r.events.includes('drop'))
})
