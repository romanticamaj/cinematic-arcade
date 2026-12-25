import {modes,titles,modeIndex} from './pace.js'
import {sanitize,standing,tierNames} from './merit.js'
import {daily,dayKey,streak,baseUrl,pageFor} from './challenge.js'
import {copyText} from './share.js'
const $=id=>document.getElementById(id)
const number=n=>Number(n).toLocaleString('en-US')
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function record(id){try{return JSON.parse(localStorage.getItem('arcade.merit.'+id))}catch{return null}}
const catalog=await (await fetch('merit.json')).json()
const records=Object.fromEntries(catalog.map(g=>[g.id,sanitize(record(g.id),g)]))
const total=standing(catalog,records)
$('rank').textContent=total.rank
$('summary').textContent='金章 '+total.medals[2]+'　銀章 '+total.medals[1]+'　銅章 '+total.medals[0]+'　·　成就 '+total.feats+' / '+total.featTotal
$('progress').style.width=(total.max?total.points/total.max*100:0)+'%'
$('nextRank').textContent=total.next?'再 '+(total.next.need-total.points)+' 點升為「'+total.next.name+'」。每升一級獎章或完成一項成就得 1 點。':'所有頭銜都已取得。'
const pick=daily(catalog.map(g=>g.id)),featured=catalog.find(g=>g.id===pick.game)
let log=null
try{log=JSON.parse(localStorage.getItem('arcade.daily'))}catch{}
const run=streak(Array.isArray(log?.days)?log.days:[],dayKey())
const todayBest=Number(log?.best?.[pick.key])||0
$('today').href=pageFor(pick.game)+(pick.game==='starfall'?'?':'&')+'daily=1'
$('today').textContent='今日展品　'+featured.name+'　'+titles[modeIndex(pick.mode)]+(todayBest?'　今日最佳 '+number(todayBest):'')+(run?'　連續 '+run+' 天':'')
for(const game of catalog){
 const mine=records[game.id]
 const card=el('article')
 card.id=game.id
 card.style.setProperty('--ink',game.color)
 // The game's own print heads the card, so the room reads as a gallery wall and not a ledger.
 const cover=el('div',null,'cover')
 cover.style.backgroundImage='linear-gradient(#0c233100 20%,#0c2331f2),url(prints/'+game.id+'.webp)'
 cover.append(el('p','PLATE '+game.number+'　───　'+game.year,'num'),el('h2',game.title),el('h3',game.name))
 card.append(cover)
 const earned=modes.reduce((sum,mode)=>sum+(mine.medals[mode]??-1)+1,0)
 const done=game.feats.filter(feat=>mine.feats.includes(feat.id)).length
 card.append(el('p','獎章 '+earned+' / 9　·　成就 '+done+' / '+game.feats.length,'tally'))
 const table=el('table')
 for(const mode of modes){
   const tr=el('tr'),td=el('td'),wrap=el('div',null,'medals'),needs=game.medals?.[mode]||[]
   const have=mine.medals[mode]??-1
   tr.append(el('th',titles[modeIndex(mode)]))
   needs.forEach((need,tier)=>{
     const cell=el('span')
     cell.toggleAttribute('data-earned',have>=tier)
     const dot=el('i',null,'medal');dot.dataset.tier=tier
     cell.title=tierNames[tier]+'　'+number(need)+' 分'
     cell.append(dot)
     wrap.append(cell)
   })
   // Only the next target is spelled out; the other thresholds stay in each medal's tooltip.
   wrap.append(el('small',have+1<needs.length?'下一枚 '+tierNames[have+1]+'　'+number(needs[have+1])+' 分':'三枚到手'))
   td.append(wrap);tr.append(td);table.append(tr)
 }
 card.append(table)
 const more=el('details'),list=el('ul')
 more.append(el('summary','看成就清單'))
 more.open=location.hash==='#'+game.id
 for(const feat of game.feats){
   const li=el('li')
   li.toggleAttribute('data-earned',mine.feats.includes(feat.id))
   li.append(el('b',feat.name),el('span',feat.hint))
   list.append(li)
 }
 more.append(list)
 const play=el('a','去玩 →');play.href=game.href
 card.append(more,play)
 $('shelf').append(card)
}
$('brag').onclick=async()=>{
 const text='我在 Cinematic Arcade 的頭銜是「'+total.rank+'」：金章 '+total.medals[2]+'、銀章 '+total.medals[1]+'、銅章 '+total.medals[0]+'，成就 '+total.feats+' / '+total.featTotal+'。'
 const url=baseUrl()
 try{if(navigator.share){await navigator.share({text,url});$('bragStatus').textContent='已送出。';return}}
 catch(error){if(error?.name==='AbortError')return}
 $('bragStatus').textContent=await copyText(text+'\n'+url)?'進度文字已複製，可以貼給朋友。':'無法複製，請手動分享這個網址。'
}
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
