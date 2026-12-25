const entries=[
 [1972,'Pong','echo','Echo Rally','波形球場','#83ffe0','旋球對決',
 '把失落的第一聲「嗶」送回軌道站。接住直球、曲球與分裂球，累積連段，最後一片片剝開守門的光圈。',
 '一塊球拍，八種角度','Atari 的 Allan Alcorn 把球拍分成八段，邊緣的反射角與中間不同。回合愈久球速愈快，初學者能立刻上手，高手則能瞄準空隙。',
 'Alcorn 從同步訊號產生器找到不同音高。這一站以玻璃泛音和長尾殘響畫出隧道。球折返時聽左右聲像，前壓接球則會多一層鐘聲。','用拍緣接一次球','前壓時，球會更早碰到球拍。沿圓周微調位置，讓球擦過拍緣。','Pong'],
 [1976,'Breakout','prism','Prism Vault','稜鏡金庫','#ffd37d','折射拆解',
 '失效的光柵封住金庫。繞塔找出閃光護片，一環一環打穿稜鏡，避開守衛，最後擊破塔主核心。',
 '從對手變成關卡','設計團隊沿用 Pong 的回球動作，把另一位玩家換成可拆除的牆。原機以彩色透明片覆在黑白螢幕上，讓每層磚塊看來有不同顏色。',
 '這一站把旋轉刻度、外殼碎裂和核心共鳴分成三種音色。上層外殼的音高比下層高。','打碎三片稜鏡','護片碎裂後，瞄準同一個缺口再打一次，取回後面的核心。','Breakout_(video_game)'],
 [1978,'Space Invaders','starfall','Starfall Meridian','子午線防衛','#b4cbff','駕駛艙射擊',
 '駕駛巡防艇穿過軌道碎片，擊退六波入侵艦隊與兩艘旗艦。三秒內接續擊退敵艦可疊高倍率，每三連可維修船體。',
 '當倒數變成音樂','西角友宏把固定的磚牆換成會下壓的隊列。敵人減少時速度上升，最後幾個目標反而讓人最緊張。',
 '原作低音用四個音反覆進行，速度跟著敵陣改變。聽這一站的原創四拍訊號，數量減少時拍距一起縮短。','擊退兩艘敵艦','聽低音之間的空白。敵艦越少，聽到的節奏越密。','Space_Invaders'],
 [1979,'Asteroids','drift','Drift Foundry','失重鑄場','#98dbff','慣性採礦',
 '駕駛螳螂採礦艇穿過一區區鑄場。把磁索繫住吊環甩向礦芯，載回精煉爐，再趕在崩塌前衝出去。',
 '鬆開手，船還在走','Atari 用向量顯示器畫出線框太空。轉向和推力彼此獨立，越過邊界又會從另一側出現，身後也可能是下一個碰撞點。',
 '原機以硬體電路製造音效，像心跳的節奏逐步加速。這一站以雙音脈搏提示壓力，採礦時另有短促的高頻回音。','收回一枚礦芯','鬆開磁索仍保有慣性。提前放開，試著讓拖船滑進貨櫃下方。','Asteroids_(video_game)'],
 [1980,'Pac-Man','night-shift','Night Shift','夜班信差','#83ffcd','迷宮追逐',
 '鈴狐 MICA 要逐層收齊記憶核心，搭升降門上到頂樓。紅眼蜂有的尾隨、有的抄近路，脈衝與超載核心能反過來追它們，頂樓還有總管把關。',
 '追兵也有性格','岩谷徹團隊讓迷宮裡的追兵各有偏好。當玩家可以預測不同敵人的動向，轉角就成了設局的工具。',
 '甲斐敏夫設計聲響，岩谷曾用嘴模擬吃東西的效果。此處用交替短音刻畫移動，脈衝發動時改變音區。','收下一枚資料核心','看小地圖上的兩個紅點。尾隨者追當下位置，截擊者瞄準前方。','Pac-Man'],
 [1981,'Frogger','tideway','Tideway','潮汐渡口','#a3f997','跳躍運輸',
 '帶著水獺 PIP 穿過港區，把每一盞燈送回對岸的燈塔。每一趟河道都不同：躲避貨車、搭浮台過河，踩過朽木、等沙洲退潮，最後頂著暴風返航，必要時凍結潮汐。',
 '相同移動，規則翻轉','Konami 先讓玩家避開移動車輛，再要求玩家主動跳上移動平台。前後兩段只換了接觸規則，操作的意義就反過來。',
 '原作依照行動切換多首短曲。這裡以切分木琴陪著腳步，跨過堤岸後，路邊的低鳴讓位給高頻水聲。','登上第一艘浮台','現在要追著移動物走。聽聽筏板和岸上的落地聲有什麼不同。','Frogger'],
 [1986,'Out Run','sunward','Sunward','日落公路','#ffac84','磁軌競速',
 '末班船即將離港。駕駛雙磁輪跑車穿越潮汐電站、海岸、雨幕與夜橋，每段從橋下抄近路或攀上立環，貼著車流充電，搶在對手之前衝進日落港。',
 '終點可以不一樣','鈴木裕團隊讓玩家在檢查點附近選路，原作設有五個終點。路線選擇也成了難度選擇，限時壓力之外多了旅行感。',
 '川口博史把拉丁與加勒比海音樂的風味帶進可選電台。本作提供兩個頻道，從 116 BPM 的落日引擎切換到 132 BPM 的海岸線 FM。','通過首個檢查點','兩條路需要不同速度。下次試另一側，也可以換台比較切分音。','Out_Run'],
 [1990,'Columns','bloom','Mineral Bloom','礦石溫室','#e6b4ff','重力連鎖',
 '在低重力溫室培養晶簇。旋轉內外兩環讓同色三枚相連，度過結霜、盛夏與枯季，最後讓金色花苞全數盛開。',
 '掉落也能解題','Jay Geertsen 於 1989 年分享配對遊戲，世嘉於 1990 年推出街機版。原作用直列三顆寶石交換順序，消除後的空位還會讓新組合落下。',
 '家用 Mega Drive 版由Tokuhiko Uwabo作曲。這一站另寫了調頻鐘琴和分解和弦，利用連鎖次數逐層升高和聲。','開出第一簇晶花','消除後再落下的晶體也能成組。故意留下一格空隙，就有機會連鎖。','Columns_(video_game)'],
 [1991,'Street Fighter II','redline-orbit','Redline Orbit','赤環擂台','#ff8875','讀招格鬥',
 '藍隼 TIDE 打上赤環天梯：速攻的疾針、重裝的鐵砧，最後是赤角 KILN。看前搖選格擋、閃身或打斷，守下整套連續技，再把破綻變成連段。',
 '在硬直裡找到節奏','多名可操作角色讓同一場比賽有了不同對局。設計團隊在測試時發現攻擊可以接續，這種時機掌握成了連段的基礎。',
 '下村陽子負責大多數曲目，阿部功也參與作曲。此處讓金屬泛音與重鼓對答。短促的伺服聲預告輕拳，低沉的機械摩擦聲預告重拳。','成功格擋一次直拳','反擊窗口只開一小段時間。比起一直按，觀察恢復動作更容易接續。','Street_Fighter_II'],
 [2002,'Dance Dance Revolution Extreme','cloudline','Cloudline','雲海終章','#ffd0ed','節奏飛行',
 '讓星羽 LYRA 沿著光軌演奏最後的樂章。主歌、副歌到間奏依序加入長尾、雙押與滑軌，連續完美點燃 FEVER。',
 '把配樂變成規則','1998 年初代讓腳步對上箭頭抵達的瞬間。2002 年日本街機版 Extreme 收錄約 240 首曲目，包含其他音樂遊戲的作品，還提供連續挑戰。',
 '當音樂本身是關卡，鼓點、判定與畫面就要共用時間基準。本作將自製鼓組取樣、合成低音與三軌譜面鎖在每分鐘 112 拍。','連續命中三個音符','你剛剛把聲音當成了時鐘。從球拍的一聲嗶到用整首歌判定，旅程回到你的手上。','Dance_Dance_Revolution_Extreme']
]
export const archive=entries.map(([year,reference,id,title,name,color,genre,story,headline,design,sound,goal,insight,wiki],i)=>({
 year,reference,id,title,name,color,genre,story,headline,design,sound,goal,insight,
 source:'https://en.wikipedia.org/wiki/'+wiki,number:String(i+1).padStart(2,'0'),
 href:id==='starfall'?'starfall.html':'cabinet.html?game='+id
}))
export const musicSource='https://en.wikipedia.org/wiki/Video_game_music'
export const prologue='https://www.bnl.gov/about/history/firstvideo.php'
export function recovered(id){
 try{return localStorage.getItem('echo.'+id)==='1'}catch{return false}
}
export function journey(id){
 const entry=archive.find(x=>x.id===id)
 const banner=document.createElement('div')
 banner.hidden=true
 banner.className='lesson'
 banner.setAttribute('role','status')
 document.body.append(banner)
 let done=false,timeout
 return {
  reset(){done=false;this.hide()},
  hide(){clearTimeout(timeout);banner.hidden=true},
  unlock(){
    if(done)return
    done=true
    try{localStorage.setItem('echo.'+id,'1')}catch{}
    const compact=matchMedia('(pointer:coarse),(max-width:740px)').matches
    banner.textContent=entry.year+'　'+(compact?'手記已收藏':entry.insight)
    banner.hidden=false
    timeout=setTimeout(()=>this.hide(),compact?1600:5500)
    return true
  }
 }
}
