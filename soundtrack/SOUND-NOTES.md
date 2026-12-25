# Sound notes

## Second pass: effects

**Complete and ready to integrate** (2026-12-25). `sfx/` now holds **386 files**: 338 new, plus 48 first-pass effects re-cut from the same sources in stereo with longer tails. 279 files are stereo.

**Nobody has listened to these yet.** Candidates were cut into single hits and scored one hit at a time for how well they match the event, then weighted by Freesound ratings and downloads. A separate audio tagger then checked the finished files, and the ones it flagged were swapped. Please play Sunward's crash first.

**What was replaced**

- **Every hurt, crash and destruction event** now has its own sound per game. `shared-damage` remains only as a fallback.
- **Sunward `damage`:** six different car crash sounds, plus `+glass`, `+skid` and `+debris`, three takes each. `rival` is a body hit plus a `+scrape` layer; `brake` is real tyre skids; `pass` is four stereo race-car passes.
- **Drift `burst`** is the foundry collapsing, **Orbit `kill`** is the knockout fall, and **Tideway `rock`** is real thunder, because that is what the game code uses those cues for.
- **Orbit `round`** is now a real boxing bell.
- Frequent events (shots, steps, hits, catches, notes) have three or four takes in most cases.

| Prefix | Files | Stereo | MB (WAV) |
|---|---:|---:|---:|
| shared | 18 | 12 | 3.7 |
| bloom | 23 | 16 | 3.4 |
| courier | 37 | 20 | 6.5 |
| drift | 38 | 27 | 10.1 |
| echo | 25 | 20 | 6.9 |
| orbit | 45 | 33 | 10.2 |
| prism | 29 | 17 | 5.7 |
| rhythm | 21 | 18 | 2.5 |
| starfall | 58 | 52 | 20.3 |
| sunward | 51 | 37 | 14.5 |
| tideway | 41 | 27 | 10.7 |

**For the engine**

- **Encode for the web.** The WAVs total 94 MB. `publish.py` currently ships WAV; MP3 or Ogg would be about a tenth of that.
- **28 files are CC BY and need visible credit on the site**, for example a link to the credits. They are marked in the table below. To avoid that duty, delete those files; if one is a main take, rename an alternate into its place.
- **Suggested layer delays.** The engine already sets `glass`, `debris`, `ring`, `bubbles` and `rumble`. For the others: `skid` 0 s at about half level, `scrape` 0.03, `shards` 0.06, `rattle` 0.08, `horn` 0, `alarm` 0.15.
- **Passes already move in stereo.** `pass`, `dash`, `swing` and `miss` were recorded with movement, so keep the engine's own pan sweep small on stereo files.
- **Some sounds build up on purpose.** Passes peak roughly 0.2 to 0.5 s in; engine revs, `sunward-boost` and `tideway-vault` build for longer.
- **`tideway-rock` plays at pitch 0.6**, so its 3 s file lasts 5 s, just inside the 5.4 s between strikes.

**Still a weak match**

- `courier-damage`: good electric zaps, but nothing that sounds specifically like a drone.
- `courier-counter`, `courier-critical`: broken electronics and booms stand in for a robot being taken apart.
- `drift-link`: metal hits rather than a true magnet clamp. `drift-unlink`: small springs, not a heavy cable.
- `starfall-guard`, `rhythm-absorb`: general impacts, not clear energy shields.
- `sunward-drop`: air-brake and steam releases; no usable turbo blow-off valve was found.
- `courier-lock` (barrier closing) has no recording, so the synthesised cue stays.
- First-pass effects that were kept, including `echo-serve` and `rhythm-protect`, are no better matched than before.
- Mono only, because no better stereo source was found: `shared-collect`, `shared-damage`, `bloom-burst`, `bloom-facet`, `courier-counter`, `courier-foot`, `courier-land`, `courier-parcel`, `drift-rush`, `drift-unlink`, `echo-catch`, `orbit-boost`, `orbit-critical`, `orbit-damage`, `orbit-round`, `prism-chip`, `prism-empty`, `prism-facet`, `sunward-brake`, `tideway-hop`, `tideway-land`, `tideway-raft`.

## Status

**Complete and ready to integrate** (2026-12-25). Nothing is blocked.

- Music: all 11 keys delivered, plus a Cloudline alternate, menu theme, boss theme, win sting and loss sting.
- Effects: see "Second pass" above; it replaces the first set.
- **Not done: nobody has listened to any of this yet.** Takes and effects were chosen by measurement (tempo, beat drift, loop seams, vocal-stem level, audio-to-text matching). Please play through once before publishing; see "Listen to these first".

## How to wire it in

1. **Use `loop.wav` for each key** (`master.wav` for `rhythm`). Each is already at the exact listed BPM, starts on beat 1 and loops end to start with no gap. Encode these to MP3.
2. **The loops are longer than the current ones.** `arcade/audio.js` sets the loop length to `3840 / BPM` (16 bars). Change it to `bars * 240 / BPM`, using the bars in the table: 32 for nine keys, 24 for `echo` and `coast`. Leaving 16 bars would jump at a point that was not matched as a seam. `preview()` and the length labels in `player.js` use the same formula. The 24-bar loops are the best seams found for those two takes; the brief preferred 16 or 32.
3. **Cloudline:** 112 BPM, beat 1 at 0.000 s, 32 bars = 128 beats = 68.571 s, with a kick on every beat. The existing three-second lead-in works unchanged. MP3 encoding can add padding at the start, so check the decoded buffer still begins on the kick; if it does not, trim it or use a format without padding.
4. **Effects are all peak-normalised to -1 dBFS**, so they are much louder than in play. Keep using the per-event gains in `cues.json` as a starting balance. They are 48 kHz, 16-bit, stereo where the source is. Most are recordings, so keep pitch shifts small.
5. File prefixes follow the music keys: `courier` = Night Shift, `orbit` = Redline Orbit, `rhythm` = Cloudline.
6. **Repo size:** the files to ship are about 182 MB as WAV. The ten untouched Suno originals (`suno/<key>/master.wav`) add 352 MB; consider leaving those out of git.
7. `soundtrack/README.md` and the root README say the music is synthesised locally with no cloud generation or sampled effects. That stops being true once these files ship.

## Style direction

**The score walks through the museum's years.** The site is a painted exhibition running from 1972 to 2002, so each game gets the production language of its own year, from early analogue synth to filtered house. To keep it one exhibition, the prompts share hand-played materials (glass bells, felt, wood, metal, tape) and avoid a chiptune sound. The effects follow the same rule: real glass, wood, paper, water and metal first, synthetic sounds only where the event is a machine or magic. The titles, tempos and moods of the first album are kept.

- **echo**: 1972: early analogue synth chamber, glass and vibraphone calls answered by tape echo
- **prism**: 1976: pulsing minimalism, interlocking mallets over a motorik drum
- **starfall**: 1978: symphonic space epic, analogue brass, horns, timpani
- **drift**: 1979: industrial dub, bowed metal, anvils, deep bass
- **courier**: 1980: rooftop jazz funk, bass clarinet, clavinet, plucked zither
- **tideway**: 1981: acoustic folk, marimba, kalimba, flute, hand drums
- **sunward**: 1986: sunset synthwave, soaring lead, octave bass
- **coast**: late 1980s: city-pop fusion, FM piano, slap bass
- **bloom**: 1990: new-age downtempo, felt piano, celesta, harp
- **orbit**: 1991: big-beat breakbeat, taiko, distorted bass, scrap metal
- **rhythm**: 2002: filtered house, bell melody, kick on every beat

## Music: files to use

Loop points are in seconds inside the file. Loudness is integrated LUFS / true peak dBTP.

| Key | Title | File | BPM | Measured BPM | Length | Loop | LUFS / dBTP | Suno clip id |
|---|---|---|---:|---:|---:|---|---|---|
| echo | 回聲的距離 / Distance of an Echo | `suno/echo/loop.wav` | 84 | 83.996 | 68.571 | 0 → 68.571 (24 bars) | -14.0 / -1.9 | `532ca3c4-a655-4489-ba33-f8297055cf90` |
| prism | 折光密室 / Refraction Chamber | `suno/prism/loop.wav` | 122 | 121.998 | 62.951 | 0 → 62.951 (32 bars) | -15.3 / -1.6 | `aeb019e0-9949-4e69-bcaf-c607199591c4` |
| starfall | 恆星風暴 / Stellar Storm | `suno/starfall/loop.wav` | 98 | 97.998 | 78.367 | 0 → 78.367 (32 bars) | -14.0 / -2.5 | `40fda2d1-5646-4ce2-9cb1-6a5d90f549a3` |
| drift | 鑄場以北 / North of the Foundry | `suno/drift/loop.wav` | 76 | 75.998 | 101.053 | 0 → 101.053 (32 bars) | -14.2 / -1.6 | `9e83fc20-f940-41c8-8e1a-e25c7f622750` |
| courier | 狐影夜班 / Fox Shadow Night Shift | `suno/courier/loop.wav` | 138 | 137.998 | 55.652 | 0 → 55.652 (32 bars) | -14.8 / -1.6 | `d7056428-61ae-4d98-a962-9aa3ad3a2126` |
| tideway | 浮燈渡口 / Floating Lantern Crossing | `suno/tideway/loop.wav` | 108 | 107.998 | 71.111 | 0 → 71.111 (32 bars) | -14.6 / -1.6 | `c24f51c3-7570-4da2-aa1a-71f1202a681f` |
| sunward | 落日引擎 / Sunset Engine | `suno/sunward/loop.wav` | 116 | 115.998 | 66.207 | 0 → 66.207 (32 bars) | -14.0 / -1.6 | `c33b10d7-9729-4464-9e32-d50b11a4875c` |
| coast | 海岸線 FM / Coastline FM | `suno/coast/loop.wav` | 132 | 131.996 | 43.636 | 0 → 43.636 (24 bars) | -14.5 / -1.6 | `baf81a01-c01c-41b5-98aa-cb0b90221843` |
| bloom | 玻璃種子 / Glass Seeds | `suno/bloom/loop.wav` | 88 | 87.998 | 87.273 | 0 → 87.273 (32 bars) | -14.0 / -1.8 | `802935d4-dc2e-4bcc-bbf9-cefbe4ccec0e` |
| orbit | 鋼與脈搏 / Steel and Pulse | `suno/orbit/loop.wav` | 142 | 141.998 | 54.084 | 0 → 54.084 (32 bars) | -14.0 / -2.8 | `af587d57-798b-479e-a0ab-939bad7393ae` |
| rhythm | 雲端反拍 / Offbeat Above the Clouds | `suno/rhythm/master.wav` | 112 | 112.0 | 68.571 | 0 → 68.571 (32 bars) | -14.0 / -2.2 | `61dea1f5-4d00-4aae-a7b1-5f4cbb0c2ed9` |
| rhythm | 雲端反拍 / Offbeat Above the Clouds (alternate) | `suno/rhythm/alt.wav` | 112 | 111.998 | 34.286 | 0 → 34.286 (16 bars) | -14.5 / -1.6 | `4c41e00f-1aae-43ab-95ce-0bd859c289a8` |
| extra | Gallery at Dusk (menu) | `suno/extras/menu-gallery-at-dusk.loop.wav` | 90 | 89.998 | 85.333 | 0 → 85.333 (32 bars) | -15.4 / -1.6 | `273f7423-1113-44c2-bccd-963acb7dff62` |
| extra | The Keeper Awakens (boss) | `suno/extras/boss-the-keeper-awakens.loop.wav` | 126 | 125.998 | 60.952 | 0 → 60.952 (32 bars) | -14.0 / -1.8 | `833cc9bb-69cf-42ad-b63a-cf1f3838aed5` |

Stings (one-shots, not loops): `suno/extras/sting-win.wav` (4.0 s, clip `610d19b3-f4e0-4b6a-a590-d9af4bc2cb93`) and `suno/extras/sting-loss.wav` (4.68 s, clip `f7b52a35-f48b-4bd0-9015-f48ee2cd9e70`). They can replace `shared-win` and `shared-loss`.

