# Legends of Vibe Coding

Two parody browser games about vibe coding, behind one front screen that says "Legends of Vibe Coding".

- **Civilatum.** You are a government CIO working from home between two laptops. On the work laptop your bureau is
  being hacked. On the home laptop a fleet of Claude agents is building your hex strategy game. Ship Civilatum 1.0 in
  as few in-game days as you can without getting fired. Your score is the number of days.
- **Streamer Mode.** You are the streamer xQc, live. You vibe code a Roblox game called VIBESLOP with Claude agents
  while you keep chat entertained: you talk, spin Gacha Gamblor, shoot in Overlock, answer chat and your inbox, and
  arrange one crowded screen so that what is on stream is worth watching. Your microphone and camera can be part of how
  you play, and every sense also has keys. Publish VIBESLOP in as few stream days as you can. Streamer Mode is on the
  branch `streamer/main` and has not been released.

Everything in Civilatum is fiction: every person, bureau, outlet and hacker group is made up. Streamer Mode's player is
xQc, drawn as an original cartoon, and its guests are real people. Its chat uses made-up handles. Both games use real
brand names in text only, and neither draws a real logo.

## Run it

```
pnpm install
pnpm dev          # http://localhost:5173
```

The front screen offers both games. Press 1 or 2, or the arrows, to choose, and Enter to play. To switch, take the
"‹ Legends of Vibe Coding" link (Civilatum's title screen; Streamer Mode's pause card and bench menu) or open
`http://localhost:5173/` again. `?game=civilatum` and
`?game=streamer` open a game directly. A link that has only Civilatum's own parameters below opens Civilatum, so links
made before the front screen still work.

Useful Civilatum URLs while developing:

| Query | What it does |
|---|---|
| `?seed=<n>` | Pins the dice, so a run can be replayed. |
| `?realism=vibes\|standard\|staff` | Starts in that mode. |
| `?input=mash\|type` | Preselects the input mode on the title; with `?fixture=`, opens the fixture in it. |
| `?fixture=busy\|brief\|summary\|won\|lost\|hallway\|room\|street\|lobby\|roof\|laundry` | Opens a hand-built state with every panel filled. |
| `?only=<part>&fixture=<name>` | Renders one UI part alone. |

In the browser console, `civ.getState()`, `civ.act(action)`, `civ.newGame(realism, seed, input)`,
`civ.loadState(state, input)`, `civ.inputMode()`, `civ.timeScale()` and `civ.simRate()` (the scale, a little less while
an early tick is repaid) read and drive the running game.

Useful Streamer Mode URLs, each after `?game=streamer`:

| Query | What it does |
|---|---|
| `&seed=<n>` | Pins the dice. |
| `&fixture=fresh\|bench\|midRun\|lateRun\|summary\|won\|lost\|agents\|playtest` | Opens a named state that the rules can reach. Most have the microphone and camera switched on, and the page can open them: add the fakes below to keep the real devices closed. |
| `&only=<part>` | Draws one part alone. An unknown name lists every part. |
| `&typing=type\|mash` | Picks how prompts are typed. |
| `&voice=fake&speech=fake&camera=fake` | Plays each sense from a scripted fake instead of a device. |

In the browser console, `streamer.getState()`, `streamer.act(action)` and `streamer.refresh()` read and drive the
running game. `docs/STREAMER.md` has the rest, with how to play.

## Your microphone and camera

