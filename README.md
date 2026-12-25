# Cinematic Arcade

[![Play Cinematic Arcade](https://img.shields.io/badge/Play-Cinematic_Arcade-8efff2?style=for-the-badge)](https://romanticamaj.github.io/cinematic-arcade/)
[![GitHub stars](https://img.shields.io/github/stars/romanticamaj/cinematic-arcade?style=for-the-badge)](https://github.com/romanticamaj/cinematic-arcade/stargazers)

**可以玩的街機畫展**　1972 – 2002　／　Ten illustrated worlds, ten playable games.

[![日落公路畫展封面](art/Exhibition.jpg)](https://romanticamaj.github.io/cinematic-arcade/)

**[逛畫展](https://romanticamaj.github.io/cinematic-arcade/)　·　[3D 機庫](https://romanticamaj.github.io/cinematic-arcade/archive.html)　·　[街機史與試聽](https://romanticamaj.github.io/cinematic-arcade/archive.html#history)**

從日落公路滑到雲海終章。每一幅插畫都能直接開始玩，右上角的展覽目錄可以跳到指定作品。插畫由 Codex CLI 生成，遊戲以 Three.js 即時繪製。[逐鍵操作表](formal/BUTTONS.md) · [TLA+ 驗證與修正紀錄](formal/README.md) · [十幅展圖](arcade/exhibition/) · [生圖提示詞](art/Exhibition.md)

## 試玩與難度

十款主遊戲都能選擇 **練習、街機、挑戰**。街機保留原有最佳分數。練習時，觸控鍵的青色雙框會提示出手時機。暫停後可以繼續，也可以按「結束本局」並確認，回到難度選單。五款初版保留原規則。

- 想試視角，在遊戲中按 C 或點「廣角」切換視野並回正。Starfall 用 V 或「視角」切換座艙與追尾。
- 想試手感，從各作的「玩法與手記」進入[試玩手冊](https://romanticamaj.github.io/cinematic-arcade/playtest.html#sunward)。每款有十項專屬測試和九項共用測試，可分開記錄觸控與鍵盤結果，並匯出 JSON。
- [驗證方式與實測發現](qa/README.md) · [90 組路線的過關時間](qa/RESULTS.md) · [按鍵與狀態模型](formal/README.md)

## 照片入戲

十款遊戲與五個初版都可直接開始。想客串時，在開始、暫停或結算頁右上角點「照片入戲」，拍攝或選取單人半身照。瀏覽器自動去背，若能定位臉部，就能在「頭像」及「完整人像」間切換。按「套用照片」確認後再開玩。

- [Redline Orbit](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=redline-orbit) 可選主角或魔王。Night Shift 可選追擊者，Prism 新版可選塔主，Echo 初版可選對手，Starfall 可選駕駛員或敵方指揮官。角色貼圖會跟著模型移動，不改變難度或碰撞判定。
- 遊戲中點眼睛切換顯示，暫停後可更換或移除。隱藏會在該頁保留照片。重新整理或離頁會清除選取的照片。
- 照片在本頁處理，不傳送到伺服器或寫入瀏覽器儲存空間。只有選擇拍照才要求相機權限，不開啟麥克風。拍下、取消或切到背景即停止鏡頭。相機需要安全連線或 localhost，相簿仍可選檔。
- 網頁首次處理照片才載入約 16 MB 的本機推論程式和模型。單檔 Starfall 另內嵌壓縮資源，離線去背需瀏覽器支援 DecompressionStream。低光、遮擋、多人、複雜背景都可能影響結果，請先預覽再套用。
- [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) 1.4.0 的 [授權](docs/portrait/LICENSE) 和 [第三方聲明](docs/portrait/NOTICE) 隨程式提供。模型來自 [Selfie Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite) 與 [BlazeFace Short Range](https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite)。臉部框只用於裁切，沒有身份比對。
- 建置後可執行 `python check-portrait.py` 或 `python check-portrait.py offline`。測試使用 Playwright Chromium 虛擬攝影機與 scikit-image 的 astronaut 範例，需安裝 Playwright、Pillow、scikit-image。測試圖留在已忽略的 playproof 目錄。

## 動作校正紀錄

[36 項瑕疵、修法與十款逐格回放](art/Motion.md) · [渦輪與煞車](art/motion/sunward.jpg) · [雙機交手](art/motion/redline-orbit.jpg) · [換軌與翻轉](art/motion/cloudline.jpg)

## 從畫框走進遊戲

[![十款橫向觸控實景](art/Touch-landscape.jpg)](https://romanticamaj.github.io/cinematic-arcade/)
[查看直向手機實景](art/Touch-portrait.jpg)

[物件表面的筆觸](games/brush.js)會隨模型轉動。光線經過分階處理，車身、木材和衣料上能看到不規則的顏料紋理。手機上的[操縱桿和按鍵](arcade/ink-pad.js)、[座艙儀表](public/instruments.js)與屋頂地圖都用 Three.js 正交相機繪製，文字與觸控熱區交由瀏覽器處理。

每一局都能換個打法。日落公路能走青環加時，或挑戰高牆金環。水獺可以繞道找粉燈，換一次凝時。滑行者則要在同一拍決定，拿青環的護盾，還是挑戰金環的完美判定。

[![Night Shift 遊戲實景，鈴狐在雨夜的樓頂間送件](art/NightShift-play.jpg)](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=night-shift)

**[夜班快遞](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=night-shift)**　轉動視角找金色核心。抬頭看紅燈籠，低頭看鈴狐的尾巴，轉彎時它會跟著擺動。

[![Sunward 遊戲實景，夕陽下的海岸公路](art/Sunward-play.jpg)](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=sunward)

**[日落公路](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=sunward)**　沿著夕陽下的海岸線過彎。畫中的遠山銜接即時繪製的高架橋、護欄、車流與海面。

十款遊戲各自使用一幅[遠景插畫](arcade/gouache/)，Three.js 負責可移動的場景、角色與光影。鈴狐、水獺和滑行者的模型由 Blender 建立。手機可同時按住方向和動作鍵，短暫失焦仍能繼續玩，切到背景時自動暫停。

[遠景提示詞](art/PrintSkies.json) · [Blender 原檔](art/Silks.blend) · [建模腳本](art/silks.py) · [後製著色器](games/lens.js)

在 3D 機庫裡，拖曳展台上的跑車，從 1986 年出發。右轉駛上磁軌，車身會跟著彎道立起來。按下煞車滑回橋下，再換到 1979 年，試著用磁索把採礦艇甩過貨櫃。

每站完成一個小任務，便能在聲音護照解開一則設計手記。集滿十枚印記，點首頁右上角聽終章串燒。進度留在目前瀏覽器。

## 遊戲實景

[![日落公路即時三維畫面](art/Sunward-play.jpg)](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=sunward)

引擎在支援浮點渲染的裝置上分離高光，用多層縮圖合成柔光，最後做色調映射。行動版限制渲染像素，無法建立浮點色彩附件的裝置使用八位元渲染目標。雲海終章與日落公路的風場、雲密度和向光面分開計算，設計參考 [Cloud Lab](https://github.com/lovisdotio/cloud-lab)，本作的 [Three.js 雲層著色器](games/cinema.js) 為獨立實作。

[Blender 原檔](art/Terminal.blend) · [車身、引擎、木筏與機械飾件](art/inlay.py) · [六幅環境貼圖](arcade/worlds/) · [Codex CLI 生圖提示詞](art/Worlds.json)

用本機 8056 服務執行 `python check-play.py`，可取得含遊戲操作介面的桌機與手機截圖。測試使用 Chromium 軟體 WebGL，沒有量測實體手機幀率。

## 走進畫裡

每款作品有一幅專屬內頁插畫。展開「玩法與手記」查看操作和任務，從「下一幅」接回首頁的觀展順序。遊戲開始時，畫作讓位給即時 3D 場景。另有[聲音展廳](https://romanticamaj.github.io/cinematic-arcade/archive.html#history)與[收藏手記](https://romanticamaj.github.io/cinematic-arcade/archive.html#passport)。

![日落公路開場](art/Interior.jpg)

[十二幅作品](arcade/prints/)由 Codex CLI 內建生圖工具製作。[四組提示詞](art/Interiors.json)各按上、中、下順序產生三張畫作。執行 `python check-interiors.py` 驗證內頁及操作流程。

## 這次的五款重製

波形球場要沿圓周移動、前壓截球。稜鏡金庫要繞塔切換高度。失重鑄場要在三維空間借力滑行。日落公路讓車速決定爬牆高度。礦石溫室則把方格改成內外雙環。這五站都可從遊戲選單回到初版。

![日落公路磁軌實機](art/Wall.jpg)

[設計提案與原型](design/3d-review/README.md) · [Blender 機庫原檔](art/Terminal.blend) · [環境圖與概念圖提示詞](design/3d-review/prompts.md)

執行 `python art/terminal.py` 會連同 [forge.py](art/forge.py) 重建 Terminal.blend 與 arcade/terminal.glb。若有手動修改請先另存。

## 十站，十種玩法

年份依照參考作品的街機版本。點左邊讀原作歷史，點右邊玩我們的原創 3D 遊戲。支援鍵盤和手機觸控，遊玩需要 WebGL 2。

| 年份 | 歷史參考 | 直接開玩 | 第一個任務 |
|---|---|---|---|
| 1972 | [Pong](https://en.wikipedia.org/wiki/Pong) | [Echo Rally · 波形球場](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=echo) | 用拍緣接一次球 |
| 1976 | [Breakout](https://en.wikipedia.org/wiki/Breakout_(video_game)) | [Prism Vault · 稜鏡金庫](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=prism) | 打碎三片稜鏡 |
| 1978 | [Space Invaders](https://en.wikipedia.org/wiki/Space_Invaders) | [Starfall Meridian · 子午線防衛](https://romanticamaj.github.io/cinematic-arcade/starfall.html) | 擊退兩艘敵艦 |
| 1979 | [Asteroids](https://en.wikipedia.org/wiki/Asteroids_(video_game)) | [Drift Foundry · 失重鑄場](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=drift) | 收回一枚礦芯 |
| 1980 | [Pac-Man](https://en.wikipedia.org/wiki/Pac-Man) | [Night Shift · 夜班信差](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=night-shift) | 收下一枚資料核心 |
| 1981 | [Frogger](https://en.wikipedia.org/wiki/Frogger) | [Tideway · 潮汐渡口](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=tideway) | 登上第一艘浮台 |
| 1986 | [Out Run](https://en.wikipedia.org/wiki/Out_Run) | [Sunward · 日落公路](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=sunward) | 通過首個分岔 |
| 1990 | [Columns](https://en.wikipedia.org/wiki/Columns_(video_game)) | [Mineral Bloom · 礦石溫室](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=bloom) | 開出第一簇晶花 |
| 1991 | [Street Fighter II](https://en.wikipedia.org/wiki/Street_Fighter_II) | [Redline Orbit · 赤環擂台](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=redline-orbit) | 成功格擋一次直拳 |
| 2002 | [Dance Dance Revolution Extreme](https://en.wikipedia.org/wiki/Dance_Dance_Revolution_Extreme) | [Cloudline · 雲海終章](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=cloudline) | 連續命中三個音符 |

| 前壓截球 | 磁軌競速 | 完美格擋 |
|---|---|---|
| ![波形球場](arcade/echo.jpg) | ![日落公路](arcade/sunward.jpg) | ![赤環擂台](arcade/redline-orbit.jpg) |

## 每款都是一趟完整的流程

十款遊戲都分幕推進，新機制一次加入一種，最後以首領或終幕收尾。三種難度的幕數、敵人組合與規則各不相同，練習用來學機制，街機是標準長度，挑戰另有專屬內容。

| 作品 | 流程 | 挑戰難度專屬 |
|---|---|---|
| Echo Rally | 直球、曲球、分裂球、反相球，最後剝開守門的光圈 | 從曲球開局，反相球會翻面，光圈 20 片 |
| Prism Vault | 外環、鏡環、哨環、暗環，打穿後面對塔主核心 | 32 秒起跳，暗環只照三面，核心 10 血 |
| Starfall Meridian | 六波編隊與兩艘旗艦，途中有神秘飛碟、俯衝機、分裂群、護盾發電機與隕石帶，通關後可續戰 | 首波就被包抄，多一場總攻擊 |
| Drift Foundry | 走廊、衝壓機、旋臂、爐心投遞，最後在熔流追上前逃出鑄場 | 四區加上飄移熔渣，要送進 14 枚 |
| Night Shift | 收發層到總管層，途中有閘門、超載核心、四種性格的追兵與停電層 | 四層 27 枚核心，含停電層 |
| Tideway | 每一趟河道都不同：貨車、浮台、朽木、潮汐沙洲，最後頂著暴風返航 | 五趟含夜潮與暴風，只有 3 命 |
| Sunward | 晴天、雨天到夜路，每道門要選青環加秒或金環加分，全程有對手車 | 五段含夜幕對向車，要穿過 3 道門 |
| Mineral Bloom | 萌芽、盛夏、枯季各有冰晶、稜鏡、爆晶與灰晶，終幕要把花苞柱全部開滿 | 六個花期，會落灰結冰 |
| Redline Orbit | 輕量 WISP、重裝 ANVIL、熔爐 KILN 依序上場，各有抓技與假動作 | 四戰，最後是熔核形態 |
| Cloudline | 主歌、副歌、間奏、終章依序加入長按、雙押與滑軌，連續完美會點燃 FEVER | 五段曲含疾速安可，要命中 210 拍 |

## 獎章、挑戰書與今日展品

每款遊戲在三種難度各有銅、銀、金三枚獎章，另有五項成就。選單會顯示下一枚獎章需要的分數。紀錄只會往上升，輸掉一局不會收回已拿到的獎章。[獎章室](https://romanticamaj.github.io/cinematic-arcade/trophies.html)彙整十款的進度和頭銜。

- **分享戰績**：結算後可以產生一張 1080×1350 的戰績卡，畫面取自這一局的最後一幀，獎章和邊框用向量繪製。支援系統分享的裝置會把圖片連同文字一起送出，其他裝置可以下載圖片或複製連結。
- **挑戰書**：分享連結帶著分數、難度和署名。朋友打開後會看到挑戰書，難度已選好，結算時說明超過、平手或還差幾分。分數隨連結傳遞，沒有伺服器驗證，請當作朋友之間的約定。
- **今日展品**：每天有一款指定遊戲和難度，同一天所有人相同。首頁目錄與獎章室都有入口，連續遊玩的天數記在本機。

紀錄存在瀏覽器的本機儲存空間，沒有帳號，也不會上傳。

## 手機掌機模式

直向時，遊戲畫面上方顯示狀態，下方留給雙手。橫向時，控制器貼近左右兩側。中途旋轉可繼續同一局，轉向時會放開按住的鍵，避免持續移動。

- 左手滑過十字鍵換方向。潮汐渡口長按連跳，礦石溫室要對齊內外兩環的晶體。
- 球拍、駕駛與格鬥使用類比搖桿。失重鑄場可以左手控制飛行方向，右手勾住吊環或煞車。
- 右手的 A、B 鍵下方標明各遊戲的動作。雲海終章保留三個獨立音軌鍵，支援同時按壓。
- 「玩法與手記」裡的**操作設定**可以把按鍵換到左手、調整按鍵大小、開關震動與浮動搖桿。手指落在搖桿旁邊時，搖桿會移到手指下方。按鍵外緣一指寬內的觸碰會算在最近的按鍵上。遊玩時會請求螢幕保持喚醒。震動需要瀏覽器支援，iPhone 的 Safari 目前沒有。

## 從一聲短音到整首歌

[進入原聲室](https://romanticamaj.github.io/cinematic-arcade/music.html) · [配樂與逐事件音效清單](soundtrack/README.md) · [音訊名單與授權](soundtrack/CREDITS-AUDIO.md)

序章借用[布魯克海文的 1958 年示波器實驗](https://www.bnl.gov/about/history/firstvideo.php)解釋螢幕上的球。畫展目錄的原聲室可以聽完整曲目，也可展開章節對照遊戲設計與[音樂史](https://en.wikipedia.org/wiki/Video_game_music)。[短片](docs/history.mp4)以示意動畫開場，接著是十款遊戲初版的實機錄製與繁中字幕，每章十秒。

在波形球場，牆和球拍用不同的短音回答你。子午線防衛的低音隨隊列縮小加快。日落公路可以在兩個電台之間切換。到了雲海終章，音樂本身成為判定時鐘。配樂沿著畫展的年代編寫，從 1972 年的類比合成器到 2002 年的濾波 house：11 首主題加上頭目曲與畫廊主題，以 Suno 生成後剪成對拍的無縫循環；98 個事件音效是 Freesound 的 CC0 錄音，透過 Web Audio 播放。來源與授權見 [音訊名單](soundtrack/CREDITS-AUDIO.md)。初版與新版共享主題曲，未使用原作錄音、旋律或 ROM。

## 駕駛艙操作 · Starfall Meridian

靈感來自 1970 年代的街機編隊射擊。四排敵艦逐步逼近，雙方火力都會打穿護盾。清掉一波就能恢復掩體、回充推進能量，再迎戰下一波。

| 操作 | 按鍵 |
|---|---|
| 推進與平移 | W / A / S / D |
| 轉向 | 拖曳或方向鍵 |
| 射擊、鎖定敵機 | Space、按住 T |
| 加速、側滾閃避 | Shift、B |
| 切換視角、顯示完整操作 | V、H |

手機版支援直向與橫向遊玩。用左側類比搖桿瞄準，右手按住 FIRE 射擊或 BOOST 加速。點 LOCK 鎖定，推動搖桿即可接管瞄準。點 ROLL 可側滾閃避。遊戲需要支援 WebGL 2 的瀏覽器。

### 角色圖鑑

在遊戲開始或暫停畫面點「角色圖鑑」，拖曳旋轉角色、雙指或滾輪縮放。用左右鍵切換，查看角色設定或對應遊戲畫面。

| [Night Shift](games/mica.png) | [Redline Orbit](games/tide.png) | [Cloudline](games/lyra.png) |
|---|---|---|
| ![鈴狐與紅眼蜂設定圖](games/mica.png) | ![藍隼與赤角設定圖](games/tide.png) | ![星羽設定圖](games/lyra.png) |
| 鈴狐 MICA 和緊追不放的紅眼蜂 VEX | 藍隼 TIDE 的羽冠對上赤角 KILN 的雙角 | 星羽 LYRA 用眼斑和金冠呼應節拍 |

### Blender 模型

[軌道月台 Blender 原檔](art/Terminal.blend) · [網頁版 GLB](arcade/terminal.glb) · [建模腳本](art/terminal.py)

這組模型包含車站機台、場景道具與五個新主角。圖鑑裡可以近看音叉、螳螂採礦艇、送燈水獺小潮、彗星跑車和晶簇園丁苔芽。用相同 bpy 環境執行 `python art/terminal.py` 可重建這組模型。

![Blender Cycles 工作室渲染，展示無人機、飛艇與機甲零件](art/Studio.png)

[下載可編輯的 Blender 場景](art/Arcade.blend) · [網頁版 GLB](games/arcade.glb)

上圖為 Cycles 離線渲染。遊戲使用同一套五名角色的模型，由 Three.js 合併同材質零件、配色、驅動關節並計算反射。載入期間以簡化模型顯示。

模型製作使用 Python 3.11、bpy 4.3.0 與 NumPy 1.26。若要保留手動修改，請先另存場景。執行 `python art/build.py` 會重建並覆寫場景與 GLB，`python art/studio.py` 會從現有場景重新渲染展示圖。手動編輯後匯出 GLB 時保留所有模型父節點的名稱與原點，套用修改器，再執行 `npm run build:pages`。

### 美術設定

| [雨夜都市](games/courier.png) | [赤岩擂台](games/orbit.png) | [雲上光道](games/rhythm.png) |
|---|---|---|
| ![Night Shift 概念圖](games/courier.png) | ![Redline Orbit 概念圖](games/orbit.png) | ![Cloudline 概念圖](games/rhythm.png) |

開場圖與[環景遠景](games/horizons.png)使用生成美術。場內角色、場地、關節動畫、鏡面反射和跟拍鏡頭由 Three.js 即時渲染。

## 本機開發

```sh
npm ci
npm test
npm run build:pages
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

開啟 [本機入口](http://127.0.0.1:8000/)。畫展首頁在 [gallery.html](arcade/gallery.html)、[gallery.js](arcade/gallery.js) 與 [gallery.css](arcade/gallery.css)，機庫入口在 [arcade/index.html](arcade/index.html)，Starfall 原始碼在 [public/](public/)，其他九款在 [games/](games/)。新增作品後更新時間軸目錄，執行 `npm run build:pages`，與 `docs/` 一起提交。GitHub Pages 的發布來源是 `main` 分支的 `/docs`。

### 測試與影片製作

`npm test` 會跑 398 項單元與模擬測試，包含每款的通關路線、新增內容、平衡底線、獎章與挑戰書。瀏覽器端另有 `python check-gameplay.py`（十款、六種視窗的鍵盤與觸控）和 `python check-social.py`（獎章、分享卡、挑戰書、握持設定、三指和弦、獎章室與今日展品）。`python check-performance.py` 用實體顯示卡量測各款的掉幀與開場停頓。完整分工見[試玩手冊說明](qa/README.md)。 `python check-audio.py` 在十款遊戲裡確認新配樂的循環長度、音量、靜音與暫停，並確認每款的實錄音效全數載入；`python check-music.py` 檢查原聲室的十三首曲目與 98 個事件音。

安裝 Python Playwright 和 Chromium，並在本機將 docs 服務埠改成 8056。先用 `python check-exhibition.py` 檢查畫展版面和遊戲連結。執行 `python check-terminal.py` 驗證入口、試聽、短片與十款遊戲，再用 `python check-cabinets.py http://127.0.0.1:8056/` 檢查角色圖鑑和操作。執行 `python check-handheld.py` 可驗證雙指操作、畫面比例與旋轉後的按鍵狀態。執行 `python check-hangar.py` 檢查十個展台、五款初版與磁軌進出。Node 測試另涵蓋重製版的通關路徑。

`python capture.py` 會更新機台螢幕截圖，之後重新執行網頁建置。重製短片需要 FFmpeg、繁中文字型和正在執行的本機網站。執行 `python film/render.py` 將畫面與離線合成的音軌輸出至 docs/history.mp4。一般網頁建置直接保留已提交的影片。

### 圖像與授權

遊戲的軌道站與小行星即時渲染，遙遠行星與星雲使用原創生成圖。視覺參考來自 [NASA 軌道殖民地概念](https://www.nasa.gov/image-article/retrofuturistic-nasa-space-art/)、[Cassini 的土星影像](https://science.nasa.gov/missions/cassini/cassinis-final-images/)和 [Hubble 與 Webb 的創生之柱影像](https://www.esa.int/ESA_Multimedia/Images/2022/10/Hubble_and_Webb_showcase_the_Pillars_of_Creation_Slider)。第三方授權聲明收錄於 [public/](public/)。

如果你想追蹤下一款遊戲，歡迎 [在 GitHub 按 Star](https://github.com/romanticamaj/cinematic-arcade)。