## Music: untouched Suno originals

For re-editing. These are Suno's own tempos, so they are not grid-exact. The loop column is the section each `loop.wav` was cut from.

| Key | File | Length | Tempo in that section | Loop section |
|---|---|---:|---:|---|
| echo | `suno/echo/master.wav` | 197.96 | 84.52 | 105.342 → 173.499 (24 bars) |
| prism | `suno/prism/master.wav` | 184.96 | 123.38 | 70.136 → 132.386 (32 bars) |
| starfall | `suno/starfall/master.wav` | 210.00 | 98.0 | 98.079 → 176.446 (32 bars) |
| drift | `suno/drift/master.wav` | 262.48 | 75.49 | 89.245 → 190.988 (32 bars) |
| courier | `suno/courier/master.wav` | 146.40 | 139.0 | 48.938 → 104.189 (32 bars) |
| tideway | `suno/tideway/master.wav` | 138.80 | 107.89 | 46.984 → 118.170 (32 bars) |
| sunward | `suno/sunward/master.wav` | 192.16 | 118.8 | 97.984 → 162.637 (32 bars) |
| coast | `suno/coast/master.wav` | 152.68 | 133.34 | 55.148 → 98.349 (24 bars) |
| bloom | `suno/bloom/master.wav` | 184.96 | 88.6 | 43.541 → 130.227 (32 bars) |
| orbit | `suno/orbit/master.wav` | 162.40 | 144.01 | 68.741 → 122.075 (32 bars) |

`rhythm/master.wav` is the edited, exact-tempo loop, because the original ran at 113.86 BPM. The JSON beside each file has the prompt, style, model, clip id, duration and edit details.

**What was edited:** tempo matched to the grid (at most 2.4 % change, pitch kept), small timing drift removed, 25 ms crossfade at the seam, level set to about -14 LUFS. After editing, beats sit within about 4 ms of the grid when each loop is played three times in a row.

## Listen to these first

- **`echo/loop.wav`**: its glassy lead registers partly as a voice in the vocal check. It is most likely the glass tone the prompt asked for, but confirm there is no sung sound. `drift`, `tideway` and `prism` have brief, weaker readings.
- **`tideway/loop.wav`**: which half of the bar is beat 1 was a close call. The loop is seamless either way.
- **`prism`**: asked for F sharp minor; the take reads closer to E minor.
- **Effects:** start with `sunward-damage`; weak matches are listed under "Second pass".

## Effects

"Peak" is how many milliseconds into the file the loudest point falls. Sources are Freesound's high-quality previews (compressed), because original files need an account login; the licence is the same. Each was trimmed, faded and normalised; no reverb was added.

