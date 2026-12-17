import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',js:'text/javascript',mjs:'text/javascript',wasm:'application/wasm',css:'text/css',woff2:'font/woff2',png:'image/png',webp:'image/webp',txt:'text/plain'}
createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  const name=path==='/'?'index.html':path.slice(1)
  try {
    if(/^portrait\/[a-z_]+\.(wasm|js|mjs|tflite)$/.test(name)){
      const data=await readFile(new URL('./docs/'+name,import.meta.url))
      res.writeHead(200,{'Content-Type':types[name.split('.').pop()]||'application/octet-stream'});res.end(data);return
    }
    if(name==='music/starfall.mp3'){
      const song=await readFile(new URL('./docs/music/starfall.mp3',import.meta.url))
      res.writeHead(200,{'Content-Type':'audio/mpeg'});res.end(song);return
    }
    if(!/^[\w-]+\.\w+$/.test(name)) throw Error()
    const data=await readFile(new URL('./public/'+name,import.meta.url))
    res.writeHead(200,{'Content-Type':types[name.split('.').pop()]})
    res.end(data)
  } catch {res.writeHead(404);res.end()}
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))

