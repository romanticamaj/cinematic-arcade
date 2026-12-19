# 遊戲性驗證與試玩

[開啟試玩手冊](https://romanticamaj.github.io/cinematic-arcade/playtest.html#sunward)　·　[90 組模擬結果](RESULTS.md)　·　[按鍵表](../formal/BUTTONS.md)　·　[狀態模型](../formal/README.md)

想快速看出差異，可以先跑日落公路的第二道門，再試 Redline 的重擊反制。兩款都先選「練習」，觀察按鍵的青色雙框，再切換「街機」看自己能否只靠場上訊號完成。

## 如何試玩

1. 先用自己的習慣玩一局。第一次遊玩不讀攻略，計時看看多久能理解目標和第一個動作。
2. 進入作品的「玩法與手記」，點「試玩手冊」。選手機觸控或鍵盤滑鼠。每款有十項專屬測試，另有初見、操作、螢幕、暫停、聲音、重玩六項。兩種輸入方式各有 160 個可記錄的項目。
3. 每次只改一個條件。先試標準視野再試廣角，或用相同路線從練習換到街機。Starfall 用座艙和追尾視角。標記「有問題」時，記下裝置、橫直向、難度、所在關卡、做了什麼及實際結果。
4. 用「有問題」篩選待重測項目。紀錄保存在目前瀏覽器，可匯出所有已填寫的結果和筆記。手冊不讀取遊戲內照片、遊戲紀錄或帳戶資料。清除網站資料會一併移除本機試玩紀錄。

## 每款的關鍵情境

| 試玩項目 | 玩法與失敗條件 | 重測重點 |
| --- | --- | --- |
| [Echo Rally](https://romanticamaj.github.io/cinematic-arcade/playtest.html#echo) | 練習與街機接七球，挑戰接九球。慢放限回程，前壓可加倍並補充慢放 | 目標跨過正上方時沿短弧移動。故意漏接後只扣一次耐久 |
| [Prism Vault](https://romanticamaj.github.io/cinematic-arcade/playtest.html#prism) | 取回八顆核心，限時 90、60、32 秒。挑戰變更亮點排列 | 轉面換層途中按一次發球，對準後只射一次。換目標或暫停就取消 |
| [Starfall Meridian](https://romanticamaj.github.io/cinematic-arcade/playtest.html#starfall) | 無盡波次，前三波依序為橫列、包抄、重甲。強化彈可以貫穿重甲 | 手動瞄準暫時接管鎖定，平移仍可追蹤。切座艙和追尾後檢查準星。比較直擊與擦身的警告 |
| [Drift Foundry](https://romanticamaj.github.io/cinematic-arcade/playtest.html#drift) | 採集 3、5、7 枚礦芯。航線交替高低，有傷時可改走修復環 | 在吊環前鬆開磁索再接下一索。一直按著無法一路採滿。斜推時能同時升降與轉向 |
| [Night Shift](https://romanticamaj.github.io/cinematic-arcade/playtest.html#night-shift) | 收七枚核心再到出口。指引光點最多 4、1、0 個，挑戰的追兵提早攔路 | 撞牆立刻反轉。轉鏡途中依畫面方向走。練習可提前一格收到脈衝提示 |
| [Tideway](https://romanticamaj.github.io/cinematic-arcade/playtest.html#tideway) | 練習送一盞，落水可從中島復活。其餘送三盞，逐程加速 | 青圈和紅叉預測起跳後的落點。窄螢幕最後幾步同時看得到角色和目的地 |
| [Sunward](https://romanticamaj.github.io/cinematic-arcade/playtest.html#sunward) | 在 78、63、53 秒的基本時限內抵港，至少穿過 1、2、3 道門。青環加時，金環補電及加分 | 第一道走高線，第二道回正，第三道重新爬牆。全程押住同一方向無法過街機 |
| [Mineral Bloom](https://romanticamaj.github.io/cinematic-arcade/playtest.html#bloom) | 消除 15、24、36 顆。四色輪流洗牌，換環連續開花加四秒 | 左右各轉五圈後落子，跨首尾消除。紅圈滿柱時不能繼續塞入晶種 |
| [Redline Orbit](https://romanticamaj.github.io/cinematic-arcade/playtest.html#redline-orbit) | 練習一勝，其他兩勝。直拳格擋、重擊閃身。破綻期間可連拳或消耗能量回血 | 不防守反覆刺拳會被封住。按提示延遲 400、300、200 毫秒才反應，分別驗證三種難度 |
| [Cloudline](https://romanticamaj.github.io/cinematic-arcade/playtest.html#cloudline) | 需命中 32/64、49/70、60/70 拍，按鍵準度至少 45%、60%、75%。準度按命中次數除以判定期內所有出手次數計算 | 測零輸入、差一拍、剛好達標、三鍵齊按、長尾提前放開與雙環擇一。練習沒有半拍 |

## 測試分工

- [routes.test.js](routes.test.js) 用正式遊戲邏輯和 [routes.mjs](routes.mjs) 跑 10 款 × 3 種難度 × 3 種模擬更新率。腳本只能發出遊戲動作。相同策略的三次完成時間差須在 0.5 秒內，最低分須達最高分的 95%。這是本專案用來發現物理或計時漂移的回歸門檻。
- [view.test.js](view.test.js) 逐幀把 Three.js 角色或焦點投影到螢幕。九款挑戰路線以 0.52 與 2.16 寬高比、標準與廣角測試。Starfall 另驗證三波瞄準與兩種視角。這些檢查涵蓋指定錨點，衣服、四肢及所有可能手勢仍需目視。
- [feel.test.js](feel.test.js) 與 [reaction.test.js](reaction.test.js) 覆蓋未取樣短按、反打、連按、撞牆、接索、預約射擊、滿柱、無敵時間、節拍邊界、延遲反應與不操作的結果。Tideway 用 60 個出發時機比對預判與落地。
- [guide.test.js](guide.test.js) 驗證提示不代操作、選擇難度的時機、試玩項目完整性與裝置差異。
- [check-gameplay.py](../check-gameplay.py) 用 Chromium 測試建置完成的 WebGL 頁面，包含實際鍵盤及觸控輸入、畫面狀態、視角切換、暫停與重選難度。畫面尺寸為 1440×900、844×390、568×320、320×568、360×640、390×844。
- [check-playtest.py](../check-playtest.py) 驗證十款入口、五個視窗尺寸、選項、篩選、重新載入、兩種操作方式的獨立紀錄與 JSON 匯出。

## 重跑方式

在專案根目錄使用 Node.js，瀏覽器檢查另需 Python、Playwright 與 Chromium。建置時會更新 `docs/`。瀏覽器腳本預設自行啟動本機伺服器。

```sh
npm ci
npm run build:pages
npm test
node qa/report.mjs
python -m pip install playwright
python -m playwright install chromium
python check-playtest.py
python check-gameplay.py
```

指定作品可以執行 `python check-gameplay.py tideway starfall`。環境變數 `ARCADE_URL` 可改驗已部署的網站，網址尾端需加斜線。`SHOTS=1` 保留各裝置截圖，位置為 `playproof/` 下的本機資料夾。TLA+ 和逐鍵驗證的工具設定見[操作驗證](../formal/README.md)。

## 如何看結果

模擬可以重現是否存在通關路線，也能抓到機制失效、時間漂移和輸入被吞。腳本能讀取精確位置或節拍，無法推估玩家勝率。Chromium 使用軟體 WebGL 和可控的動畫時鐘，沒有測量實體手機的幀率、延遲、溫度或握持舒適度。手冊初始狀態全部為「未測」，由試玩者自行記錄。