| File | Seconds | Channels | Peak ms | Source | Author | Licence |
|---|---:|---|---:|---|---|---|
| `shared-blocked.wav` | 0.27 | stereo | 55 | [UI_Cancel](https://freesound.org/people/unfa/sounds/565133/) | unfa | CC0 1.0 |
| `shared-close.wav` | 0.31 | mono | 8 | [Stiff wooden tap](https://freesound.org/people/Raclure/sounds/405550/) | Raclure | CC0 1.0 |
| `shared-collect.2.wav` | 0.8 | stereo | 28 | [Item Pickup](https://freesound.org/people/TreasureSounds/sounds/332629/) | TreasureSounds | CC BY 4.0 |
| `shared-collect.3.wav` | 0.9 | stereo | 55 | [Treasure Chest Reveal](https://freesound.org/people/Qvantor/sounds/878615/) | Qvantor | CC0 1.0 |
| `shared-collect.wav` | 0.9 | mono | 74 | [Item Pickup Chime](https://freesound.org/people/Irolan/sounds/735168/) | Irolan | CC0 1.0 |
| `shared-damage.2.wav` | 1.32 | stereo | 76 | [Sound Design Elements Impact SFX PS 086](https://freesound.org/people/AudioPapkin/sounds/812752/) | AudioPapkin | CC0 1.0 |
| `shared-damage.3.wav` | 1.78 | stereo | 69 | [artninja__custom_rock_impact_sound_pt4_03122026](https://freesound.org/people/Artninja/sounds/847898/) | Artninja | CC BY 4.0 |
| `shared-damage.wav` | 0.89 | mono | 48 | [Heavy Impacts](https://freesound.org/people/Nightflame/sounds/397596/) | Nightflame | CC0 1.0 |
| `shared-heal.wav` | 1.92 | stereo | 246 | [Heal Restore](https://freesound.org/people/Qvantor/sounds/878621/) | Qvantor | CC0 1.0 |
| `shared-loss.wav` | 2.69 | stereo | 1414 | [You failed (game jingle)](https://freesound.org/people/Rolly-SFX/sounds/626260/) | Rolly-SFX | CC0 1.0 |
| `shared-open.wav` | 0.34 | stereo | 8 | [Glass Tap 2](https://freesound.org/people/CJspellsfish/sounds/668383/) | CJspellsfish | CC0 1.0 |
| `shared-pause.wav` | 0.2 | mono | 55 | [beep_down.wav](https://freesound.org/people/paep3nguin/sounds/388047/) | paep3nguin | CC0 1.0 |
| `shared-ready.wav` | 1.12 | mono | 60 | [chime.wav](https://freesound.org/people/hypocore/sounds/164088/) | hypocore | CC0 1.0 |
| `shared-resume.wav` | 0.32 | stereo | 7 | [UI Pop-up Open](https://freesound.org/people/Qvantor/sounds/878253/) | Qvantor | CC0 1.0 |
| `shared-select.wav` | 0.48 | stereo | 123 | [Paper_Flip_04](https://freesound.org/people/Rookster/sounds/615334/) | Rookster | CC0 1.0 |
| `shared-start.wav` | 1.32 | mono | 201 | [Computer Chimes - Notification.aif](https://freesound.org/people/marlonnnnnn/sounds/351879/) | marlonnnnnn | CC0 1.0 |
| `shared-unlock.wav` | 1.89 | stereo | 202 | [Shine Chime](https://freesound.org/people/Qvantor/sounds/879797/) | Qvantor | CC0 1.0 |
| `shared-win.wav` | 4.0 | stereo | 729 | [Success Fanfare Trumpets.mp3](https://freesound.org/people/FunWithSound/sounds/456966/) | FunWithSound | CC0 1.0 |
| `bloom-burst.2.wav` | 3.0 | stereo | 9 | [sharp smashing ice.wav](https://freesound.org/people/cognito%20perceptu/sounds/267573/) | cognito perceptu | CC0 1.0 |
| `bloom-burst.wav` | 3.0 | mono | 8 | [Break Ice](https://freesound.org/people/davilca/sounds/677230/) | davilca | CC0 1.0 |
| `bloom-empty.2.wav` | 0.44 | mono | 9 | [ice break on ice.wav](https://freesound.org/people/itinerantmonk108/sounds/668786/) | itinerantmonk108 | CC0 1.0 |
| `bloom-empty.wav` | 0.43 | stereo | 10 | [Ice Crack 9.wav](https://freesound.org/people/ecfike/sounds/177223/) | ecfike | CC0 1.0 |
| `bloom-facet.2.wav` | 0.26 | stereo | 8 | [4) Glass clinking.WAV](https://freesound.org/people/16FPanskaLipovska_Katerina/sounds/497946/) | 16FPanskaLipovska_Katerina | CC0 1.0 |
| `bloom-facet.3.wav` | 0.35 | mono | 8 | [glass clicks](https://freesound.org/people/arseniiv/sounds/257350/) | arseniiv | CC0 1.0 |
| `bloom-facet.wav` | 0.1 | mono | 8 | [Crystal1](https://freesound.org/people/NoisyRedFox/sounds/734238/) | NoisyRedFox | CC0 1.0 |
| `bloom-flower.2.wav` | 2.0 | stereo | 300 | [Magic Wand Glitter](https://freesound.org/people/qubodup/sounds/211624/) | qubodup | CC0 1.0 |
| `bloom-flower.3.wav` | 2.0 | stereo | 91 | [Sparkly.wav](https://freesound.org/people/opticaillusions/sounds/554312/) | opticaillusions | CC0 1.0 |
| `bloom-flower.wav` | 1.44 | stereo | 8 | [Chime sound](https://freesound.org/people/jgreer/sounds/333629/) | jgreer | CC0 1.0 |
| `bloom-freeze.2.wav` | 1.8 | mono | 16 | [ice grinding cracking freezing designed.wav](https://freesound.org/people/kyles/sounds/452645/) | kyles | CC0 1.0 |
| `bloom-freeze.wav` | 1.65 | stereo | 96 | [Ice Crack 6.wav](https://freesound.org/people/ecfike/sounds/177216/) | ecfike | CC0 1.0 |
| `bloom-inner.wav` | 0.15 | mono | 9 | [Bubble Pop](https://freesound.org/people/TheBuilder15/sounds/411462/) | TheBuilder15 | CC0 1.0 |
| `bloom-outer.wav` | 0.28 | stereo | 59 | [Water Drip](https://freesound.org/people/spanrucker/sounds/466559/) | spanrucker | CC0 1.0 |
| `bloom-relay.wav` | 1.27 | stereo | 301 | [Gliss celtic harp.wav](https://freesound.org/people/SlippinOnSlime/sounds/580694/) | SlippinOnSlime | CC0 1.0 |
| `bloom-seed.2.wav` | 0.48 | stereo | 8 | [marbles - 15cm ceramic bowl - drop into bowl full of ~13mm marbles - 1 ~13mm marble 10.wav](https://freesound.org/people/Anthousai/sounds/448327/) | Anthousai | CC0 1.0 |
| `bloom-seed.3.wav` | 0.2 | stereo | 8 | [marbles - 15cm ceramic bowl - drop into bowl full of ~13mm marbles - 1 ~13mm marble 03.wav](https://freesound.org/people/Anthousai/sounds/448320/) | Anthousai | CC0 1.0 |
| `bloom-seed.4.wav` | 0.32 | stereo | 8 | [marbles - 15cm ceramic bowl - drop into bowl full of ~13mm marbles - 1 ~13mm marble 08.wav](https://freesound.org/people/Anthousai/sounds/448328/) | Anthousai | CC0 1.0 |
| `bloom-seed.wav` | 0.43 | stereo | 8 | [marbles - 15cm ceramic bowl - drop into bowl full of ~13mm marbles - 1 ~13mm marble 12.wav](https://freesound.org/people/Anthousai/sounds/448325/) | Anthousai | CC0 1.0 |
| `bloom-shell.2.wav` | 0.39 | stereo | 17 | [Breaking Ice.mp3](https://freesound.org/people/piermic/sounds/376191/) | piermic | CC0 1.0 |
| `bloom-shell.3.wav` | 0.39 | mono | 4 | [Ice Break With Hand.wav](https://freesound.org/people/Lynx_5969/sounds/422669/) | Lynx_5969 | CC0 1.0 |
| `bloom-shell.wav` | 0.31 | stereo | 31 | [SFX_Destruction_Ice_x04.wav](https://freesound.org/people/Euphrosyyn/sounds/380493/) | Euphrosyyn | CC0 1.0 |
| `bloom-swap.wav` | 0.25 | stereo | 8 | [quartz crystal tapping ceramic plate-004.wav](https://freesound.org/people/CVLTIV8R/sounds/800115/) | CVLTIV8R | CC0 1.0 |
| `courier-burst.2.wav` | 2.45 | stereo | 32 | [EMP Blast](https://freesound.org/people/Qvantor/sounds/881278/) | Qvantor | CC0 1.0 |
| `courier-burst.wav` | 2.5 | stereo | 21 | [Distant Plasma Energy Bursts FX](https://freesound.org/people/CVLTIV8R/sounds/865283/) | CVLTIV8R | CC0 1.0 |
| `courier-counter.2.wav` | 0.6 | stereo | 54 | [Electric Sparks](https://freesound.org/people/mikiko850/sounds/849772/) | mikiko850 | CC BY 4.0 |
| `courier-counter.3.wav` | 0.97 | stereo | 10 | [Welding_1_short_bursts.wav](https://freesound.org/people/ivolipa/sounds/385993/) | ivolipa | CC0 1.0 |
| `courier-counter.wav` | 1.04 | mono | 8 | [Computer Breaking Sound](https://freesound.org/people/thehorriblejoke/sounds/505751/) | thehorriblejoke | CC0 1.0 |
| `courier-critical.2.wav` | 2.99 | stereo | 15 | [Computer Destruction Rattle And Smash](https://freesound.org/people/IENBA/sounds/883453/) | IENBA | CC0 1.0 |
| `courier-critical.wav` | 3.0 | stereo | 26 | [ELECTRIC LONG BOOMY PUNCH](https://freesound.org/people/ROHHSADOTCOM/sounds/826215/) | ROHHSADOTCOM | CC0 1.0 |
| `courier-damage.2.wav` | 1.79 | stereo | 8 | [Electricity Shock 3 Full](https://freesound.org/people/The-Sacha-Rush/sounds/657802/) | The-Sacha-Rush | CC0 1.0 |
| `courier-damage.3.wav` | 0.4 | mono | 8 | [Taser/High Voltage discharge](https://freesound.org/people/The_Chemical_Workshop/sounds/403252/) | The_Chemical_Workshop | CC0 1.0 |
| `courier-damage.wav` | 1.6 | stereo | 9 | [JacobsLadderSingle1.flac](https://freesound.org/people/Halleck/sounds/19486/) | Halleck | CC BY 4.0 |
| `courier-damage+alarm.2.wav` | 1.5 | mono | 200 | [Alarm/Siren Sound 01](https://freesound.org/people/chungus43A/sounds/610056/) | chungus43A | CC0 1.0 |
| `courier-damage+alarm.wav` | 1.5 | mono | 35 | [JM_AMB_INT_Alarm 01 - Office.wav](https://freesound.org/people/Julien_Matthey/sounds/127857/) | Julien_Matthey | CC0 1.0 |
| `courier-express.wav` | 1.58 | mono | 122 | [Correct Bell](https://freesound.org/people/Fupicat/sounds/538147/) | Fupicat | CC0 1.0 |
| `courier-fade.wav` | 0.85 | mono | 233 | [Energy 2](https://freesound.org/people/BrickDeveloper171/sounds/610283/) | BrickDeveloper171 | CC0 1.0 |
| `courier-foot.2.wav` | 0.32 | mono | 11 | [FPS Footsteps Loop](https://freesound.org/people/qubodup/sounds/816019/) | qubodup | CC0 1.0 |
| `courier-foot.3.wav` | 0.28 | stereo | 10 | [Footsteps on Old Concrete Slabs](https://freesound.org/people/SiriusS19YT/sounds/868548/) | SiriusS19YT | CC0 1.0 |
| `courier-foot.4.wav` | 0.35 | stereo | 9 | [FootstepsConcrete01.wav](https://freesound.org/people/kingof_thelab/sounds/340230/) | kingof_thelab | CC BY 3.0 |
| `courier-foot.wav` | 0.23 | mono | 8 | [Footsteps on concrete](https://freesound.org/people/florianreichelt/sounds/459964/) | florianreichelt | CC0 1.0 |
| `courier-heavy.2.wav` | 1.66 | stereo | 70 | [snd_metal_smash.wav](https://freesound.org/people/gristi/sounds/562198/) | gristi | CC0 1.0 |
| `courier-heavy.wav` | 1.38 | stereo | 44 | [Halleck_and_artninja_metal_hollow_bang_with_rattle_sound](https://freesound.org/people/Artninja/sounds/742994/) | Artninja | CC BY 4.0 |
| `courier-land.2.wav` | 0.25 | mono | 21 | [Landing On The Ground (3)](https://freesound.org/people/SoundDesignForYou/sounds/646659/) | SoundDesignForYou | CC0 1.0 |
| `courier-land.3.wav` | 0.13 | mono | 27 | [jump_asphalt_01 footstep](https://freesound.org/people/m7med807/sounds/792765/) | m7med807 | CC BY 4.0 |
| `courier-land.wav` | 0.7 | mono | 33 | [Jumping Over Object While Hiking](https://freesound.org/people/Yoyodaman234/sounds/349081/) | Yoyodaman234 | CC0 1.0 |
| `courier-launch.2.wav` | 0.59 | stereo | 12 | [toy_cannon_shot.wav](https://freesound.org/people/ReadeOnly/sounds/186950/) | ReadeOnly | CC0 1.0 |
| `courier-launch.wav` | 1.39 | stereo | 20 | [Gun / Cannon / Explosion](https://freesound.org/people/SamsterBirdies/sounds/580040/) | SamsterBirdies | CC0 1.0 |
| `courier-map.wav` | 0.64 | mono | 121 | [Sonar sweep beep](https://freesound.org/people/SamsterBirdies/sounds/371178/) | SamsterBirdies | CC0 1.0 |
| `courier-parcel.2.wav` | 0.7 | mono | 74 | [Item Pickup Chime](https://freesound.org/people/Irolan/sounds/735168/) | Irolan | CC0 1.0 |
| `courier-parcel.3.wav` | 0.23 | stereo | 45 | [Game Pickup](https://freesound.org/people/IENBA/sounds/698768/) | IENBA | CC0 1.0 |
| `courier-parcel.4.wav` | 0.7 | stereo | 28 | [Item Pickup](https://freesound.org/people/TreasureSounds/sounds/332629/) | TreasureSounds | CC BY 4.0 |
| `courier-parcel.wav` | 0.15 | mono | 3 | [item-pickup-v2.wav](https://freesound.org/people/DeltaCode/sounds/678385/) | DeltaCode | CC0 1.0 |
| `courier-pulse.2.wav` | 1.18 | mono | 36 | [Explosion and Shockwave 1](https://freesound.org/people/qubodup/sounds/855245/) | qubodup | CC0 1.0 |
| `courier-pulse.3.wav` | 2.0 | stereo | 28 | [Powerful impact](https://freesound.org/people/nicorico_120/sounds/855910/) | nicorico_120 | CC0 1.0 |
| `courier-pulse.wav` | 2.0 | stereo | 32 | [EMP Blast](https://freesound.org/people/Qvantor/sounds/881278/) | Qvantor | CC0 1.0 |
| `courier-release.wav` | 0.64 | stereo | 300 | [Laser Sword Turn Off 1.mp3](https://freesound.org/people/RyanKingArt/sounds/591433/) | RyanKingArt | CC0 1.0 |
| `courier-rush.wav` | 1.12 | mono | 12 | [bell-cycle-hit-double.flac](https://freesound.org/people/pbimal/sounds/646761/) | pbimal | CC0 1.0 |
| `courier-turn.wav` | 0.4 | mono | 71 | [flipCard.wav](https://freesound.org/people/Splashdust/sounds/84322/) | Splashdust | CC0 1.0 |
| `courier-vault.wav` | 0.28 | stereo | 31 | [Jacket/Cloth Rustle 9](https://freesound.org/people/brandondelehoy/sounds/494797/) | brandondelehoy | CC0 1.0 |
| `drift-burst.2.wav` | 4.0 | stereo | 84 | [Deep Explosion with Falling Debris](https://freesound.org/people/Robo9418/sounds/841831/) | Robo9418 | CC0 1.0 |
| `drift-burst.3.wav` | 2.38 | mono | 41 | [building_collapse05_loud.wav](https://freesound.org/people/onteca/sounds/197775/) | onteca | CC BY 3.0 |
| `drift-burst.wav` | 4.0 | stereo | 16 | [Big Structure Collision Heard from Inside](https://freesound.org/people/Osvoldon/sounds/653294/) | Osvoldon | CC0 1.0 |
| `drift-burst+debris.2.wav` | 2.08 | stereo | 69 | [Falling scrap metal](https://freesound.org/people/13FPansk%C3%A1_Tolar_David/sounds/378670/) | 13FPanská_Tolar_David | CC0 1.0 |
| `drift-burst+debris.wav` | 4.0 | stereo | 77 | [Scrap metal dropping / crashing](https://freesound.org/people/SamsterBirdies/sounds/587443/) | SamsterBirdies | CC0 1.0 |
| `drift-cast.2.wav` | 0.9 | stereo | 100 | [SFX Electric Actuator 2.mp3](https://freesound.org/people/mpuffenbarger/sounds/683807/) | mpuffenbarger | CC0 1.0 |
| `drift-cast.3.wav` | 0.9 | mono | 80 | [ratchet pulley winch pull metal plastic junk slide rattle.flac](https://freesound.org/people/kyles/sounds/454148/) | kyles | CC0 1.0 |
| `drift-cast.wav` | 0.57 | stereo | 76 | [Whip Sound](https://freesound.org/people/qubodup/sounds/182577/) | qubodup | CC0 1.0 |
| `drift-collect.2.wav` | 0.81 | mono | 8 | [metal hammer clink.wav](https://freesound.org/people/Pagey1969/sounds/566041/) | Pagey1969 | CC0 1.0 |
| `drift-collect.3.wav` | 0.99 | stereo | 26 | [Mein bottle pling](https://freesound.org/people/skylarjulian/sounds/521332/) | skylarjulian | CC0 1.0 |
| `drift-collect.wav` | 0.5 | stereo | 64 | [metal_clank.wav](https://freesound.org/people/vibe_crc/sounds/59317/) | vibe_crc | CC0 1.0 |
| `drift-damage.2.wav` | 2.78 | mono | 20 | [Multiple Pipe Banging Metal Hit Sound Effects](https://freesound.org/people/DanJFilms/sounds/687242/) | DanJFilms | CC0 1.0 |
| `drift-damage.3.wav` | 3.03 | stereo | 4 | [hit - metallic - basketball hoop pipe 02.wav](https://freesound.org/people/Anthousai/sounds/406489/) | Anthousai | CC0 1.0 |
| `drift-damage.4.wav` | 3.5 | mono | 34 | [Metal Impact Railing Hit Deep Reverb 6](https://freesound.org/people/Sheyvan/sounds/570009/) | Sheyvan | CC0 1.0 |
| `drift-damage.wav` | 2.63 | stereo | 9 | [Rest Stop Metal Pole](https://freesound.org/people/yfjesse/sounds/734237/) | yfjesse | CC0 1.0 |
| `drift-damage+ring.2.wav` | 4.0 | mono | 15 | [Metallic ding](https://freesound.org/people/Jendin/sounds/381939/) | Jendin | CC0 1.0 |
| `drift-damage+ring.wav` | 2.82 | stereo | 4 | [hit - metallic - basketball hoop pipe 01.wav](https://freesound.org/people/Anthousai/sounds/406490/) | Anthousai | CC0 1.0 |
| `drift-gate.2.wav` | 2.5 | mono | 72 | [Sudden Burst of Small Flame](https://freesound.org/people/Saladsounds/sounds/828434/) | Saladsounds | CC0 1.0 |
| `drift-gate.3.wav` | 2.5 | mono | 61 | [in_sauna_3.wav](https://freesound.org/people/elonen/sounds/21067/) | elonen | CC0 1.0 |
| `drift-gate.wav` | 2.5 | stereo | 60 | [spray burst + fire.wav](https://freesound.org/people/Nic3_one/sounds/166550/) | Nic3_one | CC0 1.0 |
| `drift-link.2.wav` | 0.64 | stereo | 0 | [bay door jostle metal-006.wav](https://freesound.org/people/CVLTIV8R/sounds/800132/) | CVLTIV8R | CC0 1.0 |
| `drift-link.3.wav` | 0.48 | stereo | 4 | [clat.wav](https://freesound.org/people/Saltbearer/sounds/533575/) | Saltbearer | CC0 1.0 |
| `drift-link.4.wav` | 1.0 | stereo | 66 | [Metal Hit 2](https://freesound.org/people/nomiqbomi/sounds/578789/) | nomiqbomi | CC0 1.0 |
| `drift-link.wav` | 1.0 | stereo | 15 | [Metal Hit 1](https://freesound.org/people/nomiqbomi/sounds/578790/) | nomiqbomi | CC0 1.0 |
| `drift-magnet.wav` | 1.13 | stereo | 184 | [Sci-Fi Gateway](https://freesound.org/people/Bachsambora/sounds/752034/) | Bachsambora | CC0 1.0 |
| `drift-mine.wav` | 0.22 | stereo | 136 | [Electric zap.wav](https://freesound.org/people/michael_grinnell/sounds/512471/) | michael_grinnell | CC0 1.0 |
| `drift-pass.2.wav` | 0.92 | stereo | 150 | [Whoosh Heavy Spear Hammer Large](https://freesound.org/people/EminYILDIRIM/sounds/540300/) | EminYILDIRIM | CC BY 4.0 |
| `drift-pass.3.wav` | 0.37 | stereo | 88 | [Whoosh - 70cm metal pipe - OS ST 1](https://freesound.org/people/Sadiquecat/sounds/855833/) | Sadiquecat | CC0 1.0 |
| `drift-pass.wav` | 1.3 | stereo | 199 | [Whoosh Deep Heavy](https://freesound.org/people/Qvantor/sounds/877977/) | Qvantor | CC0 1.0 |
| `drift-rock.2.wav` | 0.59 | stereo | 18 | [Concrete Breaks Several Denoised](https://freesound.org/people/loganzsound/sounds/843339/) | loganzsound | CC0 1.0 |
| `drift-rock.3.wav` | 1.8 | stereo | 36 | [Rock Smash](https://freesound.org/people/NeoSpica/sounds/512243/) | NeoSpica | CC0 1.0 |
| `drift-rock.wav` | 1.8 | stereo | 8 | [Foley_Impact_Stones_Strong_Debris_Stereo_DS.wav](https://freesound.org/people/Nox_Sound/sounds/554148/) | Nox_Sound | CC0 1.0 |
| `drift-rush.wav` | 1.41 | mono | 400 | [Nuclear Alarm](https://freesound.org/people/plasterbrain/sounds/242856/) | plasterbrain | CC0 1.0 |
| `drift-strain.2.wav` | 1.01 | stereo | 300 | [Metallic groan long.wav](https://freesound.org/people/Crinkem/sounds/481787/) | Crinkem | CC0 1.0 |
| `drift-strain.wav` | 0.91 | stereo | 33 | [Metalic groan.wav](https://freesound.org/people/Crinkem/sounds/481788/) | Crinkem | CC0 1.0 |
| `drift-unlink.2.wav` | 0.6 | stereo | 11 | [door wood old metal lock spring close turn latch.flac](https://freesound.org/people/kyles/sounds/455752/) | kyles | CC0 1.0 |
| `drift-unlink.3.wav` | 1.0 | mono | 8 | [Wirecutter 2](https://freesound.org/people/Sheyvan/sounds/523292/) | Sheyvan | CC0 1.0 |
| `drift-unlink.wav` | 0.34 | mono | 14 | [Flinging a small metal spring on mic](https://freesound.org/people/cb9382/sounds/877945/) | cb9382 | CC0 1.0 |
| `echo-burst.2.wav` | 3.52 | stereo | 31 | [Metallic Slam (Anvil)](https://freesound.org/people/OOF9/sounds/841804/) | OOF9 | CC0 1.0 |
| `echo-burst.wav` | 4.0 | stereo | 84 | [Deep Explosion with Falling Debris](https://freesound.org/people/Robo9418/sounds/841831/) | Robo9418 | CC0 1.0 |
| `echo-catch.2.wav` | 0.58 | mono | 9 | [Tennis Forehand](https://freesound.org/people/jamesdrake89/sounds/662256/) | jamesdrake89 | CC0 1.0 |
| `echo-catch.3.wav` | 0.24 | mono | 12 | [Tennis Slices 4](https://freesound.org/people/jamesdrake89/sounds/662268/) | jamesdrake89 | CC0 1.0 |
| `echo-catch.4.wav` | 0.27 | stereo | 8 | [Ping Pong - Ball on Table](https://freesound.org/people/el_boss/sounds/628637/) | el_boss | CC0 1.0 |
| `echo-catch.wav` | 0.6 | mono | 10 | [Tennis Serves 3](https://freesound.org/people/jamesdrake89/sounds/662266/) | jamesdrake89 | CC0 1.0 |
| `echo-chip.2.wav` | 1.29 | stereo | 8 | [metal_clang_02.wav](https://freesound.org/people/Department64/sounds/95270/) | Department64 | CC0 1.0 |
| `echo-chip.3.wav` | 0.72 | stereo | 14 | [metal_clang_cut_03.wav](https://freesound.org/people/Department64/sounds/95271/) | Department64 | CC0 1.0 |
| `echo-chip.wav` | 1.4 | stereo | 14 | [metal_clang_01.wav](https://freesound.org/people/Department64/sounds/95269/) | Department64 | CC0 1.0 |
| `echo-damage.2.wav` | 3.5 | stereo | 34 | [DSGNImpt_Deep Cinematic Impact 3_ZAZZ](https://freesound.org/people/zazz.sound.design/sounds/754422/) | zazz.sound.design | CC0 1.0 |
| `echo-damage.3.wav` | 3.5 | stereo | 10 | [DSGNImpt_Deep Cinematic Impact 2_ZAZZ](https://freesound.org/people/zazz.sound.design/sounds/754421/) | zazz.sound.design | CC0 1.0 |
| `echo-damage.4.wav` | 3.5 | stereo | 4 | [Cinematic Boom, Deep Synth Hit Stab](https://freesound.org/people/DanJFilms/sounds/845165/) | DanJFilms | CC0 1.0 |
| `echo-damage.wav` | 3.5 | stereo | 34 | [LASTING DEEP METALLIC BOOM](https://freesound.org/people/ROHHSADOTCOM/sounds/826217/) | ROHHSADOTCOM | CC0 1.0 |
| `echo-early.wav` | 0.64 | mono | 4 | [2022-01-14-crystal-bell-08.flac](https://freesound.org/people/arseniiv/sounds/614832/) | arseniiv | CC0 1.0 |
| `echo-push.wav` | 0.47 | stereo | 141 | [Whoosh Short](https://freesound.org/people/FartCTO/sounds/789840/) | FartCTO | CC0 1.0 |
| `echo-return.2.wav` | 1.4 | stereo | 13 | [Sonar Ping and Echo](https://freesound.org/people/Qvantor/sounds/883529/) | Qvantor | CC0 1.0 |
| `echo-return.3.wav` | 1.4 | stereo | 9 | [Submarine Sonar Pings](https://freesound.org/people/Qvantor/sounds/883526/) | Qvantor | CC0 1.0 |
| `echo-return.wav` | 1.4 | stereo | 16 | [One hit (sonar inspired)](https://freesound.org/people/xkeril/sounds/736851/) | xkeril | CC0 1.0 |
| `echo-rival.wav` | 0.4 | stereo | 4 | [wood block](https://freesound.org/people/thomasjaunism/sounds/218461/) | thomasjaunism | CC0 1.0 |
| `echo-serve.wav` | 0.64 | mono | 21 | [Twang_16.wav](https://freesound.org/people/deleted_user_2104797/sounds/148965/) | deleted_user_2104797 | CC0 1.0 |
| `echo-slow.wav` | 1.44 | stereo | 201 | [SFX Reverse time](https://freesound.org/people/xkeril/sounds/715070/) | xkeril | CC0 1.0 |
| `echo-spin.wav` | 0.96 | stereo | 726 | [Riser Hit sfx 031.wav](https://freesound.org/people/AudioPapkin/sounds/511874/) | AudioPapkin | CC0 1.0 |
| `echo-wall.2.wav` | 0.6 | stereo | 11 | [bouncing ball small echo.wav](https://freesound.org/people/FartMuffin/sounds/580220/) | FartMuffin | CC0 1.0 |
| `echo-wall.3.wav` | 0.6 | stereo | 27 | [Bouncing Basketball](https://freesound.org/people/DigPro120/sounds/859910/) | DigPro120 | CC0 1.0 |
| `echo-wall.wav` | 0.6 | stereo | 29 | [Basketball Hit Wall.wav](https://freesound.org/people/ecfike/sounds/128698/) | ecfike | CC0 1.0 |
| `orbit-boost.wav` | 2.4 | mono | 182 | [Engine](https://freesound.org/people/TiesWijnen/sounds/413311/) | TiesWijnen | CC0 1.0 |
| `orbit-burst.2.wav` | 2.45 | stereo | 32 | [EMP Blast](https://freesound.org/people/Qvantor/sounds/881278/) | Qvantor | CC0 1.0 |
| `orbit-burst.3.wav` | 3.0 | stereo | 28 | [Powerful impact](https://freesound.org/people/nicorico_120/sounds/855910/) | nicorico_120 | CC0 1.0 |
| `orbit-burst.wav` | 3.0 | stereo | 97 | [World Ender Explosion](https://freesound.org/people/qubodup/sounds/814057/) | qubodup | CC0 1.0 |
| `orbit-critical.2.wav` | 2.4 | stereo | 31 | [Metallic Slam (Anvil)](https://freesound.org/people/OOF9/sounds/841804/) | OOF9 | CC0 1.0 |
| `orbit-critical.3.wav` | 2.4 | mono | 77 | [Metal Door Slam Heavy Reverb 1](https://freesound.org/people/Sheyvan/sounds/570004/) | Sheyvan | CC0 1.0 |
| `orbit-critical.4.wav` | 2.4 | stereo | 27 | [Hit reverb (natural)](https://freesound.org/people/xkeril/sounds/701309/) | xkeril | CC0 1.0 |
| `orbit-critical.wav` | 1.46 | mono | 30 | [Heavy Metal Impact 2](https://freesound.org/people/magnuswaker/sounds/614063/) | magnuswaker | CC0 1.0 |
| `orbit-critical+ring.2.wav` | 2.6 | mono | 8 | [Singing Bowl Hit](https://freesound.org/people/Clearwavsound/sounds/541036/) | Clearwavsound | CC BY 3.0 |
| `orbit-critical+ring.3.wav` | 2.6 | mono | 46 | [Hitting hollow metal bollard indoors](https://freesound.org/people/ZireaeltheSwallow/sounds/882373/) | ZireaeltheSwallow | CC0 1.0 |
| `orbit-critical+ring.wav` | 2.6 | stereo | 11 | [Street Sign Gong - 01](https://freesound.org/people/robin.kaf/sounds/711879/) | robin.kaf | CC0 1.0 |
| `orbit-damage.2.wav` | 0.28 | stereo | 25 | [Kick Drum or Punch - car door slam.wav](https://freesound.org/people/diogorusso/sounds/659460/) | diogorusso | CC0 1.0 |
| `orbit-damage.3.wav` | 0.76 | stereo | 114 | [Metal_heavy_punch_with_crunch_and_glass_debris_sounds_08242024](https://freesound.org/people/Artninja/sounds/752072/) | Artninja | CC BY 4.0 |
| `orbit-damage.4.wav` | 1.07 | stereo | 20 | [Junkyard Foley and FX Percs (Metal, Clanks, Scrapes, Bangs, Scrap, and Machines) 16.wav](https://freesound.org/people/CVLTIV8R/sounds/805767/) | CVLTIV8R | CC0 1.0 |
| `orbit-damage.wav` | 2.0 | mono | 16 | [bash plastic bike helmet hit with metal pipe window rattle.flac](https://freesound.org/people/kyles/sounds/453756/) | kyles | CC0 1.0 |
| `orbit-dash.2.wav` | 0.37 | stereo | 97 | [Swish Swipe Short](https://freesound.org/people/Qvantor/sounds/877976/) | Qvantor | CC0 1.0 |
| `orbit-dash.wav` | 0.28 | stereo | 56 | [Swing Woosh](https://freesound.org/people/Jofae/sounds/389590/) | Jofae | CC0 1.0 |
| `orbit-guard.2.wav` | 0.28 | mono | 6 | [Metal Canister Impact Hard](https://freesound.org/people/h2p34/sounds/650573/) | h2p34 | CC0 1.0 |
| `orbit-guard.3.wav` | 0.3 | stereo | 24 | [long-metal-hit-01.wav](https://freesound.org/people/newagesoup/sounds/337832/) | newagesoup | CC0 1.0 |
| `orbit-guard.wav` | 0.8 | stereo | 27 | [small-metal-hit-07.wav](https://freesound.org/people/newagesoup/sounds/337868/) | newagesoup | CC0 1.0 |
| `orbit-heavy.wav` | 1.28 | stereo | 71 | [Short Machine Sound 6 (CC0 mix 2)](https://freesound.org/people/qubodup/sounds/871230/) | qubodup | CC0 1.0 |
| `orbit-kill.2.wav` | 2.55 | mono | 60 | [Heavy bag drop](https://freesound.org/people/IENBA/sounds/545476/) | IENBA | CC BY 4.0 |
| `orbit-kill.3.wav` | 1.1 | stereo | 73 | [Guns & Explosions Album - Metal impact 5.wav](https://freesound.org/people/OGsoundFX/sounds/423117/) | OGsoundFX | CC BY 4.0 |
| `orbit-kill.wav` | 3.0 | stereo | 80 | [Droid falls over (messy).mp3](https://freesound.org/people/J.R.Mythical/sounds/589621/) | J.R.Mythical | CC0 1.0 |
| `orbit-light.wav` | 0.49 | stereo | 253 | [10_UI_Game_Error_SFX](https://freesound.org/people/SignatureSoundsOrg/sounds/869275/) | SignatureSoundsOrg | CC0 1.0 |
| `orbit-miss.2.wav` | 0.8 | stereo | 150 | [Whoosh.wav](https://freesound.org/people/crackles04/sounds/369698/) | crackles04 | CC0 1.0 |
| `orbit-miss.wav` | 0.8 | stereo | 111 | [Hard Swing 1](https://freesound.org/people/magnuswaker/sounds/523230/) | magnuswaker | CC0 1.0 |
| `orbit-parry.2.wav` | 1.5 | stereo | 4 | [Metal_Sword_Parry_Impact_Hit_4](https://freesound.org/people/chungkury/sounds/760636/) | chungkury | CC0 1.0 |
| `orbit-parry.3.wav` | 1.5 | stereo | 4 | [Metal_Sword_Parry_Impact_Hit_1](https://freesound.org/people/chungkury/sounds/760633/) | chungkury | CC0 1.0 |
| `orbit-parry.4.wav` | 0.59 | mono | 35 | [Sword hit (low metal)](https://freesound.org/people/xkeril/sounds/815763/) | xkeril | CC0 1.0 |
| `orbit-parry.wav` | 1.5 | stereo | 57 | [SwordClash.wav](https://freesound.org/people/Amaiguri/sounds/518992/) | Amaiguri | CC0 1.0 |
| `orbit-perfect.wav` | 0.95 | mono | 117 | [Small Bell](https://freesound.org/people/steffcaffrey/sounds/452371/) | steffcaffrey | CC0 1.0 |
| `orbit-punch.2.wav` | 0.55 | stereo | 47 | [Combat Punch Metal Armor](https://freesound.org/people/EminYILDIRIM/sounds/545021/) | EminYILDIRIM | CC BY 4.0 |
| `orbit-punch.3.wav` | 0.67 | stereo | 39 | [Hollow_metal_bang_sound_03.mp3](https://freesound.org/people/Artninja/sounds/699996/) | Artninja | CC BY 4.0 |
| `orbit-punch.4.wav` | 0.65 | stereo | 43 | [Custom_Heavy_intense_punches_or_kicking_sounds_11152024](https://freesound.org/people/Artninja/sounds/768327/) | Artninja | CC BY 4.0 |
| `orbit-punch.wav` | 0.58 | stereo | 58 | [Metal Gauntlet Punch 4](https://freesound.org/people/Hoggington/sounds/536258/) | Hoggington | CC0 1.0 |
| `orbit-round.2.wav` | 1.85 | stereo | 41 | [SFX_RingBellFight](https://freesound.org/people/Omiranda14/sounds/786657/) | Omiranda14 | CC BY 4.0 |
| `orbit-round.wav` | 3.0 | mono | 52 | [Boxing Bell 1.wav](https://freesound.org/people/Benboncan/sounds/66952/) | Benboncan | CC BY 4.0 |
| `orbit-shell.2.wav` | 2.4 | stereo | 79 | [Bucket_Of_Scrap_Metal_Rattles.wav](https://freesound.org/people/mickyman5000/sounds/340537/) | mickyman5000 | CC0 1.0 |
| `orbit-shell.wav` | 1.66 | stereo | 70 | [snd_metal_smash.wav](https://freesound.org/people/gristi/sounds/562198/) | gristi | CC0 1.0 |
| `orbit-strain.wav` | 1.39 | stereo | 300 | [Short Machine Sound 7 (CC0 mix 3)](https://freesound.org/people/qubodup/sounds/871231/) | qubodup | CC0 1.0 |
| `orbit-swing.2.wav` | 0.44 | stereo | 61 | [Double Whoosh](https://freesound.org/people/qubodup/sounds/60028/) | qubodup | CC0 1.0 |
| `orbit-swing.3.wav` | 0.44 | stereo | 50 | [Double Whoosh 2](https://freesound.org/people/qubodup/sounds/60025/) | qubodup | CC0 1.0 |
| `orbit-swing.4.wav` | 0.21 | mono | 61 | [Swinging staff whoosh (strong) 02.wav](https://freesound.org/people/Nightflame/sounds/422504/) | Nightflame | CC0 1.0 |
| `orbit-swing.wav` | 0.45 | stereo | 43 | [13th Whoosh Swing Sound](https://freesound.org/people/qubodup/sounds/60000/) | qubodup | CC0 1.0 |
| `prism-burst.2.wav` | 3.31 | stereo | 52 | [big smash with glass break.wav](https://freesound.org/people/drewkelly/sounds/171996/) | drewkelly | CC0 1.0 |
| `prism-burst.3.wav` | 2.39 | stereo | 6 | [Fluorescent Lightbulb Break.wav](https://freesound.org/people/sandb1ns/sounds/558969/) | sandb1ns | CC0 1.0 |
| `prism-burst.wav` | 1.88 | stereo | 67 | [Shattering Chandelier.mp3](https://freesound.org/people/matt_ratz/sounds/541601/) | matt_ratz | CC0 1.0 |
| `prism-burst+shards.2.wav` | 1.55 | stereo | 15 | [neon tube smash explode shatter glass debris.flac](https://freesound.org/people/kyles/sounds/453499/) | kyles | CC0 1.0 |
| `prism-burst+shards.wav` | 3.13 | stereo | 8 | [Glass.wav](https://freesound.org/people/oldestmillennial/sounds/538208/) | oldestmillennial | CC BY 3.0 |
| `prism-chip.2.wav` | 0.9 | mono | 14 | [Glass_Shards_Impact_05](https://freesound.org/people/BlondPanda/sounds/778608/) | BlondPanda | CC0 1.0 |
| `prism-chip.3.wav` | 0.2 | stereo | 9 | [glass_shard_bounce_3.ogg](https://freesound.org/people/C_Rogers/sounds/203380/) | C_Rogers | CC0 1.0 |
| `prism-chip.wav` | 0.35 | mono | 33 | [Glass_Shards_Impact_03](https://freesound.org/people/BlondPanda/sounds/778606/) | BlondPanda | CC0 1.0 |
| `prism-core.2.wav` | 2.0 | stereo | 4 | [crystal frappe-doux resonnance-fa.wav](https://freesound.org/people/barkenov/sounds/148103/) | barkenov | CC0 1.0 |
| `prism-core.3.wav` | 2.0 | stereo | 8 | [Wine Glass Tuned To 400Hz](https://freesound.org/people/Kinoton/sounds/352063/) | Kinoton | CC0 1.0 |
| `prism-core.4.wav` | 1.56 | mono | 8 | [Wine Glass Toast Clink](https://freesound.org/people/BennettFilmTeacher/sounds/518598/) | BennettFilmTeacher | CC0 1.0 |
| `prism-core.wav` | 1.7 | stereo | 12 | [snd_fragment_retrieve.wav](https://freesound.org/people/gristi/sounds/562196/) | gristi | CC0 1.0 |
| `prism-dock.wav` | 0.33 | mono | 74 | [Mechanical switch (latch) 02](https://freesound.org/people/xkeril/sounds/815493/) | xkeril | CC0 1.0 |
| `prism-empty.2.wav` | 0.39 | stereo | 10 | [Ceramic clack / glass hit](https://freesound.org/people/SamsterBirdies/sounds/745291/) | SamsterBirdies | CC0 1.0 |
| `prism-empty.3.wav` | 0.7 | mono | 10 | [Glass jar thudding against a wooden table](https://freesound.org/people/ThabzMalik/sounds/767043/) | ThabzMalik | CC0 1.0 |
| `prism-empty.wav` | 0.39 | mono | 4 | [thud pint glass beer down on table wood knock door Vows.flac](https://freesound.org/people/kyles/sounds/454222/) | kyles | CC0 1.0 |
| `prism-facet.2.wav` | 0.35 | mono | 8 | [glass clicks](https://freesound.org/people/arseniiv/sounds/257350/) | arseniiv | CC0 1.0 |
| `prism-facet.3.wav` | 0.34 | mono | 29 | [Wine Glass Bottle Tap](https://freesound.org/people/Foxfire-/sounds/844259/) | Foxfire- | CC0 1.0 |
| `prism-facet.4.wav` | 0.35 | mono | 4 | [small wine glass.wav](https://freesound.org/people/Tairblenn/sounds/549899/) | Tairblenn | CC0 1.0 |
| `prism-facet.wav` | 0.19 | mono | 3 | [Glass Tap.wav](https://freesound.org/people/Unicornaphobist/sounds/262958/) | Unicornaphobist | CC0 1.0 |
| `prism-layer.wav` | 0.49 | mono | 297 | [Servo 2](https://freesound.org/people/JoontheFloof/sounds/740240/) | JoontheFloof | CC0 1.0 |
| `prism-pierce.2.wav` | 0.91 | mono | 13 | [breaking_glass_mirror_Rode_NTG3.wav](https://freesound.org/people/gladkiy/sounds/276938/) | gladkiy | CC0 1.0 |
| `prism-pierce.3.wav` | 0.63 | stereo | 9 | [Glass Smash 3](https://freesound.org/people/magnuswaker/sounds/528260/) | magnuswaker | CC0 1.0 |
| `prism-pierce.wav` | 0.83 | stereo | 24 | [Hard Glass Break 2](https://freesound.org/people/ElevatorFan2020/sounds/861043/) | ElevatorFan2020 | CC0 1.0 |
| `prism-shell.2.wav` | 1.59 | stereo | 16 | [Glass Bottle Breaking](https://freesound.org/people/IENBA/sounds/607910/) | IENBA | CC0 1.0 |
| `prism-shell.3.wav` | 1.16 | stereo | 22 | [glass-explosion_01.ogg](https://freesound.org/people/C_Rogers/sounds/203371/) | C_Rogers | CC0 1.0 |
| `prism-shell.4.wav` | 1.8 | stereo | 8 | [breaking_glass1.wav](https://freesound.org/people/reg7783/sounds/204185/) | reg7783 | CC0 1.0 |
| `prism-shell.5.wav` | 0.76 | stereo | 11 | [glass-shattering_02.ogg](https://freesound.org/people/C_Rogers/sounds/203374/) | C_Rogers | CC0 1.0 |
| `prism-shell.wav` | 0.8 | stereo | 23 | [glass-shattering_05.ogg](https://freesound.org/people/C_Rogers/sounds/203377/) | C_Rogers | CC0 1.0 |
| `rhythm-absorb.2.wav` | 0.85 | stereo | 49 | [Sound Design Elements Impact SFX PS 082](https://freesound.org/people/AudioPapkin/sounds/812748/) | AudioPapkin | CC0 1.0 |
| `rhythm-absorb.wav` | 1.4 | stereo | 99 | [Sound Design Elements Impact SFX PS 089](https://freesound.org/people/AudioPapkin/sounds/814883/) | AudioPapkin | CC0 1.0 |
| `rhythm-combo.wav` | 0.68 | mono | 229 | [8-Bit Coins Collect Triple](https://freesound.org/people/Qvantor/sounds/878309/) | Qvantor | CC0 1.0 |
| `rhythm-count.wav` | 0.12 | mono | 0 | [Woodblock-soft.wav](https://freesound.org/people/hollandm/sounds/692828/) | hollandm | CC0 1.0 |
| `rhythm-drop.2.wav` | 0.3 | stereo | 36 | [Record Scratch #4](https://freesound.org/people/musicvision31/sounds/431777/) | musicvision31 | CC0 1.0 |
| `rhythm-drop.3.wav` | 0.24 | stereo | 11 | [Scratch Sample](https://freesound.org/people/templeofhades/sounds/151822/) | templeofhades | CC0 1.0 |
| `rhythm-drop.4.wav` | 0.17 | stereo | 104 | [Scratch 3x B.wav](https://freesound.org/people/LiftPizzas/sounds/610673/) | LiftPizzas | CC0 1.0 |
| `rhythm-drop.wav` | 0.8 | stereo | 608 | [record_scratch.wav](https://freesound.org/people/simkiott/sounds/43404/) | simkiott | CC0 1.0 |
| `rhythm-exact.2.wav` | 0.8 | stereo | 10 | [TRIANGLE - 2](https://freesound.org/people/SamuelGremaud/sounds/517646/) | SamuelGremaud | CC0 1.0 |
| `rhythm-exact.3.wav` | 0.8 | stereo | 8 | [TRIANGLE - 4](https://freesound.org/people/SamuelGremaud/sounds/517648/) | SamuelGremaud | CC0 1.0 |
| `rhythm-exact.wav` | 0.8 | stereo | 8 | [TRIANGLE - 1](https://freesound.org/people/SamuelGremaud/sounds/517647/) | SamuelGremaud | CC0 1.0 |
| `rhythm-fade.wav` | 1.4 | stereo | 63 | [RECORD_STOP_002.aif](https://freesound.org/people/G_M_D_THREE/sounds/454718/) | G_M_D_THREE | CC0 1.0 |
| `rhythm-flip.2.wav` | 0.7 | stereo | 150 | [Swishes_9_hill_curve_stronger.wav](https://freesound.org/people/videofueralle/sounds/614169/) | videofueralle | CC0 1.0 |
| `rhythm-flip.wav` | 0.7 | stereo | 153 | [SWSH_Swish Of Heavy Stick.Artificial 1_EM](https://freesound.org/people/newlocknew/sounds/794818/) | newlocknew | CC0 1.0 |
| `rhythm-good.2.wav` | 0.22 | stereo | 9 | [HandClap1.wav](https://freesound.org/people/Landau00/sounds/463687/) | Landau00 | CC0 1.0 |
| `rhythm-good.3.wav` | 0.24 | stereo | 8 | [HandClap5.wav](https://freesound.org/people/Landau00/sounds/463688/) | Landau00 | CC0 1.0 |
| `rhythm-good.4.wav` | 0.29 | stereo | 1 | [Clap-12.wav](https://freesound.org/people/Sorinious_Genious/sounds/561106/) | Sorinious_Genious | CC0 1.0 |
| `rhythm-good.wav` | 0.24 | stereo | 8 | [HandClap3.wav](https://freesound.org/people/Landau00/sounds/463685/) | Landau00 | CC0 1.0 |
| `rhythm-hold.wav` | 0.96 | stereo | 95 | [Magic Wand Sparkle](https://freesound.org/people/Qvantor/sounds/880766/) | Qvantor | CC0 1.0 |
| `rhythm-protect.wav` | 0.8 | mono | 123 | [Shimmering Sound](https://freesound.org/people/IndyArts/sounds/777578/) | IndyArts | CC0 1.0 |
| `rhythm-sustain.wav` | 1.28 | stereo | 196 | [Success Vibraphone Triad](https://freesound.org/people/Qvantor/sounds/878602/) | Qvantor | CC0 1.0 |
| `starfall-boost.2.wav` | 2.5 | stereo | 23 | [Rocket Launch Boost and Burning (Version B)](https://freesound.org/people/TheLittleCrow/sounds/774270/) | TheLittleCrow | CC0 1.0 |
| `starfall-boost.wav` | 2.5 | stereo | 76 | [Afterburner](https://freesound.org/people/TiesWijnen/sounds/413312/) | TiesWijnen | CC0 1.0 |
| `starfall-brake.wav` | 1.12 | stereo | 412 | [Train Air Brake 01.wav](https://freesound.org/people/totalcult/sounds/388568/) | totalcult | CC0 1.0 |
| `starfall-burst.2.wav` | 4.0 | stereo | 6 | [Huge Explosion](https://freesound.org/people/unfa/sounds/259300/) | unfa | CC0 1.0 |
| `starfall-burst.3.wav` | 4.0 | stereo | 9 | [massive explosion](https://freesound.org/people/Hugofski/sounds/177556/) | Hugofski | CC0 1.0 |
| `starfall-burst.wav` | 4.0 | stereo | 4 | [Massive Explosion](https://freesound.org/people/qubodup/sounds/741175/) | qubodup | CC0 1.0 |
| `starfall-burst+rumble.2.wav` | 4.0 | stereo | 74 | [Big Far Explosion](https://freesound.org/people/unfa/sounds/156500/) | unfa | CC0 1.0 |
| `starfall-burst+rumble.wav` | 4.0 | stereo | 31 | [Broken Sci-fi Reactor Core, Vibrating Metal, Deep Rumble, Sparking Glitches](https://freesound.org/people/bassimat/sounds/853573/) | bassimat | CC0 1.0 |
| `starfall-chip.2.wav` | 0.4 | stereo | 22 | [ricochet.mp3](https://freesound.org/people/cedarstudios/sounds/148840/) | cedarstudios | CC0 1.0 |
| `starfall-chip.3.wav` | 0.79 | stereo | 8 | [.22 ricochet.mp3](https://freesound.org/people/cedarstudios/sounds/148827/) | cedarstudios | CC0 1.0 |
| `starfall-chip.4.wav` | 0.76 | stereo | 56 | [BLLTBy_Bullet Fly By with Ricochet x 4](https://freesound.org/people/harrisonlace/sounds/886465/) | harrisonlace | CC0 1.0 |
| `starfall-chip.wav` | 0.45 | stereo | 7 | [Ricochet 2.wav](https://freesound.org/people/morganpurkis/sounds/392975/) | morganpurkis | CC0 1.0 |
| `starfall-critical.2.wav` | 2.53 | stereo | 58 | [missile-explosion.ogg](https://freesound.org/people/jorgerosa/sounds/458664/) | jorgerosa | CC0 1.0 |
| `starfall-critical.wav` | 2.35 | stereo | 63 | [Bang/Explosion Metallic](https://freesound.org/people/Werra/sounds/244394/) | Werra | CC0 1.0 |
| `starfall-damage.2.wav` | 2.5 | stereo | 21 | [Sci-Fi Impact](https://freesound.org/people/Kierham/sounds/646831/) | Kierham | CC0 1.0 |
| `starfall-damage.3.wav` | 2.43 | stereo | 2 | [Explosion in a can](https://freesound.org/people/SamsterBirdies/sounds/587887/) | SamsterBirdies | CC0 1.0 |
| `starfall-damage.4.wav` | 2.5 | mono | 34 | [Metal Impact Railing Hit Deep Reverb 6](https://freesound.org/people/Sheyvan/sounds/570009/) | Sheyvan | CC0 1.0 |
| `starfall-damage.wav` | 2.5 | stereo | 16 | [Big Structure Collision Heard from Inside](https://freesound.org/people/Osvoldon/sounds/653294/) | Osvoldon | CC0 1.0 |
| `starfall-damage+alarm.2.wav` | 0.53 | mono | 100 | [Exited Altitude Warn](https://freesound.org/people/KIZILSUNGUR/sounds/203540/) | KIZILSUNGUR | CC0 1.0 |
| `starfall-damage+alarm.wav` | 1.4 | stereo | 250 | [Sci-Fi Alarm](https://freesound.org/people/Daleonfire/sounds/559476/) | Daleonfire | CC0 1.0 |
| `starfall-damage+rattle.2.wav` | 1.6 | stereo | 12 | [chains rattling.wav](https://freesound.org/people/simosco/sounds/235534/) | simosco | CC0 1.0 |
| `starfall-damage+rattle.wav` | 1.58 | stereo | 49 | [Metal Glass Objects Rattling 2.aif](https://freesound.org/people/RutgerMuller/sounds/104357/) | RutgerMuller | CC0 1.0 |
| `starfall-dash.2.wav` | 1.14 | stereo | 120 | [Whoosh Fast Pass-By](https://freesound.org/people/Qvantor/sounds/877978/) | Qvantor | CC0 1.0 |
| `starfall-dash.3.wav` | 0.22 | stereo | 32 | [quick woosh](https://freesound.org/people/florianreichelt/sounds/683101/) | florianreichelt | CC0 1.0 |
| `starfall-dash.wav` | 1.2 | stereo | 120 | [Deep Whoosh #6](https://freesound.org/people/Kinoton/sounds/558826/) | Kinoton | CC0 1.0 |
| `starfall-fire.2.wav` | 0.6 | stereo | 10 | [Retro Laser Blaster 1_3](https://freesound.org/people/Joao_Janz/sounds/478329/) | Joao_Janz | CC0 1.0 |
| `starfall-fire.3.wav` | 0.6 | stereo | 11 | [Retro Laser Blaster 1_4](https://freesound.org/people/Joao_Janz/sounds/478330/) | Joao_Janz | CC0 1.0 |
| `starfall-fire.4.wav` | 0.6 | stereo | 46 | [SciFi Gun - Mega Charge Cannon](https://freesound.org/people/dpren/sounds/440147/) | dpren | CC0 1.0 |
| `starfall-fire.wav` | 0.6 | stereo | 15 | [retro laser shot](https://freesound.org/people/rubberduck9999/sounds/676322/) | rubberduck9999 | CC0 1.0 |
| `starfall-gate.wav` | 0.87 | mono | 116 | [Achievement sound 1.m4a](https://freesound.org/people/Indian_gamer2005/sounds/548434/) | Indian_gamer2005 | CC0 1.0 |
| `starfall-guard.2.wav` | 0.49 | stereo | 58 | [Sound Design Elements Impact SFX PS 083](https://freesound.org/people/AudioPapkin/sounds/812749/) | AudioPapkin | CC0 1.0 |
| `starfall-guard.wav` | 0.85 | stereo | 49 | [Sound Design Elements Impact SFX PS 082](https://freesound.org/people/AudioPapkin/sounds/812748/) | AudioPapkin | CC0 1.0 |
| `starfall-heavy.2.wav` | 3.5 | stereo | 147 | [Deep Horn](https://freesound.org/people/Vendarro/sounds/328541/) | Vendarro | CC0 1.0 |
| `starfall-heavy.wav` | 2.76 | stereo | 31 | [Inception Horn](https://freesound.org/people/Kubatko/sounds/196584/) | Kubatko | CC0 1.0 |
| `starfall-kill.2.wav` | 2.22 | stereo | 37 | [spaceexplosion.wav](https://freesound.org/people/ddragonpearl/sounds/463350/) | ddragonpearl | CC0 1.0 |
| `starfall-kill.3.wav` | 3.0 | stereo | 28 | [Explosion 1.wav](https://freesound.org/people/Deganoth/sounds/165911/) | Deganoth | CC0 1.0 |
| `starfall-kill.4.wav` | 3.0 | stereo | 97 | [World Ender Explosion](https://freesound.org/people/qubodup/sounds/814057/) | qubodup | CC0 1.0 |
| `starfall-kill.5.wav` | 2.73 | stereo | 5 | [explosion.wav](https://freesound.org/people/IdkMrGarcia/sounds/446625/) | IdkMrGarcia | CC0 1.0 |
| `starfall-kill.wav` | 3.0 | stereo | 75 | [Sci-Fi_Explosion_1.wav](https://freesound.org/people/Anomaex/sounds/490255/) | Anomaex | CC0 1.0 |
| `starfall-kill+debris.2.wav` | 2.5 | stereo | 14 | [Heavy explosion in forest debris tree falling.flac](https://freesound.org/people/wyskoj/sounds/530163/) | wyskoj | CC0 1.0 |
| `starfall-kill+debris.3.wav` | 2.5 | stereo | 116 | [Guns & Explosions Album - Computer explosion 6 - Alarm.wav](https://freesound.org/people/OGsoundFX/sounds/423112/) | OGsoundFX | CC BY 4.0 |
| `starfall-kill+debris.wav` | 2.5 | stereo | 39 | [Explosion_Debris_Short_Stereo.wav](https://freesound.org/people/Nox_Sound/sounds/560510/) | Nox_Sound | CC0 1.0 |
| `starfall-lock.wav` | 0.8 | stereo | 506 | [Target Acquired Lock Beeps](https://freesound.org/people/Qvantor/sounds/883522/) | Qvantor | CC0 1.0 |
| `starfall-pass.2.wav` | 1.5 | stereo | 250 | [Comet, Asteroid or Rocket](https://freesound.org/people/IENBA/sounds/698696/) | IENBA | CC0 1.0 |
| `starfall-pass.3.wav` | 1.5 | stereo | 403 | [CP_Sci-Fi Ship Pass 01.aif](https://freesound.org/people/stewdio2003/sounds/238372/) | stewdio2003 | CC0 1.0 |
| `starfall-pass.wav` | 1.5 | stereo | 513 | [Spaceship Fly-by, A](https://freesound.org/people/InspectorJ/sounds/397948/) | InspectorJ | CC BY 4.0 |
| `starfall-pierce.2.wav` | 1.08 | mono | 45 | [S10-14 Heavy metal objets crashing on stone floor; 3 takes.wav](https://freesound.org/people/craigsmith/sounds/675461/) | craigsmith | CC0 1.0 |
| `starfall-pierce.wav` | 1.48 | stereo | 77 | [Scrap metal dropping / crashing](https://freesound.org/people/SamsterBirdies/sounds/587443/) | SamsterBirdies | CC0 1.0 |
| `starfall-radio.wav` | 2.0 | stereo | 500 | [UFO Takeoff](https://freesound.org/people/Qvantor/sounds/883867/) | Qvantor | CC0 1.0 |
| `starfall-release.wav` | 0.48 | mono | 86 | [Blip 6](https://freesound.org/people/deleted_user_2906614/sounds/262860/) | deleted_user_2906614 | CC0 1.0 |
| `starfall-rock.2.wav` | 1.27 | stereo | 87 | [Concrete SMASH 2](https://freesound.org/people/magnuswaker/sounds/522099/) | magnuswaker | CC0 1.0 |
| `starfall-rock.3.wav` | 2.0 | stereo | 80 | [blast Mining.wav](https://freesound.org/people/WaveAdventurer/sounds/127943/) | WaveAdventurer | CC0 1.0 |
| `starfall-rock.wav` | 2.0 | stereo | 36 | [Rock Smash](https://freesound.org/people/NeoSpica/sounds/512243/) | NeoSpica | CC0 1.0 |
| `starfall-route.wav` | 1.05 | stereo | 55 | [Weapon Power On Ready](https://freesound.org/people/Qvantor/sounds/881267/) | Qvantor | CC0 1.0 |
| `starfall-rush.wav` | 2.0 | stereo | 300 | [Bombers diving.wav](https://freesound.org/people/CGEffex/sounds/96210/) | CGEffex | CC BY 4.0 |
| `starfall-shell.2.wav` | 1.48 | mono | 8 | [Cracking, snapping, and clanging (metal can)](https://freesound.org/people/Ashley12275/sounds/518731/) | Ashley12275 | CC0 1.0 |
| `starfall-shell.wav` | 1.5 | stereo | 70 | [snd_metal_smash.wav](https://freesound.org/people/gristi/sounds/562198/) | gristi | CC0 1.0 |
| `starfall-wave.wav` | 4.0 | stereo | 1734 | [French horn and Timpani Fanfare short](https://freesound.org/people/marlocarlo/sounds/803823/) | marlocarlo | CC0 1.0 |
| `sunward-boost.2.wav` | 2.2 | stereo | 400 | [car_accelerate.wav](https://freesound.org/people/AndrewAlexander/sounds/369048/) | AndrewAlexander | CC0 1.0 |
| `sunward-boost.3.wav` | 2.2 | mono | 108 | [Turbo Spooling and Blow Off.WAV](https://freesound.org/people/EwanPenman11/sounds/659544/) | EwanPenman11 | CC0 1.0 |
| `sunward-boost.wav` | 2.2 | stereo | 400 | [Ferarri 360 Engine revs.aif](https://freesound.org/people/victormalloy/sounds/113187/) | victormalloy | CC0 1.0 |
| `sunward-brake.2.wav` | 2.0 | stereo | 200 | [Car peels off](https://freesound.org/people/therisingorder/sounds/271337/) | therisingorder | CC0 1.0 |
| `sunward-brake.3.wav` | 2.0 | mono | 29 | [AE0091 Volvo 740 GLE handbrake turn 02.flac](https://freesound.org/people/audible-edge/sounds/76805/) | audible-edge | CC0 1.0 |
| `sunward-brake.wav` | 2.0 | mono | 200 | [Nissan Maxima burnout (04-25-2009).wav](https://freesound.org/people/audible-edge/sounds/71740/) | audible-edge | CC0 1.0 |
| `sunward-combo.2.wav` | 0.39 | stereo | 86 | [Bouncing Power Up 1_2](https://freesound.org/people/Joao_Janz/sounds/478337/) | Joao_Janz | CC0 1.0 |
| `sunward-combo.3.wav` | 0.9 | stereo | 84 | [Bouncing Power Up 1_1](https://freesound.org/people/Joao_Janz/sounds/478338/) | Joao_Janz | CC0 1.0 |
| `sunward-combo.wav` | 0.44 | stereo | 34 | [Bouncing Power Up 1_3](https://freesound.org/people/Joao_Janz/sounds/478336/) | Joao_Janz | CC0 1.0 |
| `sunward-cyan.2.wav` | 0.71 | stereo | 48 | [Bright Synth Ping / UI Bell Tone](https://freesound.org/people/subquire/sounds/833599/) | subquire | CC BY 4.0 |
| `sunward-cyan.3.wav` | 1.0 | mono | 5 | [Fm bell synth 02.wav](https://freesound.org/people/.Andre_Onate/sounds/484665/) | .Andre_Onate | CC0 1.0 |
| `sunward-cyan.wav` | 0.94 | stereo | 51 | [FS1R _ Furry Bell _ C5](https://freesound.org/people/voxlab/sounds/750370/) | voxlab | CC0 1.0 |
| `sunward-damage.2.wav` | 2.3 | mono | 98 | [Car Crash (with Glass)](https://freesound.org/people/magnuswaker/sounds/592388/) | magnuswaker | CC0 1.0 |
| `sunward-damage.3.wav` | 3.5 | stereo | 34 | [THE CRASH.wav](https://freesound.org/people/sandyrb/sounds/95078/) | sandyrb | CC BY 4.0 |
| `sunward-damage.4.wav` | 3.14 | stereo | 41 | [Car Crash](https://freesound.org/people/AUDACITIER/sounds/628263/) | AUDACITIER | CC BY 4.0 |
| `sunward-damage.5.wav` | 3.05 | mono | 38 | [Car Crash_EXT.wav](https://freesound.org/people/PauliusI/sounds/346299/) | PauliusI | CC0 1.0 |
| `sunward-damage.6.wav` | 3.28 | mono | 8 | [G26-16-Truck Crash into Car.wav](https://freesound.org/people/craigsmith/sounds/438335/) | craigsmith | CC0 1.0 |
| `sunward-damage.wav` | 3.07 | stereo | 34 | [Car Crash](https://freesound.org/people/squareal/sounds/237375/) | squareal | CC0 1.0 |
| `sunward-damage+debris.2.wav` | 2.74 | mono | 8 | [Small Hollow Metal Cylinder Impact and Roll](https://freesound.org/people/loganzsound/sounds/850723/) | loganzsound | CC0 1.0 |
| `sunward-damage+debris.3.wav` | 3.0 | mono | 27 | [S36-08 Car crash metal sweetener.wav](https://freesound.org/people/craigsmith/sounds/675469/) | craigsmith | CC0 1.0 |
| `sunward-damage+debris.wav` | 3.0 | stereo | 77 | [Scrap metal dropping / crashing](https://freesound.org/people/SamsterBirdies/sounds/587443/) | SamsterBirdies | CC0 1.0 |
| `sunward-damage+glass.2.wav` | 2.5 | stereo | 49 | [Window breaking.MP3](https://freesound.org/people/m1a2t3z4/sounds/112213/) | m1a2t3z4 | CC0 1.0 |
| `sunward-damage+glass.3.wav` | 2.36 | stereo | 43 | [Break Mirror003.wav](https://freesound.org/people/Tetrisrocker/sounds/522228/) | Tetrisrocker | CC0 1.0 |
| `sunward-damage+glass.wav` | 1.26 | stereo | 12 | [Glass Smash.wav](https://freesound.org/people/chewiesmissus/sounds/244238/) | chewiesmissus | CC0 1.0 |
| `sunward-damage+skid.2.wav` | 1.6 | stereo | 120 | [(SFX) car screech 2](https://freesound.org/people/waveplaySFX/sounds/233558/) | waveplaySFX | CC0 1.0 |
| `sunward-damage+skid.3.wav` | 1.6 | mono | 29 | [AE0091 Volvo 740 GLE handbrake turn 02.flac](https://freesound.org/people/audible-edge/sounds/76805/) | audible-edge | CC0 1.0 |
| `sunward-damage+skid.wav` | 1.6 | stereo | 120 | [Tires Squeaking.aif](https://freesound.org/people/RutgerMuller/sounds/104026/) | RutgerMuller | CC0 1.0 |
| `sunward-drop.2.wav` | 1.06 | stereo | 60 | [Bus, Air Brake, A.wav](https://freesound.org/people/InspectorJ/sounds/361546/) | InspectorJ | CC BY 4.0 |
| `sunward-drop.3.wav` | 1.2 | mono | 80 | [Air (or steam) pressure release](https://freesound.org/people/brunoboselli/sounds/457294/) | brunoboselli | CC0 1.0 |
| `sunward-drop.wav` | 1.2 | stereo | 40 | [air_brakes_loud_fade_out.wav](https://freesound.org/people/rabbydaw/sounds/504865/) | rabbydaw | CC0 1.0 |
| `sunward-gold.2.wav` | 1.2 | stereo | 5 | [Service Bell Ding](https://freesound.org/people/Qvantor/sounds/879808/) | Qvantor | CC0 1.0 |
| `sunward-gold.3.wav` | 1.2 | mono | 8 | [Ringing bell - happy.wav](https://freesound.org/people/domrodrig/sounds/116779/) | domrodrig | CC0 1.0 |
| `sunward-gold.wav` | 1.2 | stereo | 23 | [Bright Bell](https://freesound.org/people/Qvantor/sounds/879796/) | Qvantor | CC0 1.0 |
| `sunward-pass.2.wav` | 2.2 | stereo | 250 | [Car race, Nordschleife, VLN, single car passing by](https://freesound.org/people/Dominik_W/sounds/350674/) | Dominik_W | CC0 1.0 |
| `sunward-pass.3.wav` | 2.2 | stereo | 250 | [zolder mercedes W125 4.wav](https://freesound.org/people/NickPeeters/sounds/78088/) | NickPeeters | CC0 1.0 |
| `sunward-pass.4.wav` | 2.2 | stereo | 248 | [f1_07_fuji_300r.wav](https://freesound.org/people/Heigh-hoo/sounds/41854/) | Heigh-hoo | CC0 1.0 |
| `sunward-pass.wav` | 2.2 | stereo | 246 | [Goodwood Trackday flybys.wav](https://freesound.org/people/richwise/sounds/444879/) | richwise | CC0 1.0 |
| `sunward-perfect.2.wav` | 1.4 | stereo | 70 | [success_bell](https://freesound.org/people/MLaudio/sounds/511484/) | MLaudio | CC0 1.0 |
| `sunward-perfect.wav` | 1.4 | stereo | 390 | [Level Up Synth](https://freesound.org/people/Qvantor/sounds/878596/) | Qvantor | CC0 1.0 |
| `sunward-radio.2.wav` | 0.8 | stereo | 200 | [Radio FM search tuning whistling pulsating](https://freesound.org/people/Nimlos/sounds/432812/) | Nimlos | CC0 1.0 |
| `sunward-radio.3.wav` | 0.8 | stereo | 150 | [AM Tuning.wav](https://freesound.org/people/NobodyYouKnowOf/sounds/261873/) | NobodyYouKnowOf | CC0 1.0 |
| `sunward-radio.wav` | 0.8 | stereo | 0 | [Radio tuning-static-interference](https://freesound.org/people/quantumriver/sounds/552160/) | quantumriver | CC0 1.0 |
| `sunward-rival.2.wav` | 1.0 | stereo | 51 | [small-metal-hit-06.wav](https://freesound.org/people/newagesoup/sounds/337869/) | newagesoup | CC0 1.0 |
| `sunward-rival.3.wav` | 1.12 | stereo | 36 | [small-metal-hit-09.wav](https://freesound.org/people/newagesoup/sounds/337870/) | newagesoup | CC0 1.0 |
| `sunward-rival.wav` | 1.8 | stereo | 36 | [med-metal-hit-07.wav](https://freesound.org/people/newagesoup/sounds/337856/) | newagesoup | CC0 1.0 |
| `sunward-rival+scrape.2.wav` | 1.6 | stereo | 12 | [long-metal-scrape-02.wav](https://freesound.org/people/newagesoup/sounds/337830/) | newagesoup | CC0 1.0 |
| `sunward-rival+scrape.3.wav` | 1.09 | stereo | 8 | [med-metal-scrape-02.wav](https://freesound.org/people/newagesoup/sounds/337861/) | newagesoup | CC0 1.0 |
| `sunward-rival+scrape.wav` | 0.85 | mono | 31 | [S36-07 Car crash sweetener; sideswiping fender.wav](https://freesound.org/people/craigsmith/sounds/675470/) | craigsmith | CC0 1.0 |
| `sunward-rush.2.wav` | 2.5 | stereo | 1650 | [Car Engine Revving.WAV](https://freesound.org/people/DigPro120/sounds/558844/) | DigPro120 | CC0 1.0 |
| `sunward-rush.wav` | 1.88 | stereo | 500 | [engine_rev_jump.wav](https://freesound.org/people/RichieMcMullen/sounds/386801/) | RichieMcMullen | CC0 1.0 |
| `sunward-section.wav` | 1.28 | mono | 20 | [Elevator Ping 01](https://freesound.org/people/LilMati/sounds/459349/) | LilMati | CC0 1.0 |
| `tideway-collect.2.wav` | 1.0 | stereo | 9 | [Small Bell](https://freesound.org/people/NachtmahrTV/sounds/553214/) | NachtmahrTV | CC0 1.0 |
| `tideway-collect.wav` | 1.0 | stereo | 9 | [tiny ping.wav](https://freesound.org/people/UlfHubert/sounds/266947/) | UlfHubert | CC0 1.0 |
| `tideway-damage.2.wav` | 1.52 | stereo | 13 | [Heavy Impacts](https://freesound.org/people/RICHERlandTV/sounds/232358/) | RICHERlandTV | CC BY 4.0 |
| `tideway-damage.3.wav` | 0.43 | mono | 27 | [body_hit.wav](https://freesound.org/people/insanity54/sounds/276600/) | insanity54 | CC0 1.0 |
| `tideway-damage.4.wav` | 0.28 | mono | 40 | [Body fall_01.wav](https://freesound.org/people/deleted_user_2104797/sounds/346695/) | deleted_user_2104797 | CC0 1.0 |
| `tideway-damage.wav` | 1.6 | stereo | 36 | [Body Hitting Wooden Door](https://freesound.org/people/FlatHill/sounds/211450/) | FlatHill | CC0 1.0 |
| `tideway-damage+horn.2.wav` | 1.8 | stereo | 264 | [Car Horn sound](https://freesound.org/people/Legnalegna55/sounds/545015/) | Legnalegna55 | CC0 1.0 |
| `tideway-damage+horn.3.wav` | 1.8 | stereo | 100 | [05 Horn.wav](https://freesound.org/people/15HPanska_Ruttner_Jan/sounds/461679/) | 15HPanska_Ruttner_Jan | CC0 1.0 |
| `tideway-damage+horn.wav` | 1.8 | stereo | 200 | [school bus truck int horn honk.flac](https://freesound.org/people/kyles/sounds/451697/) | kyles | CC0 1.0 |
| `tideway-dash.2.wav` | 3.0 | stereo | 403 | [wind 3](https://freesound.org/people/ZIP.Creates/sounds/726314/) | ZIP.Creates | CC0 1.0 |
| `tideway-dash.wav` | 3.0 | stereo | 402 | [wind 2](https://freesound.org/people/ZIP.Creates/sounds/726313/) | ZIP.Creates | CC0 1.0 |
| `tideway-freeze.2.wav` | 0.6 | stereo | 8 | [Ice Crack 7.wav](https://freesound.org/people/ecfike/sounds/177215/) | ecfike | CC0 1.0 |
| `tideway-freeze.wav` | 1.96 | stereo | 8 | [Ice break](https://freesound.org/people/humanoide9000/sounds/329744/) | humanoide9000 | CC0 1.0 |
| `tideway-hop.2.wav` | 0.37 | mono | 8 | [wood_14c_lightshoes_run.wav](https://freesound.org/people/sturmankin/sounds/273400/) | sturmankin | CC0 1.0 |
| `tideway-hop.3.wav` | 0.33 | mono | 9 | [WoodType_1_Footstep_MensDressShoe_.wav](https://freesound.org/people/monte32/sounds/405115/) | monte32 | CC0 1.0 |
| `tideway-hop.4.wav` | 0.37 | stereo | 42 | [Wood step sample 3](https://freesound.org/people/Notarget/sounds/434758/) | Notarget | CC0 1.0 |
| `tideway-hop.wav` | 0.2 | mono | 35 | [WoodType_1_Footstep_MensDressShoe_.wav](https://freesound.org/people/monte32/sounds/405115/) | monte32 | CC0 1.0 |
| `tideway-land.2.wav` | 0.6 | mono | 8 | [Footsteps outdoors wood path squeak.wav](https://freesound.org/people/jedg/sounds/505834/) | jedg | CC0 1.0 |
| `tideway-land.3.wav` | 0.6 | mono | 8 | [Walking footsteps on wood.WAV](https://freesound.org/people/thomasanthony321/sounds/682774/) | thomasanthony321 | CC0 1.0 |
| `tideway-land.4.wav` | 0.23 | mono | 8 | [Running footsteps on wood.WAV](https://freesound.org/people/thomasanthony321/sounds/682772/) | thomasanthony321 | CC0 1.0 |
| `tideway-land.wav` | 0.6 | mono | 11 | [Walking footsteps on wood.WAV](https://freesound.org/people/thomasanthony321/sounds/682774/) | thomasanthony321 | CC0 1.0 |
| `tideway-lantern.wav` | 2.56 | stereo | 664 | [Percussion - C6 (BellTree_Stroke2_v1_Sum.wav)](https://freesound.org/people/sgossner/sounds/373394/) | sgossner | CC0 1.0 |
| `tideway-raft.2.wav` | 0.33 | stereo | 37 | [Planks Clattering](https://freesound.org/people/Fission9/sounds/478238/) | Fission9 | CC0 1.0 |
| `tideway-raft.3.wav` | 0.26 | mono | 21 | [Wood impact Single Plank 3](https://freesound.org/people/Sheyvan/sounds/569723/) | Sheyvan | CC0 1.0 |
| `tideway-raft.4.wav` | 0.22 | mono | 47 | [Walking on wood 3.wav](https://freesound.org/people/Philter137/sounds/195134/) | Philter137 | CC0 1.0 |
| `tideway-raft.wav` | 0.7 | mono | 20 | [Smash Sound Effect / Smash/knock wood](https://freesound.org/people/sukondi/sounds/553886/) | sukondi | CC0 1.0 |
| `tideway-rock.2.wav` | 3.0 | stereo | 23 | [Thunder med crack roll 77mel 190414.flac](https://freesound.org/people/TRP/sounds/574416/) | TRP | CC0 1.0 |
| `tideway-rock.3.wav` | 3.0 | stereo | 39 | [Thunder.at.Azaruja.1st.Aug2003.wav](https://freesound.org/people/joaoespancabacelar/sounds/178632/) | joaoespancabacelar | CC0 1.0 |
| `tideway-rock.wav` | 3.0 | stereo | 21 | [th_loud.wav](https://freesound.org/people/Pingel/sounds/2689/) | Pingel | CC0 1.0 |
| `tideway-strain.2.wav` | 1.4 | stereo | 841 | [wood creaks deep door or ship hull quicker1.flac](https://freesound.org/people/kyles/sounds/452105/) | kyles | CC0 1.0 |
| `tideway-strain.wav` | 1.4 | stereo | 300 | [Creaking Wood 5.wav](https://freesound.org/people/Greg_Surr/sounds/590156/) | Greg_Surr | CC0 1.0 |
| `tideway-thaw.2.wav` | 1.4 | mono | 18 | [Ice Splash 4](https://freesound.org/people/giwake/sounds/666512/) | giwake | CC0 1.0 |
| `tideway-thaw.wav` | 0.7 | stereo | 21 | [Water + ice cube 2](https://freesound.org/people/giddster/sounds/386430/) | giddster | CC0 1.0 |
| `tideway-vault.wav` | 2.0 | stereo | 1039 | [wind.wav](https://freesound.org/people/Ashtalon/sounds/275054/) | Ashtalon | CC0 1.0 |
| `tideway-water.2.wav` | 2.13 | stereo | 116 | [Big Water Splash](https://freesound.org/people/qubodup/sounds/442773/) | qubodup | CC0 1.0 |
| `tideway-water.3.wav` | 3.0 | stereo | 10 | [splash_2.wav](https://freesound.org/people/genel/sounds/482952/) | genel | CC0 1.0 |
| `tideway-water.4.wav` | 2.52 | stereo | 260 | [Rock Splash](https://freesound.org/people/Fission9/sounds/583348/) | Fission9 | CC0 1.0 |
| `tideway-water.wav` | 1.77 | stereo | 41 | [Large Splash](https://freesound.org/people/roboroo/sounds/436792/) | roboroo | CC0 1.0 |
| `tideway-water+bubbles.2.wav` | 2.5 | mono | 300 | [063015 Hydrophone water bubbles 3.wav](https://freesound.org/people/thaighaudio/sounds/349882/) | thaighaudio | CC0 1.0 |
| `tideway-water+bubbles.3.wav` | 2.5 | stereo | 314 | [water_bubbles_in_bottle.wav](https://freesound.org/people/j1987/sounds/335762/) | j1987 | CC0 1.0 |
| `tideway-water+bubbles.wav` | 2.5 | stereo | 300 | [Bubbles popping on the surface of water](https://freesound.org/people/vintage2005/sounds/459582/) | vintage2005 | CC0 1.0 |

## Could not get

- Lossless originals of the effects, for the reason above. The links lead to them.
- Weak or missing effects are listed under "Second pass".
