import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {archive} from '../arcade/archive.js'
import {modes,titles} from '../arcade/pace.js'
import {clearRoute} from './routes.mjs'

const rates=[30,60,120]
const out=[
 '# 過關路線實測',
 '',
 '下表列出同一套操作在三種更新率下完成目標所需的模擬秒數，依序為 30、60、120 Hz。每一格的三次執行都必須完成目標，才能產生報告。',
 '',
 '| 作品 | '+titles.join(' | ')+' |',
 '| --- | ---: | ---: | ---: |'
]
for(const {id,title} of archive){
 const cells=modes.map(mode=>rates.map(rate=>{
   const run=clearRoute(id,mode,rate,1972)
   assert.ok(run.result?.[3],JSON.stringify({id,mode,rate,result:run.result}))
   return run.time.toFixed(1)
 }).join(' / '))
 out.push('| ['+title+'](https://romanticamaj.github.io/cinematic-arcade/playtest.html#'+id+') | '+cells.join(' | ')+' |')
}
out.push('',
 'Starfall Meridian 是無盡模式，完成前三波並進入第四波即達標。它使用固定 120 Hz 物理步長，三個更新率控制讀取威脅及翻滾決策的頻率。其餘九款執行至勝利結算。每場都從重設狀態起跑，Bloom 固定使用亂數種子 1972。',
 '',
 '腳本可讀到場景位置、節拍表或迷宮路徑，時間反映指定策略。玩家在意的瞄準負擔、鏡頭舒適度與學習曲線，請配合[試玩手冊](https://romanticamaj.github.io/cinematic-arcade/playtest.html)記錄。這些數字無法推估裝置幀率或玩家勝率。',
 '',
 '執行 `node qa/report.mjs` 重新計算。加上 `--write` 會替換此報告。路線與防止誤判的斷言在 [routes.test.js](routes.test.js)。','')
const report=out.join('\n')
if(process.argv.includes('--write'))writeFileSync(new URL('./RESULTS.md',import.meta.url),report)
else process.stdout.write(report)
