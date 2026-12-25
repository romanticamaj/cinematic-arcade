# Visual polish brief

An independent reviewer looked at gameplay captures and called the set "a strong demo, not a polished release". The main reason: flat-shaded or untextured primitives sit in front of rich hand-painted backdrops, and in some games the things the player controls are the smallest, lowest-contrast items on screen. Your job is to fix the defects listed for your games.

## Rules

- Visual changes only. Do not change rules, timing, collision sizes, scoring, input, HUD strings, exported names, `medals`, `feats`, or anything a test reads. If a mesh's size is also its collision size, add visual children instead of resizing it.
- Edit only the game files assigned to you. Shared helpers (`games/stage.js`, `games/lens.js`, `games/view.js`, `games/cabinet.js`, `arcade/*`) are read-only; other agents are editing other game files at the same time.
- No emoji anywhere. UI text stays Traditional Chinese. Art direction: hand-painted gouache, paper grain, warm rim light; prefer procedural canvas textures, vertex colours, layered geometry, rim/outline shells and emissive accents built in code. No new binary assets, no network fetches.
- Keep it cheap: no new render passes, no per-frame allocations, instanced or merged geometry for repeated props. A phone must still hold frame rate.
- Do NOT run `npm run build`, `npm run build:pages`, any `check-*.py`, or `git` commands that change state. Do not commit.

## How to see your work

A test-only viewer replays the QA route bot in the real renderer and saves frames. Use your own TAG so parallel builds do not collide:

```sh
TAG=<yourtag> node playproof/harness/build.mjs
TAG=<yourtag> FRACS="[0.15,0.4,0.7,0.95]" python playproof/harness/stage.py <an output dir in your scratch space> expert <game id>
```

Frames are written as `stage-<id>-<n>.jpg` (960x540). Read them with the Read tool. Capture BEFORE you change anything, then after each round, and compare. Iterate until the listed defect is visibly gone; do not stop at the first attempt if the frame still shows it. Delete `docs/__stage-<yourtag>.js` when you finish.

The viewer is landscape. For phone framing (390x844) reason from the camera code (`camera.aspect` branches) and keep important objects inside the portrait frustum.

## Verify

Run the unit tests that cover your games and make sure they pass, at minimum:
`node --test qa/view.test.js qa/routes.test.js qa/balance.test.js qa/depth-<game>.test.js` (use the depth files for your games; `redline-orbit` is `qa/depth-redline-orbit.test.js`).

## Report

Under 300 words: per defect, what you changed and whether the after-frame shows it fixed (name the frame files); anything you could not fix and why; test results as numbers.

## Round two

A second reviewer re-scored the build after round one: most games 6.5 to 7.5, verdict "still a strong demo, though a visibly better one". Round-two tasks name what that reviewer still saw. The same rules apply. Two additions:

- The reviewer judges stills, and judged them harshly where the thing the player controls is small or sinks into the backdrop. Favour changes that make the play pieces larger, brighter and better separated over adding more scenery.
- A portrait viewer now exists for phone framing: set `SIZE=390x844` when running `playproof/harness/stage.py` and frames are captured at that size (default is 960x540). Check both.

## Round three

Third review: scores 6.5 to 8, verdict "a strong demo close to a credible free release, about one focused pass below polished indie". What it still marks down, in every game: play pieces that are small or low-contrast, foreground scenery hiding the action on a phone (SIZE=390x844), flat large surfaces, and models passing through each other. Lighting and effects were called simple: where it is cheap, add depth cues (contact shadows, rim light, soft glow sprites, impact bursts, dust or spray) to the things the player watches. Capture at both sizes before and after, and keep frame cost in mind: no new full-screen passes, no per-frame allocations.

## Round six: lighting, effects, animation

Six reviews in, scores sit at 7 to 8.5. The last reviewer named what separates this from a higher tier: "primitive geometry with painted backdrops and no character animation fidelity, lighting complexity or bespoke VFX". Composition tweaks no longer move the score. This round changes how the games are lit, how they react and how they move.

For each of your games, deliver all three:

1. Lighting. Give the scene real light structure instead of flat fill: a key light with real-time shadows from the things the player watches (the renderer supports shadow maps: enable them on the light and on the few meshes that matter, keep the shadow camera tight, 1024 map on desktop and 512 on phones or coarse pointers), a coloured rim/back light that separates characters from the backdrop, emissive accents that actually light their surroundings (cheap point lights or fake light pools), and ambient gradient from the painted sky. Where a game is unlit by design (flat shader, 2D-like), fake it: baked gradient ramps, contact shadows, light pools.
2. Effects. Every important event gets a bespoke effect made for that game, not a generic flash: pooled particles (no allocation per frame, no new materials per event), trails, shock rings, sparks, dust, water spray, shards, screen-space flourishes drawn in the scene. Hits, pickups, near misses, combos, stage clears, deaths and wins should each look distinct. Cap particle counts so a phone holds its frame rate.
3. Animation. Whatever represents the player and the opposition must move like a character or machine with weight: anticipation, follow-through, squash and stretch, secondary motion (tails, antennae, cloth, flaps, suspension), idle breathing, reactions to hits and to wins. Easing instead of linear snaps. Rules, timing windows and tested positions do not change.

Limits: no new full-screen post-processing passes; no per-frame allocations; no new dependencies or external assets; nothing may change game rules. The performance check must still pass (frame over 1.6x the median counts as dropped; a start stall over 150 ms fails): build your additions so shader variants compile during the menu warm-up (create lights, shadow settings and effect materials at scene creation, not on first use). Do not run check-*.py, `npm run build` or `npm run build:pages`, and do not start servers on port 8056: the integrator runs those. Capture before and after at both sizes with the viewer, and include at least one capture during an effect. Run `node --test` from the repo root at the end; every test must pass. Report per game what was added under each of the three headings, which frames show it, and anything you chose not to do and why.

## Round seven: the thing you play must be the clearest thing on screen

A reviewer who had not seen earlier versions scored the set 6.4 on a strict scale and said: "the prettiest thing on screen is rarely the thing you play, and several games are hard to read at the moment that matters". Round six added effects; some of them now cover the play. The rules of round six still hold (no new full-screen passes, no per-frame allocation, pooled effects, materials made at scene creation, do not change rules, timing or tested positions, do not run check-*.py or the builds, run the full `node --test`, capture before and after at both sizes). The capture viewer now renders shadow maps like the real cabinet.

1. **No effect may hide what the player has to read.** An effect bigger than about a sixth of the screen height must be gone within 0.25 s, or stay under 25% opacity, or sit behind the play objects. Hit bursts sit beside or behind the struck body, never over it. Sweeping rings across lanes, landing spots or targets are replaced by local effects at the point of contact.
2. **The player is unmistakable in every frame**: largest readable silhouette among moving things, its own colour, a rim light or keyline, and background dressing is dimmer and less saturated than anything interactive.
3. **Threats are inside the frame and as well made as the hero.**
4. **On a phone the play fills the height.** Where a camera test pins the framing, enlarge or re-place the scene content inside the frame instead (taller dressing with purpose, HUD-free play area, bigger pieces), and never leave a third of the screen as empty backdrop.
5. Each named defect below is a failure until a capture shows it gone.
