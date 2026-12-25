# 過關路線實測

下表列出同一套操作在三種更新率下完成目標所需的模擬秒數，依序為 30、60、120 Hz。每一格的三次執行都必須完成目標，才能產生報告。

| 作品 | 練習 | 街機 | 挑戰 |
| --- | ---: | ---: | ---: |
| [Echo Rally](https://romanticamaj.github.io/cinematic-arcade/playtest.html#echo) | 51.4 / 51.4 / 51.4 | 74.5 / 74.5 / 74.5 | 69.2 / 69.2 / 69.2 |
| [Prism Vault](https://romanticamaj.github.io/cinematic-arcade/playtest.html#prism) | 19.8 / 19.8 / 19.7 | 37.1 / 37.1 / 37.1 | 66.2 / 66.2 / 66.2 |
| [Starfall Meridian](https://romanticamaj.github.io/cinematic-arcade/playtest.html#starfall) | 109.0 / 109.0 / 109.0 | 140.7 / 140.7 / 140.7 | 152.9 / 152.9 / 152.9 |
| [Drift Foundry](https://romanticamaj.github.io/cinematic-arcade/playtest.html#drift) | 54.5 / 54.5 / 54.5 | 78.1 / 78.1 / 78.1 | 93.4 / 93.4 / 93.5 |
| [Night Shift](https://romanticamaj.github.io/cinematic-arcade/playtest.html#night-shift) | 22.6 / 22.6 / 22.6 | 39.2 / 39.2 / 39.2 | 62.5 / 62.5 / 62.4 |
| [Tideway](https://romanticamaj.github.io/cinematic-arcade/playtest.html#tideway) | 30.3 / 30.2 / 30.2 | 67.1 / 67.0 / 67.0 | 76.5 / 76.4 / 76.4 |
| [Sunward](https://romanticamaj.github.io/cinematic-arcade/playtest.html#sunward) | 42.6 / 42.6 / 42.6 | 55.5 / 55.5 / 55.5 | 68.9 / 68.9 / 68.9 |
| [Mineral Bloom](https://romanticamaj.github.io/cinematic-arcade/playtest.html#bloom) | 36.1 / 36.1 / 36.1 | 49.6 / 49.6 / 49.5 | 75.7 / 75.7 / 75.7 |
| [Redline Orbit](https://romanticamaj.github.io/cinematic-arcade/playtest.html#redline-orbit) | 41.8 / 41.8 / 41.8 | 76.7 / 76.7 / 76.7 | 100.0 / 100.0 / 100.0 |
| [Cloudline](https://romanticamaj.github.io/cinematic-arcade/playtest.html#cloudline) | 55.0 / 55.0 / 55.0 | 72.1 / 72.1 / 72.1 | 89.3 / 89.3 / 89.3 |

Starfall Meridian 是無盡模式，完成前三波並進入第四波即達標。它使用固定 120 Hz 物理步長，三個更新率控制讀取威脅及翻滾決策的頻率。其餘九款執行至勝利結算。每場都從重設狀態起跑，Bloom 固定使用亂數種子 1972。

腳本可讀到場景位置、節拍表或迷宮路徑，時間反映指定策略。玩家在意的瞄準負擔、鏡頭舒適度與學習曲線，請配合[試玩手冊](https://romanticamaj.github.io/cinematic-arcade/playtest.html)記錄。這些數字無法推估裝置幀率或玩家勝率。

執行 `node qa/report.mjs` 重新計算。加上 `--write` 會替換此報告。路線與防止誤判的斷言在 [routes.test.js](routes.test.js)。
