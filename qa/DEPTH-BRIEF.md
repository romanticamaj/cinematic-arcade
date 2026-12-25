# 內容加深工作規格（所有代理共用）

專案：`D:\projects\cinematic-arcade`，十款 Three.js 復古街機重製。使用者語言是繁體中文，遊戲內所有文字用繁體中文。
目標（使用者原話）：「優化遊戲內容豐富度，優化手機觸控體驗，做完整測試案例，把遊戲都做成3A大作、有豐富的細節與分享遊戲性」。

你只負責被指派的遊戲。**你要把它的單局內容做深、做豐富**，不是微調數值。

## 必讀
- `games/cabinet.js`（外殼：輸入、暫停、api）、`games/handheld.js`（觸控）、`arcade/pace.js`（三種難度 practice/arcade/expert 與說明文字 `plans`）
- 你的遊戲檔、`qa/arcade.mjs`（無頭模擬器）、`qa/routes.mjs`（通關腳本）、`qa/routes.test.js`、`qa/feel.test.js`、`qa/reaction.test.js`、`qa/view.test.js`、`qa/cases.js`（真人試玩項目）、`qa/README.md`
- session 介面：`game.create({scene,camera,api})` 回傳 `{reset,press(key),update(dt,active,keys:Set,elapsed),...}`；`api.mode` 是難度；`api.rng` 只在測試存在（要亂數請用 `api.rng||Math.random` 或既有做法）

## 每款遊戲必須達成
1. **多幕結構**：一局至少三個明顯不同的階段（幕／波／區段），每一幕引入新的元素（新敵人行為、新障礙、新規則或新獎勵），最後要有高潮（頭目、終局衝刺、加賽等）。街機難度由熟練玩家玩一局約 60–150 秒；無頭模擬的通關時間 `g.time` 必須 < 170 秒（我會把測試上限從 130 放寬到 170）。
2. **三種難度結構上不同**（配置、幕數、敵人組合、規則），不可以只是同一路線換數值；模擬腳本在三種難度的通關時間要看得出差異。
3. **風險換報酬與連段**：至少一個讓高手多拿分的可選機制（連擊倍率、擦身、完美判定、隱藏收集物、捷徑等），有清楚的畫面與 HUD 回饋。
4. **細節與手感（juice）**：命中、受傷、過幕、獎勵要有 Three.js 粒子／光效／鏡頭回饋與音效（`api.sound(name,pan,pitch,delay)`；可用的音效名見 `arcade/foley.js`、`arcade/audio.js`，不要發明不存在的名字，除非你也在那裡加上）。**不可以使用 emoji**，所有圖像用 Three.js 畫。維持現有手繪／水粉風格與材質做法。
5. **不可改壞手機**：按鍵集合（`game.buttons`、`games/bindings.js`）盡量不變；若一定要加按鍵，必須同時更新 `formal/BUTTONS.md` 相關列並確認 `formal/` 測試（`node --test controls.test.js`）仍過。HUD 文字 `api.stats(...)` 用全形空白 `　` 分欄，保持精簡（窄螢幕 320px 也要放得下，最多 4 欄）。
6. **回報本局事實**：結束時呼叫 `api.finish(title,description,score,won,facts)`，第 5 個參數是新加的物件，內容是本局可驗證的統計（數字或布林），例如 `{acts:3,maxCombo:12,damage:0,perfect:true,time:83.2,secrets:2}`。
7. **在遊戲物件上匯出獎章與成就**（遊戲物件就是有 `art,title,buttons,create` 的那個 export）：
   ```js
   medals:{practice:[銅,銀,金],arcade:[銅,銀,金],expert:[銅,銀,金]},   // 分數門檻，遞增。銅＝勉強過關的分數，金＝需要用到風險機制
   feats:[ {id:'no-damage',name:'毫髮無傷',hint:'街機或挑戰不受傷過關',test:(facts,run)=>run.won&&run.mode!=='practice'&&facts.damage===0}, ... ]
   ```
   `run` 是 `{won,score,mode}`。每款 5 個成就，id 用小寫英文加連字號，在該遊戲內唯一；至少一個與新的風險機制有關，至少一個只有挑戰難度拿得到。成就必須真的拿得到（腳本或測試證明至少 2 個可達成，且金牌門檻高於腳本基本通關分數或接近它，不可不可能）。

## 測試（必做）
- 更新 `qa/routes.mjs` 裡**你的遊戲**的通關腳本，使 `qa/routes.test.js` 你的遊戲的 4 個測試全過（三種難度 × 30/60/120Hz，時間差 ≤0.5 秒、分數差 ≤5%）。腳本只能呼叫 `g.press`/`g.tick`/`g.wait` 並讀場景，不能改世界狀態。若既有斷言（如 `g.count('damage')===0`）因新設計不成立，改成新設計下等價的嚴格斷言，不要直接刪掉。
- 新增 `qa/depth-<你的遊戲id>.test.js`：每款至少 8 個測試，涵蓋每一幕的進入條件、新機制的成功與失敗、風險機制計分、三種難度的結構差異、`facts` 內容正確、每個 feat 的 `test` 判定（成立與不成立各一例）、medals 遞增且金牌可由某條腳本達成、零輸入（不操作）會輸或不會贏、暫停重開（`reset()` 兩次）狀態完全清空。
- 既有屬於你的遊戲的測試（`qa/feel.test.js`、`qa/reaction.test.js`、`qa/view.test.js`、`qa/guide.test.js`、根目錄 `*.test.js`）必須仍通過；若因設計改變而必須調整，只改與你遊戲相關的案例並保持同等嚴格。
- 更新 `qa/cases.js` 你的遊戲的 10 項真人試玩項目（格式 `[名稱, 怎麼操作, 怎樣算通過]`，仍然剛好 10 項——`qa/guide.test.js` 會檢查數量），讓它涵蓋新的幕與機制。
- 更新 `arcade/pace.js` 的 `plans` 你的遊戲那一列（三種難度各一句，須彼此不同）、遊戲物件上的 `guide`/`description`/`keys` 文字，以及 `arcade/archive.js` 若有 `goal` 描述過時。

## 並行注意（很重要）
同時有其他代理在改別款遊戲。
- 共用檔（`qa/routes.mjs`、`qa/cases.js`、`arcade/pace.js`、`qa/routes.test.js`、`arcade/foley.js`、`arcade/audio.js`）**只能用 Edit 做小範圍替換，只動你遊戲的段落，編輯前重新 Read**，絕不整檔覆寫，不要重新排版。
- 不要改 `games/cabinet.js`、`games/handheld.js`、`arcade/glass.css`、`games/cabinet.css`、`arcade/merit.js`、`arcade/share.js`（主代理正在改）。需要外殼配合的事寫在回報裡。
- 不要執行 `npm run build:pages`、不要 git commit／push／stash／checkout、不要動 `docs/`。
- 跑測試只跑自己的：`node --test --test-name-pattern "<你的遊戲id>" qa/routes.test.js`、`node --test qa/depth-<id>.test.js`，以及你動到的其他測試檔。別款遊戲的失敗不是你的責任，不要去修。
- 不要另外開瀏覽器跑 Playwright（主代理最後統一跑）。

## 回報
完成後用繁體中文簡短回報：新增了哪些幕與機制、三種難度的差異與腳本通關時間／分數、medals 與 feats 清單、新增／修改的測試數量與結果（貼上實際的通過數）、需要外殼配合的事項、任何沒做完或沒驗證的地方（要誠實）。
