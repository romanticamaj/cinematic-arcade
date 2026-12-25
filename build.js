import {gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
const read=name=>readFileSync('public/'+name,'utf8')
const css=(read('style.css')+'\n'+readFileSync('arcade/glass.css','utf8')).replace(/url\((.*?)\)/g,(_,name)=>{
  const type=name.endsWith('woff2')?'font/woff2':'image/png'
  return 'url(data:'+type+';base64,'+readFileSync('public/'+name).toString('base64')+')'
})
buildSync({entryPoints:['public/main.js'],loader:{".png":"dataurl",".webp":"dataurl"},bundle:true,minify:true,outfile:'public/flight.js'})
const printStyle=readFileSync('arcade/print.css','utf8')+'\n'+readFileSync('arcade/portrait.css','utf8')+'\n'+readFileSync('arcade/laurels.css','utf8')+'\n#menu.print{--painting:url(data:image/webp;base64,'+readFileSync('arcade/prints/starfall.webp').toString('base64')+')}'
export const flightPage=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+printStyle+'</style>')
  .replace('<script type="module" src="flight.js"></script>',()=>'<script type="module">'+'globalThis.__starfallMusic="data:audio/mpeg;base64,'+readFileSync('docs/music/starfall.mp3').toString('base64')+'";'+read('flight.js')+'</script>')
// Keep Pages light. The downloadable build carries its own optional vision runtime.
const assets={}
for(const f of ['vision_bundle.mjs','vision_wasm_internal.js','vision_wasm_internal.wasm','selfie.tflite','face.tflite','LICENSE','NOTICE']){
 assets[f]=gzipSync(readFileSync('docs/portrait/'+f)).toString('base64')
}
writeFileSync('Starfall.html',flightPage+'<script type="application/json" id="embedded-vision">'+JSON.stringify(assets)+'</script>')
