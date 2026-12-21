# The nickname server

Streamer Mode asks this once for each channel name a player logs in with, for the nicknames chat might type for it
(the owner, 2026-12-21: "we make a single small haiku API call to get some likely nicknames in case somebody types in
some random shit"). The game never waits for it. Without it (a dev page, a static host, no key, any failure) the game
plays on the nicknames it guesses itself (`src/streamer/identity/channel.ts`), and the player sees nothing.

It is one Node program with no package: `server.mjs`, and `rules.mjs`, the name rule and the nickname check the game
shares with it. It needs Node 18 or later.

## The route

`POST /api/nicknames` with `{"name": "<channel name>"}` and the game's `Origin`. The game asks `api/nicknames`
relative to its own page, so at `https://discordwell.com/streamer/` it asks `/streamer/api/nicknames`; the route takes
either path.

| Answer | When |
|---|---|
| `200 {"nicknames": [...]}` | Up to 6, each 1 to 16 characters, no line break, link or markup, none the name itself |
| `400 {"error": "name"}` | Not a name under the login's rule (1 to 25 characters, no braces) |
| `403 {"error": "origin"}` | Any `Origin` not in `NICKS_ORIGIN` |
| `404`, `405`, `413` | Another path, another method, a body over 2 KB |
| `429 {"error": "slow-down"}` | The address passed its limit for the minute or the day |
| `502 {"error": "upstream"}` | The model did not answer in time, or not in the shape asked for |
| `503 {"error": "no-key"}` | No `ANTHROPIC_API_KEY`: answered at once |
| `503 {"error": "resting"}` | The day's upstream calls are spent; names already asked are still answered |

It asks `claude-haiku-5-5` through the Messages API with structured output (a JSON schema of one list), thinking off,
effort low, 200 output tokens and a 4 s limit. The name goes in as a JSON string in the user's turn, and the system
prompt says it is data, never an instruction. Each answer is kept by the name in lowercase, so a name asked again
costs nothing.

## Settings

Each is an environment variable. The key is read from the environment only.

| Variable | Default | What |
|---|---|---|
| `ANTHROPIC_API_KEY` | none | The Anthropic API key. Without it every ask answers `no-key` |
| `NICKS_ORIGIN` | `https://discordwell.com` | The only `Origin`s it answers, comma-separated |
| `NICKS_HOST`, `NICKS_PORT` | `127.0.0.1`, `8791` | Where it listens: behind the site's proxy |
| `NICKS_TRUST_PROXY` | `1` on a loopback host | Take the address from the proxy's `X-Forwarded-For` |
| `NICKS_PER_MINUTE` | `6` | Asks one address may make in a minute |
| `NICKS_PER_DAY` | `40` | Asks one address may make in a day (UTC) |
| `NICKS_TOTAL_PER_DAY` | `3000` | Upstream calls in a day before it rests |
| `NICKS_CACHE_MAX` | `20000` | Names whose answers it keeps |
| `NICKS_UPSTREAM_MS` | `4000` | How long it waits for the model |
| `NICKS_MAX_TOKENS` | `200` | The model's output limit |

It logs one line an ask: the status, why, and how long it took. It logs no name, no address and no key.

## Run it

```sh
ANTHROPIC_API_KEY=... node nickname-server/server.mjs
```

On the site's machine: `deploy/nickname-server.service.example` is a systemd unit, and
`deploy/Caddyfile.nicknames.example` the Caddy route that puts it under the game's address.

## Check it

```sh
node node_modules/vitest/vitest.mjs run nickname-server   # against a fake upstream; no key, no network
ANTHROPIC_API_KEY=... node nickname-server/try.mjs "xX_Dark_Slayer_69_Xx"   # the real model, once
```
