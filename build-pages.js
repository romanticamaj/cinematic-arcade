import { readFileSync, copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { buildSync } from 'esbuild'
import './build.js'
import {archive} from './arcade/archive.js'

mkdirSync('docs', { recursive: true })
for (const name of ['index.html', 'terminal.glb','terminal.png','history.jpg',...archive.map(e=>e.id+'.jpg')]) copyFileSync('arcade/' + name, 'docs/' + name)
for (const name of ['space-grotesk.woff2', 'meridian.png', 'space-grotesk-LICENSE.txt', 'three-LICENSE.txt']) {
  copyFileSync('public/' + name, 'docs/' + name)
}
for (const name of ['archipelago.png','arcade.glb', 'mica.png', 'tide.png', 'lyra.png', 'cabinet.html',  'horizons.png', 'courier.png', 'orbit.png', 'rhythm.png']) copyFileSync('games/' + name, 'docs/' + name)
const glass=readFileSync('arcade/glass.css','utf8')
for(const [folder,name] of [['arcade','arcade.css'],['games','cabinet.css']]){
  writeFileSync('docs/'+name,readFileSync(folder+'/'+name,'utf8')+'\n'+glass)
}
copyFileSync('Starfall.html', 'docs/starfall.html')
writeFileSync('docs/.nojekyll', '')
buildSync({
  entryPoints: {arcade:'arcade/timeline.js',cabinet:'games/cabinet.js'},
  bundle:true,
  minify:true,
  outdir:'docs'
})
