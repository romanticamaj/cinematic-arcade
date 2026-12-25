# Effects, second pass

The owner listened to the site and said: the effects are poor, a car crash does not sound like a car crash, and the sound field is not big enough. The music is not part of this pass.

What is wrong with the first set, measured:

- All 98 files are mono, cut to well under a second, with the tail trimmed off. Nothing has width or room.
- One generic `shared-damage.wav` (a small metal smash) plays for every hit in all ten games: a car crash in Sunward, a ship hit in Starfall, a punch landing in Redline Orbit, an otter falling in the water.
- One sound per event, so repeats sound like a machine gun of the same file.

The game engine is being rebuilt at the same time (stereo bus, reverb per game, layered playback, sub-bass on big hits, round-robin variations). It needs better raw material from you.

## What to deliver, in `D:\projects\cinematic-arcade\soundtrack\sfx\`

File naming, all WAV, 44.1 or 48 kHz, 16 or 24 bit, **stereo when the source is stereo** (never fold a stereo recording to mono; a mono source stays mono):

- `<prefix>-<event>.wav`: the main sound (replace the existing file when you have a better one).
- `<prefix>-<event>.2.wav`, `.3.wav`, `.4.wav`: alternates of the same event, different recordings or different hits from the same recording. The engine picks one at random each time.
- `<prefix>-<event>+<layer>.wav`: an extra layer that plays together with the main sound, for example `sunward-damage+glass.wav`, `sunward-damage+skid.wav`, `sunward-damage+debris.wav`. A layer name is one lowercase word. Layers may have alternates too (`+glass.2.wav`).

`<prefix>` is the game prefix already in use (`sunward`, `starfall`, `drift`, `courier`, `tideway`, `echo`, `prism`, `bloom`, `orbit`, `rhythm`) or `shared`. `<event>` must be an event name from `soundtrack/cues.json`. A game-specific file overrides the shared one for that game, so `sunward-damage.wav` replaces `shared-damage.wav` in Sunward only.

Keep the natural tail: up to 4 seconds for big impacts and explosions. Trim only dead air before the attack (leave 2 to 5 ms). Peak-normalise to -1 dBFS. Do not add reverb yourself; the engine does that.

Prefer full-quality originals if you can get them; high-quality previews are acceptable when not. CC0 only, or CC-BY with full attribution. Update `soundtrack/CREDITS-AUDIO.md` and the table in `soundtrack/SOUND-NOTES.md` for every file you add or replace.

## Priorities

1. **Every hurt, crash and destruction event, per game, in character.** Read `soundtrack/events.json` for what each event means. At minimum:
   - Sunward (`sunward`): `damage` is a car hitting another car at speed: a heavy metal crunch as the main sound with at least 3 alternates, plus layers `+glass` (windscreen and lamp glass), `+skid` (tyre screech), `+debris` (plastic and metal bits scattering). `rival` is a side-swipe: metal scrape and thud. `brake` is a real tyre skid. `pass` is a real car passing at speed (doppler whoosh, stereo). `boost` is a turbo or engine surge. `drop`, `perfect`, `combo` as the events describe.
   - Starfall (`starfall`): `damage` is a hull hit in a cockpit (deep thud, alarm sting, rattling metal). `kill` is a small ship exploding in space-opera style, at least 4 alternates with a `+debris` layer. `burst` and boss events are big, long explosions with a low rumble tail. Laser `fire` needs 3 alternates.
   - Redline Orbit (`orbit`): `punch` and `critical` are heavy metal-on-metal robot boxing hits with a body thud, 4 alternates each, `critical` with a `+ring` layer (bell or metal ring). `damage` is the player taking that hit. A knockout is a body falling on a metal floor.
   - Drift Foundry (`drift`): `damage` is a small tug hitting steel girders (clang, long metallic ring). Collapse and slag events are heavy industrial crashes.
   - Night Shift (`courier`): `damage` is being caught by a security drone (electric zap plus alarm stab). Counter and stun events are electric and mechanical.
   - Tideway (`tideway`): falling in is a real big water splash with `+bubbles`; being hit by a truck is a blunt thud with a horn; log and plank steps are wood.
   - Echo Rally, Prism Vault, Mineral Bloom, Cloudline: a miss or loss of a life in each game's own material (a deep tunnel boom, glass and crystal breaking, a crystal crack, a record scratch or missed beat).
2. **The most frequent event in each game** (shots, steps, hits, catches, notes): 3 or 4 alternates each, so repetition does not grate.
3. **Width.** Wherever a stereo recording of the right sound exists, choose it over a mono one: passes, whooshes, explosions, splashes, ambiences of impact.

When you are done, write a short section "Second pass" at the top of `soundtrack/SOUND-NOTES.md`: what you replaced, which files are stereo, which events still have a weak match, and anything the engine should know (for example a layer that should start late). Do not touch files outside `soundtrack/`.
