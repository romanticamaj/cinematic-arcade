import { readFileSync, copyFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { buildSync } from 'esbuild'
import {flightPage} from './build.js'
import {archive} from './arcade/archive.js'
import {catalog} from './arcade/catalog.mjs'

mkdirSync('docs/origins',{recursive:true})
for(const {id} of archive)copyFileSync('arcade/origins/'+id+'.png','docs/origins/'+id+'.png')
mkdirSync('docs/gouache',{recursive:true})
for(const {id} of archive)copyFileSync('arcade/gouache/'+id+'.webp','docs/gouache/'+id+'.webp')
copyFileSync('games/silks.glb','docs/silks.glb')
mkdirSync('docs/worlds',{recursive:true})
for(const id of ['drift','bloom','prism','echo','sunward','tideway'])copyFileSync('arcade/worlds/'+id+'.webp','docs/worlds/'+id+'.webp')
mkdirSync('docs/prints',{recursive:true})
for(const id of [...archive.map(e=>e.id),'sound','collection'])copyFileSync('arcade/prints/'+id+'.webp','docs/prints/'+id+'.webp')
mkdirSync('docs/exhibition', { recursive: true })
copyFileSync('soundtrack/music.html','docs/music.html')
copyFileSync('arcade/index.html','docs/archive.html')
copyFileSync('arcade/gallery.html','docs/index.html')
for(const ext of ['html','css'])copyFileSync('qa/playtest.'+ext,'docs/playtest.'+ext)
copyFileSync('arcade/gallery.css','docs/gallery.css')
for(const ext of ['html','css'])copyFileSync('arcade/trophies.'+ext,'docs/trophies.'+ext)
writeFileSync('docs/merit.json',JSON.stringify(catalog()))
// Recorded music and effects are encoded into docs/music and docs/sfx by soundtrack/publish.py.
// A checkout without the effects still gets a manifest, an empty one, and keeps the synthesized cues.
mkdirSync('docs/sfx',{recursive:true})
if(!existsSync('docs/sfx/manifest.json'))writeFileSync('docs/sfx/manifest.json','{"shared":{},"games":{}}')
for(const {id} of archive)copyFileSync('arcade/exhibition/'+id+'.webp','docs/exhibition/'+id+'.webp')
for (const name of ['terminal.glb','terminal.png','history.jpg',...archive.map(e=>e.id+'.jpg')]) copyFileSync('arcade/' + name, 'docs/' + name)
for (const name of ['space-grotesk.woff2', 'meridian.png', 'space-grotesk-LICENSE.txt', 'three-LICENSE.txt']) {
  copyFileSync('public/' + name, 'docs/' + name)
}
for (const name of ['archipelago.png','arcade.glb', 'mica.png', 'tide.png', 'lyra.png', 'cabinet.html',  'horizons.png', 'courier.png', 'orbit.png', 'rhythm.png']) copyFileSync('games/' + name, 'docs/' + name)
const glass=readFileSync('arcade/glass.css','utf8')+'\n'+readFileSync('arcade/portrait.css','utf8')
const laurel=readFileSync('arcade/laurels.css','utf8')
const vision='node_modules/@mediapipe/tasks-vision/'
for(const name of ['LICENSE','NOTICE','vision_bundle.mjs','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm']){
  copyFileSync(vision+name,'docs/portrait/'+name.split('/').pop())
}
for(const [folder,name] of [['arcade','arcade.css'],['games','cabinet.css']]){
  writeFileSync('docs/'+name,readFileSync(folder+'/'+name,'utf8')+'\n'+glass+'\n'+readFileSync(folder==='games'?'arcade/print.css':'arcade/museum.css','utf8')+(folder==='games'?'\n'+laurel:''))
}
writeFileSync('docs/starfall.html', flightPage)
writeFileSync('docs/.nojekyll', '')
buildSync({
  entryPoints: {trophies:'arcade/trophies.js',playtest:'qa/playtest.js',music:'soundtrack/player.js',gallery:'arcade/gallery.js',arcade:'arcade/timeline.js',cabinet:'games/cabinet.js'},
  bundle:true,
  minify:true,
  format:'esm',
  outdir:'docs'
})
