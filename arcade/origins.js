const snaps={
  "echo": "Pong (Rev E) external [TTL]",
  "starfall": "Space Invaders",
  "drift": "Asteroids (rev 2)",
  "night-shift": "Pac-Man (Midway)",
  "tideway": "Frogger",
  "sunward": "Out Run (sitdown_upright, Rev B)",
  "bloom": "Columns (World)",
  "redline-orbit": "Street Fighter II - The World Warrior (Japan 910214)"
}
const credits={
 prism:['Den of Geek','https://www.denofgeek.com/games/most-important-arcade-games-ever/'],
 cloudline:['LaunchBox Games Database','https://gamesdb.launchbox-app.com/games/images/35782-dance-dance-revolution-extreme']
}
const notes={
 echo:'兩根球拍守著左右兩側，球越過虛線，你就得預判落點。到了環形球場，還能往前搶球。',
 prism:'球每撞掉一塊彩磚，就多一條穿過磚牆的路。館內把磚牆捲成雙層塔，讓你繞到另一側找缺口。',
 starfall:'從砲台往上看，敵機排成整齊的橫列。坐進駕駛艙後，這支編隊迎面而來。',
 drift:'留意中央的小三角。原作靠轉向和推力閃過碎石，館內還能用磁索繞過障礙。',
 'night-shift':'藍牆把豆子串成一條條路線。換到屋頂後，追兵依舊逼你在每個路口做決定。',
 tideway:'下半場閃車，上半場踩著浮木渡河。館內讓浮台起伏，落腳的時機也跟著改變。',
 sunward:'看紅色跑車前方逐漸收窄的白線。原作靠它預告彎道，館內用發光的環標出路線。',
 bloom:'左邊的三顆寶石正一起落下。館內把直排改成雙環，仍要讓三顆同色晶體相連。',
 'redline-orbit':'看兩位選手之間只剩多少距離。進入擂台後，讀懂對手出拳的那一刻，就能格擋反擊。',
 cloudline:'箭頭與上方輪廓重合時踩下踏板。到了雲海，同一拍變成飛越光環的瞬間。'
}

export function comparison({id,year,reference,title}){
 const [credit,url]=credits[id]??['Libretro · MAME','https://github.com/libretro-thumbnails/MAME/blob/98a416763471b2325914712aec42b9fe7cf5d37b/Named_Snaps/'+encodeURIComponent(snaps[id]+'.png')]
 return `<div class="comparison">
 <figure><img loading="lazy" src="origins/${id}.png" alt="${reference} 街機遊玩畫面">
 <figcaption><b>街機原型 · ${year} 發行</b> ${reference}<br><a href="${url}" target="_blank" rel="noopener">圖源 · ${credit}</a></figcaption></figure>
 <figure><img loading="lazy" src="${id}.jpg" alt="${title} 遊戲畫面">
 <figcaption><b>本館改編</b> ${title}<br><a href="./#${id}">回到展區</a></figcaption></figure>
 </div><p>${notes[id]}</p>`
}
