import {score} from './audio.js'
import {archive,recovered} from './archive.js'
import {daily,dayKey,streak,pageFor} from './challenge.js'
import {titles,modeIndex} from './pace.js'

const show=[
 ['sunward','磁軌競速　／　雙頻電台','夕陽落海前，選擇沿青環追回四秒，或駛上彎道高牆，穿過金環補電。'],
 ['drift','失重飛行　／　磁索擺盪','讓磁索把你甩過貨櫃。船體受損時，放掉這次採礦的機會，改穿青環修復。'],
 ['starfall','座艙視角　／　編隊射擊','從座艙鎖定敵艦，或衝刺穿環，趁六秒的雙倍得分時間追擊。'],
 ['night-shift','屋頂追逐　／　脈衝閃避','和鈴狐一起收齊七枚核心。追上限時急件，下一次脈衝就能立刻發動。'],
 ['tideway','跳躍渡河　／　時間凍結','陪水獺提燈渡河，等浮台下降再跳。繞路拿粉燈，就能再凍結一次時間。'],
 ['echo','環形球場　／　前壓截球','追著金色彗星，對準收縮的墨圈。前壓截球能補回一次慢放。'],
 ['prism','雙層塔樓　／　精準拆解','繞塔打碎護片。交替取出兩層的核心，下一發就能貫穿。'],
 ['bloom','雙環旋轉　／　連鎖消除','在玻璃溫室裡轉動晶石，讓三顆同色晶體開花。交替在內外環開花，能多留幾秒春光。'],
 ['redline-orbit','近身對決　／　格擋反擊','看準直拳格擋，抓住對手露出的破綻。繼續連打，還是消耗能量修復？'],
 ['cloudline','三軌節奏　／　雲端滑行','滑過雲海。雙環同時抵達時，選青環保住連擊，或挑戰金環的完美一拍。']
]
const main=document.querySelector('main'), menu=document.querySelector('dialog')
const num=n=>String(n).padStart(2,'0')
show.forEach(([id,features,line],i)=>{
 const e=archive.find(item=>item.id===id)
 const next=show[(i+1)%show.length][0]
 const tag=i?'h2':'h1'
 const panel=document.createElement('section')
 panel.id=id
 panel.setAttribute('aria-labelledby','label-'+id)
 panel.innerHTML=`<img class="art" src="exhibition/${id}.webp" alt="" ${i?'loading="lazy"':'fetchpriority="high"'}>
 <div class="caption">
 <div class="label">PLATE ${num(i+1)}<i></i>${e.year}</div>
 <${tag} id="label-${id}">${e.title}</${tag}>
 <div class="name"><b>${e.name}</b><span>${features}</span></div>
 <p>${line}</p>
 <div class="entry">
 <a class="play" href="${e.href}" aria-label="開始玩${e.name}"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M1 1L13 8 1 15Z"/></svg>開始玩</a>
 <a class="origin" href="archive.html#${id}-history" aria-label="對照 ${e.year} 年 ${e.reference} 街機畫面與${e.name}">
 <img src="origins/${id}.png" alt=""><span><small>${e.year}　街機原型 →</small><b lang="en">${e.reference}</b></span></a>
 </div>
 </div>
 <div class="folio"><a href="#${next}"><span>${i===9?'↑':'↓'}</span>${i===9?'回到第一幅':'下一幅'}</a><div>${num(i+1)}<i style="--progress:${10*(i+1)}%"></i>10</div></div>`
 main.append(panel)
 const a=document.createElement('a')
 a.href='#'+id
 a.innerHTML=`<small>${num(i+1)}</small><b>${e.name}</b><em lang="en">${e.title}</em><small>${e.year}</small>`
 a.addEventListener('click',()=>menu.close())
 menu.querySelector('nav').append(a)
})
// One featured work a day. The same date gives every visitor the same game and difficulty.
{
 const pick=daily(show.map(([id])=>id)),e=archive.find(item=>item.id===pick.game)
 let log=null
 try{log=JSON.parse(localStorage.getItem('arcade.daily'))}catch{}
 const run=streak(Array.isArray(log?.days)?log.days:[],dayKey())
 const href=pageFor(pick.game)+(pick.game==='starfall'?'?':'&')+'daily=1'
 const short=document.querySelector('#daily'),row=document.querySelector('#dailyRow')
 short.href=row.href=href
 short.textContent='今日展品　'+e.name
 row.innerHTML='<small>今日展品</small><b></b><em></em>'
 row.querySelector('b').textContent=e.name+'　'+titles[modeIndex(pick.mode)]+'模式'
 row.querySelector('em').textContent=run?'連續 '+run+' 天':'今天還沒玩'
 short.hidden=row.hidden=false
 short.setAttribute('aria-label','今日展品：'+e.name+'，'+titles[modeIndex(pick.mode)]+'模式')
}
const sound=score('gallery')
document.querySelector('#open').onclick=()=>{
 sound.ui('open')
 menu.querySelectorAll('nav a').forEach((link,i)=>link.classList.toggle('done',recovered(show[i][0])))
 menu.showModal()
}
document.querySelector('#close').onclick=()=>menu.close()
menu.addEventListener('close',()=>sound.ui('close'))
menu.addEventListener('click',e=>{if(e.target===menu && e.clientX<menu.getBoundingClientRect().left)menu.close()})
const hash=location.hash.slice(1)
if(['history','film','passport'].includes(hash)||hash.endsWith('-history'))location.replace('archive.html'+location.hash)
else if(hash==='timeline')document.querySelector('#open').click()
else if(show.some(([id])=>id===hash))document.getElementById(hash).scrollIntoView({behavior:'instant'})
