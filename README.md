# Cinematic Arcade

[![Play Cinematic Arcade](https://img.shields.io/badge/Play-Cinematic_Arcade-8efff2?style=for-the-badge)](https://romanticamaj.github.io/cinematic-arcade/)
[![GitHub stars](https://img.shields.io/github/stars/romanticamaj/cinematic-arcade?style=for-the-badge)](https://github.com/romanticamaj/cinematic-arcade/stargazers)

沿著遊戲史的時間軸，玩以即時 3D 重新演繹的街機遊戲。

![Starfall Meridian 駕駛艙與軌道戰場](docs/starfall-preview.webp)

## 第一款遊戲 · Starfall Meridian

靈感來自 1970 年代的街機編隊射擊。四排敵艦逐步逼近，雙方火力都會打穿護盾。清掉一波就能恢復掩體、回充推進能量，再迎戰下一波。

| 操作 | 按鍵 |
|---|---|
| 推進與平移 | W / A / S / D |
| 轉向 | 拖曳或方向鍵 |
| 射擊、鎖定敵機 | Space、按住 T |
| 加速、側滾閃避 | Shift、B |
| 切換視角、顯示完整操作 | V、H |

手機版支援直向與橫向遊玩。用左側類比搖桿瞄準，右手按住 FIRE 射擊或 BOOST 加速。點 LOCK 鎖定，推動搖桿即可接管瞄準。點 ROLL 可側滾閃避。遊戲需要支援 WebGL 2 的瀏覽器。

## 年代時間軸

| 年代 | 代表作 | 上架狀態 |
|---|---|---|
| 1970 | Space Invaders | [Starfall Meridian](https://romanticamaj.github.io/cinematic-arcade/starfall.html) |
| 1980 | Pac-Man | [Night Shift](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=night-shift) |
| 1990 | Street Fighter II | [Redline Orbit](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=redline-orbit) |
| 2000 | Dance Dance Revolution EXTREME | [Cloudline](https://romanticamaj.github.io/cinematic-arcade/cabinet.html?game=cloudline) |

用滑鼠、觸控或鍵盤選擇年代。Three.js 繪製時間軸，年代與遊戲入口也可在缺少 WebGL 的環境下瀏覽。

- **Night Shift** · 一台追兵跟蹤你，另一台預判路線。朝單層牆按 Shift 翻越，空白鍵放脈衝後可撞回追兵。6 秒內收下一枚核心可累積至 5 倍。
- **Redline Orbit** · 紅色直拳按 K 格擋，琥珀重擊按 L 閃身。趁破綻按 J 連打。成功反制兩次後，按空白鍵超載，可中斷對手的蓄力。
- **Cloudline** · D、F、J 控制三條光道。長尾音符按住至尾端，連擊每 8 下提升一級，最高 4 倍。打錯拍會斷連並扣 50 分。三款遊戲都會在此瀏覽器記錄個人最高分。

拖曳畫面改變鏡頭角度，雙指或滑鼠滾輪調整距離，雙擊回到預設視角。手機上以左手搖桿移動無人機或繞場，右手觸控出招。Cloudline 使用三個獨立的節奏鍵。

### 角色圖鑑

在遊戲開始或暫停畫面點「角色圖鑑」，拖曳旋轉角色、雙指或滾輪縮放。用左右鍵切換，按「查看角色設定圖」打開原始設計稿。

| [Night Shift](games/mica.png) | [Redline Orbit](games/tide.png) | [Cloudline](games/lyra.png) |
|---|---|---|
| ![鈴狐與紅眼蜂設定圖](games/mica.png) | ![藍隼與赤角設定圖](games/tide.png) | ![星羽設定圖](games/lyra.png) |
| 鈴狐 MICA 和緊追不放的紅眼蜂 VEX | 藍隼 TIDE 的羽冠對上赤角 KILN 的雙角 | 星羽 LYRA 用眼斑和金冠呼應節拍 |

### Blender 模型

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

開啟 [本機入口](http://127.0.0.1:8000/)。入口原始碼在 [arcade/](arcade/)，Starfall 原始碼在 [public/](public/)，其他三款在 [games/](games/)。新增作品後更新時間軸目錄，執行 `npm run build:pages`，與 `docs/` 一起提交。GitHub Pages 的發布來源是 `main` 分支的 `/docs`。

遊戲的軌道站與小行星即時渲染，遙遠行星與星雲使用原創生成圖。視覺參考來自 [NASA 軌道殖民地概念](https://www.nasa.gov/image-article/retrofuturistic-nasa-space-art/)、[Cassini 的土星影像](https://science.nasa.gov/missions/cassini/cassinis-final-images/)和 [Hubble 與 Webb 的創生之柱影像](https://www.esa.int/ESA_Multimedia/Images/2022/10/Hubble_and_Webb_showcase_the_Pillars_of_Creation_Slider)。第三方授權聲明收錄於 [public/](public/)。

如果你想追蹤下一款遊戲，歡迎 [在 GitHub 按 Star](https://github.com/romanticamaj/cinematic-arcade)。


