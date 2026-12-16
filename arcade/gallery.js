import {archive,recovered} from './archive.js'

const show=[
 ['sunward','磁軌競速　／　雙頻電台','趁太陽沉入海面前，沿著彎道開上高牆，從車陣頭頂飛馳而過。'],
 ['drift','失重飛行　／　磁索擺盪','勾住吊環，等採礦艇盪到最高點再放手。五枚礦芯藏在貨櫃之間。'],
 ['starfall','座艙視角　／　編隊射擊','坐進巡防艇，穿過光環修復船體，守住逐漸縮小的防線。'],
 ['night-shift','屋頂追逐　／　脈衝閃避','和鈴狐穿過雨夜，收齊七枚記憶核心。小心，下一個路口可能已有埋伏。'],
 ['tideway','跳躍渡河　／　時間凍結','跟水獺一起把燈送到對岸。看準浮台升起的瞬間，輕輕一跳。'],
 ['echo','環形球場　／　前壓截球','沿著圓環追光，讓球擦過拍緣。想拿雙倍分數，就往前一步。'],
 ['prism','雙層塔樓　／　精準拆解','繞塔尋找閃光的護片，打開一道缺口，再把藏在裡面的核心帶回來。'],
 ['bloom','雙環旋轉　／　連鎖消除','轉動玻璃溫室裡的兩圈晶石，讓同色晶體相遇，開出一整片花。'],
 ['redline-orbit','近身對決　／　格擋反擊','盯住對手的肩膀，在直拳到來的瞬間格擋，繞到側面反擊。'],
 ['cloudline','三軌節奏　／　雲端滑行','踩著鼓點穿過雲海，按住長音直到最後一拍，為畫展奏出終曲。']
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
 <a class="play" href="${e.href}" aria-label="開始玩${e.name}"><svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><path fill="currentColor" d="M1 1L13 8 1 15Z"/></svg>開始玩</a>
 </div>
 <div class="folio"><a href="#${next}"><span>${i===9?'↑':'↓'}</span>${i===9?'回到第一幅':'下一幅'}</a><div>${num(i+1)}<i style="--progress:${10*(i+1)}%"></i>10</div></div>`
 main.append(panel)
 const a=document.createElement('a')
 a.href='#'+id
 a.innerHTML=`<small>${num(i+1)}</small><b>${e.name}</b><em lang="en">${e.title}</em><small>${e.year}</small>`
 a.addEventListener('click',()=>menu.close())
 menu.querySelector('nav').append(a)
})
document.querySelector('#open').onclick=()=>{
 menu.querySelectorAll('nav a').forEach((link,i)=>link.classList.toggle('done',recovered(show[i][0])))
 menu.showModal()
}
document.querySelector('#close').onclick=()=>menu.close()
menu.addEventListener('click',e=>{if(e.target===menu && e.clientX<menu.getBoundingClientRect().left)menu.close()})
const hash=location.hash.slice(1)
if(['history','film','passport'].includes(hash)||hash.endsWith('-history'))location.replace('archive.html'+location.hash)
else if(hash==='timeline')document.querySelector('#open').click()
else if(show.some(([id])=>id===hash))document.getElementById(hash).scrollIntoView({behavior:'instant'})
