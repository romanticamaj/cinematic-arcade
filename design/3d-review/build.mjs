import {buildSync} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const code=buildSync({absWorkingDir:process.cwd(),entryPoints:['route.js'],write:false,bundle:true,minify:true,loader:{'.glb':'dataurl'}}).outputFiles[0].text
const license=readFileSync('../../node_modules/three/LICENSE','utf8')
writeFileSync('Sunward.html',readFileSync('model.html','utf8').replace('/*BUNDLE*/',()=>code)+'\n<!-- '+license+' -->')
