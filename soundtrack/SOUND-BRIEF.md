# Sound brief for the Suno lab session

You are the sound director for Cinematic Arcade, ten original Three.js arcade games in a hand-painted gouache style, published as a static site. Site: https://romanticamaj.github.io/cinematic-arcade/ . Repo: `D:\projects\cinematic-arcade`. The owner asked for the sound of this site to be pushed as far as it can go: Suno music downloads plus free sound effects. **You decide the style.** Another Claude session (the one that wrote this) owns the game code and will wire your files into the games.

## What exists today

- Eleven synthesized loops in `docs/music/<key>.mp3`, defined in `soundtrack/album.json` (title, BPM, seed data). Each is 64 beats long and loops seamlessly: length = 3840 / BPM seconds.
- 98 event sounds synthesized at run time from `soundtrack/cues.json`; their meaning per game is in `soundtrack/events.json`. Read both, and `soundtrack/README.md`, to understand each game's mood and events. `README.md` at the repo root describes every game's acts and bosses.

| key | game | BPM | loop seconds |
|---|---|---:|---:|
| echo | Echo Rally | 84 | 45.71 |
| prism | Prism Vault | 122 | 31.48 |
| starfall | Starfall Meridian | 98 | 39.18 |
| drift | Drift Foundry | 76 | 50.53 |
| courier | Night Shift | 138 | 27.83 |
| tideway | Tideway | 108 | 35.56 |
| sunward | Sunward | 116 | 33.10 |
| coast | Sunward, second radio station | 132 | 29.09 |
| bloom | Mineral Bloom | 88 | 43.64 |
| orbit | Redline Orbit | 142 | 27.04 |
| rhythm | Cloudline | 112 | 34.29 |

## What to deliver, all inside `D:\projects\cinematic-arcade\soundtrack\`

1. **Music** in `soundtrack/suno/<key>/`: for each of the eleven keys, the lossless WAV you picked as the master plus the Suno sidecar JSON (prompt, style, model, clip id, duration). Instrumental only. If you make alternates, keep at most two per key and name the chosen one `master.wav`.
   - Tempo matters. `rhythm` (Cloudline) is a rhythm game whose note chart is locked to **exactly 112 BPM** with beat 1 at time 0; that master must be a steady 112 BPM with no intro rubato, or it cannot be used. For the others, staying near the listed BPM keeps the in-game pulse layers in time; if you deliberately choose another tempo, write the measured BPM in the notes file.
   - Tracks will loop. Prefer pieces with a clean bar-aligned section of 16 or 32 bars and no long fade-in; note in the notes file the bar range you recommend as the loop (start and end seconds).
   - Longer pieces are welcome (boss sections, a result sting, a menu theme): put extras in `soundtrack/suno/extras/` with a clear name.
2. **Sound effects** in `soundtrack/sfx/`: free, properly licensed one-shots (CC0 strongly preferred; CC-BY only with full attribution) for the events in `soundtrack/events.json`, named `<game or shared>-<event>.wav` (for example `shared-win.wav`, `echo-serve.wav`). Short, trimmed, peak-normalised, no clicks at the edges. Cover the shared events first, then each game's signature events.
3. **`soundtrack/SOUND-NOTES.md`**: your style direction and why; a table of every music file (key, title, measured BPM, length, recommended loop points, Suno clip id); a table of every effect (file, event, source URL, author, licence); anything you could not get.
4. **`soundtrack/CREDITS-AUDIO.md`**: the licence and attribution list ready to publish.

## Rules

- Write only under `soundtrack/suno/`, `soundtrack/sfx/`, `soundtrack/SOUND-NOTES.md` and `soundtrack/CREDITS-AUDIO.md`. Do not edit game code, `docs/`, or anything else in this repo, and do not run git commit or push here.
- Original work only: no prompts that name a real artist, song, game or soundtrack to imitate. No vocals, no lyrics.
- Do not put account details, tokens, cookies or email addresses in any file you write here.
- Every effect needs a verifiable source and licence. If you cannot confirm the licence, leave the effect out and list it as missing.
- Keep the total reasonable for a web repo: WAV masters are fine here (they will be encoded to MP3 for the site), but skip anything you would not ship.
- When you finish, or if you are blocked (Suno login, credits, a download that fails), say so plainly in `SOUND-NOTES.md` under a "Status" heading at the top, so the other session can read where things stand.
