import {readFileSync,writeFileSync} from 'node:fs'
import {buildSync} from 'esbuild'
const read=name=>readFileSync('public/'+name,'utf8')
const css=(read('style.css')+'\n'+readFileSync('arcade/glass.css','utf8')).replace(/url\((.*?)\)/g,(_,name)=>{
  const type=name.endsWith('woff2')?'font/woff2':'image/png'
  return 'url(data:'+type+';base64,'+readFileSync('public/'+name).toString('base64')+')'
})
buildSync({entryPoints:['public/main.js'],loader:{".png":"dataurl"},bundle:true,minify:true,outfile:'public/flight.js'})
writeFileSync('Starfall.html',read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="flight.js"></script>',()=>'<script type="module">'+read('flight.js')+'</script>'))

