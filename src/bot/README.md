# The balance bot

A headless model of a human player. It drives the sim only through `dispatch()`, with human limits, and plays
whole games so you can read what the numbers do to a fast, an average and a careless player.

## Run it

```sh
pnpm bot -- --profile expert --realism standard --seeds 20 --maxDays 40
pnpm bot -- --profile expert,average,slacker --seeds 20          # one table per profile
pnpm bot -- --profile expert --order work-first                    # compare build orders
pnpm bot -- --profile expert --order claude-md,coffee,mouse-jiggler
pnpm bot -- --profile novice --seeds 50 --json > runs.json         # every game's day-by-day timeline
pnpm bot -- --profile expert,average,novice --seeds 30 --maxDays 25 --card   # the balance scorecard
```

| Option | Default | Meaning |
|---|---|---|
| `--profile` | `expert` | One profile or a comma-separated list (see below). |
| `--realism` | `standard` | `vibes`, `standard` or `staff` (how often a stop raises a decision card). |
| `--seeds` | `20` | Games per profile, on seeds `--seed`, `--seed + 1`, ... |
| `--seed` | `1` | First seed. |
| `--maxDays` | `40` | A game still running after this day counts as `timeout`. |
| `--order` | the profile's | A build order name, or upgrade ids separated by commas. |
| `--threads` | up to 8 | Worker threads. `1` runs in-process. |
| `--json` | off | Print `{ options, runs: [{ profile, summary, games }] }` instead of tables. |
| `--card` | off | Print the balance scorecard (`scorecard.ts`) per profile instead of the day table. |

The same seed and profile always play the same game. The bot rolls its own dice (`BotRng` in `player.ts`), so
it never shifts the sim's random stream. A 20-game, 40-day batch takes about 2-5 s.

## Profiles