Streamer Mode can listen to your microphone and watch your camera, each only after you turn it on. What they capture is
processed in your browser, and nothing captured leaves it. Speech recognition runs on the device only
(`processLocally`), and the game refuses to start it rather than use a cloud engine. The face tracker runs in a worker
whose network is shut, from model files the site serves itself. The game draws a cartoon of xQc with your expression and
never draws your video (only the camera's dev page, `?game=streamer&only=senses-camera`, shows it). The run's save in
this browser's `localStorage` keeps what the game made of them, never sound or a picture: the words recognized in the
last few seconds and the camera's latest mood, among others. `docs/STREAMER.md`, section "Privacy", has the details.

## Check it

```
pnpm typecheck
pnpm test         # both games, a few minutes; includes 30-day soak runs per Civilatum mode
pnpm bot -- --profile expert,average --realism standard --seeds 30 --maxDays 25
npx tsx scripts/balance/streamer-season.ts 3 best,expert,keys,weak,nocode,silent,absent 20 all
```

`pnpm bot` plays whole games of Civilatum with a model of a human player (reaction time, reading time, one view at a
time) and prints how each profile fared. `scripts/balance/streamer-season.ts` does the same for Streamer Mode's bot
profiles over whole seasons. `docs/BALANCE.md` has the current tables of both and the commands that reproduce them.

```
pnpm build && python3 -m http.server 5391 -d dist   # plain `vite` answers 403 for the fonts
node scripts/fit.mjs http://127.0.0.1:5391/         # in another shell; needs Chrome
node scripts/fit-streamer.mjs http://127.0.0.1:5391/
```

`scripts/fit.mjs` checks in a real browser that every word Civilatum's HUD can show fits its cell (each tier, word, day
and bedtime, and every text from your boss, with and without the heat cell that arrives once the internet notices you),
and that a toast over the work laptop's lock screen covers none of it. `scripts/fit-streamer.mjs` checks that
everything on Streamer Mode's live screen fits at 1280x720, 1440x900 and 1920x1080. Each prints each problem and exits
1 if there is one.

## Build and deploy

```
pnpm build        # writes dist/
```

The build uses relative asset paths (`base: './'`), so `dist/` works from any folder of a site. To publish at
`example.com/civilatum/`, copy the contents of `dist/` into that folder. Nothing else is needed: there is no server
side. Each game is its own chunk, loaded only when it is chosen, and Streamer Mode's face tracker model and wasm sit in
`dist/streamer/face/`. Saves, best scores and settings live in the visitor's `localStorage`: Civilatum's under
`civilatum/`, Streamer Mode's under `streamer/`, and the front screen's last pick under `legends/game`.

```
cp deploy/deploy.env.example deploy/deploy.env # once: your ssh target, server folder and public URL
scripts/deploy.sh                              # typecheck, build, upload, check the live page
```

`scripts/deploy.sh` uploads `dist/` over ssh to `$DEPLOY_DIR/site` and checks that `$DEPLOY_URL` serves the new build.
With `CADDY_SITE_FILE` and `CADDY_ROUTE` set it also installs a Caddy route for the path, as a file of its own (see
`deploy/Caddyfile.example`), after Caddy validates the whole config with it. `deploy/deploy.env` and any
`deploy/*.local` file stay out of git.

`index.html` carries link-preview tags that point at `https://discordwell.com/civilatum/`. Change them, and regenerate
`public/og.png` from the title screen at 1200x630, if the game is published somewhere else.

## Where things are

| Path | What is there |
|---|---|
| `docs/DESIGN.md` | The front screen, and Civilatum's design: the feel, the loop, every system's rules and numbers, the architecture. |
| `docs/STREAMER.md` | Streamer Mode: how to play, what it does with your microphone and camera, and how its code is built. |
| `docs/BALANCE.md` | Balance targets and bot results for both games, and Civilatum's exploit hunt. |
| `src/main.tsx`, `src/front/` | The page's entry, which loads the front screen or one game, and the front screen. |
| `src/sim/` | Civilatum as a pure, deterministic simulation: one `GameState`, actions in, events out. No DOM. |
| `src/sim/systems/<name>/` | One folder per Civilatum system (agents, compute, project, upgrades, economy, job, work, incident, neighbors, feed), each with a tuning table. |
| `src/content/` | Everything written for Civilatum: emails, pings, meetings, decision cards, feed posts, neighbours, upgrades, tiers. |
| `writing/` | The writers' sources that `scripts/build-*.mjs` turn into `content/cards.ts`, `chatter.ts` and `work.ts`. |
| `src/ui/` | Civilatum's React. `store.ts` is the only bridge to the sim. `shell/` is the stage, HUD and keys; `work/`, `home/`, `hallway/` and `screens/` are the views. `kit/`, `typing/model.ts` and parts of `audio/` are shared with Streamer Mode. |
| `src/bot/` | Civilatum's headless player, used for balance and soak tests. |
| `src/streamer/` | Streamer Mode: `sim/` (its simulation and bot), `ui/`, `builds/`, `gacha/`, `overlock/`, `senses/` and `content/`. |
| `scripts/` | Content builders, balance traces and the browser checks. |

## License

MIT. See `LICENSE`. The games are parodies.
