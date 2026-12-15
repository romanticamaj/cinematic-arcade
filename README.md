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

- **Night Shift** · 旋轉視角、切換俯瞰與脈衝，穿過有追兵的 3D 迷宮。
- **Redline Orbit** · 雙人跟拍視角的環形格鬥，讀招格擋、閃身再反擊。
- **Cloudline** · 追隨滑板傾斜的鏡頭，在雲端光道打出連擊。採用即時合成的原創節拍。

拖曳畫面改變鏡頭角度，雙指或滑鼠滾輪調整距離，雙擊回到預設視角。手機上以左手搖桿移動無人機或繞場，右手觸控出招。Cloudline 使用三個獨立的節奏鍵。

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


