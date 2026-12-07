# Civilatum

A parody browser game. You are a government CIO working from home between two laptops. On the work laptop your
bureau is being hacked. On the home laptop a fleet of Claude agents is building your hex strategy game. Ship
Civilatum 1.0 in as few in-game days as you can without getting fired. Your score is the number of days.

Everything in it is fiction: every person, bureau, outlet and hacker group is made up.

## Run it

```
pnpm install
pnpm dev          # http://localhost:5173
```

Useful URLs while developing:

| Query | What it does |
|---|---|
| `?seed=<n>` | Pins the dice, so a run can be replayed. |
| `?realism=vibes\|standard\|staff` | Starts in that mode. |
| `?input=mash\|type` | Preselects the input mode on the title; with `?fixture=`, opens the fixture in it. |
| `?fixture=busy\|brief\|summary\|won\|lost\|hallway\|room\|street\|lobby\|roof\|laundry` | Opens a hand-built state with every panel filled. |
| `?only=<part>&fixture=<name>` | Renders one UI part alone. |

In the browser console, `civ.getState()`, `civ.act(action)`, `civ.newGame(realism, seed, input)`,
`civ.loadState(state, input)`, `civ.inputMode()`, `civ.timeScale()` and `civ.simRate()` (the scale, a little less while an early tick is repaid) read and drive the running game.

## Check it

```
pnpm typecheck
pnpm test         # about a minute; includes 30-day soak runs per mode
pnpm bot -- --profile expert,average --realism standard --seeds 30 --maxDays 25
```

`pnpm bot` plays whole games with a model of a human player (reaction time, reading time, one view at a time)
and prints how each profile fared. `docs/BALANCE.md` has the current tables and the commands that reproduce them.

```
pnpm build && python3 -m http.server 5391 -d dist   # plain `vite` answers 403 for the fonts
node scripts/fit.mjs http://127.0.0.1:5391/         # in another shell; needs Chrome
```

`scripts/fit.mjs` checks in a real browser that every word the HUD can show fits its cell (each tier, word, day
and bedtime, and every text from your boss, with and without the heat cell that arrives once the internet notices
you), and that a toast over the work laptop's lock screen covers none of it.
It prints each problem and exits 1 if there is one.

## Build and deploy

```
pnpm build        # writes dist/
```

The build uses relative asset paths (`base: './'`), so `dist/` works from any folder of a site. To publish at
`example.com/civilatum/`, copy the contents of `dist/` into that folder. Nothing else is needed: there is no
server side, and saves, the best score and the mute setting live in the visitor's `localStorage` under
`civilatum/`.

```
cp deploy/deploy.env.example deploy/deploy.env # once: your ssh target, server folder and public URL
scripts/deploy.sh                              # typecheck, build, upload, check the live page
```

`scripts/deploy.sh` uploads `dist/` over ssh to `$DEPLOY_DIR/site` and checks that `$DEPLOY_URL` serves the new
build. With `CADDY_SITE_FILE` and `CADDY_ROUTE` set it also installs a Caddy route for the path, as a file of its
own (see `deploy/Caddyfile.example`), after Caddy validates the whole config with it. `deploy/deploy.env` and any
`deploy/*.local` file stay out of git.

`index.html` carries link-preview tags that point at `https://discordwell.com/civilatum/`. Change them, and
regenerate `public/og.png` from the title screen at 1200x630, if the game is published somewhere else.

## Where things are

| Path | What is there |
|---|---|
| `docs/DESIGN.md` | The design: the feel, the loop, every system's rules and numbers, the architecture. |
| `docs/BALANCE.md` | Balance targets, bot results, the exploit hunt. |
| `src/sim/` | The game as a pure, deterministic simulation: one `GameState`, actions in, events out. No DOM. |
| `src/sim/systems/<name>/` | One folder per system (agents, compute, project, upgrades, economy, job, work, incident, neighbors, feed), each with a tuning table. |
| `src/content/` | Everything written: emails, pings, meetings, decision cards, feed posts, neighbours, upgrades, tiers. |
| `writing/` | The writers' sources that `scripts/build-*.mjs` turn into `content/cards.ts`, `chatter.ts` and `work.ts`. |
| `src/ui/` | React. `store.ts` is the only bridge to the sim. `shell/` is the stage, HUD and keys; `work/`, `home/`, `hallway/` and `screens/` are the views. |
| `src/bot/` | The headless player used for balance and soak tests. |
| `scripts/` | Content builders and balance traces. |

## License

MIT. See `LICENSE`. The game is a parody, and everything in it is fiction.
