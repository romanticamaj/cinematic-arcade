# 過關路線實測

下表列出同一套操作在三種更新率下完成目標所需的模擬秒數，依序為 30、60、120 Hz。每一格的三次執行都必須完成目標，才能產生報告。

| 作品 | 練習 | 街機 | 挑戰 |
| --- | ---: | ---: | ---: |
| [Echo Rally](https://romanticamaj.github.io/cinematic-arcade/playtest.html#echo) | 19.0 / 18.9 / 18.8 | 14.2 / 14.0 / 13.9 | 15.6 / 15.5 / 15.3 |
| [Prism Vault](https://romanticamaj.github.io/cinematic-arcade/playtest.html#prism) | 10.7 / 10.7 / 10.7 | 10.7 / 10.7 / 10.7 | 10.8 / 10.8 / 10.8 |
| [Starfall Meridian](https://romanticamaj.github.io/cinematic-arcade/playtest.html#starfall) | 61.5 / 61.5 / 61.5 | 65.9 / 65.9 / 65.9 | 69.4 / 69.4 / 69.4 |
| [Drift Foundry](https://romanticamaj.github.io/cinematic-arcade/playtest.html#drift) | 15.8 / 15.8 / 15.8 | 21.5 / 21.5 / 21.5 | 23.3 / 23.3 / 23.3 |
| [Night Shift](https://romanticamaj.github.io/cinematic-arcade/playtest.html#night-shift) | 13.5 / 13.5 / 13.5 | 13.5 / 13.5 / 13.5 | 13.5 / 13.5 / 13.5 |
| [Tideway](https://romanticamaj.github.io/cinematic-arcade/playtest.html#tideway) | 18.2 / 18.2 / 18.2 | 30.0 / 30.0 / 30.0 | 26.8 / 26.7 / 26.7 |
| [Sunward](https://romanticamaj.github.io/cinematic-arcade/playtest.html#sunward) | 43.8 / 43.8 / 43.8 | 43.8 / 43.8 / 43.8 | 43.8 / 43.8 / 43.8 |
| [Mineral Bloom](https://romanticamaj.github.io/cinematic-arcade/playtest.html#bloom) | 5.0 / 5.0 / 5.0 | 8.5 / 8.5 / 8.5 | 12.9 / 12.9 / 12.9 |
| [Redline Orbit](https://romanticamaj.github.io/cinematic-arcade/playtest.html#redline-orbit) | 4.7 / 4.7 / 5.0 | 11.2 / 11.1 / 11.0 | 15.2 / 15.1 / 15.0 |
| [Cloudline](https://romanticamaj.github.io/cinematic-arcade/playtest.html#cloudline) | 37.9 / 37.8 / 37.8 | 37.8 / 37.8 / 37.8 | 37.8 / 37.8 / 37.8 |

Starfall Meridian 是無盡模式，完成前三波並進入第四波即達標。它使用固定 120 Hz 物理步長，三個更新率控制讀取威脅及翻滾決策的頻率。其餘九款執行至勝利結算。每場都從重設狀態起跑，Bloom 固定使用亂數種子 1972。

腳本可讀到場景位置、節拍表或迷宮路徑，時間反映指定策略。玩家在意的瞄準負擔、鏡頭舒適度與學習曲線，請配合[試玩手冊](https://romanticamaj.github.io/cinematic-arcade/playtest.html)記錄。這些數字無法推估裝置幀率或玩家勝率。

執行 `node qa/report.mjs` 重新計算。加上 `--write` 會替換此報告。路線與防止誤判的斷言在 [routes.test.js](routes.test.js)。