| Profile | Plays |
|---|---|
| `expert` | Fast, accurate, good priorities. Buys research in the `expert` build order (multipliers first), upgrades plans when usage cannot feed the fleet, runs no agent worth under 25% of one (`worthShare`), buys the next identity (Second Email, the LLC) first whenever it runs out with every account it may open open, recruits as many neighbours as it needs once the reveal has fired and it is short (a friend who says yes at once first, then the friendliest, then the nearest; a regular only after 5 PM or once the hallway has nobody left), eats, refactors slop, closes callouts below heat 75. Steers the wrong turns it reads in the two streams it watches (`skills.steer` 0.9) and hands every agent to the orchestrator once it has one. Goes to the door for every drop-in once the work laptop is quiet, says Sure to the errands it can fold into its day (16 s at most, there and back: its own doorway and the hallway's doors) and Not now to the rest. |
| `average` | Slower and less accurate. Waits for agents to stop before prompting, and steers less (`skills.steer` 0.6). Hands the agents it does not watch to the orchestrator. Sometimes tunnel-visions on the home laptop. `balanced` build order. Helps with about half the drop-ins, whenever it hears them, any errand the day still has room for; ignores the rest. Recruits as the expert does, once the reveal has fired. |
| `novice` | Slow, often wrong, short prompts, punts cards, buys the cheapest research, never upgrades a plan. Ignores every drop-in. |
| `beginner` | Somebody on a first run who is trying: slower than the novice, misses things, opens the wrong thing, loses an afternoon once, and learns from what the game shows (see "The beginner"). |
| `beginner-stuck` | The beginner's hands and, dice included, its first day, over and over: it learns nothing, and hangs up on whoever calls. |
| `slacker` | The expert, but it never looks at the work laptop. It rushes the mouse jiggler, then work automation. |
| `dutiful` | The expert, but it never looks at the home laptop. |
| `afk` | Does nothing. |
| `sleeper` | The expert, but it goes to bed when work hours end (17:00). It plans its usage to that hour, not the clock's bedtime. |
| `no-research` | The expert with no research. |
| `helper` | The expert, helping with every drop-in the moment it knocks: Sure to any errand the day has room for. |
| `ignorer` | The expert, ignoring every drop-in at its door, all game. Demands from neighbours who lent it an account it always answers. |
| `latecomer` | The expert, ignoring every drop-in at its door until the reveal (user, 2026-11-28: "Oh no, I needed to make friends with all these people"), then helping with every one, as the helper does, to dig its way back in. |
| `norecruit` | The expert, never asking anyone for an account: the economy probe for how much the neighbours are worth. |
| `max-agents` | The expert, with every slot spawned, six cloud boxes and overage on. |
| `autonomous-only` | The expert until long-running mode and its mitigations (test suite, hooks, reviewer agent) are in, then every agent runs autonomous: prompted once, never re-prompted or reset. |
| `autonomous-early` | The same, but autonomous the moment long-running mode is researched, before any mitigation. |
| `card-sharp` | The expert, right on almost every decision card (the realism probe). |
| `slammer` | The expert, re-prompting every working agent as fast as it can (user, 2026-11-30: "slamming more prompts"). |
| `nosteer` | The expert, never steering an agent off a wrong turn (`skills.steer` 0). |
| `noworkflow` | The expert with no long-running mode, orchestrator, prompt caching or swarm. |
| `coin-flip` | The expert, but a coin flip on every decision card (the realism probe). |

The exploit probes each play the expert with one degenerate habit (`Profile.quirks`); `docs/BALANCE.md`
("Exploit hunt") has what each one found.

| Probe | Plays |
|---|---|
| `pause-scummer` | Pauses to read: no reading time and every judgement right. The ceiling of a human. |
| `card-chainer` | The card-sharp, re-prompting each card's run at once so every stop raises another card. |
| `card-killer` | The coin-flip, closing every agent that raises a card and opening a fresh one (now refused). |
| `kill-blocked` | Closes every agent that asks permission and opens a fresh one (now refused). |
| `deny-all` | Denies every permission prompt unread. |
| `hybrid-auto` | Every agent autonomous once the reviewer agent is in, still re-prompted. |
| `away-autonomy` | Long-running mode on before turning to work, off again on coming back. |
| `recruiter` | Recruits every neighbour and regular it can, as early as it can. |
| `lazy` | Turns to work only for a blazing glow or to stay Active, and ignores the neglect rule. |
| `meeting-skipper` | Never joins a meeting. |
| `email-ignorer` | Never answers an email (the deputy still answers some). |
| `energy-drinker` | Keeps an energy-drink buzz going all day (two cans in the fridge, bought at the bodega). |
| `burner` | Spends job security down to an improvement plan for the free time, does the plan, and does it again while HR has a plan left (user, 2026-12-22: "if you're just burning through it like a resource"). It must not ship sooner than the expert. |
| `desk` | Wastes the first day; after HR's call it sits at the work laptop and does nothing else (user, 2026-12-22: "you get kind of bored"). It should pass with room to spare. |
| `looks-in` | Wastes the first day; after HR's call it looks in at work once a minute for ten to twenty seconds (user, 2026-12-22: "flicking back to their work computer every minute or so"). It should be able to climb out. |
| `two-sittings` | The expert at work from 11:30 to 12:30 and from 3:00 to 4:00 and never else, with no office research: the least an office takes. It wins, a little later than the expert. |
| `two-sittings-average` | The same two sittings with the average player's hands. It should be in real trouble: staying away for hours has to cost the job. |
| `delivery-only` | Never goes out for food: eats what the fridge starts with, then lives on Hungr, ordering whenever it is hangry (the hunger targets in `docs/BALANCE.md` measure the expert against it). |

### The beginner

(user, 2026-12-21) "It does have to be built around somebody who's a noob being able to try, make mistakes, and still
recover. ... Note that a human who is bad is different from an agent playing that just keeps doing the same boneheaded
thing over and over and over. The point is to make the human who is bad have to actually kind of optimize." The rule
holds if `beginner` is fired in few games (under 1 in 5), `beginner-stuck` in most, and `slacker` and `afk` nearly always.

```sh
npx tsx scripts/balance/beginner.ts          # the table: two pools of 30 seeds, and the climbs out of a hole (minutes)
npx tsx scripts/balance/beginner.ts 30 beginner,beginner-stuck
npx tsx scripts/balance/security-trace.ts beginner 5 8       # one game: what moved job security each day, by reason
```

`beginner.ts` has its mistakes and its lessons. Each lesson names what the game shows (a toast, the lock screen, the
boss's text, the night's numbers, the brief's tip) and what the player does differently from the next morning. One
showing sinks in with the chance `Profile.beginner.learns`, at most three count a day. Practice makes its hands 7%
quicker a day, down to 60% of day 1's times. In trouble (under 60, where every morning's tip is about the job, or on a
performance improvement plan) a beginner who has learned to put the job first stays at the work laptop but for a 10 s look
at the agents now and then. "Trouble" in the table is job security under a third or a plan, until it is back at 40 and off
the plan (`run.ts` `Trouble`).

On HR's call and your boss's (user, 2026-12-22: "a good chance to explain game mechanics that the player might have been
missing") it learns at once what the causes they name have to teach (`TEACHES`), each lesson with the chance `TOLD`: 0.7
from HR, 0.5 from your boss. Those are guesses, and the result leans on them: `docs/balance-log.md` has it for other values.

Its numbers are estimates, not measurements of people, and four of them decide the result: its reading and mashing
speed, `learns`, `TOLD`, and whether it leaves an inbox that is not empty to look at the agents (`PULL_SEC`,
`WORRIED_BELOW`).

Food (user, 2026-12-06): every profile eats from the fridge below its `life.eatBelow` (plus 20 once it is up
anyway), the biggest thing that still fits under 100. Only the bodega stocks the fridge, so it fills it there, to
`life.stockTo` things, with the food that holds the most hunger a slot: when the fridge will not last the rest of the
day (the starting fridge carries day 1, so its first trip falls on day 2), in the evening or from the desk with the
work laptop quiet (under the Away grace there and back), or out of the apartment anyway with the bodega a short
detour. With the fridge low it walks to a regular who would share their food (friendship at
`NEIGHBOR_TUNING.sharesAt`, not yet today, a short walk, the work laptop quiet) without starting a visit. Out of food it
eats at the bodega's window if the trip fits now, and orders Hungr only once hangry. `scripts/balance/hunger.ts`
measures what that costs.

In staff mode a player whose mean card accuracy is at least 0.75 lets runs end to take the cards (it stops
re-prompting and typing ahead); a weaker one keeps re-prompting to dodge them.

Profiles are data (`PROFILES` in `policies.ts`). Every profile runs the same priority policy
(`PriorityPolicy`) with its own knobs. Build orders are in `BUILD_ORDERS`.

## Read the table

The header gives the outcome counts, the days to win (min, median, max, over the games that won), the day each
run ended on, and the median number of actions per game. `VIEW-GATE VIOLATIONS` appears only if the policy
tried an action that its hands could not reach. That is a bot bug.

Each row is one day, with the median over the games still running that day (`n`). The values are taken at
bedtime, or at the ending.

| Column | Meaning |
|---|---|
| `tier`, `progress` | Project tier, and the total units toward 1.0 (every finished tier's need plus progress in this tier). Tier 6 needs 16 200. |
| `slop` | Tech debt, 0..100. |
| `sec`, `heat`, `breach` | Job security, heat and the breach meter. |
| `money` | After the night's bills and pay. |
| `agents` | Mean number of agents working or drifting over the day. |
| `accts` | Claude accounts held. |
| `usage/cap` | Usage spent today over today's cap across every account. |
| `work`, `home`, `room`, `hall`, `out` | Share of the day in each place: the two laptops, standing in the apartment, the hallway, and `out` past it (the roof, the lobby, the laundry room, the street). A trip counts toward the place it ends at. |
| `handled`, `fumbled`, `missed` | Today's graded work items (meetings skipped count double; a response nobody needed counts in none). |
| `sign-ins` | Walks to the work laptop that met the lock screen, over all walks to it (median of each). |
| `upg` | Upgrades owned. |

Under the table, `research` lists each upgrade any game bought: how many games bought it, the median day bought
and the median day finished. The last line is the order in which the first seed bought research.

## The human model (`player.ts`)

- **Limits.** `reactionSec` (from something appearing, or the eyes landing on a view, to the first response),
  `keysPerSec` when mashing (about 9 for `average`), `actionGapSec` between two discrete actions, and reading
  time per email, ping, decision card, permission prompt, pitch, issue and raw terminal pane.
- **What it sees.** Only the view its hands are on, and on the home laptop only the open tab. The agent panes
  show on the agents tab, or on every tab except the feed once the fleet dashboard is researched. The feed
  hides the terminals (user rule, 2026-11-27). From the other laptop it gets the glow, read as a level from 0 to
  3, `reactionSec` late. With `mods.crossAlerts` it gets labelled alerts instead. With status chimes
  (`agentVisibility` 2) it hears an agent stop. It also knows the HUD, the calendar from the morning brief, and
  its own memory. A locked work laptop (you show Away; user, 2026-11-27) gives no glow at all, only the labelled
  alerts with `mods.crossAlerts`. What brings a player back to it then is its clock: `attention.presenceSec`
  (expert 18 s, average 22 s, novice 35 s; it counts from leaving the work laptop, so the walk back lands on top), off once the mouse jiggler keeps the laptop unlocked.
- **Walking** (user, 2026-11-28). The bot moves only by `player/goTo` (a `go` step: walk to a spot, using it on
  arrival or not) and `player/look` (a `look` step: the shorthand, which is a goTo to a seat or a place's entry),
  and pays every distance on the map (`sim/world.ts`): 1.82 s desk to bed with the sit, 1.5 s to the hallway, 10 s
  to the bodega. It sends one and waits until it stands there with its hands free; on the way its hands are on
  nothing. A trip that has not landed a few seconds after the map says it should is given up.
- **Being there.** Every action of the world needs the bot where the sim needs it (`canTake`): it eats at the
  fridge, walks to the right door and knocks by arriving (it never knocks from where it stands), pitches at that
  door, buys at a shop's spot, opens and answers its own door standing at it, runs an errand at its spot, and
  sleeps at the bed (the home laptop is on it). The phone (ordering) works anywhere it stands; from a laptop it
  stands up first. It hears the doorbell from anywhere and walks to its door for the food, unless it is mid-visit
  at someone's door.
- **Usage.** It plans usage with how busy it keeps its agents, learned from its own days (the share of their time
  with a machine and usage spent working), not a fixed guess. It counts itself short when its meters ran out today,
  or all but ran out by bedtime yesterday with no more bought since, or cannot feed the agents it has machines for.
  Short, it upgrades a plan, then (out of usage with every identity it may open already open) buys the next
  identity, then asks a neighbour. It asks nobody before the reveal: until then nothing has said they have accounts.
- **Knocks at its door** (`knockTask`). It hears a knock from anywhere, a `reactionSec` after it lands. A demand it
  always answers: it walks to its door, opens it, reads, and picks the answer that costs least (judged). A drop-in
  it rolls once per knock against `dropIns.help`; the expert also waits until the work laptop is quiet
  (`dropIns.whenQuiet`: nothing at or over its turn-back glow, no meeting due); nobody walks off a visit at
  another door for one (no knock starts during a visit, and one already ringing waits for it: the sim's
  `visiting`). In the doorway it says Sure when it owes no errand, the errand costs no more than
  `dropIns.sureSec` (there, its seconds and back to the desk) and the day has room for it; else Not now.
- **Errands** (`errandTask`). Owed, it runs the errand (a goTo there, which does it on arrival) when it is out of
  the apartment anyway and the spot is a short detour, after work hours while the evening has room, or in work
  hours when the whole trip fits `dropIns.dayErrandSec` and the work laptop is quiet. It remembers whom it has
  helped (it reads friendship as its own memory of them) and asks a friend who would say yes first.
- **Seeing from a distance.** The other laptop's glow reaches it only inside the apartment (the other laptop, or
  standing in the room); outside it sees neither. Cross-laptop alerts reach it anywhere, like a phone; status chimes
  only inside the apartment.
- **The regulars and the bodega.** Recruiting walks to the nearest door that would open, with the evening left for
  the trip, the visit and the way back. The regulars (Mina on the roof, Pax in the lobby, Gus at the bodega) are a
  longer trip: only after 5 PM, or once the hallway has nobody left to ask. At the bodega, where arriving opens the
  shop, it walks to the window and then knocks on Gus. Hungry with an empty fridge after work
  hours, with the evening to spare, it walks to the bodega and buys the burrito at the window ($11, against $19
  delivered) instead of ordering; in work hours it orders. Standing at the bodega anyway (after a visit to Gus),
  peckish, it eats there.
- **The code.** Sitting down at the locked work laptop shows its lock screen and texts a code to the phone
  (`WORK.presence.codeSec` later). The bot waits for the text, reads it a `reactionSec` after it lands, and types
  its four digits at `keysPerSec` (`work/codeDigit`, `Player.typeCode`). Its eyes do not count the lock screen as
  time at work (nor does the sim's neglect clock).
- **Steering** (user, 2026-11-30). It reads a wrong turn off an agent's stream (`streamShowsTurn`), only in the first
  `prompt.watch` panes (one pair of eyes), a reaction and a pane's reading after it shows (`Player.seesTurn`); whether
  it takes the line for a wrong turn is `judgeTurn`, a roll of `skills.steer` once per wrong turn. Then it sends a
  short prompt, or the draft it typed ahead. It never re-prompts a working agent otherwise: it types the next prompt
  ahead and sends it at the stop.
- **Workflows** (`prompt.workflows`). Once the orchestrator hands long-running agents new tasks and usage is not
  short, it runs its agents long-running: all of them ('all', the expert, still steering the ones it watches) or the
  ones it does not watch ('unwatched', the average). A card-sharp player on staff does not: a long-running agent punts
  each stop's card. Nor does it buy the workflow research there. It plans usage with the workflow's 1.4x.
- **What it does not read.** What an email wants (Respond or Archive), whether it is a phish, the good ping reply,
  the right card option, whether a command is risky, what a pitch is worth and what an issue really is. The
  `judge*` methods resolve each of these with a roll against the profile's `skills`: a phish is spotted with
  `skills.phish` (else answered), the rest read with `skills.email`. Decision-card accuracy is set per difficulty.
- **Mail and Slacker** (user, 2026-11-30). The work laptop shows one app at a time (`work.app`): every switch is an
  action and a reaction time for the eyes to land (`Player.toApp`), so a ping costs a switch to Slacker and, later,
  one back. It hears and sees a ping from the mail app (the badge, the sound, the preview), but answers it only in
  Slacker. It reads its mail most pressing first: an email judged to want a response is typed and sent at once; one
  judged to want Archive waits in its memory (`toArchive`) for one Archive of the lot, once nothing unread is left or
  one of them is within 8 s of running out. The deputy answers on its own only what runs out.
- **Hands.** A task is a list of steps: `read`, `act`, `mash`, `hold` (a containment) and `look`. Nothing lands
  while the player is walking, eating or doing a favor.

## Known gaps

- The bot never leaves an email for the deputy on purpose, and never responds to an FYI it knows wants Archive
  (it only does so when its judgement fails).
- It never posts to the feed beyond screenshots, never fixes real bugs (citing the Code of Conduct is free), and
  never uses coffee or energy drinks.
- It never uses the vending machine, and never walks the world with the held arrow: every move is a goTo.
- It never says Not now by walking off: an open door is always answered. It never reads the notes under its door.
- The sim refuses `clock/sleep` before 17:00, so `sleeper` goes to bed the moment work hours end.
