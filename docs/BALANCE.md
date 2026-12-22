# Balance

This page records the balance of both games: Civilatum's under "Civilatum", and Streamer Mode's under "Streamer Mode",
at the end. The design and the owner's rules are in `docs/DESIGN.md` and `docs/STREAMER.md`.

## Civilatum

This part records the numbers the balance pass settled on, the rules it added, what the balance bot (`src/bot/`)
does with them, and what the adversarial playtest that followed found and fixed ("Exploit hunt"). The tables in
"Results" are from the merged build of round 3, 2026-12-01 (commit `4671a75`): the work laptop's Respond or Archive
and Slacker, the agents pass (no research clicks, wrong turns and steering, workflows, efficiency) and type mode, which
the bot does not use. The tables in "Exploit hunt" and "The lock" are from the build of 2026-11-29 (commit
`5983f40`). That build has three changes the earlier tables did not: the walkable building (every trip takes time by
distance, `src/sim/world.ts`), the neighbours as friends (drop-ins, errands and the reveal), and the economy pass ("The
neighbours pay"). The before-and-after tables in "After the browser playtest", "The lock", "The neighbours pay",
"Respond or archive, and Slacker" and "Prompting like real programming" record those passes and stay as they were
measured; the two round-3 units each measured on their own branch, before the other merged. The design and the user's
rules are in `docs/DESIGN.md`. The test files this part names (`agents.test.ts`, `integration.test.ts`,
`workflows.test.ts`, the soaks) were removed on 2026-12-22: balance is measured with the commands below after a large
change, not held by tests (user, 2026-12-22: "it's not something where it should be conceived of as sort of a
traditional test").

### Reproduce

Each batch below is 30 seeds (1-30) with a 25-day limit and runs in a few seconds on 8 worker threads.

```sh
P=expert,average,novice,slacker,dutiful,afk,sleeper,no-research,max-agents,autonomous-only,autonomous-early,card-sharp,coin-flip
pnpm bot -- --profile $P --seeds 30 --maxDays 25 --card                     # standard
pnpm bot -- --profile $P --seeds 30 --maxDays 25 --card --realism vibes
pnpm bot -- --profile $P --seeds 30 --maxDays 25 --card --realism staff

# Opsec: the expert's order without private repo, commit accounts, timestamp laundering and talking points. (Until
# 2026-12-01 this list also lacked Long-Running Mode and Prompt Caching, which round 3 added to the expert's order: the
# orchestrator needs Long-Running Mode, so on this build the old list measures no workflows as well as no opsec: 57.3
# minutes, against 52.3 for this one.)
pnpm bot -- --profile expert --seeds 30 --maxDays 25 --card --order claude-md,more-ram,status-line,second-email,prompt-library,coffee,git-worktrees,plan-mode,mouse-jiggler,notification-hooks,skip-permissions,phish-filter,long-running,orchestrator,llc,bigger-model,prompt-caching,early-access,subagents,account-router,closet-rack,agent-swarm,auto-reply,voice-dictation,spot-instances,decision-records,merch,issue-templates,ai-notetaker,hooks,standing-desk,meal-prep,cross-alerts,soc-playbook,delegate-deputy,fleet-dashboard,wishlist-campaign,launch-trailer

# The exploit probes (each is the expert with one degenerate habit; see "Exploit hunt").
X=pause-scummer,card-chainer,card-killer,kill-blocked,hybrid-auto,away-autonomy,recruiter,lazy,meeting-skipper,email-ignorer,deny-all,energy-drinker
pnpm bot -- --profile $X --seeds 30 --maxDays 25 --card
pnpm bot -- --profile $X --seeds 30 --maxDays 25 --card --realism staff
# Permissions without skip-permissions: the expert order with skip-permissions taken out.
pnpm bot -- --profile expert,deny-all,kill-blocked --seeds 30 --maxDays 25 --card --order claude-md,more-ram,status-line,second-email,prompt-library,coffee,git-worktrees,plan-mode,mouse-jiggler,notification-hooks,phish-filter,orchestrator,private-repo,llc,bigger-model,early-access,subagents,commit-accounts,account-router,closet-rack,agent-swarm,auto-reply,voice-dictation,spot-instances,decision-records,merch,issue-templates,ai-notetaker,hooks,standing-desk,meal-prep,cross-alerts,soc-playbook,delegate-deputy,fleet-dashboard,wishlist-campaign,talking-points,timestamp-laundering,launch-trailer

# Prompting like real programming (see that section): slamming, never steering, no workflows.
pnpm bot -- --profile expert,average,novice,slacker,helper,ignorer --seeds 30 --maxDays 25 --card
pnpm bot -- --profile slammer,nosteer,noworkflow,autonomous-only,card-chainer,hybrid-auto,away-autonomy --seeds 30 --maxDays 25 --card
npx tsx scripts/balance/prompting.ts   # one 22 s run played eight ways: prompt length, a steer, a nudge, slamming
# Per seed against the expert ("Round 3's probes"): each mode, and lazy on staff ("Against the targets").
pnpm bot -- --profile expert,noworkflow,nosteer,slammer --seeds 30 --maxDays 25 --json   # and --realism vibes, staff
pnpm bot -- --profile expert,lazy --seeds 30 --maxDays 25 --json --realism staff
# Efficiency by tier and the neighbour-account caps come from the agents unit's .drafts/r4/probe.ts and .drafts/exp2.ts:
#   SEEDS=30 npx tsx .drafts/r4/probe.ts '{}' expert average nosteer noworkflow
#   SEEDS=30 npx tsx .drafts/exp2.ts '{}' expert 'e6=expert:{"spend":{"recruits":6}}' nosteer 'n6=nosteer:{"spend":{"recruits":6}}'   # and 4 and 8 the same way

# The neighbours (see "The neighbours pay"): helping, ignoring, and never asking anyone for an account.
pnpm bot -- --profile expert,average,helper,ignorer,latecomer,norecruit --seeds 30 --maxDays 25 --card

# One game, day by day: where the fleet's time and money go, and where job security goes.
npx tsx scripts/balance/fleet-trace.ts expert 1 10
npx tsx scripts/balance/security-trace.ts slacker 1 4

# Day 1's floor (see "The first day and your boss"): a wasted day 1, then day 2 by each profile, for each floor.
npx tsx scripts/balance/first-day.ts 30 expert,average,novice 10,15,20,25,30

# Hunger (see "Hunger sends you out"): what food costs, and the expert against the player who lives on delivery.
npx tsx scripts/balance/hunger.ts 30 expert,average,delivery-only standard 25
pnpm bot -- --profile expert,average,novice,sleeper,autonomous-only,card-sharp,coin-flip,helper,ignorer,latecomer,norecruit,energy-drinker,delivery-only --seeds 30 --maxDays 25 --card

# How often the work laptop's lock bites: sign-ins per day over 30 games.
npx tsx scripts/balance/sign-ins.ts standard expert,average,novice
npx tsx scripts/balance/sign-ins.ts staff expert,average
```

`--card` prints the scorecard in `src/bot/scorecard.ts`. Its first line gives the outcomes and the median day of
a win and of a loss, with the range in brackets. Then it gives the following:

- the median day and real minute each tier was reached;
- the real minutes and days spent in each tier;
- the first day: the second tier 1 landed, the tier at bedtime, the first purchase, security, and whether a phish
  started the breach;
- money, pay, revenue, usage and agents for days 1 to 8;
- the first neighbour recruited and the first cloud box;
- the reveal: in how many games and on which day, how many people would then have said yes at once, how many doors
  were shut against you, and the most neighbour accounts held at once;
- heat, breach, security, the share of time at the work laptop, and missed items for days 1 to 8;
- your boss's texts: how many a game, in how many games, the first one's day, by kind, and in how many games one
  put you on a performance improvement plan.

### Results

Standard realism, 30 games each, on the merged build of round 3 (2026-12-01, commit `4671a75`). "Won day" is the
median in-game day of the win, with the range in brackets. The tier numbers count tier 6 as shipping. "Before round 3"
is the table this one replaces, from the build of 2026-11-29. Rows that moved a lot say which change moved them: the
round-3 sections ("Respond or archive, and Slacker", "Prompting like real programming") measured each unit on its own
branch, and where they do not explain a move, the row says the rerun does not isolate it.

| Profile | Outcomes | Won day | Lost day | What it shows |
|---|---|---|---|---|
| expert | 30 won | 9 (9-10) | - | Tiers on days 1, 1, 2, 3, 7 and 9: 1.0, 2.1, 4.5, 9.1, 21.1 and 14.7 real minutes each, 52.6 minutes to ship (54.9 before round 3). Meets the lock 0.1 times on day 1 and 0.2 on day 2. |
| average | 30 won | 14 (13-19) | - | 1.2, 2.2, 6.5, 15.1, 35.3 and 30.7 minutes a tier, 89.6 to ship. No losses. About one sign-in a day until the jiggler. A day and 9.6 minutes sooner than before round 3 (day 15, 99.2): the agents pass gave it 12 minutes on its branch (no research clicks, and a short prompt worth more), and Respond and Slacker took back 1.7 on theirs. |
| novice | 27 fired, 3 timeout | - | 12 (3-24) | Tier 1 on day 1, tier 2 on day 3, tier 3 on day 11 (9 of 30 reach it). Day 1 ends at security 63. It is fired five days later than before round 3 (day 7, all 30): the long mail clocks forgive its slow reading (on the work branch 10 of 30 ran to day 25). It still never ships. |
| slacker | 30 fired | - | 2 (2-2) | Rushes the jiggler, never looks at work: the misses compound all the same. Day 1 holds it at the floor (20) on a performance improvement plan, and day 2 fires it (user, 2026-11-29; "The first day and your boss"). |
| dutiful | 30 timeout | - | - | Never fired (security 94 on day 1, then 100), never ships (tier 0). |
| afk | 26 fired, 4 breach | - | 3 (2-3) | Breach meter 54 after day 2 and 83 on day 3, but the job goes first in 26 games (6 before round 3, when the breach ended 24): since Respond or Archive, missed mail costs -1.25 x urgency and neglect compounds 35% a miss. |
| sleeper | 30 won | 15 (14-20) | - | Bed at 5 PM costs 6 days (7 before round 3), 57.2 minutes to ship. With fewer evening hours it holds at most 2 neighbour accounts, where the expert holds 11. |
| no-research | 30 timeout | - | - | Never ships: one account and never the reveal, tier 4 on day 4, 12 days there, tier 5 on day 16. Before round 3 it won 17 of 30, on day 25. The rerun does not isolate which change did it; the recheck of round 3 says players without the orchestrator pay most for the doubled wrong turns from Closed Beta, and no-research has none. |
| max-agents | 23 timeout, 3 fired, 4 breach | - | 14 (9-20) | Never ships: 13 of 30 reach tier 5, on day 18. Six cloud boxes ($180 a day) raise the money it keeps back above the money it has, so it never buys research, and overage at 5x usage takes the rest. |
| autonomous-only | 30 won | 11 (11-13) | - | Autonomous after the reviewer agent: wins with no prompting in 63.4 minutes, with 6 days in tier 4. Six days sooner than before round 3 (day 17, 29 of 30): the agents pass did it (day 11 to 12 on its branch), with the orchestrator's tickets as strong as a full prompt and the workflow's usage at 1.4x (was 1.5x). |
| autonomous-early | 30 fired | - | 6.5 (5-11) | Autonomous before any mitigation: drowns in slop and heat (82 on day 4, a congressional letter on day 4 in 29 of 30). Its fleet's efficiency is negative from day 2: drifting agents unmake work. Fired two days sooner than before round 3 (day 8.5); the rerun does not isolate why. |
| card-sharp | 30 won | 9 (9-10) | - | Realism probe, below. |
| coin-flip | 30 won | 9 (9-10) | - | Realism probe, below. |

#### Realism modes

Real minutes to ship, median of 30:

| Profile | vibes | standard | staff |
|---|---|---|---|
| expert (card accuracy 0.92 / 0.82 / 0.70 by difficulty) | 55.0 (d9) | 52.6 (d9) | 51.7 (d9) |
| card-sharp (0.97 / 0.95 / 0.92) | 55.3 (d9) | 53.0 (d9) | **46.9 (d8)** |
| coin-flip (0.5) | 55.1 (d9) | 54.9 (d9) | **71.1 (d12)**, 29 won, 1 breach |
| average (0.80 / 0.65 / 0.50) | 90.3 (d14) | 89.6 (d14) | 109.6 (d17) |

Staff mode is 15% faster than vibes for a sharp eye and 29% slower for a coin flip (27% and 18% before round 3). Both
moved because vibes got faster and staff did not: the expert, the card-sharp and the coin flip ship 3.6 to 5.1 minutes
sooner on vibes than before round 3, and the average 19 minutes and three days sooner (day 14, was 17), as on the
agents branch. On staff the card-sharp is 3.9 minutes slower than before round 3 (43.0) and the coin flip 1.9 (69.2).
The agents pass explains the sharp eye: steering and cards compete for the same attention, and a player who reads its
cards keeps its agents off workflows on staff (the expert on staff took 47.6 minutes before the pass, 50.4 after it on
its branch, 51.7 merged). The rerun does not isolate the coin flip's. A coin flip on staff now loses a game, to the
breach, on day 11. Vibes is still the slowest mode for the expert, 2.4 minutes behind standard (5 before round 3). The
deck is 140 cards. In 28 of them the agent's own plan is the right answer, so "the agent is always wrong" is no longer
a way to answer unread.

#### Round 3's probes

Standard realism, 30 games each. "Earlier / same / later" compares each game with the expert's on the same seed
(`--json`). Efficiency is the fleet's output per usage unit by day, median of 30.

| Profile | Ships | Earlier / same / later | Efficiency d1..8 | Wrong turns a game: steered / caught / missed | Most neighbour accounts |
|---|---|---|---|---|---|
| expert | d9 (9-10), 52.6 min | - | 74 80 73 77 76 61 60 60% | 46 / 73 / 48.5 | 11 (8-12) |
| nosteer (never steers) | d9 (9-12), 55.9 min | 0 / 19 / 11 | 62 69 63 58 61 58 58 59% | 0 / 99 / 83.5 | 11 (7-12) |
| slammer (re-prompts every working agent as fast as it can) | d10 (9-11), 59.8 min | 0 / 4 / 26 | 52 64 59 55 47 54 50 54% | 51 / 78 / 43, and 504 slams | 12 (10-12) |
| noworkflow (no long-running mode, orchestrator, caching or swarm) | d9 (9-10), 57.3 min | 0 / 19 / 11 | 77 79 70 78 78 66 69 71% | 56 / 0 / 98 | 7 (5-8) |
| average | d14 (13-19), 89.6 min | - | 61 70 62 61 61 61 59 59% | 28 / 70.5 / 129 | 6 (4-9) |

On vibes (the expert 55.0 minutes, day 9) noworkflow is earlier / same / later in 0 / 6 / 24 games (63.5 minutes, day
10), nosteer in 0 / 10 / 20 (58.7, day 10) and the slammer in 0 / 5 / 25 (62.3, day 10). On staff (the expert 51.7,
day 9) noworkflow is in 7 / 17 / 6 (50.8, day 9), nosteer in 1 / 11 / 18 (57.0, day 10) and the slammer in 0 / 6 / 24
(60.2, day 10). The helper ships on day 9 (9-10) in 54.6 minutes and the ignorer on day 16.5 (12-19) in 90.1.

Against the agents branch's last table ("Recheck"): the expert 53.1 minutes, now 52.6; nosteer 55.5, now 55.9; the
slammer 60.4, now 59.8; noworkflow day 10 and 57.9, now day 9 and 57.3; autonomous-only day 12 and 64.6, now day 11
and 63.4; the ignorer day 16 and 86.7, now day 16.5 and 90.1. The work unit is the only change between those runs and
these: type mode does not touch the bot, and the scorecards of the nine round-3 profiles are the same line for line
before and after it merged. Which part of the work unit moved noworkflow a day, the rerun does not isolate.

#### One game, day by day

The expert on seed 1 (`fleet-trace.ts expert 1 10`). "Working" is the mean number of agents working, "limited" the
mean number out of usage. "Research done" counts the projects finished that day. Money is at bedtime. It ships on day
9.

| Day | Tier | Working | Limited | Output/s | Accounts | Accounts spent | Research done | Money |
|---|---|---|---|---|---|---|---|---|
| 1 | 2 | 1.21 | 0 | 0.68 | 1 | 1 | 3 | $477 |
| 2 | 3 | 2.05 | 0 | 1.37 | 2 | 0 | 4 | $506 |
| 3 | 4 | 2.44 | 0.01 | 1.16 | 2 | 1 | 3 | $595 |
| 4 | 4 | 1.05 | 0.10 | 0.66 | 2 | 2 | 3 | $643 |
| 5 | 4 | 1.36 | 0.10 | 0.75 | 3 own, 3 neighbours' | 3 | 1 | $728 |
| 6 | 4 | 1.69 | 2.02 | 0.89 | 3 own, 8 neighbours' | 6 | 2 | $540 |
| 7 | 5 | 2.94 | 0.82 | 1.69 | 3 own, 10 neighbours' | 10 | 0 | $867 |
| 8 | 5 | 3.43 | 0.57 | 2.17 | 3 own, 11 neighbours' | 13 | 0 | $1041 |

Day 1 runs a Max 5x account dry (400 of 400); before round 3 the expert took Max 20x on day 1, and the agents branch
shows the same Max 5x. Tier 4 on day 3 is where the 5x usage starts: on day 4 both accounts are spent, an agent sits
offline without its cloud box, and output falls to 0.66 a second. The reveal on day 5 brings the neighbours, 3 accounts
that day and 8 by the end of day 6, when two agents stand out of usage for most of the day. With 10 and 11 neighbours'
accounts on days 7 and 8 output is the game's highest, 1.69 and 2.17 a second, and no research is bought after day 6:
the money goes to accounts. Sales are $95 a night from day 3 and $245 from day 7.

The slacker on seed 1 (`security-trace.ts slacker 1 4`) shows Away at 9:50 and has the jiggler at 10:54. Day 1
stops it at the floor, 20: of the 60 security that day took, skipped meetings took 29.4, unanswered pings 13.7, missed
emails 10.6 and showing Away 6.6 (the deputy gave 0.3 back). With the floor set to 0 the same trace fires it at 15:12
(16:39 before round 3: missed mail costs more since Respond or Archive). On day 2 it is fired at 13:49 (12:44 before).

#### Against the targets

1. **Pace: met for the expert; for the average on standard and vibes, not on staff.** The targets are the expert on
   about day 9 (8-10) and the average on day 13 to 15.
   - The expert wins on day 9 (9-10) in standard, 9 (9-10) in vibes and 9 (8-10) in staff.
   - The average wins on day 14 (13-19) in standard and in vibes, and 17 (14-19) in staff. It never loses. Its range
     runs to day 19 in every mode.
   - The novice is fired in 27 games of 30 and lasts the 25 days in 3. It reaches tier 2 on day 3, and tier 3 on day
     11 in 9 of 30 games.
   - Through tier 4 each tier takes longer than the one before. Tier 5 (need 1400) is shorter than tier 4, for the
     expert (14.7 minutes against 21.1) and now for the average too (30.7 against 35.3).
   - The expert's longest stay in a tier is a median of 4 days and a maximum of 4, in tier 4 (3 and 4 before round 3).
2. **The first day: met.** For the average:
   - tier 1 at 73 s;
   - tier 2 at bedtime, in all 30 games;
   - a first purchase at 8 s;
   - security 81 at bedtime (65 at the lowest).
   No breach starts on day 1: the hackers arrive on day 2, whatever was clicked (11 of 30 average players click a
   day-1 phish and pay for it in security only).
3. **Both laptops: met.**
   - The slacker is fired on day 2 in all 30 games (the jiggler no longer softens a day away; day 1 cannot fire
     anyone), and the afk player loses on day 3 (2-3).
   - The dutiful player is never fired and never ships.
   - Day 1 at the work laptop holds after Respond and Slacker: 29% of the day for the expert and 33% for the average
     (29% and 32% before round 3).
   - The work laptop locks past the Away grace (user, 2026-11-27; "The lock"). The expert meets it 0.1 times on
     day 1 and 0.2 on day 2. The average meets it 1.2, 1.1, 1.0 and 0.3 times on days 1 to 4, of about 11 turns to the
     work laptop a day, and never after the mouse jiggler (`sign-ins.ts standard`).
   - The user's rule holds in `src/sim/integration.test.ts` (11 of 11 pass on this build; the agents pass made two
     research tests one):
     - 5 in-game minutes away costs nothing;
     - an hour away costs a few points, which the afternoon wins back;
     - a work day away with the breach on ends the run or leaves security under 10;
     - with the mouse jiggler, the same day away still costs over 40 security or the job;
     - each opsec upgrade cuts the heat that work-hours commits raise, and evening commits raise none.
4. **No dominant degenerate strategy: partly met.**
   - max-agents never ships: it never buys research.
   - autonomous-early drowns, fired on day 6.5.
   - autonomous-only wins on day 11, two days after the expert.
   - no-research never ships, and the sleeper needs 15 days.
   - Slamming loses: the slammer ships on day 10 in 59.8 minutes, and the card-chainer, whose re-prompts on a card's
     run are slams, on day 10 in 60.7.
   - The gap: on staff the lazy probe ("Exploit hunt") ships on day 8 (7-9) in 48.2 minutes, against the expert's
     day 9 (8-10) and 51.7. It is earlier in 16 games of 30 and later in 4. Before round 3 it was 1.8 minutes ahead,
     on the same day. On standard it is now level with the expert (52.9 minutes against 52.6, earlier in 2 games and
     later in 1), where it was 3.9 minutes ahead. The expert on staff is 4.1 minutes slower than before round 3 (2.8
     of them on the agents branch, where steering and cards compete for the same attention) and lazy 2.4; the rerun
     does not isolate why lazy lost less.
5. **The economy: mostly met.** These parts hold:
   - **The first days are tight.** On day 1 the expert takes Max 5x ($18 a night) and spends all 400 of its usage,
     and three research projects ($150) are all it buys. It moves to Max 20x on day 2.
   - **Pay rewards the work.** An A pays $420, a B $350, a C $280.
   - **Revenue arrives on time, cloud boxes later for the expert.** From tier 4, wishlists pay $95 a night, and the
     expert earns $170 on day 7 and $245 on day 8 as sales grow. It no longer buys the early-access page (0 of 30;
     $445 on day 8 before round 3): the fix round of the agents pass found its money going to its workflows' usage in
     the neighbours' plans, and noworkflow, which buys the page in all 30, earns $445 on day 8. The average rents its
     first cloud box on day 1 in all 30 games. The expert rents one in 20 of 30, on day 5 (12 of 30, on day 3.5,
     before round 3; 21 of 30, on day 6, on the agents branch).
   - **Nobody competent goes broke.** No profile ends broke in any mode. The expert's lowest money is about $471.

   **The hallway: met, from tier 4** (economy pass, see "The neighbours pay"). Your own three accounts run dry at
   Closed Beta, and the reveal comes on day 5 (4-6) for the expert and 6.5 (6-8) for the average. From then the
   neighbours are the way past them: an expert who recruits nobody (`norecruit`) ships on day 18 (16-19) in 99.6
   minutes, 9 days after the expert (7 before round 3). The ignorer, which shuts every door, ships 7.5 days after the
   helper. It still pays only from tier 4, not tiers 2-3: the reveal must wait for the third identity.
6. **Escalation: partly met.**
   - **Work load ramps.** The expert spends 29% of the day at the work laptop on day 1 and 45% on day 8. The
     average goes from 33% to 56%.
   - **Heat ramps less than on 2026-11-28.** It climbs to 57 by day 8 for the expert with opsec (54 before round 3,
     about 80 on 2026-11-28).
   - **Opsec works but does not pay.** Without it (the expert's order without the private repo, commit accounts,
     talking points and timestamp laundering) the expert's heat is 58 on day 6 and 83 on day 8, and 15 games of 30
     get a congressional letter, on day 8. With it, no game does. The expert without opsec ships 0.3 minutes sooner
     (52.3), on the same day 9, earlier in 1 game and later in 2.
   - **The congressional letter is back for a player without opsec.** Before round 3 it came in 1 game of 30
     without opsec; now it comes in half of them. hybrid-auto and away-autonomy, with opsec, get one in 5 games of 30,
     on day 9. The rerun does not isolate which change brought it back.
   - **The breach never touches an attentive player.** The meter's median stays at 0 for the average every day, and
     for the expert on every day but day 7 (2). It ends only neglect. The expert misses 2 to 4 work items a day on
     days 6 to 8, where it missed 0 or 1 before round 3; the agents pass moved it (3 to 6 on its branch).
7. **Slamming does worse than the expert: met.** (user, 2026-11-30) "If you're slamming more prompts into the agent,
   it doesn't always help." The slammer ships on day 10 (9-11) in 59.8 minutes, later than the expert in 26 games of
   30 and earlier in none, its fleet at 47-64% efficiency where the expert's runs at 60-80%. On vibes it is later in
   25 games, on staff in 24.
8. **Never steering does worse than steering well: met.** nosteer ships on day 9 (9-12) in 55.9 minutes, later than
   the expert in 11 games of 30 and earlier in none (mean day 9.47 against 9.03), and misses 83.5 wrong turns a game
   to the expert's 48.5. On vibes it is later in 20 games, on staff in 18 (earlier in 1).
9. **Efficiency matters: partly met.**
   - **Clearly higher than the average's: early and over the game, not late.** The expert's fleet runs 10 to 16 points
     above the average's on days 1 to 5 (74 80 73 77 76% against 61 70 62 61 61%) and level on days 6 to 8 (61 60 60%
     against 61 59 59%), when every agent of the expert's tier 5 is a workflow. Over the whole game it runs at 66%
     against 61%, and in tiers 4 and 5 at 63% against 60% (nosteer 61% and 60%, noworkflow 72% and 72%; the agents
     unit's `.drafts/r4/probe.ts`, 30 seeds). On the agents branch it was 66% against 59% and 63% against 57%: the
     average gained 2 or 3 points with the work unit, and the rerun does not isolate why.
   - **A player who steers needs fewer neighbour accounts: met, measured as need.** Both the expert and nosteer
     recruit every neighbour they can (10.9 and 10.6 at most), so the accounts held cannot show it. Capped at a number
     of neighbour accounts (the agents unit's `.drafts/exp2.ts`, 30 seeds):

     | Neighbour accounts at most | expert (steers) | nosteer |
     |---|---|---|
     | 4 | d10 (mean 10.13), 56.9 min | d11 (mean 11.20), 61.7 min |
     | 6 | d9 (mean 9.40), 53.9 min | d10 (mean 10.30), 58.3 min |
     | 8 | d9 (mean 9.23), 53.4 min | d10 (mean 9.73), 56.1 min |
     | as many as it needs | d9 (mean 9.03), 52.6 min, 10.9 held | d9 (mean 9.47), 55.9 min, 10.6 held |

     The expert with 6 ships as soon as nosteer with all it wants (mean day 9.40 against 9.47, 2 minutes sooner);
     nosteer with 6 ships a day later.
10. **Workflows: partly met** (met on the agents branch). A profile without them never beats the expert's finish day
    but often matches it: noworkflow ships earlier in no game of 30 and later in 11, on the same median day 9 (mean
    9.40 against 9.03, 57.3 minutes against 52.6). On the agents branch it shipped on day 10, later in 20 games and
    earlier in 1; the work unit is the only change since, and the rerun does not isolate which part of it. On vibes it
    is later in 24 games and earlier in none (day 10 against 9). On staff the expert's best line has no workflows (a
    player who reads its cards keeps its agents off them), and noworkflow is level with it. `src/bot/workflows.test.ts`
    (seeds 1-8: never earlier, a quarter of a day and 2 minutes later on the mean) still passes.

11. **Hunger sends you out: met** (round 4, the hunger unit; "Hunger sends you out"). The targets: the expert finishes
    no later than `delivery-only`, in days and minutes; `delivery-only` is hangry at least 30 s a day; the expert's
    finish day moves by at most one day from day 8-9.
    - The expert ships on day 9 (9-10) in 54.3 minutes; `delivery-only` on day 9 (9-12) in 55.9, and loses 6 games of
      30 (5 fired, 1 breach). Seed by seed the expert ships sooner in 14 games (6 of them `delivery-only`'s losses), on
      the same day in 13 and later in 3; in real minutes it is no slower in 15 of the 24 games both won.
    - `delivery-only` is hangry 59.2 s a day (38 to 92 on days 2 to 8).
    - The expert still ships on day 9 (9-10), 1.5 minutes later than before the unit (52.8).
    - Nothing was tuned: the first pass met all three.

### Exploit hunt

The adversarial playtest after the balance pass reran every table above (each reproduced exactly) and then
played the expert with one degenerate habit at a time (`Profile.quirks`, probes listed in `src/bot/README.md`).
Standard realism, 30 seeds, 25 days, rerun on the build of 2026-11-29; real minutes to ship, median day in brackets.
The expert is 54.9 (d9) on standard and 47.6 (d8) on staff.

| Probe | Standard | Staff | What it shows |
|---|---|---|---|
| pause-scummer | 46.7 (d8) | 36.1 (d6) | Pausing to read is the strongest habit there is, and still never under 6 days. |
| deny-all | 55.2 (d9) | 47.2 (d8) | Fixed. Without skip-permissions it ships in 59.9 against the expert's 57.2. Before the fix, pressing N unread beat reading (50.8 vs 52.6). |
| card-killer | 59.0 (d10) | 69.3 (d11) | Fixed. On staff it is the coin flip (69.2). Before the fix, closing an agent that raised a card dodged it, 54.9 on staff against the coin flip's 83.7. |
| kill-blocked | 54.9 (d9) | 46.6 (d8) | Fixed with card-killer: a pane waiting on an answer cannot be closed. |
| card-chainer | 55.3 (d9) | 43.0 (d7) | Re-prompting on top of a card's run gets more cards and ships no sooner than the card-sharp (43.0). |
| hybrid-auto | 59.5 (d10) | 57.0 (d9) | Long-running mode for a player who re-prompts anyway burns 1.5x usage for nothing. |
| away-autonomy | 63.3 (d10) | 64.2 (d11) | Toggling it on only while at work is worse still. |
| recruiter | 59.0 (d10) | 56.8 (d9) | Recruiting every neighbour as early as it can costs 4 minutes on standard. It misses 3 or 4 work items a day on days 2 to 5, where the expert misses 0 or 1. |
| lazy | 51.0 (d9) | 45.8 (d8) | Now faster than the expert: 3.9 minutes on standard and 1.8 on staff, on the same day. It was 1.2 minutes slower on 2026-11-28. The walk moved it: a turn between the laptops takes 1.82 s (was 0.35 s), and lazy turns less. Its heat reaches 74 by day 8, but security stays at 100. |
| meeting-skipper | 57.2 (d9) | 51.2 (d8) | Never joining a meeting costs about two minutes on standard: never fired, but no A bonus. |
| email-ignorer | fired d7 | fired d7 | The inbox is not optional. |
| energy-drinker | 56.4 (d9) | 49.4 (d8) | Faster typing is not what limits the expert. |

The four exploits the playtest fixed, each with a regression test:

- **Denying every permission prompt unread** (`agents.test.ts`). A denied safe command cost only 30% of the
  remaining run, which the next prompt restarts anyway. A denied safe command now also leaves 4 slop
  (`AGENT_TUNING.denySafeSlop`, half a wrong card). Tried first and rejected: stopping the agent, and burning 8,
  15 or 25 usage; blanket denial still won with each.
- **Closing a pane that asked a question** (`agents.test.ts`). Closing an agent that waited on a permission
  prompt or a decision card and opening a fresh one dodged both for free. `agents/kill` is now refused while
  an agent is `blocked` or `deciding` (`STATUS_RULES.closeRefusal`, `canClose`).
- **Signal posts told apart by their author** (user rule; `feed.test.ts`). 25 of the 36 signal authors never
  wrote an ordinary post, so the handle, name and avatar marked a live emergency without reading it, and the
  likes were always a neutral post's. Every signal post now comes from one of the feed's regular voices and
  rolls the likes that author's ordinary posts get.
- **A day away behind the mouse jiggler** (user rule; `integration.test.ts`). The compounding of misses keyed on
  the status dot, which the jiggler keeps green, so a whole work day away under the breach cost about 20
  security of 100: you could sit in the hallway all day. Misses now compound while you are off the work laptop
  past the grace, whatever the dot shows; the jiggler still stops the Away drain and the faster pings.

Also checked and found sound: flipping plans all day gives one plan's usage and one bill
(`compute.scenario.test.ts`); nothing lands while paused, in any system; delegation stops at its daily limit;
sleeping at 5 PM sharp costs 7 days (was 4; see "Results"). A 30-day soak in each realism mode
(`src/bot/soak.*.test.ts`: the average player on 10 seeds, the dutiful one for all 30 days) finds nothing
non-finite, no timer below zero, every list within its bound, and a game saved on day 4 replays identically from
the live game's inputs. The soaks and `compute.scenario.test.ts` pass on the build of 2026-11-29.

### After the browser playtest (2026-11-28)

Eight testers played the game in a browser, three teams fixed what they found, and the decision deck was rebuilt.
Every Civilatum table on this page was rerun afterwards; the tables below record that rerun. What changed in the
rules the bots play by:

- A phish handed to the deputy is a wrong call (`WORK.email.wrong`), and still uses up a delegation.
- Every email carries a reply text (decoys for the kinds that want no reply), so sending a reply to the wrong
  email costs the typing as well as the wrong call.
- A compromised system is never less urgent than the probe it fell from (`incidentUrgency` 1, was 0.75).
- A waiting agent cannot be closed even while it is offline or out of usage.
- The deck is 140 cards (was 112). The 112 were rewritten so the right answer is not the longest option (it was
  in 64% of them, now in 36% of the deck, against 39% by chance), and 28 new cards have the agent's own plan as
  the right answer. Two blind solvers picked the marked answer on all 28.
- Toasts, key gates, saves and layout changed nothing a bot can see.

Against the tables from before (the lock's "After" column below and the first edition of the realism table):

| Profile | Before | After |
|---|---|---|
| expert, standard | 30 won, d8 (8-9), 51.0 min | 30 won, d9 (8-9), 52.7 min |
| average, standard | 30 won, d13 (12-15), 86.0 min | 30 won, d13 (13-14), 87.8 min |
| novice, standard | 29 fired, 1 timeout, ended d8.5 (4-25) | 29 fired, 1 timeout, ended d8 (3-25) |
| expert, vibes / staff | d9 (8-10) / d8 (7-10) | d9 (8-9) / d8 (7-10) |
| average, vibes / staff | d13 (12-15) / d15 (13-20) | d14 (13-16) / d16 (13-19) |
| coin-flip, staff | 85.2 min (d13) | 89.3 min (d14) |
| card-sharp, staff | 42.5 min (d7) | 42.4 min (d7) |

- **Targets still met.** The expert ships on day 8 or 9 in every mode and the average on day 13 on standard.
  Nobody who won now loses. The expert's median moved from day 8 to day 9 on 1.7 more minutes: 19 of its 30
  games now run into day 9.
- **Staff got a little slower for a weak eye.** A coin flip is four minutes slower and the average a day slower;
  the card-sharp is unmoved. The bots answer by difficulty, not by reading, so this is the deck's mix and new
  dice, not the agent-right cards as such (inferred, not isolated).
- **The lock bites as before** (`npx tsx scripts/balance/sign-ins.ts standard`): the expert never signs in; the
  average signs in on 11%, 9%, 5% and 2% of its turns to work on days 1 to 4 and never after; the novice on 38%,
  40%, 27% and 5%.

### The lock (user rule, 2026-11-27)

"The alerts that you get on your work computer are better: they're easier and you don't have to parse anything.
But [the feed] has the advantage that you don't have to get up and get back in. You don't have to change
positions." Before this rule, turning to the work laptop cost 0.35 s and its light at the home laptop's edge
already said how urgent work was, so the feed's signal posts were never worth reading. Now showing Away (25 s off
the work laptop in work hours, never with the mouse jiggler) locks it: dark and silent from everywhere else unless
cross-laptop alerts are researched. Since the code rule (user, 2026-11-28), sitting back down shows a lock screen:
a 4-digit code reaches your phone `WORK.presence.codeSec` (1.0 s) after you sit, and you are in on its last digit.
`docs/DESIGN.md` ("The lock") has the whole rule.

The before-and-after table below was measured when the lock came in, with a fixed wait in place of the code.

`pnpm bot -- --profile expert,average,novice,slacker,dutiful --realism standard --seeds 30 --maxDays 25`, before
(the commit before the lock) and after:

| Profile | Before | After |
|---|---|---|
| expert | 30 won, d8 (8-9) | 30 won, d8 (8-9): the same 30 games |
| average | 30 won, d13 (12-14) | 30 won, d13 (12-15) |
| novice | 24 fired, 6 timeout, ended d13 (5-25) | 29 fired, 1 timeout, ended d8.5 (4-25) |
| slacker | 30 fired, d1 (1-2) | 30 fired, d1 (1-2) |
| dutiful | 30 timeout | 30 timeout |

Vibes and staff, expert and average (won day, median and range): vibes 9 (8-10) and 13 (12-15) before and after;
staff 8 (7-10) for the expert before and after, and 15.5 (13-18) before, 15 (13-20) after, for the average.

How often the lock bites: sign-ins over all turns to the work laptop, per game and day, mean of 30 games
(`npx tsx scripts/balance/sign-ins.ts standard` and `staff`; the day table's `sign-ins` column gives the
medians). Rerun on the build of 2026-11-29, with the code.

| Day | 1 | 2 | 3 | 4 | 5 on |
|---|---|---|---|---|---|
| expert, standard | 0.4 of 15 (2%) | 0.1 of 19 (1%) | 0 of 21 | 0 of 20 | 0 |
| expert, staff | 0.2 of 15 (1%) | 0.1 of 20 (1%) | 0 of 20 | 0 of 22 | 0 |
| average, standard | 1.4 of 11 (12%) | 1.2 of 12 (10%) | 0.9 of 12 (7%) | 0.4 of 12 (4%) | 0 |
| average, staff | 1.4 of 11 (13%) | 1.4 of 11 (12%) | 1.2 of 11 (11%) | 0.5 of 11 (5%) | 0 |
| novice, standard | 2.6 of 6 (41%) | 2.3 of 6 (41%) | 2.1 of 6 (35%) | 0.2 of 7 (3%) | 0 |

What it shows:

- **An attentive player hardly notices it.** The expert's glow brings it back well inside the 25 s grace, and its
  clock (`attention.presenceSec`, 18 s) would anyway. It now meets the lock about once in three games on day 1,
  where it never did on 2026-11-28. The walk and the friends moved it: a trip to the door or an errand can keep it
  away past the grace (inferred, not isolated). The average's habit is 22 s (24 before the walk, which adds 1.5 s
  to the way back), so only its tunnel vision and long tasks lock it out.
- **Long absences cost.** The novice checks on work every 35 s: before the jiggler, over a third of its returns are
  sign-ins, and between 25 and 35 s it is blind to a ringing meeting. When the lock came in, the novice ended day 1
  8 security lower and was fired about four days sooner. It was not winning before.
- **The mouse jiggler ends it.** No profile signs in from day 5 on: every one has researched the jiggler by then,
  and the work laptop never locks after it. So the lock (and the feed's edge over the glow) lasts the first three
  or four days. The rule says the jiggler keeps the laptop unlocked; this is what that costs the rule.
- No profile needed a new habit for the code: every one already goes back by the clock without reading any light.
- When the lock came in, the exploit probes on standard finished as before, to the day; lazy, the probe that stays
  off work longest, shipped in 52.0 minutes against 52.1.

### The neighbours pay (economy pass, 2026-11-29)

(user, 2026-11-28) "it's not stated that he has to care about his neighbors at the beginning but eventually he does
in order to get more Claude accounts because you're limited and the only way is to get other people."

Before this pass the friendship rules worked and the economy defeated them. Your own three accounts (2,400 usage a
day on Max 20x) fed any fleet a player could keep busy: the expert peaked at about 1,900 a day, the reveal fired in 1
game of 30, and an expert who recruited nobody also shipped on day 9. Helping with knocks only cost time, so the
player who ignored every one shipped a day before the one who helped.

What changed, and why:

- **From Closed Beta every agent-second burns five times the usage** (`TierDef.usageMult`, `compute/usagePerSec`). It
  is the one big lever: the late game now needs about 6,000 usage a day for the two or three agents a quick player
  keeps busy. Your own accounts run dry at tier 4, on day 4 to 6, which is the reveal. Tiers 0 to 3 are untouched, so
  the first days play as before.
- **Tiers 4 and 5 need less work** (1000 and 1400, were 1250 and 2600), so a player whose neighbours feed the fleet
  ships when the expert and the average did before.
- **Max 20x costs $24 a day** (was $38). Usage is now most of the late game's bill, and at $38 the average could not
  pay for the accounts its fleet needed and research too. Pro and Max 5x are unchanged, so the first day's choices
  are as before.
- **An errand earns +4** (was +2). Drop-ins take turns, so by the reveal each neighbour has knocked about once: with +2
  nobody a helper had helped could say yes at once (0 of 30 games with two such people; +3 gave 9 of 30). With +4 the
  three easiest-going do after one errand, and anyone after two (26 of 30).
- **Three drop-ins a day** (were two; fix pass). At two, by the reveal three of the twelve had never knocked, so a
  player who ignored every knock still had three doors (1-6) to pitch at, recruited from them, and shipped with the
  helper. At three everyone has knocked by the reveal, the ignorer has 11 or 12 doors shut, and helping pays. 2.5 a
  day gave 2 days in the median too, but only +2.3 on average.
- **A recruit's demands come once per 250 s per point of friendship** (were every 100-170 s for all of them, shortened
  by a quarter per extra recruit). Close friends ask rarely, so five neighbour accounts cost less than they save.
- **An ignored knock stays at -2.** With world.md's -1 an ignored door is still open, and a player who ignored every
  knock reached the reveal with no door shut.

Standard realism, 30 seeds, 25 days, the bot changes below included. Real minutes to ship in brackets. "Before" is
the base of the pass; "after" is after its fix pass (the ignorer row is the ignorer of the brief, which ignores every
knock all game).

| Profile | Before | After |
|---|---|---|
| expert | d9 (9-10), 57.9 min; reveal 1/30 | d9 (8-10), 54.9 min; reveal 30/30 on day 5 (4-6) |
| average | d17 (15-18), 109.2 min; reveal 0/30 | d15 (14-18), 99.2 min; reveal 30/30 on day 6.5 (6-11), 25 by day 7 |
| norecruit (expert, never asks) | d9 (9-10), 58.2 min | d16 (14-17), 85.9 min |
| expert asking at most two | - | d10 (10-11), 58.3 min |
| expert asking at most five | - | d9 (8-10), 55.2 min |
| helper | d10 (9-11), 63.0 min | d10 (9-10), 58.1 min |
| ignorer | d9 (8-10), 56.4 min | d13.5 (10-17), 73.4 min |
| latecomer (ignores until the reveal, then helps) | - | d10 (9-11), 59.1 min |
| novice | 30 fired, d8 (4-24) | 30 fired, d7 (3-25) |
| slacker | 30 fired on day 1 | 30 fired on day 1 |

Against this pass's targets:

1. **Your own accounts run out mid-game: met.** The expert runs dry on day 5 (4-6), the average on day 6.5, in 25
   games of 30 by day 7. Never on day 1 or 2.
2. **Neighbours are the way past it: met.** The expert who asks nobody ships 7 days later. With overage on it ships
   on day 11 (9-12): overage is no way round them.
3. **Helping pays: met.** The ignorer ships 4 days after the helper (paired by seed, median 4), 15 minutes later. It
   reaches the reveal with 11 or 12 doors shut and gets 0 to 2 accounts all game.
4. **Friends are not a tax: met.** An expert that stops at five neighbour accounts ships a day (3.8 minutes) before
   one that stops at two.
5. **The "Oh no" is a moment: met.** At the reveal the expert has 2 people who would say yes at once (2-3), in 30 of
   30 games two or more; the helper 2 (1-4), in 26 of 30. The latecomer, which ignores every knock until the reveal
   and then helps, has 10 to 12 doors shut at it, gets its third account 1 to 3 days later (2 in the median, the
   helper 1), and ships with the helper.
6. **Pace: met for the expert, at the edge for the average.** The expert ships on day 9 (8-10) in standard, 10
   (9-11) in vibes and 8 (7-10) in staff. The average ships on day 15 (14-18), 17 (15-19) in vibes and 17 (13-22) in
   staff, each sooner than before this pass but above BALANCE's day 13. The third drop-in costs the average about
   two minutes against the pass before its fix.

What it costs elsewhere: the no-research probe holds one account at Closed Beta, never meets the reveal (it needs all
three identities), and wins 17 of 30 games, on day 24 or 25, where it won 30 of 30 on day 20 before the pass. The
tier-up now says that usage burns 5x, but the reveal's trigger is a friendship rule this pass leaves alone.
max-agents, already 0 of 30 before the pass, now ends 4 games in a breach and 4 fired (were 1 fired) with the third
drop-in.

The bot plays the new economy (`src/bot/policies.ts`):

- It asks a neighbour for an account only after the reveal: until then nothing has told it they have one.
- Out of usage with every identity it may open already open, it buys the next one (Second Email, the LLC) before
  anything else in its order.
- It learns how busy it keeps its agents, day by day, instead of assuming 75%, and plans usage with that.
- "Short of usage" now means its meters ran out today or all but ran out yesterday with nothing bought since. Before,
  a day that ran out kept it buying usage the next day too.
- A recruit costs it rent plus a Pro in the bank, not four days of a Pro in spare money. In work hours, with the work
  laptop quiet, it will walk 20 s for a friend who says yes at once.
- It answers a demand with a grudge only when the friendship can spare it, since a grudge now brings the next demand
  sooner.
- The expert and the average recruit as many neighbours as they need (were two and one). New probes: `norecruit`,
  the expert never asking anyone; `latecomer`, the expert ignoring every knock until the reveal and helping with every
  one after it. The `ignorer` ignores every knock all game, as the brief defines it.
- It plans the day's usage to the hour it goes to bed, not the clock's bedtime: the sleeper (bed at 5 PM) rationed for
  hours it would sleep through, ran one agent from Closed Beta, and timed out in 16 of 30 games. Now it wins 30 of 30
  on day 16 (13-20).
- With overage on, it moves an agent off an account that hit its limit onto one with usage left, instead of paying
  overage for it, and counts itself short once every account is spent. Before, the expert with overage paid about $390
  a night at Closed Beta with half its usage unspent and shipped on day 14.

### The first day and your boss (user, 2026-11-29)

"I think a bit of a grace period on the first day is fine but if you're not doing your job, you get fired. ... maybe
just for the first day". Then, of the warning: "so let's make the threats less of an unmistakeable thing. When I got
fired it was a fucking surprise, ..., so it gets to be a bit of a surprise for the player as well. They get a text
message from their boss at every threshold, with the final one being a notification that they've been put on a
performance improvement plan." `docs/DESIGN.md` ("Job security, heat and snark") has both rules.

**The floor.** On day 1 nothing takes job security below `JOB_TUNING.firstDayFloor`. To pick it, `first-day.ts`
plays a day 1 out in the hallway (never at a laptop, so it ends at the floor), then day 2 on by each profile, 30 seeds:

| Floor | Away again on day 2 | Expert fired d2 / by d4 | Average fired d2 / by d4 | Novice fired d2 / by d4 |
|---|---|---|---|---|
| 10 | fired 30/30, median 10:48 AM | 0 / 0 | 1 / 7 | 23 / 28 |
| 15 | fired 30/30, 11:24 AM | 0 / 0 | 1 / 4 | 18 / 28 |
| **20** | fired 30/30, 11:50 AM | 0 / 0 | 0 / 1 | 11 / 28 |
| 25 | fired 30/30, 12:12 PM | 0 / 0 | 0 / 0 | 5 / 27 |
| 30 | fired 30/30, 12:24 PM | 0 / 0 | 0 / 0 | 2 / 26 |

At 20 a second day away still ends before lunch, and a player who works day 2 is not fired for day 1 (the average
ends day 2 at 24). Below 20 a wasted day 1 starts firing the average; above it a second wasted day lasts past noon.

**The texts.** Four rungs, `JOB_TUNING.boss`: 60, 45 and 30, then the performance improvement plan (PIP) at 20, the
floor, so a wasted day 1 ends on it. A fall past several rungs texts each, 8 s apart, and the nightly review's fall
texts that night. A rung texts again only 10 above it, and the PIP then ended at 40. The words come from
the run's dice without moving them (`pickQuiet`), so the texts change no outcome.

`pnpm bot -- --profile expert,average,novice,slacker,helper,ignorer --realism standard --seeds 30 --maxDays 25 --card`,
before (the build of 2026-11-29, commit `c0f2eeb`) and after:

| Profile | Before | After | Boss texts a game | Put on a PIP |
|---|---|---|---|---|
| expert | 30 won, d9 (8-10) | the same 30 games | 0 | 0/30 |
| average | 30 won, d15 (14-18) | the same 30 games | 0.1 (2 games, from day 3.5) | 0/30 |
| novice | 30 fired, d7 (3-25) | the same 30 games | 4.4 (from day 2) | 30/30 |
| slacker | 30 fired, d1 (1-1) | 30 fired, d2 (2-2) | 4 (day 1, one at each rung) | 30/30 |
| helper | 30 won, d10 (9-10) | the same 30 games | 0 | 0/30 |
| ignorer | 30 won, d13.5 (10-17) | the same 30 games | 0 | 0/30 |

- **Only the slacker moved.** Day 1 holds it at 20 and day 2 fires it. Every other profile plays the same 30 games
  to the same tables: none of them reaches the floor on day 1, and the texts move no dice.
- **The expert never hears from the boss**, nor do the helper and the ignorer. The average hears from her in 2
  games of 30, at 60 and 45 only. The novice, which loses, hears at every rung on its way down and is on a PIP in
  every game before it is fired. The slacker hears once at each rung on day 1, in every game. When a single
  compounded miss took it past two rungs at once, only the deeper one used to text, and 9 games of 30 had no text
  at 30. Now each rung it passes texts in turn.

### Respond or archive, and Slacker (user, 2026-11-30)

"Approve/deny/reply/archive/phish = confusing. Respond or archive." "Emails should have a longer timer and can be
batched. Office messages should be more noticeable. Maybe like a second tab, 'Slacker'." `docs/DESIGN.md` ("The job")
has the rules. What they cost a player, and the numbers picked with the bot:

- **An approval now takes typing.** It used to be one click; it is a response now, typed like any other (about 1.3 s
  for the average).
- **Chat costs a switch.** Answering a ping means Tab to Slacker and, later, Tab back to the mail: an action and a
  reaction time each way (the bot pays both, `Player.toApp`). For the average that is about 1.7 s a ping, and it was
  the biggest cost of the change: before the retune the average shipped 3 days later (day 18), of which a switch with
  no reaction time won back 2.
- **So pings are rarer and weigh more**: every 42-75 s (was 35-62), 21-31 s to answer (+3 s for the switch), missed -2
  (was -1.3). **Mail is a little rarer** (every 19-35 s, was 17-31), with clocks of 65 / 90 / 120 s by urgency (was
  35 / 50 / 75): two to four in-game hours, so it can collect for a sitting.
- **The rule of 2026-11-27 still holds** (`src/sim/integration.test.ts`, 12 of 12). With long clocks only two to four
  emails run out in a day away (five to seven before), so a day away held too few misses to cost the job: on the
  first retune, with the jiggler, the cheapest seed lost 24 security of the 40 the rule wants. Missed mail costs
  -1.25 x urgency (was -0.5), and neglect compounds 35% a miss (was 25%). An attentive player misses almost nothing,
  so neither touches them. Probe: `npx tsx` of a script that plays `day2` of the integration test under each tuning
  (an hour away: mean loss 2.9, at least 2 in 5 of 8 seeds; a day away: fired on seeds 1-4; with the jiggler: every
  seed loses at least 45, or the job in 2 of 24).
- **The deputy answers on its own.** One email a day at base (three with Delegate to Deputy), as its clock runs out,
  so it never touches mail a player deals with in time, however long they let it collect. It clicks a phish: a
  slacker's deputy can start the breach. (It stepped in at half an email's clock until 2026-12-01; a player batching
  every 2 in-game hours then handed it a phish on about a third of days.)

`pnpm bot -- --profile expert,average,novice,slacker,helper,ignorer --realism standard --seeds 30 --maxDays 25 --card`,
before (the build of 2026-11-29) and after:

| Profile | Before | After |
|---|---|---|
| expert | 30 won, d9 (8-10), 54.9 min; work 29% on day 1 | 30 won, d9 (8-10), 55.2 min; work 29% on day 1 |
| average | 30 won, d15 (14-18), 99.2 min; work 32% on day 1 | 30 won, d16 (14-19), 100.9 min; work 33% on day 1 |
| novice | 30 fired, d7 (3-25) | 20 fired, 10 timeout, ended d9.5 (3-24) |
| slacker | 30 fired, d2 | 30 fired, d2 |
| helper | 30 won, d10 (9-10) | 30 won, d10 (9-10) |
| ignorer | 30 won, d13.5 (10-17) | 30 won, d13.5 (10-17) |

- **The expert and the helper did not move**, nor did the ignorer. Their day-1 work share holds at 29-31%.
- **The average is 1.7 minutes slower**, a day on the median: the switches and the typed approvals, which the
  rarer mail and chat only partly pay back. Its day-1 work share is 33% (was 32%).
- **The novice lasts longer**: 10 of 30 games run to day 25 without a firing. Long mail clocks forgive its slow
  reading (it misses 3-5 items a day, as before, but fewer of them are mail), and the dearer misses do not make up
  for it. It still never ships.
- **The slacker is fired on day 2**, as the rule wants.

### Prompting like real programming (agents pass, 2026-11-30)

The owner, after playing the live game: "If you're slamming more prompts into the agent, it doesn't always help. I
would like it to be more like real-life programming. If you're carefully watching the CoT and prompting a lot you're
going to get some increase in efficiency but there's a lot of waiting. Like, if I give a prompt to my agent
mid-stream, I'm going to get more bang for my buck than if I had written twice as much in my initial prompt. So there
should be an 'agent efficiency' metric (I can do research to see it)." And: "When you get workflows, those are less
efficient per token. Similarly for multiple agents working on the same task--there's a penalty, but you can mitigate
it, and ultimately to complete quickly you need to [use them]." And: "requiring manual clicks on research options
doesn't add much." `docs/DESIGN.md` ("Agents") has the rules.

Before this pass a prompt's strength was its length, and re-prompting a working agent restarted its run at full
momentum: the expert re-prompted every agent with 5 s left (`rePromptSec`, now gone), so its agents never ran below
46% momentum. What changed, and why:

| Value | Before | After | Why |
|---|---|---|---|
| Prompt quality | length / 90, linear | (1 - e^(-3x)) / (1 - e^(-3)), `promptCurve` 3 | Twice as long buys little: 45 to 90 characters is +12% momentum (was +43%). |
| A prompt to a working agent | restarts the run, momentum never lower | steer, nudge or slam; never restarts | Slamming paid. |
| `momentumEndShare` | 0.3 | 0.45 | With no restart, a run you let finish carries more. At 0.3 the ignorer, bound by usage all late game, shipped on day 18 (was 13.5). |
| Wrong turns (`turnPerSec`) | - | 1 / 25 s working, one a run | Something to watch for. |
| Off course (`offCourseShare`) | - | 15% of output counts | 0.2 left the expert that never steers a day ahead of the expert. |
| A wrong turn lands (`turnLandSec`, `turnLandMomentum`, `turnLandUsageSec`, `turnLandSlop`) | - | 8 s; keeps 65% momentum; 4 s of usage; 3 slop if a faked test | 0.75 momentum made missing one cheap. |
| A steer (`steerBoost`) | - | momentum 1.15x a full prompt's | Worth more than any first prompt; 1.3 changed no finish day. |
| A nudge (`nudgeBoost`) | - | +0.06x, only when no message came in the last while | "gains little" |
| Interruption (`rereadSec`, `rereadMaxSec`, `interruptFadeSec`) | - | 1 s a message stacked, at most 6, fading at 1 per 20 s (was 10 s until the play-test fix round) | Slamming costs, and so does prompting blind on a timer. |
| Same-target penalty | falloff across every working agent | per target | "multiple agents working on the same task" |
| Git Worktrees / Orchestrator / Swarm falloff | +0.1 each, every agent | +0.1 / +0.2 / +0.1, every agent | The orchestrator splits the work of the agents it runs. The pass first gave the orchestrator's and the swarm's to long-running agents only, in a falloff of their own; the fix round below gave them to every agent and removed it. |
| Long-running usage (`workflowUsageMult`) | 1.5 (`AGENT_TUNING.autonomousUsageMult`) | 1.4; Prompt Caching -0.2, Swarm -0.1 | Workflows less efficient per token; research softens it, never below 1. |
| Orchestrator | +0.1 falloff | a new ticket (as strong as a full prompt, `ticketShare` 1) instead of drift, catches its agents' wrong turns at 4 s; needs Long-Running Mode | Workflows run without you. A ticket at 0.75 lost to steering on every probe. |
| Swarm Orchestration `agentWork` | 317 | 160 | Its falloff then helped only long-running agents (every agent since the fix round); at 317 it cost more than it bought. |
| Research | your clicks (`humanSteps`) and agent work | agent work | No clicks. |
| New research | - | Token Meter (tier 0, $50, 4 units): efficiency on; Prompt Caching (tier 3, $230, 62 units) | The metric is researched; workflows get cheaper. |

Standard realism, 30 seeds, 25 days. "Before" is the build this round started from (commit `7814849`), "after" the
end of this pass (`.drafts` of the unit: `bot-before-*.txt`, `bot-after-*.txt`). Real minutes to ship in brackets.

| Profile | Before | After |
|---|---|---|
| expert | 30 won, d9 (8-10), 54.9 min | 30 won, d9 (9-11), 52.8 min |
| average | 30 won, d15 (14-18), 99.2 min | 30 won, d14 (11-15), 86.8 min |
| novice | 30 fired, d7 (3-25) | 29 fired, 1 timeout, d7 (3-16) |
| slacker | 30 fired, d2 | 30 fired, d2 |
| helper | 30 won, d10 (9-10) | 30 won, d9 (9-10), 53.7 min |
| ignorer | 30 won, d13.5 (10-17) | 30 won, d15 (11-18), 81.2 min |
| expert, vibes / staff | d10 (9-11), 60.1 / d8 (7-10), 47.6 | d9 (9-10), 55.5 / d9 (8-10), 52.4 |
| average, vibes / staff | d17 (15-19) / d17 (13-22) | d14 (13-15) / 29 won, 1 fired, d16 (14-20) |

The probes, standard, after:

| Probe | Ships | Efficiency d1..8 | Wrong turns a game: steered / caught / missed | Most neighbour accounts |
|---|---|---|---|---|
| expert | d9 (9-11), 52.8 min | 67 80 71 80 79 65 61 60% | 44 / 50.5 / 47.5 | 10 (8-12) |
| average | d14 (11-15), 86.8 min | 62 69 66 63 63 67 60 60% | 26 / 49 / 111.5 | 6 (4-8) |
| nosteer (never steers) | d9 (9-10), 55.3 min | 59 70 62 63 66 62 59 60% | 0 / 65.5 / 82.5 | 11 (6-12) |
| slammer (re-prompts every working agent as fast as it can) | d10 (9-14), 59.2 min | 54 63 60 58 50 55 54 56% | 44.5 / 52 / 38, and 476 slams | 11 (10-12) |
| noworkflow (no long-running mode, orchestrator, caching or swarm) | d9 (8-10), 53.9 min | 68 81 73 81 83 74 77 83% | 44 / 0 / 73 | 7 (6-8) |
| hybrid-auto | d9 (8-10), 52.6 min | 67 80 74 85 78 64 62 61% | 43.5 / 49 / 44.5 | 9.5 (8-12) |
| away-autonomy | d9 (9-10), 55.4 min | 67 81 71 71 58 57 62 59% | 41 / 54 / 57 | 11 (8-12) |
| autonomous-only | 29 won, 1 timeout, d11 (11-12), 63.3 min | 79 68 68 70 34 28 26 26% | 20 / 58 / 33 | 10 (0-12) |
| card-chainer | d10 (9-12), 59.4 min | 67 66 62 60 62 59 56 58% | 40 / 49 / 47; its re-prompts on a card run are now slams (492 a game) | 11 (9-12) |

Against the brief's targets:

1. **Pace: met.** The expert ships on day 9 in every mode (52.8, 55.5 and 52.4 minutes), the average on day 14 in
   standard and vibes and day 16 on staff (one staff average of 30 is fired, on day 12). Removing the research clicks
   and the prompt curve sped up the average by 12 minutes; the curve gives a short prompt more than it used to.
2. **Slamming does worse than the expert: met.** 59.2 minutes against 52.8, efficiency in the 50s. A message on top of
   the last one gains nothing and re-reads longer; the old card-chainer exploit (re-prompting a card's run for another
   card) is now a slammer and ships a day late.
3. **Steering pays: met in minutes, not in days.** The expert that never steers ships 2.5 minutes later, the same day,
   and misses 83 wrong turns a game to the expert's 48 (the orchestrator catches the rest). One run, played out
   (`prompting.ts`): a 45-character prompt and a 24-character steer 1.5 s after a wrong turn make 102% of a full
   prompt's output per usage; 90 characters and the wrong turn missed make 49%; a nudge every 20 s 98%; a message every
   10 s 96%; slammed every 2 s 20% (with interrupts fading at 1 per 20 s since the play-test fix round).
4. **Efficiency matters: partly met.** The expert's fleet runs 5 to 17 points above the average's on days 2 to 5 (80,
   71, 80, 79 against 69, 66, 63, 63) and level with it from day 6, when it spends efficiency on workflows for speed:
   noworkflow stays at 74-83%. The steering expert holds 10 neighbour accounts at most, the non-steering one 11: fewer,
   by one.
5. **Workflows: not met** (see the fix round below for the measured reason; met after the recheck). The expert's best line uses them (every agent long-running once the orchestrator is in,
   steering the two it watches): 52.8 minutes against 54.5 handing over only the unwatched agents and 53.9 for
   noworkflow, the same median day. What holds workflows back is the economy: from Closed Beta usage, not attention, bounds the late fleet at
   about three agents, and a workflow burns 1.4x usage for the same output. Workflows turn neighbours' usage into
   speed (the expert holds 10 neighbour accounts, noworkflow 7); a cheaper way to buy usage late would make them pay.
   On staff a card-sharp player keeps its agents off workflows: a long-running agent punts each stop's card unread.

What it costs elsewhere: the ignorer, bound by usage all late game, ships on day 15 (was 13.5), so helping now pays
6 days instead of 4. Staff no longer beats standard for the expert (52.4 against 52.8 minutes; it was 47.6 against
54.9): steering and cards compete for the same attention, and the bot steers less on staff (33.5 a game against 44).

#### Fix round, after the independent check

An independent check of the pass found four ways round the rules and one picture that lied. Each is fixed at its
cause and has a regression test; `.drafts/check/exploits.ts` of the unit measures them (one agent or a fleet, 600 s,
12 seeds, vibes).

| Found | Cause | Fix | Before | After |
|---|---|---|---|---|
| Closing a working pane and opening a fresh agent restarted the run at full momentum: the re-prompt trick, three clicks longer | A new agent started cold for free | A new pane reads the codebase first (`coldReadSec` 3 s of usage, no output); a message never cuts a read short | kill and reopen every 10 s: 251 output, 112% efficiency, against 221 and 97% for reading the stream and steering | 175 and 78%; every 6 s, 130 and 60% |
| Long-running on for a run's last tick and off once the ticket started: every ticket at a steered agent's usage | The 1.4x was charged per tick of the mode, the ticket paid at the run's end | A ticket is the orchestrator's to its end (`Agent.runFrom`, `inWorkflow`) | 221 output for 314 usage (97%), as typing every prompt | 221 for 429 (71%), as leaving the mode on |
| With two agents or more on a target, a workflow made more per token than the same agents steered | The orchestrator's +0.2 and the swarm's +0.1 falloff went to long-running agents only | Both go to every agent (`sameTargetShare`) | 4 agents, late research: steered 62%, workflows 82% | steered 90%, workflows 81% |
| The Cloud tab's same-target bars disagreed with the sim | It drew `multiAgentFalloff^i`, the sim gave workflows their own share | One function for both (`sameTargetShare`) | sim 100 90 81%, bars 100 70 49% | both 100 90 81% |
| A slam's last line was an acknowledgement; at visibility 0 with Token Meter, "+100%" popped beside "99%" | `message` wrote the nudge line last; the pop rendered at any visibility | A slam ends on its re-read; pops from visibility 2 only, and say "output" | | |

Standard realism, 30 seeds, 25 days, the pass's end (`d58ef74`) and after this round (`.drafts/bot-fix-*.txt`):

| Profile | Pass's end | Fix round |
|---|---|---|
| expert | d9 (9-11), 52.8 min | d9 (8-9), 52.5 min |
| average | d14 (11-15), 86.8 min | d14 (12-15), 86.6 min |
| novice | 29 fired, 1 timeout, d7 (3-16) | 30 fired, d7 (3-17) |
| slacker | 30 fired, d2 | 30 fired, d2 |
| helper | d9 (9-10), 53.7 min | d9 (9-10), 53.9 min |
| ignorer | d15 (11-18), 81.2 min | d15 (10-19), 77.1 min |
| expert, vibes / staff | d9, 55.5 / d9 (8-10), 52.4 | d9 (9-10), 54.8 / d9 (8-11), 49.5 |
| average, vibes / staff | d14 / 29 won, 1 fired, d16 | d14 (12-15) / 30 won, d16 (14-19) |
| slammer / nosteer / noworkflow | d10, 59.2 / d9, 55.3 / d9, 53.9 | d10, 59.9 / d9, 54.5 / d9, 54.3 |

Fleet efficiency, standard, days 1-8: expert 75 80 74 81 81 63 60 62%, average 63 67 64 64 65 64 64 61%.

**Workflows: still not met, and why** (the recheck below found the cause and met it). Per seed, noworkflow ships earlier than the expert in 3 games and later in 2,
mean day 8.93 against 8.97, 53.9 against 52.1 mean minutes. Measured with `.drafts/exp2.ts` of the unit (30 seeds):

- Workflows pay where they are used. The expert never running an agent long-running, on the same research, ships
  later in 5 games and earlier in none (mean day 9.13, 54.9 minutes).
- Workflows and steering stand in for each other. Without workflows, never steering costs a day (mean day 10.03,
  59.6 minutes, later in 29 games of 30); with them, 2.5 minutes (nosteer, mean day 9.20). The expert does both and
  gets the most of one.
- What caps them is usage. With every plan holding ten times the usage, the expert ships in 39.8 minutes against 44.9
  for noworkflow. As it is, the expert holds about 11 of the 12 neighbours' accounts and pays for its workflows' usage in
  their plans: it buys the Bigger Model in 21 games of 30 and the early-access page in none, where noworkflow buys
  both in all 30. Even at 1.1x usage the gap is 4 minutes, the same median day.

So "a profile without workflows cannot match the expert's finish day" needs late usage a fast player can buy at a
price (cheaper overage or more accounts than the 12 neighbours), an economy change outside this unit. Making
workflows as efficient as a steered agent would break "less efficient per token".

#### Recheck: from Closed Beta, wrong turns come twice as often (2026-12-01)

The second check found the workflow target still missed, and that reading of its cause was half right. Usage does
cap the late game, but a player who steers by hand had a way round attention that workflows could not beat: in
tier 5 the expert without workflows kept 1.8 agents working (0.9 more stood waiting for a prompt) and made 1.74
units a second, Bigger Model's 1.6x output standing in for the agents it could not watch; the expert kept 2.5
long-running agents working (0.8 more out of usage) and made the same 1.74. Workflows trade usage for attention, and
in the late game attention was not short. (`.drafts/r4/probe.ts` of the unit: agent time per tier by state, 30
seeds.)

**The rule** (`TierDef.turnMult`, `agents/tick.ts`): from Closed Beta, the tier where every agent-second burns 5x the
usage, a working agent takes wrong turns twice as often. A big codebase has more wrong ways to go: almost every run
of 31 s takes one (about 92%, was 71%), and with three or four agents there are more streams than one person can watch.
The orchestrator catches the turns of the agents it runs, so a workflow keeps its output; the agents you prompt and
do not watch lose theirs. The tier-up toast says it: "The codebase is big now: every agent burns 5x the usage and
takes wrong turns 2x as often." Tiers 0 to 3 are unchanged, so the first days play as before.

| Tier 5, 30 seeds | Wrong turns x1 (before) | x2 (after) |
|---|---|---|
| expert: minutes in tier 4 / tier 5 | 20.1 / 15.1 | 20.9 / 15.9 |
| expert: output a second in tier 5, efficiency | 1.74, 61% | 1.72, 61% |
| noworkflow: minutes in tier 4 / tier 5 | 20.0 / 17.1 | 21.4 / 19.6 |
| noworkflow: output a second in tier 5, efficiency | 1.74, 79% | 1.54, 72% |

The multiplier, swept with `.drafts/exp2.ts` (30 seeds, standard; noworkflow against the expert per seed):

| Change | Expert, mean minutes | noworkflow | noworkflow earlier / same / later |
|---|---|---|---|
| none | 52.1 | 53.9 | 3 / 25 / 2 |
| wrong turns x1.5 from Closed Beta | 52.9 | 56.2 | 1 / 21 / 8 |
| **wrong turns x2 from Closed Beta** | 53.4 | 57.9 | 1 / 10 / 19 |
| x1.5 at tier 3 too, x2 after | 54.2 | 59.0 | 1 / 12 / 17 |
| wrong turns x1.5 at every tier | 53.8 | 57.5 | 1 / 14 / 15 |
| an orchestrator's ticket at a steer's strength (`ticketShare` 1.15) | 50.8 | 53.9 | 2 / 23 / 5 |
| the orchestrator catches at 2 s | 51.6 | 53.9 | 3 / 24 / 3 |
| workflow usage 1.2x | 51.0 | 53.9 | 2 / 25 / 3 |

Making workflows stronger or cheaper helped the expert and left noworkflow on its day; only making attention scarce
late separated them. x2 at Closed Beta does it with the least change to the early game.

**Staff mode.** A player who reads its cards well waits for each stop's card on staff and never runs an agent
long-running (a long-running agent punts every card unread; with workflows forced on, the staff expert ships in 58.2
minutes against 53.5, medians). The bot still bought the workflow research, for nothing. It now skips it when it will
not use it (`policies.ts nextBuy`): the staff expert ships in 50.4 minutes, where it took 53.5 with the new rule and
49.5 before it. On staff the expert's best line has no workflows, so the workflow target is a standard and vibes target.

**Long-running mode on a stopped agent** (low finding). It said "I will not stop to ask" and went on waiting until you
prompted it, the orchestrator in or not. Now the orchestrator hands it its next ticket at once, a fresh pane reading
the codebase first as for a prompt, and without the orchestrator it says "Long-running mode on. Give me a task and I
will not stop to ask." above its question. The pane's long-running hints say "takes the next ticket" once the
orchestrator is in, where they said "drifts".

Standard realism, 30 seeds, 25 days: the fix round (`30ae01d`) and this recheck (`.drafts/r4/final-*.txt` of the
unit). Real minutes to ship in brackets.

| Profile | Fix round | Recheck |
|---|---|---|
| expert | d9 (8-9), 52.5 min | d9 (9-11), 53.1 min |
| average | d14 (12-15), 86.6 min | d14 (13-15), 87.3 min |
| novice | 30 fired, d7 (3-17) | 30 fired, d7 (3-17) |
| slacker | 30 fired, d2 | 30 fired, d2 |
| helper | d9 (9-10), 53.9 min | d9 (9-10), 54.4 min |
| ignorer | d15 (10-19), 77.1 min | d16 (11-19), 86.7 min |
| expert, vibes / staff | d9 (9-10), 54.8 / d9 (8-11), 49.5 | d9 (9-10), 55.6 / d9 (8-10), 50.4 |
| average, vibes / staff | d14 (12-15) / d16 (14-19) | d14 (12-15), 88.5 / d17 (15-20), 107.7 |
| slammer | d10, 59.9 min | d10 (9-13), 60.4 min |
| nosteer | d9, 54.5 min | d9 (9-12), 55.5 min |
| noworkflow | d9 (8-10), 54.3 min | **d10 (9-10), 57.9 min** |
| autonomous-only | 29 won, 1 timeout, d12 (10-12), 64.1 min | 29 won, 1 timeout, d12 (11-12), 64.6 min |
| card-chainer / hybrid-auto / away-autonomy | d10, 59.6 / d9, 52.9 / d9, 53.6 | d10, 60.2 / d9, 54.1 / d9, 55.4 |

Against the brief's targets, per seed (`pnpm bot -- --profile expert,noworkflow,nosteer,slammer --seeds 30 --maxDays
25 --json`):

1. **Workflows: met.** noworkflow ships later than the expert in 20 games of 30 and earlier in 1, on day 10 against
   9 in the median (mean day 9.67 against 9.07, 57.9 minutes against 53.5). On vibes (`exp2.ts`), later in 25 and
   earlier in none.
   `src/bot/workflows.test.ts` holds it on seeds 1-8.
2. **Steering: met.** nosteer is later in 10 games and earlier in 1 (mean day 9.40, 56.1 minutes); the slammer later
   in 28 (10.27, 61.0).
3. **A player who steers needs fewer neighbour accounts: met, measured as need.** Both the expert and nosteer recruit
   every neighbour they can (10.8 and 10.7 at most), since the bot recruits for the fleet it means to run and usage a
   second does not depend on steering, so "held" cannot show it. Capped at a number of neighbour accounts:

   | Neighbour accounts at most | expert (steers) | nosteer |
   |---|---|---|
   | 4 | d10, 57.1 min | d11, 63.0 min |
   | 6 | d9 (mean 9.40), 53.8 min | d10 (mean 10.13), 58.1 min |
   | 8 | - | d10 (mean 9.70), 56.7 min |
   | as many as it needs | d9 (mean 9.07), 53.5 min, 10.8 held | d9 (mean 9.40), 56.1 min, 10.7 held |

   The expert with 6 ships as soon as with all of them, and sooner than nosteer with all of them.
4. **Efficiency: met over the game, level on days 6-8.** The expert's whole game runs at 66% against the average's
   59%, and its tiers 4 and 5 at 63% against 57% (nosteer 61% and 59%, noworkflow 72% and 71%). By day, the expert is
   10-14 points ahead on days 1-5 (75 80 74 77 76% against 63 67 64 64 63%) and level on days 6-8 (62 58 61% against
   59 58 57%), because those days compare the expert's tier 5, every agent a workflow, with the average's tier 4. A fast
   finish spends efficiency on workflows, as the owner's words say; the brief's "clearly higher" and "a fast finish
   needs workflows" pull against each other there.

What it costs elsewhere: the expert ships 0.6 minutes later in standard (the same day), and players without the
orchestrator pay most. The ignorer, bound by usage and with no workflows, ships on day 16 (was 15), so helping now
pays 7 days. The average on staff ships on day 17 (was 16; it was 17 before this round). Staff's expert, without the
workflow research it never used, is within a minute of where it was.

### Hunger sends you out (user, 2026-12-02; the four parts, 2026-12-06)

(user, 2026-12-02) "Ideally it's an incentive to explore the world. If you can just buy frozen pizzas at the end of
the day, it's just an inconvenience." The owner approved four parts (user, 2026-12-06): groceries only at the bodega,
a fridge that holds 4, delivery (Hungr) only while hangry, 30 to 60 in-game minutes to the door and dearer, and the
building feeding people who go out (a third of the errands, and the regulars once a day at friendship 2). The rules
are in `docs/DESIGN.md`, "Money and food".

`delivery-only` (new) is the expert, except it never goes out for food: it eats what the fridge starts with, then
lives on Hungr, ordering whenever it is hangry. Before is the build this unit started from (commit `9ea74a6`: delivery
took any order and came in 25 s, and groceries sold at the night summary and on the phone); `delivery-only` there
orders delivery once hungry instead of restocking. Standard, 30 seeds, 25 days
(`npx tsx scripts/balance/hunger.ts 30 expert,average,delivery-only standard 25`). "Off both laptops for food" runs
from the moment a food task has you on your feet until you sit down again, unless another errand takes over on the
way. "First bodega trip" is the first purchase at the bodega's window: before the unit that was the expert's dinner
there on a long evening, after it the fridge's groceries.

| Profile | Build | Outcomes | Finish day | Minutes to ship | Hangry, s a day | Food, $ a day | Off both laptops for food, s a day | First bodega trip | Neighbours' food, hunger a day |
|---|---|---|---|---|---|---|---|---|---|
| expert | before | 30 won | 9 (9-10) | 52.8 | 4.9 | 3.9 | 21.9 | day 8, in 15 games | 0 |
| expert | after | 30 won | 9 (9-10) | 54.3 | 1.3 | 11.4 | 31.8 | day 2, in 30 | 9.9 |
| average | before | 30 won | 14 (13-19) | 89.6 | 5.3 | 3.8 | 19.3 | day 9, in 23 | 0 |
| average | after | 30 won | 14 (13-16) | 89.7 | 2.1 | 7.6 | 27.5 | day 2, in 30 | 26.3 |
| delivery-only | before | 22 won, 8 fired | 9 (8-10) | 54.4 | 22.2 | 27.4 | 8.7 | never | 0 |
| delivery-only | after | 24 won, 5 fired, 1 breach | 9 (9-12) | 55.9 | 59.2 | 23.9 | 8.8 | never | 7.8 |

- **The first trip falls on day 2**, in all 30 games for the expert and the average: the starting fridge (2 ramen and
  a cold pizza) carries day 1, and on day 2 it will not last the day.
- **Going out costs the expert 10 s a day and 1.5 minutes a game**, and buys it almost no hangry time (1.3 s a day, from
  4.9). It stocks the densest food (the fridge counts things, not hunger: a lasagna is 50 a slot, a ramen 30), so food
  costs it $11.4 a day against a $280 salary.
- **Living on Hungr costs being hangry**: 59 s a day, at 60% typing, and $24 a day. The order comes 15 to 30 s after
  it is hangry, plus the walk to the door; the bot orders the moment it turns hangry, so a slower player is hangry
  longer.
- **The building feeds people who go out.** The average, which says Sure to any errand the day has room for, gets 26
  points a day from the neighbours, a third of what a day takes; the expert, which says Sure only to errands it can
  fold into its day, 10; `delivery-only`, which plays the expert's errands, 8.

What it cost the other profiles (standard, 30 seeds, `pnpm bot ... --card`; minutes to ship, median):

| Profile | Before | After |
|---|---|---|
| expert | d9 (9-10), 52.8 | d9 (9-10), 54.3 |
| average | d14 (13-19), 89.6 | d14 (13-16), 89.7 |
| card-sharp | d9 (9-10), 52.8 | d9 (9-10), 54.1 |
| coin-flip | d9 (9-10), 55.2 | d10 (9-10), 56.5 |
| helper | d9 (9-10), 54.6 | d9 (9-10), 56.1 |
| latecomer | d10 (9-11), 58.2 | d10 (9-11), 59.1 |
| sleeper | d15 (14-20), 57.3 | d15 (14-22), 59.3 |
| energy-drinker | d9 (9-10), 54.9 | d10 (9-10), 56.8 |
| autonomous-only | d11 (11-12), 62.9, 29 won | d12 (11-13), 68.0, 28 won |
| ignorer | d17 (12-20), 89.4 | d18 (12-20), 97.9 |
| norecruit | d18 (15-19), 99.7 | d18 (15-19), 101.2 |
| novice | 27 fired, 3 timeout, lost d13 (3-24) | 30 fired, lost d11 (3-20) |

- Most expert-like profiles ship 1 to 2 minutes later, as the expert does; coin-flip and the energy-drinker cross into
  day 10 on the median.
- **The ignorer pays most**: 8.5 minutes and a day (5.0 minutes over 60 seeds, 91.2 to 96.2). It helps nobody, so no
  neighbour feeds it, and it spends 34.9 s a day off the laptops for food (21.0 before). That is the owner's rule
  turned on hunger: the building is a nuisance "unless you're thinking of it in advance".
- **autonomous-only** ships a day later on the median, 2.9 minutes over 60 seeds (63.0 to 65.9; 3 games of 60 timed
  out before, 2 after). The rerun does not isolate why it pays more than the expert.
- **The novice** is fired two days sooner. It eats better than before (hangry 47 s a day, from 95: it restocked 2 ramen
  a night and then ordered delivery late) but walks for its food, 24 s a day off the laptops (13 before), on a job it
  was already losing. It still never ships.

### Final numbers

#### The tower (`content/tiers.ts`)

| Tier | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| need | 35 | 90 | 230 | 560 | 1000 | 1400 |
| bedtime bonus (min) | 0 | 40 | 85 | 140 | 220 | 300 |
| usage per agent-second (`usageMult`) | 1 | 1 | 1 | 1 | 5 | 5 |
| wrong turns (`turnMult`) | 1 | 1 | 1 | 1 | 2 | 2 |

Tiers 4 and 5 needed 1250 and 2600 before the economy pass; their usage multiplier was 1. Their wrong-turn multiplier
was 1 before the recheck of round 3.

#### Agents

| Value | Number |
|---|---|
| Prompt quality curve (`promptCurve`) | 3: (1 - e^(-3x)) / (1 - e^(-3)), x = length / 90 |
| Momentum at a run's end (`momentumEndShare`) | 45% of its start (was 30%) |
| `multiAgentFalloff` (base), per target | 0.6 |
| Falloff added by git worktrees (T1), every agent | +0.1 |
| Falloff added by the orchestrator (T2) and swarm orchestration (T5), every agent (up to 0.95) | +0.2, +0.1 |
| A new pane's first read of the codebase (`coldReadSec`) | 3 s of usage, no output |
| Wrong turns (`turnPerSec`), one a run | 1 per 25 working seconds; from Closed Beta 1 per 12.5 (`TierDef.turnMult` 2) |
| Off course (`offCourseShare`) / lands after (`turnLandSec`) | 15% of output / 8 s |
| A landed wrong turn | momentum x0.65, 4 s of usage, 3 slop for a faked test |
| Steer (`steerBoost`) / nudge (`nudgeBoost`) | momentum 1.15x a full prompt / +0.06x |
| Re-read after a message mid-run | 1 s per stacked message, at most 6, fading 1 per 20 s |
| Orchestrator ticket (`ticketShare`) / catches a wrong turn at | a full prompt / 4 s |
| `decisionBonus` (base) | 0.75 |
| Decision bonus with decision records | 1.0 |
| Staff `rightBonus` | +0.25 |
| Staff `wrongSlop` | 30 |
| Bigger model (T3) | output x1.6, usage x1.5 |
| Subagents (T4) | output x1.35, usage x1.15 |
| Drift floor (base) | -0.8 |
| Drift floor with the reviewer agent | +0.3 |
| Long-running usage (`workflowUsageMult`) | x1.4 (was x1.5); Prompt Caching -0.2, Swarm -0.1 |

#### Compute (`content/plans.ts`)

| Plan | Pro | Max 5x | Max 20x |
|---|---|---|---|
| usage per day | 150 | 400 | 800 |
| price per day | $5 | $18 | $24 (was $38) |

Cloud boxes are $30 a day each. Overage is $0.25 a usage unit, eight times a Max 20x's price per unit.

#### Neighbours (`NEIGHBOR_TUNING`, `sim/systems/neighbors`)

| Value | Number |
|---|---|
| An errand done (`errandDone`) | +4 (was +2) |
| A drop-in nobody answered (`askIgnored`) | -2 (kept; world.md says -1) |
| Drop-ins a day | 3 (world.md says about two; see "The neighbours pay") |
| First demand after the first recruit | 120 s |
| Each recruit's demands (`demandEverySec`) | once per 250 s per point of friendship, at least one (was every 100-170 s for all, divided by 1 + 0.25 per recruit past the first) |
| Gap jitter (`demandJitter`) | ±25% |

#### Research (`content/upgrades.ts`)

- Research is money, then agent work: no clicks (user, 2026-11-30).
- Token Meter (tier 0, $50, 4 units) shows efficiency. Prompt Caching (tier 3, $230, 62 units) cuts workflow usage.
  The orchestrator needs Long-Running Mode. Swarm Orchestration's agent work is 160 (was 317).
- Costs run from $30-80 at tier 0 to $450-830 at tier 5.
- `agentWork` is about 11% of the tier's need through tier 3 (10-16%), 13-15% at tier 4 and 11-20% at tier 5. It
  stayed when tiers 4 and 5 needed less; Swarm Orchestration's cut from 317 to 160 (round 3) took tier 5's top from
  23% to 20%.
- The orchestrator moved from tier 3 to tier 2.
- Early access costs $350 and earns $200 a night.

#### Money

| Value | Number |
|---|---|
| Start money | $300 |
| Rent and utilities | $75 a day |
| Salary | $280 a day |
| Bonus for an A | $140 |
| Bonus for a B | $70 |
| Wishlist payout | $0.15 a night |

#### Food (`ECONOMY`, `sim/systems/economy`; `content/food.ts`; the hunger unit, 2026-12-06)

| Value | Number |
|---|---|
| Hunger a tier-0 day | 75 points; hangry below 25 |
| Hangry typing (`hangryTyping`) | 60% a key, mashing (kept) |
| The fridge (`fridgeSize`) | 4 things, every item counted |
| The starting fridge | 2 ramen, 1 cold pizza |
| Groceries, at the bodega only | ramen $1 (+30), protein bar $3 (+15), energy drink $4 (+5, buzz), lasagna $6 (+50) |
| Hungr (`deliverySec`), only while hangry | 15 to 30 s (30 to 60 in-game minutes), one order at a time |
| Hungr's menu | latte $7 (+10, buzz), burrito $19 (+60), sushi $48 (+85) |
| The bodega's window (`BODEGA_DISCOUNT`) | 40% under delivered: burrito $11, latte $4 |
| An errand's food (`AskDef.fed`) | 12 asks of 36, one a person: +25 to +40 |
| The regulars share (`sharesAt`) | at friendship 2, once a day: Mina +15, Pax +25, Gus +40 |

#### Work (`sim/systems/work/tuning.ts`)

| Item | Arrives every | Clock | Right | Wrong | Missed |
|---|---|---|---|---|---|
| Email | 19-35 s | 65 / 90 / 120 s by urgency | +0.3 to +0.9 | -1.5 | -1.25 x urgency |
| Ping | 42-75 s | 21 / 26 / 31 s by urgency | +0.25 to +0.75 | -1.5 | -2 |
| Meeting | 2-3 a day | rings 12 s | - | - | skipped -2.5 |
| Callout | in meetings | 7 s | +0.25 to +0.75 | - | -2 |

- A response to mail that wanted Archive costs nothing and earns nothing; to a phish it is a wrong call.
- Your deputy answers `mods.delegationsPerDay` emails a day (1 at base), each as its clock runs out (after the
  auto-reply's roll), in work hours.
- Each item missed in a row while away costs 35% more than the last (`WORK.awayMissGrowth`).
- The Away drain is 0.2/s.
- At the locked work laptop, the 4-digit code reaches your phone 1.0 s after you sit (`WORK.presence.codeSec`,
  `codeDigits`).
- Work load grows 15% a day and stops at 3x day 1.
- Job security starts at 80.
- A D costs 3 security and an F costs 6.

#### The breach (`sim/systems/incident/tuning.ts`)

- The meter gains 0.07/s for each compromised system.
- Each compromised system drains security 0.012/s.
- The hackers probe 20% faster each day after day 2.

#### Feed and job

- Each open issue drags output 2.5%, up to 20%.
- Commit heat is 0.035 per visible unit, unchanged.
- Day 1's floor (`JOB_TUNING.firstDayFloor`) is 20.
- Your boss texts at 60, 45 and 30, and puts you on a performance improvement plan at 20 (`JOB_TUNING.boss`). A rung
  texts again 10 above it. A fall past several rungs texts each, 8 s apart. Since 2026-12-22 the plan is a call with
  goals, a second meeting three days later that looks for 40, and a week of probation (`JOB_TUNING.plan`), and she rings on
  a fast fall (`docs/balance-log.md`).

### Rule changes

These are rules, not just numbers. Each is also written into `docs/DESIGN.md`.

- **A card never follows a card** (`agents/lifecycle.ts`, `Agent.runFrom`). A run that a decision card started
  ends in a plain stop that asks for a prompt. Without it, right calls in staff mode chained cards forever and
  typing left the game.
- **Staff pays more for right calls** (`REALISM_RULES.rightBonus`). It also charges more for wrong ones, with 30
  slop for a wrong call. That makes card accuracy matter in both directions.
- **Work load stops growing at 3x day 1** (`WORK.maxLoadGrowth`). Uncapped growth fired even the dutiful player
  by day 22.
- **The hackers speed up each day** (`INCIDENT_TUNING.dailyProbeSpeedup`). This keeps the SOC busy in late days.
- **Autonomous agents burn more usage**: 1.4x since round 3 (`mods.workflowUsageMult`, softened by Prompt Caching and
  Swarm; it was 1.5x, `AGENT_TUNING.autonomousUsageMult`). Also, **the reviewer agent lifts the drift floor above
  zero** (`MOD_LIMITS.driftFloor` now allows up to 0.5). Together these make long-running mode strong but expensive
  once it is mitigated.
- **A denied safe command leaves slop** (playtest, `AGENT_TUNING.denySafeSlop`).
- **An agent waiting on you keeps its pane** (playtest, `STATUS_RULES.closeRefusal`).
- **Misses compound while you are away, whatever the jiggler shows** (playtest, `work/shared.ts` `isAway`).
- **Signal posts come from the regular voices and roll their author's likes** (playtest, `content/feed.ts`,
  `feed/posts.ts` `likesCategory`).
- **Showing Away locks the work laptop** (user, 2026-11-27; `work/presence.ts` `workLocked`, `sitDownAtWork`).
  It goes dark and silent from everywhere else, and getting back in takes the code texted to your phone (user,
  2026-11-28).
- **From Closed Beta an agent-second burns five times the usage** (economy pass; `TierDef.usageMult`,
  `compute/usagePerSec`). Your own accounts run out there, and neighbours' accounts are the way past them.
- **Each recruit demands at its own pace, rarer the closer you are** (economy pass; `demandEverySec`, `demandRate`).
- **Day 1 cannot fire you** (user, 2026-11-29; `job/index.ts securityFloor`). Security stops at 20 on day 1; from
  day 2 every rule fires you as before.
- **Your boss texts you as the job slips, the last text a PIP** (user, 2026-11-29; `job/boss.ts`, `content/boss.ts`,
  `ui/shell/BossText`). The last text says HR is waiting: the plan is two of her meetings and a probation since
  2026-12-22 (`docs/DESIGN.md`, "Job security, heat and snark").
- **Respond or archive** (user, 2026-11-30; `work/emails.ts`). Two actions on an email; a response nobody needed costs
  only the typing, a response to a phish is a click. Archive takes several at once (`work/archive`).
- **The deputy answers on its own** (user, 2026-11-30; `work/emails.ts expire`). No Delegate button: it answers
  mail whose clock runs out, and clicks a phish.
- **Chat lives in Slacker** (user, 2026-11-30; `work.app`, `work/app`). Mail is worked only in the mail app and chat
  answered only there, so each ping costs a switch.
- **Misses compound 35% while away** (was 25%), with missed mail at -1.25 x urgency: the longer mail clocks leave
  fewer misses in a day away, and the rule of 2026-11-27 still has to hold.
- **A prompt to a working agent never restarts its run** (user, 2026-11-30; `agents/lifecycle.ts` `message`). It
  steers an agent off a wrong turn, nudges one on course, and re-reads every time; a message on top of the last is a
  slam.
- **A run takes at most one wrong turn, shown in its stream** (user, 2026-11-30; `takeTurn`, `landTurn`,
  `terminal.ts streamShowsTurn`).
- **The same-target penalty is per target, and the same for every agent** (user, 2026-11-30; `agents/roster.ts
  sameTargetShare`, which the Cloud tab draws): research raises it for steered agents and workflows alike, so a
  workflow never makes more per token than the same agents steered.
- **A new pane reads the codebase first** (`agents/lifecycle.ts readCodebase`, `coldReadSec`): closing a working pane
  and opening a fresh one must not restart the run for free.
- **A ticket is the orchestrator's to its end** (`Agent.runFrom`, `agents/roster.ts inWorkflow`): it burns the
  workflow's usage even with long-running mode turned off on it.
- **Research takes no clicks** (user, 2026-11-30; `upgrades/index.ts`).
- **From Closed Beta a working agent takes wrong turns twice as often** (recheck of round 3; `TierDef.turnMult`,
  `agents/tick.ts`): the big codebase has more wrong ways to go, more streams want watching than one person can, and
  the orchestrator's catch earns the workflow's usage. Without it, a player without workflows shipped on the expert's
  day.
- **Long-running mode on a stopped agent starts it** (recheck of round 3; `agents/actions.ts setAutonomous`): the
  orchestrator hands it its next ticket, a new pane reading the codebase first; without the orchestrator the agent
  asks for a task.

### The bot, changed

Round 4, the hunger unit (2026-12-06; `src/bot/policies.ts`, `README.md`): the night summary hook it shopped from is
gone (the night sells nothing). It stocks the fridge at the bodega when the fridge will not last the day: in the
evening, from the desk with the work laptop quiet (there and back under the Away grace), or out anyway with the bodega a
short detour; it fills the fridge to `life.stockTo` with the most hunger a slot. With the fridge low it walks to a
regular who would share, without starting a visit, and it orders Hungr only once hangry. New probe: `delivery-only`.
`scripts/balance/hunger.ts` measures food: its time, money and hangry seconds, the first bodega trip, and the
neighbours' food.

Round 3, agents pass (user, 2026-11-30; `src/bot/policies.ts`, `player.ts`):

- **It steers.** It reads a wrong turn off the stream (`streamShowsTurn`: the newest wrong-turn line among the last six
  is the turn or a line down its path), only in the panes it watches (`prompt.watch`, 2: one pair of eyes), a
  reaction and a pane's reading after it shows (`Player.seesTurn`), takes it for one with `skills.steer` (expert 0.9,
  average 0.6, novice 0.3), and sends a short prompt, or the draft it typed ahead.
- **It never re-prompts a working agent** (`rePromptSec` is gone): it types the next prompt ahead and sends it at
  the stop.
- **Workflows where they pay** (`prompt.workflows`): once the orchestrator is in and usage is not short, the expert
  runs every agent long-running ('all'), the average the ones it does not watch ('unwatched'); a card-sharp player on
  staff, none. It plans usage with the workflow's cost.
- **No research clicks.**
- **New probes:** `slammer`, `nosteer`, `noworkflow`. The scorecard prints the fleet's efficiency by day and the wrong
  turns steered, caught and missed a game.
- **No research it will not use** (recheck): a player who waits for cards on staff, and so never runs an agent
  long-running, skips long-running mode, the orchestrator, prompt caching, swarm and the reviewer agent.

Some profiles were failing for reasons in the bot, which would have misled the tuning. These fixes are in
`src/bot/policies.ts`:

- **Research staffing.** The bot now points a running agent at new research. Before, it waited for an idle
  agent, so research sat unstaffed for minutes. There is a regression test.
- **Research during holds.** An offline or limited agent no longer counts as staffing research.
- **Cloud boxes.** The bot rents as many boxes as it can afford. Before, it rented all or nothing. It keeps them
  for the day, since they are billed at the day's peak.
- **Plans.** The bot upgrades a plan when usage cannot feed the fleet. Before, it waited until it ran out, and
  its own rationing meant that never happened.
- **Fleet size.** The bot runs an agent only when the multi-agent falloff leaves it at least 25-30% of one agent's
  output (`worthShare`). The fleet cap is 10 for the expert and 6 for the average.
- **Callouts.** The expert closes callouts while heat is under 75.
- **Recruiting.** The expert recruits neighbours once it is account-capped and short of usage: up to two at
  first, and as many as it needs since the economy pass.
- **Build orders.** A new `expert` order buys the multipliers first, and `balanced` is reordered by unlock tier.
- **Rush purchases.** The slacker rushes the mouse jiggler (the new `spend.rush`), with a regression test.
- **Autonomy probes.** `autonomous-only` used to walk away for good, so it was fired by the job rather than by
  autonomy. It now goes autonomous after the mitigations. `autonomous-early` probes autonomy without them.
- **Staff mode.** A player with sharp card accuracy lets runs end in staff mode to take cards. New probes
  `card-sharp` and `coin-flip` test this.
- **Mail and Slacker** (2026-11-30). The bot judges Respond or Archive by skill, archives a run of emails in one
  action, and pays an action and a reaction time for every switch between the mail app and Slacker. It no longer
  delegates: the deputy acts on its own.

## Streamer Mode

This part records what Streamer Mode's bot does with the numbers on the build it names, and where those numbers came
from. The rules are in `docs/STREAMER.md`. Each number sits in a tuning table beside the system that reads it, and
`docs/STREAMER.md`, section "Where the numbers live", lists the tables. The comment on each value says which measurement
set it. Most tests this part names (`bot.test.ts`, `recover.test.ts`, `brute.test.ts` and others) were removed on
2026-12-22; see "No balance tests" at the end.

### Reproduce

`scripts/balance/streamer-season.ts` plays the bot's profiles through whole runs, through actions only, and prints a
row a run, then a row a day for each profile's runs.

```sh
# The table under "Results": the six profiles that code, seeds 1001 to 1016, at most 40 days, no day rows.
npx tsx scripts/balance/streamer-season.ts 1001,1002,1003,1004,1005,1006,1007,1008,1009,1010,1011,1012,1013,1014,1015,1016 best,expert,keys,average,careful,weak 40 none
# The rest of the table: brute force and the profiles that never publish, seeds 1001 to 1008, 60 days.
npx tsx scripts/balance/streamer-season.ts 1001,1002,1003,1004,1005,1006,1007,1008 brute,nocode,silent,absent 60 none
# Every run, with its days, as JSON.
SEASON_JSON=season.json npx tsx scripts/balance/streamer-season.ts 10 best,expert,keys,average,careful,weak,brute 60 none
# Every day of one profile's runs.
npx tsx scripts/balance/streamer-season.ts 3 keys 60 all
```

The days are a cap on the script, not a season: nothing ends a run but publishing, and a run the cap stops is printed
as `playing`.

A day's row has how the day ended, the build points in all and those made today, the build, interest, viewers and fans,
what was earned, the tokens, Gacha Gamblor's net, the upgrades, the balance, the workers running against the cap, the
seconds a job waited for money, the shares of the stream in which money was short and in which it stopped the build
(`short` and `stop`, below), the job starts the balance turned down, the T call-outs, the seconds Claude Auto-Spin
played, the prompts, the bet, the fans lost to silence, the playtests with the bugs filed and fixed and the features
stamped, the shares of the stream in fast mode, in a playtest, waiting for agents and typing a prompt, where the money
came from (subs, donations, gifts and mail), the guests and what was bought. A run's row adds, over the days from day 2
until it published (its building days), the days on which money was short for at least a quarter of the stream
(`shortD`, `shortDays` in its JSON; until 2026-12-20 the column and the key were called `bound`, and a day's `short`
in the JSON was `held`: a reader of the old names gets undefined), the days on which it stopped the build for at
least a quarter (`stopD`), the shares of those days' live seconds in which it was short (`short%`) and stopped the
build (`stop%`), and mail's share of the run's income (`mail`).

Money is counted two ways, and a sentence about how often money "held the build back" must say which
(`scripts/balance/limits.ts`). Money **stopped the build** while a job waited for it or a start the balance would
refuse waited on a free terminal: nothing ran there that could have. Money was **short** while it stopped the build,
and also while the bot kept out of fast mode because its balance and credit could not carry the jobs that ran, plus one
more of its biggest harness only when a terminal was free to start it, or ran a smaller harness than its biggest swarm,
with room for it under the worker cap, because the money could not carry the swarm, or, for a player who follows the
bench, while the lever the bench named needs more than there is (`moneyHolds` in
`sim/systems/agents/bot.ts`): money that is not there either way, but in the second two the build goes on, slower.
The profiles that code with `CODE_STYLES` decide fast mode and their swarm live. Of the person profiles
(`sim/person.ts`), `person` and `personMic` want neither, so for them short and stopped are the same seconds.
`personBest` decides fast mode on its bench, on only when the money in hand carries yesterday's tokens at fast mode's
price (about a day of them, where a `CODE_STYLES` profile asks its money to carry 30 seconds of its burn over its
income), and its swarm at each prompt. On seeds 4201 to 4208 at 40 days (2026-12-20, `fix-personfix-w3o-r1`, the
simulation of commit 35e27bfd) its bench never turned fast mode on (0 of 53 building days), and money was short a
quarter of the stream or more on all 53: 82% of its live seconds (81% fast mode held back, 0% a smaller swarm), where
it stopped the build 1.4%. On seeds 4101 to 4108 at 40 days
(2026-12-20, `build-personfix-w3o`, the simulation of commit cf53a015), of the building days money was short a quarter
of the stream on 31% for `best`, 38% for `expert`, 54% for `keys`, 39% for `average`, 27% for `careful` and 55% for
`weak`, and stopped the build a quarter of the stream on 0%, 3%, 2%, 8%, 0% and 55%. Of those days' live seconds it
was short 26%, 29%, 34%, 28%, 19% and 41%, and stopped the build 0.6%, 1.2%, 3.2%, 5.1%, 0.5% and 41%: nearly all of
the difference is fast mode the bot wanted and could not pay for (25%, 28%, 31%, 22%, 14% and 0% of the seconds), and
a little a smaller swarm (at most 4%, `careful`). The weak streamer wants fast mode whatever its money says, so its
money stops the build instead. Over those days the run's row adds the days a job waited for money
or a start was refused (`waitd`), the seconds jobs waited for money (`waits`) and the starts refused (`refd`); then the
money in hand at the end in days of the run's mean daily income (`left`), the same at the end of its last building day
(`lb`) and the tick its build had every point (`atB`), and the live seconds from that tick until it published (`tail`).

`scripts/balance/streamer-options.ts` prices each way of running the agents. One terminal is kept busy for a whole
stream by a profile's own hands, with every harness in Regular and in fast mode, and the script prints the points a
second and the dollars a point of the jobs the stream finished. Its rule is that no option is beaten on both by another
the player owns at the same time.

```sh
npx tsx scripts/balance/streamer-options.ts 41,42,43,44,45,46 average,keys,best 8   # seeds, profiles, worker cap
```

### What it aims at

- (user, 2026-12-14) "if you are incredibly good, you can get yourself on this super virtuous cycle and just absolutely
  take off and finish it very quickly."
- (user, 2026-12-14) "If you're struggling or you make some bad decisions and you run out of money (because, again,
  money is your primary limit), you have to spend money on Claude tokens."
- (user, 2026-12-14) "If you're fucking off to vibe code and you're not keeping your audience engaged, you're not going
  to get a lot of money and you're basically living hand to mouth here."
- (user, 2026-12-14) "running out of audience interest is much more brutal."
- (user, 2026-12-14) "You get money from audience engagement."
- (user, 2026-12-19) "let's not have a time limit or fail state. if you suck as a player or didn't realize the uprade
  menu existed you can still brute-force it. If you really run dead streams and burn yourself into poverty you just
  lose audience each time and you do have to play deadwatch to build up a critical audience again. but you can do that"
- (user, 2026-12-19) "you can pretty much always recover your run, at least for now"

So money limits the player, and the day a run publishes follows from how well it streams. From day 2 until it publishes,
money should be what holds back the expert, keys and average players' build on most days (money short, the season
script's `shortD`, once called `bound`), and what a player earns should come mostly from the audience (mail at most
about a third, the script's `mail`). Publishing by `CLOCK.earlyBy` is early, and from `CLOCK.lateFrom` it is late: the
best publishes early on at least 4 seeds in 5, and every scripted player who changes something is out on time ("Money as
the limit, and the score's lines", below, has how the two lines were set). Nothing loses a run, and the weak player always publishes: both are the owner's
calls of 2026-12-19, above. No day is the last and no number of dead streams ends a run; a player who buys nothing and
changes nothing still publishes (`brute`). A dead stream costs fans, and a channel dead streams took to the floor of
fans climbs back by playing Deadwatch ("The way back", below). Every player meets the first guest by day 3, a player on
pace one about every third day after that, and one who is not coding one about every second day. Silence must hurt a
streamer who is silent for minutes and be a rounding error for one who pauses for breath.

### The profiles

A profile is a rough person, not a strategy (`PROFILES` in `src/streamer/sim/bot.ts`). Each one combines how it streams,
a coding style (`CODE_STYLES`), what it buys on the bench (`SHOPS`) and how it reads mail. The bot reads the state the
way a player reads the screen, and it has its own dice, so it never moves the game's. A profile with no microphone
talks through the Say box, and calls out with T while a playtest or Deadwatch has its keys.

| Profile | Devices | How it plays |
|---|---|---|
| `best` | Microphone and camera | The best play the bot has: the expert's stream, talking while it types (two tracks), every card and upgrade as soon as it pays (prompt caching right after the Swarm), fast mode and the biggest swarm while the money holds, a Conductor, Auto-Spin while its hands are busy, and every guest event spent coding. |
| `expert` | Microphone and camera | Talks most of the time, smiles with swings, reacts fast, keeps the best source on stream, and codes in three terminals with fast mode and its biggest swarm while the money carries them. It steers its agents as the keys player does, and it swaps: it goes quiet while it types a prompt, which it starts in a pause. |
| `keys` | None | The engaged keyboard streamer: mashes the Say box, taps = to grin, keeps Gacha Gamblor on stream, puts each playtest on stream while it drives it, and codes in two terminals. It buys the Swarm and a second harness first. |
| `average` | None | The average keys-only player of the first play-test: talks and reacts a little over half the time (0.55), answers about half, types a few prompts between Say lines in one terminal, shops like the keys player, and bets a tenth of its income. |
| `careful` | None | A new player's careful first days: about the average player's stream, with one terminal and no Conductor. It buys the Planner, the Climbing strap and the Tester before the Swarm. |
| `weak` | None | Streams badly, and codes in fast mode with its biggest swarm whatever its money says. |
| `brute` | None | Brute force: the keys player's stream and hands on day 1's desk, kept as it is. It buys nothing, opens no second terminal, never touches a harness, a prompt's form, fast mode or the bet, types prompt after prompt into its one terminal, playtests and publishes. |
| `nocode` | Microphone and camera | The expert's stream with no code at all. |
| `silent` | None | Puts code on stream and says nothing. |
| `absent` | None | Goes live with whatever the desk shows and does nothing. |

### Money as the limit, and the score's lines

- (user, 2026-12-14) "money is your primary limit"
- (user, 2026-12-21) "Yeah I think that seems fine", to money becoming the limit by a bigger job per prompt and dearer
  agent time together, each starting at 2x, with the deadlines retuned.
- (user, 2026-12-21) "The deadlines Be generous enough that even when you're figuring it out the first time, and if you're
  not great at video games, you can do it. Note that a human who is bad is different from an agent playing that just keeps
  doing the same boneheaded thing over and over and over. The point is to make the human who is bad have to actually Kind
  of optimize."

One command measures all of it, and a number turned on its line is tried without editing anything; `ask` turns the price of
agent time and then the speed of the hands, and says which moves the day of publishing:

```sh
npx tsx scripts/balance/streamer-money.ts 4201-4216 stuck,beginner,follower,followerMic,personBest,best
npx tsx scripts/balance/streamer-money.ts 4201-4208 beginner,follower AGENTS.workerSec=80 AGENTS.stageSec.build=80
npx tsx scripts/balance/streamer-money.ts ask 4201-4216 follower,beginner
```

**What changed** (`build-money-w3t`; the price again, $64 -> $72, in `fix-money-w3t-r1`).

| | before | now | where |
|---|---|---|---|
| A build stage: what one Enter starts | 40 s, one pass | 120 s, three passes of 40 s | `AGENTS.stageSec`, `AGENTS.passSec` |
| A wrong turn, an agent a pass | 0.35 | 0.2 | `AGENTS.turnChance` |
| A permission prompt, a pass | 0.5 | 0.25 | `AGENTS.askChance` |
| An agent, a second | $32 | $72 | `AGENTS.workerSec` |
| Subs and bits, a second per 1,000 viewers at interest 100 | $0.85 | $1.70 | `MONEY.subPer1k` |
| A donation, on average | $108 | $215 | `MONEY.donoSizes` |
| Mail pays its written sum at | 95,000 viewers | 60,000 (twice the pay at any size) | `INBOX.payViewers` |
| A guest's token credit | $10,000 | $20,000 | `content/mail.ts` |
| The first bench's money | $12,000 | $50,000 | `MONEY.startMoney` |
| The shop, but for the Planner and the Tester | | twice the price | `agents/shop.ts`, `upgrades/tuning.ts` |
| Early, On time | by day 6, by day 10 | by day 7, by day 16 | `CLOCK.earlyBy`, `CLOCK.lateFrom` |

**Why the pay moved with the price, and not as far.** What the price of agent time does to a channel is its ratio to the
pay. At $64 on the old pay the critical audience was 63,945 fans, more than the 40,000 a run starts with, and from the
floor the climb to it, which slows as it nears 40,000 (`comeback()`), would have been days longer. So every dollar
doubled. But the price doubled with the pay is no dearer, and at $64 the hands still held the player who follows the bench
back as much as money did (below). At $72, an eighth dearer against the pay, the critical audience is 35,969 fans and a
new channel is over it; past $80 it would not be. The rest of what makes money the limit: a prompt that works three times
as long takes a third of the typing a point; a bench that always has something bigger to burn it on, weighed by the hour of
stream it saves, with Prompt Caching among it; and jobs that ran out of money go back to work one at a time, so what comes
in is burned as it comes.

**Why three times the job, not two.** Measured on the way, with $24,000 on the first bench and a job of one long pass
(seeds 4201 to 4206): at twice the job the beginner who learns published on day 16.3 and the player who follows the bench on day 9.5 with
its hands holding the build back for 44% of its live seconds; at 2.5 times, days 15.3 and 9.3; at three times, days 13.5
and 9.0 with 35%. A higher pay in place of a bigger job did little (day 15.5 at a fifth more): more money bought more
prompts to type, and a worse stream.

**The players.** `follower` is `person` (one pair of hands at a person's speed, on keys) who each morning takes the lever
the bench names while the money carries it, and buys and sets up nothing else; `followerMic` has a microphone and a camera.
`beginner` (`sim/beginner.ts`) is somebody on a first run who is not good at video games: 30 words a minute, late to react,
the careless hand at Deadwatch, a first day of dead ends, a night's money at Gacha Gamblor, cards in the wrong sleeves,
mail forgotten; and it learns, a little quicker over the first five days, a mistake made once or twice and not every day,
and some of what the bench says acted on, more of it each day. `stuck` is the same hands on the same first day, every day.

Now (`fix-money-w3t-r1`, seeds 6101 to 6116; `stuck` on 6101 to 6106):

| player | runs | published, day | the word | income a day | tokens a day | hands / stopped / short / agents / playtests, % | left, days of income | mornings broke / with no money for a job | dead streams |
|---|---|---|---|---|---|---|---|---|---|
| `stuck` | 6 | 100.4 (91-105) | 5 Late, 1 still at it on day 110 | $10.0k | $6.8k | 1 / 71 / 71 / 25 / 2 | 0.7 | 0.3 / 30.5 | 4.0 |
| `beginner` | 16 | 13.9 (13-16) | 16 On time | $28k | $30k | 22 / 27 / 43 / 20 / 11 | 1.7 | 0.0 / 1.8 | 0.4 |
| `follower` | 16 | 8.9 (8-10) | 16 On time | $56k | $47k | 33 / 20 / 38 / 8 / 16 | 1.9 | 0.0 / 0.4 | 0.0 |
| `followerMic` | 16 | 7.7 (7-9) | 6 Early, 10 On time | $83k | $62k | 32 / 5 / 36 / 8 / 21 | 1.9 | 0.0 / 0.2 | 0.0 |
| `person` | 16 | 9.8 (9-10) | 16 On time | $69k | $48k | 26 / 3 / 3 / 52 / 20 | 2.7 | 0.0 / 0.1 | 0.0 |
| `personMic` | 16 | 10.0 (10-10) | 16 On time | $128k | $49k | 19 / 0 / 0 / 57 / 19 | 5.7 | 0.0 / 0.0 | 0.0 |
| `personBest` | 16 | 7.7 (7-9) | 8 Early, 8 On time | $127k | $73k | 11 / 9 / 96 / 56 / 18 | 1.4 | 0.0 / 0.2 | 0.0 |
| `expert` | 16 | 6.2 (6-7) | 16 Early | $175k | $120k | 29 / 3 / 54 / 54 / 31 | 1.6 | 0.0 / 0.1 | 0.0 |
| `best` | 16 | 6.1 (6-7) | 16 Early | $207k | $114k | 18 / 3 / 30 / 62 / 27 | 1.6 | 0.0 / 0.0 | 0.0 |

On a second pool (seeds 6117 to 6132) the beginner published on day 14.4, `follower` on 8.8, `followerMic` on 7.8,
`personBest` on 7.7 and `best` on 6.1. Before any of this (550a9694, seeds 4201 to 4208, Early by day 6 and On time by day
10) they published on days 20.6, 12.8, 11.4, 8.2 and 6.0, and the hands held the build back for 57% of `follower`'s seconds.

Shares are of the live seconds of the building days (day 2 to the day before publishing), as `scripts/balance/limits.ts`
counts them: the hands (a ticket and the money were there, the hands were elsewhere); money stopped a terminal; money was
short (stopped, or every terminal was busy and the lever the bench named, more agents or faster ones, needed more than
there was); every terminal busy and nothing named; a playtest running.

**What limits a player, asked directly.** The same 16 seeds, in stream days to publishing, with agent time at two thirds
of its price and at half again, and with hands half again as fast (typing, and the gap between prompts):

| player | as built | agent time x0.67 | agent time x1.5 | hands x1.5 |
|---|---|---|---|---|
| `follower`, before `fix-money-w3t-r1` | 8.91 | -0.77 | +0.30 | -0.87 |
| `follower` | 8.50 | -0.62 | +1.27 | -0.11 |
| `followerMic`, before | 7.53 | -0.70 | +1.00 | -0.88 |
| `followerMic` | 7.25 | -0.41 | +1.21 | -0.35 |
| `beginner`, before | 13.58 | -1.99 | +2.13 | 0.00 |
| `beginner` | 13.59 | -1.12 | +1.69 | 0.00 |

A mean of 16 moves by about 0.2 of a day between pools. Money moves everybody's day more than their hands do; with a
microphone it lets go near the end, short for 35% of the seconds over the run and 24% in its last third. Once a bench's own
advice is taken, it still names something to save for, to burn it on, or what gets a job going again on 126 of
`follower`'s 127 benches from day 2 on, 103 of `followerMic`'s 107 and 205 of the beginner's 207; the others are mornings
whose last points land that day. A run ends with 1.7 to 2 days of income in hand: what chat pays
through the last playtests, less what the balls of those days burn.

**The lines.** On time is by day 16: the beginner who learns makes it on 32 of 32 runs, a day or more in hand on 29, and
the one who never learns is out around day 100. Early is by day 7: the best scripted player makes it on every run, and the
best of one pair of hands (`personBest`) on 14 of 32.

**The way back** (`FROM=floored`, seeds 6101 to 6108): `person` is back at the critical audience after 4.1 stream days and
the beginner after 4.3. It was 3.3 and 3.6 before the job and the prices moved, and 5.4 and 6.1 on the main line this round
began from, where the scripts still put their first $100 into Gacha Gamblor: since 2026-12-22 fans come back in full only
for Deadwatch, and slower (`AUDIENCE.comebackRate`). They now do what the bench's way back says.

### Results

Measured before one prompt worked three times as long and the dollars doubled (above): the paces, the money and the words
of this table are of that build, and what each profile is is unchanged. The code of `streamer/rules` (2026-12-19, `fix-rules-w3i-r1`, commit b71cbf2: the rules unit with the offers unit's
mail curve merged in, and the best buying prompt caching after the Swarm). The six profiles that code played seeds 1001
to 1016 with the script's cap at 40 days, and `brute` and the three that never publish played seeds 1001 to 1008 with
the cap at 60. "Published" is the day of publishing, with the number of seeds in brackets. "Short" counts the days from
day 2 until it published on which money was short for at least a quarter of the stream (the season script's `shortD`,
then called `bound`: money that stopped the build, or kept the bot out of fast mode or its biggest swarm), of all
those days;
"Waited" the days of those on which a job waited for money or a start was refused. "Left" is the money in hand at the
win in days of the run's mean daily income, "At 10,000" the same the tick its build had every point, and "Tail" the
live seconds from that tick to publishing (the median of each). "Mail" is the range of mail's share of a run's income.
The money and the fans are medians over the runs. "Earned" leaves out Gacha Gamblor's payouts, and "Tokens" includes
gifted credit.

| Profile | Outcomes | Published | Short | Waited | Left | At 10,000 | Tail | Mail | Guest events a run | Earned | Tokens | Fans at the end |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `best` | 15 early, 1 on time | day 6 (15), day 7 (1) | 17 of 65 | 0 of 65 | 1.6 | 0.1 | 278 s | 14-23% | 2 | $648k | $345k | 155k |
| `expert` | 14 on time, 2 early | day 6 (2), day 7 (14) | 15 of 78 | 4 of 78 | 1.3 | 0.7 | 314 s | 14-22% | 2 | $630k | $348k | 152k |
| `keys` | 16 on time | day 8 (5), day 9 (11) | 49 of 107 | 17 of 107 | 1.9 | 0.1 | 264 s | 15-30% | 2 or 3 | $635k | $429k | 151k |
| `average` | 16 late | day 12 (6), day 13 (6), day 14 (3), day 15 (1) | 80 of 175 | 54 of 175 | 2.0 | 0.3 | 265 s | 15-24% | 4 or 5 | $489k | $376k | 111k |
| `careful` | 16 late | day 13 (11), day 14 (4), day 15 (1) | 60 of 182 | 16 of 182 | 2.7 | 0.4 | 351 s | 16-26% | 4 or 5 | $524k | $365k | 116k |
| `weak` | 16 late | day 17 (1), day 18 (2), day 19 (4), day 20 (7), day 21 (2) | 154 of 279 | 264 of 279 | 2.0 | 0.7 | 351 s | 21-31% | 8 to 10 | $284k | $317k | 75k |
| `brute` | 8 late | day 29 (7), day 30 (1) | 0 of 217 | 0 of 217 | 28.3 | 26.7 | 402 s | 19-26% | 11 or 12 | $7.47M | $272k | 250k |
| `nocode` | 8 still playing on day 60 | - | - | - | - | - | - | 21-26% | 29 | $22.36M | $0 | 250k |
| `silent` | 8 still playing on day 60 | - | - | - | - | - | - | 0% | 0 | $4k | $16k | 2k |
| `absent` | 8 still playing on day 60, 59 dead streams each | - | - | - | - | - | - | 0% | 0 | $3k | $0 | 2k |

What the table shows:

- Money binds a run's first building days and lets go late. No profile keeps income in hand live: past a floor of ten
  of the machine's balls, a bot keeps only what its next purchase on the bench needs (the price and 20 s of income),
  and steps up to fast mode or its biggest swarm whenever its money carries the step for 30 s (`CARRY_SEC`). Counting
  only money that is not there, money was short (a quarter of the stream, the measure of the table's "Short") for the
  keys player on 12 of 16 day 2s and 10 of 16 day 4s, the average on 16 and 11, the expert on 6 and 2 and the best on
  7 and 0. A guest's day (day 3 for every profile that codes: the rush, the credit) is short on at most two seeds in
  16. Later, the income of a growing channel outgrows what the bot's hands and terminals can spend, and money is short
  on 23% (expert) to 59% (best) of days 5 on. In all, 17 of 65 building days for the best, 15 of 78 for the expert, 49
  of 107 for the keys player and 80 of 175 for the average one. On seeds 1201 to 1216 the same code was short for the
  expert on 28 of 80 (35%), the keys player on 49% and the average on 47%, where the main line before this unit
  (7dadefc) was on 25%, 42% and 42%, and the money verifier measured 28%, 50% and 42% (`verify-money-w3g-r3`). Money
  that stopped the build outright is much rarer ("Reproduce": on seeds 4101 to 4108, 0.5% to 5% of the building
  seconds for every profile but the weak one). The count fix-money-w3g-r1 printed (40 of 74 for the
  expert, 113 of 169 for the average) kept fast mode back for one more biggest swarm than a free terminal could
  start, money that was there.
- A job waiting for money, or a start refused, is most common on the average player's day 2 (16 of 16 seeds, a mean
  80 s waited) and day 4 (9 of 16). The keys player meets one on 17 of its 107 building days, the expert on 4 of 78.
  The weak streamer, which codes in fast mode with its biggest swarm whatever its money says, waits or is refused on
  264 of 279.
- Where the money goes at the end: at the tick its build has every point, a run holds 0.1 to 0.7 days of its mean
  income. What it holds at the win, 1.3 to 2.7 such days, is earned after that, in the tail of playtests that stamps
  the last features (a median of 264 to 351 live seconds), which money does not speed, on its last and richest day.
- The pace follows how well a run streams and how it plays. The best and the expert stream alike; the expert swaps
  between talking and typing and steers its agents as the keys player does, and publishes on day 7 on 14 of 16 seeds
  and late on day 6 on 2 (on the main line before this unit, on 4). The best publishes on day 6 on 15 of 16 and on
  day 7 on the other: over seeds 7 to 14, 1001 to 1016, 1201 to 1216 and 1301 to 1372 it was Early on 106 of 112, and
  never later than day 7 (`.drafts/streamer/notes/fix-rules-w3i-r1/proto.ts`). Before it bought prompt caching right
  after the Swarm, it was Early on 28 of seeds 1301 to 1340. The keys player publishes on days 8 and 9, the average
  one, who streams worse and codes in one terminal, on days 12 to 15.
- On the same seed and day, of two profiles whose streams held chat 5 or more points apart, the better stream earned
  more on 99.1% of 1,326 such pairs of days and built more on 89.1% (on seeds 1201 to 1216, 99.3% and 89.9%; the main
  line before this unit, 99.3% and 88.1%; `.drafts/streamer/notes/verify-rules-w3i-r1/analyse.py`). Of the 144 pairs
  where it built less, 129 were a guest's day, 86 of them with the guest on the worse stream's side only: the guest
  meter fills faster for a run further behind, so the weak player meets one every second day and its rush carries
  that day. On days with no guest on either side the better stream built more on 97.7%. And 138 of the 144 ended the
  day with more money in hand than the worse one, or had spent more that morning on the bench: the money was there,
  kept for or spent on the next purchase (`.drafts/streamer/notes/fix-rules-w3i-r1/sameday2.py`). From the same bench,
  with only the stream changed (talk 0.45, no grin, reacting and answering 0.4: `stream.ts` of verify-money-w3g-r3, on
  days 2, 4 and 5 of seeds 1201 to 1208), the better stream built more on 24 of 24 for the keys player (1.45 times the
  points), 19 of 24 for the average one (1.31) and 12 of 24 for the careful one (1.11); main 7dadefc: 22, 19 and 14.
  The careful player codes in one terminal with one keyboard for its Say lines and its prompts, so a stream that talks
  less types more: its hands, not its money, bind those days.
- What a player earns comes from the audience: mail is at most 31% of any profile's income, the weak streamer's.
- The weak streamer is short of money on nearly every day and publishes on days 17 to 21, on all 16 seeds: guests come
  to it every second day, and their credit and rush carry it. Nothing ends its run first, the owner's call of
  2026-12-19 ("What it aims at").
- A player who buys nothing and changes nothing publishes on day 29 or 30, on all 8 seeds (`brute`): the keys player's
  stream and hands, day 1's one terminal and its COOK IT harness in Regular mode, and nothing from the bench. Money
  never holds it back, as it spends only what one COOK IT job at a time costs; its channel grows to the cap of fans
  and it ends with 28 days of income in hand. What sets its pace is one terminal, a feature at a time, and the
  playtests that stamp them. No step needs a purchase: publishing needs every point and every feature stamped
  (`publishable` in `sim/systems/build`), a playtest is refused only off stream or during another, and a new run
  starts with terminal 1, the COOK IT harness on the Builder card it owns and a worker cap of 4 (`MODS.baseWorkers`);
  the agents refuse only a card that is not owned. `brute.test.ts` holds day 1's desk unchanged through every day of
  two runs that publish.
- Every profile that codes meets its first guest on day 3. The best and the expert then meet one every third day,
  the keys and average players about as often, `brute` about every two and a half days, and the weak player and the
  one who never codes every second day.
- A player who never codes builds the biggest channel: fans at the cap, about 470k viewers at the peak and $22.4M
  earned in 60 days. It never publishes, and on day 60 it is still playing.
- Silence never ends a stream: `silent` lives through every day, its fans fall to the floor (`AUDIENCE.fanFloor`) and
  stay there, and on day 60 it is still playing. An empty frame's streams die from day 2, each one costs a fifth of the
  fans, and `absent` reaches the floor on day 11; on day 60 it is still playing, with 59 dead streams behind it.
- Gacha Gamblor pays back 76% of every bet at every bet size (`SLOT_TABLE`), unchanged.

### The way back

(user, 2026-12-19) "If you really run dead streams and burn yourself into poverty you just lose audience each time and
you do have to play deadwatch to build up a critical audience again. but you can do that." Deadwatch is Deadwatch.

- **What a dead stream costs.** A fifth of the fans, at once, every time (`AUDIENCE.deadStreamFans` 0.2), taken before
  the day's close is recorded, so the summary's `openFans - closeFans` is the whole loss. Nothing else: money is not
  fined, and no count of dead streams ends the run. The absent streamer (seeds 1001 to 1008) goes from 40,000 fans to
  29,046 on day 1 (day 1 cannot die), to about 21,950 on its first dead day (about 5% while chat leaves, then the
  fifth), and reaches the floor on day 11 on all eight.
- **The floor.** 2,000 fans (`AUDIENCE.fanFloor`), 5% of the 40,000 a new channel starts with. A floored channel's
  ordinary stream earns about $2 to $8 a second, an agent's raw prompt costs $72, so coding from the floor goes on
  slowly, and the comeback below is in proportion to the fans there are to bring others back, so it starts slow.
- **The critical audience.** The channel size from which an ordinary stream's income pays for agent time again:
  `criticalFans()` in `sim/systems/money`, the fans at which a stream of entertainment 1 (interest
  `interestTarget(1)`, 60), with the viewers that interest settles at, earns one agent's raw prompt in Regular mode
  (`AGENTS.workerSec` a second, $72). It is 35,969 fans: 31,973 until agent time got an eighth dearer against the pay.
- **The comeback.** Under the 40,000 a channel starts with, a played stream wins fans back: each live second,
  `AUDIENCE.comebackRate` (0.006) of the fans, times what is left to win back (1 - fans / 40,000), times the square
  root of how far interest is over chat's bored band (25, `AUDIENCE.comebackFrom`) out of the 75 above it
  (`comeback()` in `sim/systems/audience`). Nothing while chat is bored, so an idle or autopiloted Deadwatch, a silent
  stream and an empty frame win nothing. The square root lets a rough hand that keeps chat just past bored climb too,
  only slower.

From the floor, broke (fixture `floored`: the absent streamer's channel on its next bench with $0), Deadwatch on stream
all day by a person's hands (`sim/systems/deadwatch/hand.ts`) on the climbers' stream (`sim/bot.ts` `CLIMBERS`), the
days to the critical audience on seeds 1 to 8 (`.drafts/streamer/notes/build-fps-w3s/climb.ts`; the first-person
shooter of 2026-12-21, and in brackets the shooter before it), while the critical audience was 31,973:

| Deadwatch played by | Interest | Mean days to 31,973 fans | Fans each night (seed 1) |
|---|---|---|---|
| a careless hand, 4 kills a minute | 26 to 30 | 8.1 (7.5) | 3,918, 6,902, 11,692, 16,866, 22,609, 27,716, 30,843, 32,872 |
| an ordinary one, 8 | 32 to 40 | 4.9 (5.0) | 5,004, 11,892, 21,696, 30,391, 35,429 |
| a good one, 9 | 33 to 40 | 4.1 (4.5) | 5,312, 12,116, 23,395, 32,217 |
| a practised one, 14 | 38 to 44 | 4.0 (4.0) | 6,623, 17,612, 30,157, 36,575 |
| a sharp one, 27 | 50 to 55 | 3.0 (3.0) | 8,909, 25,386, 36,432 |
| a pro's, 32 | 52 to 58 | 3.0 (3.0) | 9,277, 26,694, 37,133 |
| nobody: left idle | 6 to 10, dead at 28 s | never: 2,000 every night | |

The keys player that codes from the floor plays Deadwatch while it cannot pay a ball, makes no points on day 1 (it
spends $574 on tokens), 209 on day 2 and 491 on day 3, where a new run's day 1 makes about 900 (seed 841,
verify-money-w3g-r3): coding before the critical audience is possible and slow.

By hand in Chrome (2026-12-19, `build-rules-w3i`, `.drafts/streamer/notes/build-rules-w3i/hand.mjs`): playwright-core
drives the built game through the keyboard and mouse, aims Deadwatch at what the screen shows with 8 px of error, calls
out with T every 2.2 s and grins with = every 3.5 s, with the fake voice, speech and camera. From `floored` with $1,
three runs of three days each lived to midnight every day, and every night closed with more fans than it opened:

| Seed | Fans each day, open to close | Interest | Money at the close |
|---|---|---|---|
| 7 | 2,003 to 2,389; 2,397 to 2,720; 2,726 to 3,672 | 22 to 28 | $135, $332, $582 |
| 8 | 2,003 to 2,695; 2,713 to 3,557; 3,578 to 4,371 | 26 to 27 | $170, $393, $715 |
| 9 | 2,003 to 2,573; 2,588 to 3,852; 3,869 to 5,382 | 26 to 29 | $166, $937, $1,324 |

That was on the shooter before this one. The square root in the comeback is what lets a hand that keeps chat at the
edge of bored climb at all. The verifier's own hand (`verify-rules-w3i-r1`, seeds 1201 to 1203) lived to midnight on
all nine days and closed each night higher, from 2,003 fans to 4,117, 5,944 and 5,951 in three days. Nobody has yet
played by hand from the floor all the way to the critical audience; the hands' rows above put it at three to eight
days. Headless Chrome draws the desk at 7 to 13 frames a second with the windows' blur on, so the driver takes the blur
off (38 to 61 frames). This unit's first hand runs, which died, played Deadwatch at 10 frames, clicked the facecam,
which sits over Deadwatch's corner and takes its keys, and never started the next round. The fakes keep the real
microphone, the on-device speech engine and the camera's face reading out of this check.

From the verifier's saves of seed 841 (`verify-money-w3g-r3`, stamped with the rules unit's save shape; 2026-12-19,
commit c9ee677), a day of Deadwatch by the same hand lived to midnight with money in hand each time: day 4's bench,
broke, from $787 to $7,252; day 2, broke, from $24 to $3,978; and day 2's bench with a fast job running from $10,639 to
$13,696. On day 4 no job was held for money: its two fast jobs sat all day at the agents' permission prompts, which the
hand never answered, so that run says nothing of the hold (the money verifier's hand, which answered them, had seen the
held jobs take the money back every 2 s: $1,823 earned and $9 to $60 in hand all day). The rules unit's verifier
played the saves again by hand on commit e2985b1 (`verify-rules-w3i-r2`, 2026-12-19). Day 2, broke: the job was held
for money from the fourth second, the money rose untouched from $41 to $2,594 by 155 s, the job started again on its
own and finished at 157 s, and the day ended alive with $4,577. Day 4 with the prompts answered: one job finished by
25 s, the other sat at its stage all day, no hold, from $737 to $7,039.

### The pace forecast

The bench, the summary and the top bar forecast the publish day at the run's pace (`ui/bench/pace.ts`,
`docs/STREAMER.md`, "The pace"): the run's average a stream day, or the last day's when faster, with a guest's day
counted at the average. The checks below date from 2026-12-18, on the teach unit's code (merged as commit 1f29194),
when day 20 still ended a run and the forecast warned a run that would publish after it ("past"); since 2026-12-19 no
day is the last, and the forecast's word is Early, On time or Late. Checked against the bot on seeds 1 to 8
(2026-12-18, `fix-teach-w3g-r1`, `.drafts/streamer/notes/fix-teach-w3g-r1/pace-series.ts` and `estimators.py`): from
the third night on, the nights
averaged 0.4 days late for `keys` (each seed's mean -0.3 to +1.0) and 0.5 for `average` (-0.1 to +1.2), and no night
warned a run that published on day 15 or sooner. A single night can still be up to 3 (`keys`)
or 5 (`average`) days late: those profiles buy the worker cap's next rung and get a guest after it, which the run's pace
cannot know. Nights 3 to 5 of `average` average 1.4 to 2.4 days late for that reason. The biggest change from one night
to the next, from the third, is 4 days. `best` stays within a day, `expert` within 3 days. `weak` published on day 17
to 20 then, or had every point in by day 20 with stamps left, and its nights said day 14 to 26, about a day early on
average. `careful` did not publish within 20 days then, and 134 of its 136 nights from the third said a day after
day 20. On the first two nights all profiles are 1 to 7 days late, because they open terminals, turn on fast mode and
buy cards on days 2 and 3.

Before (`build-teach-w3g`), the forecast read the last stream day alone, and one slow day moved it by 3 to 9 days. On
`average` seed 6, night 5 said day 23 to a run that published on day 14; `weak` nights swung up to day 107.
A test, removed on 2026-12-22, played runs of `best` (seeds 1 to 4), `keys` (1 to 4) and `average` (1 to 6) to the day
they publish (at most 40) and checked, for each, that no night from the third told a run that published by day 7 that it
was Late, and over the pool a mean error from the third night between -1.5 and +2 days with at least 80% of the nights
within 2 days (60% for `average`). Until 2026-12-19 it checked for no false "past" instead. Since money binds the
average player's first building days (`fix-money-w3g-r2`), it builds slowly while money holds it and speeds up as its
rungs and guests come, so its early nights run 2 to 4 days late: 69% and 71% of its nights land within 2 days on that
pool.

Rechecked on three profiles (2026-12-18, `fix-teach-w3g-r2`, `.drafts/streamer/notes/verify-teach-w3g-r2/
pace-accuracy.ts`), nights from the third: on seeds 1 to 8, `best` -0.08 days (24 of 24 within 2 days, worst 1),
`keys` +0.36 (57 of 64, worst 3), `average` +0.48 (80 of 90, worst 5); on seeds 9 to 16, -0.04 (23 of 24), -0.07 (66
of 67) and -0.04 (91 of 97, worst 4). No false "past" on either pool. The nights 3 or more days off are mostly `keys`'
fourth night and `average`'s third to fifth, after a day the bot bought something and before the speed it bought shows.
A forecast that takes the faster of the last two days (with a guest's day at the run's average) would cut `keys` to
none off by more than 2 days and `average` to 8 of 86, but it reads `weak` about half a day earlier still (on seeds 1
to 8, 19 of 64 nights more than 2 days early, against 11): it would tell the slowest player its true day later. So the
forecast keeps the last day alone (`.drafts/streamer/notes/fix-teach-w3g-r2/estimators2.py`).

Live, the rest of the day runs at the bench's pace times today's changes to the desk (`ui/bench/opening.ts`), so the
top bar starts the stream where the bench's "With today's changes" left off. On the hand-played day-3 save after the
advised lever (a second terminal and Fast, the bench said about day 13), the top bar read day 13 at the first second and
10 to 12 through the day, and the summary said day 12 (2026-12-18, `fix-teach-w3g-r2`, `f2-topbar.mjs`). Before, it read
day 39 in red at the first second, 21 at two minutes and 13 only at five.

The advice under a forecast past day 20 (`ui/bench/levers.ts`, then) was checked the same day, 2026-12-18, on the
same code, with the `careful` profile:
two default days, then the advice pulled on day 3's bench, then one more day
(`.drafts/streamer/notes/fix-teach-w3g-r1/careful-lever.ts`). On seeds 1 to 48, 47 runs read day 20 or sooner on day
4's bench. It advised a second terminal 17 times, Fast 16, both together 10, a terminal and the cap's next rung 3, Fast
and the Swarm once, and on one seed only the closest lever, which still landed on day 17. The one miss was told "about
day 17" and had one slow day. Before, weighed one lever at a time, 16 of 24 got inside: 6 were sent to the Swarm alone.

The levers count a second terminal under a worker cap that feeds both as exactly twice the points for twice the money.
In play it makes a little less (2026-12-18, `fix-teach-w3g-r2`, from a hand-played day-3 bench, 8 dice variants of 340
s, Builder + Builder: `.drafts/streamer/notes/verify-teach-w3g-r2/terms-ratio.ts`): 1.78× the points at 4 letters a
second, 1.85× at 8, 2.0× at 16, always for 2.0× the money. One pair of hands types for both terminals, and the slower
it types the less the second adds for its money; and near the first playable build a new project's boosted points are a
fixed sum that a second terminal does not double (with prompts sent at once, the agents made 1.99× the points and the
build banked 1.89×: `.drafts/streamer/notes/fix-teach-w3g-r2/terms-why.ts`). Those were the scripted typists. For one
pair of hands that also talks, spins and answers chat (the scripted person) a second terminal made about 1.7× the points
on day 2 and a third and fourth far less, and every extra second typed cost the stream income (2026-12-21,
`build-bench-w3o`). So the terminals line says the bench model's figure for one pair of hands (`ui/bench/hands.ts`:
about 1.6× for a second terminal on a new run's Builder + Builder) and the prompts it adds. Measured to publishing,
though, the typing is a cost and not a loss (2026-12-21, `build-lever-w3q`, `scripts/balance/lever-publish.ts`, the
table in `.drafts/streamer/notes/lever-to-publishing.md`): taken on the person's day-2 bench and kept, a second terminal
brought its publishing day about 10 to 11 days sooner, a third 13 to 14, Fast 6 to 7, with no dead stream on those seeds
(on unseen seeds 5201-5208 one named lever of 42 was followed by one: the person's own shop spent the money on the same
bench, `fix-lever-w3q-r1`), while a stream day's income fell from about $210,000 on one terminal to $64,000 to $145,000.
So the bench names a lever that adds typing when it is the soonest the money carries, and says what it costs.

### Where the numbers came from

The newest pass is "Money as the limit, and the score's lines", above (2026-12-21, `build-money-w3t`). The passes below
came before it, in dollars worth half of today's and with a build stage of 40 seconds.

Each pass below measured with the season script, or the bot before it, on its own branch. The comment on each value it
changed has the before and the after, and the unit's notes are in `.drafts/streamer/notes/<label>.md`, outside git.

- **The economy pass** (2026-12-16, `build-economy-w3e`, then `fix-economy-w3e-r1`). Before it, mail was most of an
  average streamer's money, and a day of tokens cost an expert a small part of what it earned. Subs and donations went
  up, and so did the price of a worker-second. One builder makes fewer points a second, and a build stage takes longer,
  so speed comes from more workers. A card run by n workers now makes n^0.7 of one worker's points for n times the
  money. Under the old falloff, the 16- and 32-worker rungs bought almost nothing. The shop's prices went up with the
  tokens, the Swarm opens at the first build and the Conductor at the second. `CLOCK.earlyBy` moved to the day the best
  profile publishes. The files: `money/tuning.ts`, `chat/tuning.ts`, `agents/tuning.ts`, `agents/shop.ts`,
  `upgrades/tuning.ts` and `clock/tuning.ts`, under `src/streamer/sim/systems/`.
- **Silence** (2026-12-15, `build-silence-w3c`). The owner's rule replaced a fade that took the talk factor to zero.
  Fans leave only after `AUDIENCE.silenceFansSec`, at `AUDIENCE.silenceFanRate`. It was tuned so that a pause for breath
  costs nothing, a minute of silence costs about 1.6% of the fans and a whole silent stream about 22%.
- **The guest meter** (2026-12-15, `build-events-w3c`, then `verify-events-w3c-r1`). Measured over 20 days with a bot
  held at a share of the pace, Gacha Gamblor on stream: on pace 3 events, at 90% of it 4, at 60% 6, at 40% 7, and never
  coding 9. A slower fill had given a player on pace two in 20 days.
- **Day 1** (`play-w3d`). Interest on day 1 has a floor, and it does not fall under its opening value for a grace at the
  open (`AUDIENCE.day1Floor`, `AUDIENCE.day1GraceSec`). Before the grace, a new player's empty frame cost half the
  viewers before they had read what it says.
- **Fast mode, the first build and day 1's ease** (2026-12-17, `build-tidysim-w3f`, then `fix-tidysim-w3f-r1`). Fast
  mode was 2.5 times the speed for 5 times the spend a second, and a raw prompt in fast mode was both slower and dearer
  a point than SWARM IT in Regular. It is now 2 times the speed for 2.5 times the spend (`AGENTS.fastSpeed`,
  `AGENTS.fastCost`), a quarter more a point. `scripts/balance/streamer-options.ts` showed every step up in price then
  buys speed. The worker-second went up to keep the pace (`AGENTS.workerSec`). A careful first day ended before the
  first playable build, so a new project's points now count several times over until CAR GAME (1)
  (`AGENTS.greenfield`). Day 1's interest fell steeply the moment the grace ended, and now it falls slowly at first
  (`AUDIENCE.day1EaseSlow`, `AUDIENCE.day1EaseSec`). The profiles with no microphone now call out with T and show their
  playtests, and `careful` is new.

- **A keys player's face** (2026-12-18, `build-playfix-w3g`, `fix-playfix-w3g-r1`). A keys player's face went from
  every grin straight back to bored, for good, ten seconds into a stream (play-w3f defect 1). A grin by key now
  restarts the wait for bored, as a camera face does, and holds 10 s a press, not 4 (`SENSES.emoteSec`). A keys player
  who presses = once every 15 s wears a face of 0.92, 11% under the fake camera's swings (1.03); at 8 s a press it was
  0.88, just inside the 15% the keys face must stay within. The table above predates it. The players with no camera
  that do not grin all the time stream better for it: the average publishes on days 12 to 14 on seeds 1-12 (mean
  12.75; 12.58 at 8 s, 13.25 at 4 s), where it published on days 14 to 16 (mean 14.4). Money holds it back less, so
  the guest's gifts build less for it: 140 points more on the mean of seeds 1-40, where they built 247, and less on 6
  of those seeds, where it was 1. Measured with `.drafts/streamer/notes/fix-playfix-w3g-r1/pace.ts` and
  `.drafts/streamer/notes/build-playfix-w3g/gifts.ts`.

- **The first look** (2026-12-18, `build-money-w3g`). An early build was worth 0.15 on stream, so a keys player's first
  playtest of CAR GAME (1) took interest from about 70 to 26. While a build chat has not seen played is playtested on
  stream it is now worth at least `AUDIENCE.gameLook` times a novelty that wears over about a minute of playtesting
  (`AUDIENCE.gameLookWearSec`). Interest through a keys player's first playtest of each build went from 0.59 to 0.96 of
  where it stood when the playtest began (seeds 1 to 6), and the keys player publishes about a day sooner.
- **Mail scales with the channel** (2026-12-18, `build-money-w3g`). Mail paid fixed sums, $2,000 to $25,000 a mail:
  about three quarters of the weak streamer's money and a tenth of the best's. A mail's written sum is now what a
  channel of `INBOX.payViewers` viewers is paid, and a smaller or bigger one gets its share. Subs went from following
  interest to following interest^0.4 (`MONEY.subPower`), and donations from interest squared to interest^1.5
  (`MONEY.donoPower`), so that the weakest streams live on what they earn on stream. Mail's share of a 20-day run's
  income went to 10% to 32% for every profile.

- **Money binds** (2026-12-18, `build-money-w3g`). Over 8 seeds the seconds a job waited for money were 0 on every
  day for the best, expert, keys and average players: their hands, terminals and worker cap built less than their
  money could buy. A worker makes half as many points again (`AGENTS.pointsPerSec`) and a worker-second costs more
  (`AGENTS.workerSec`), so the same hands could spend half as much again a second while a point costs about the same.
  A profile that kept money in hand on the bench kept it live too (`CodeStyle.reserve`, gone since the next pass but
  one). From day 2 until it published, money was short (as counted then, which also counted fast mode held back for a
  swarm no terminal could start) for the expert on 30 of 30 such days, the keys player on 37 of 43 and the average one
  on 73 of 74 (seeds 1 to 6), where it was short for the keys player on at most half and the expert on few. The
  careful player now publishes, on days 17 and 18.

- **Guests reach players on pace** (2026-12-18, `build-money-w3g`). Over 8 seeds the best met no guest, the expert
  and keys player one, on day 6 or 7, and the average player two. The guest meter now fills at
  `GUESTS_TUNING.fillPerSec` 0.125 a second (was 0.034), with less for being behind the pace (`behindPerSec`) and a
  new share while a job waits for money (`stalledPerSec`): a player who cannot pay to code is not coding. Every
  coding profile meets its first guest on day 3 and then one every third day; the weak streamer, often waiting for
  money, and the one who never codes every second day. The worker-second went up again to keep the pace
  (`AGENTS.workerSec`). An email due from the day before goes out the moment the next stream starts.

- **The guest's rush** (2026-12-18, `build-money-w3g`). The event's gifts were its token credit and 8 more agents,
  which build nothing for a player held back by its hands or by Regular mode: over the first event's 180 s the careful
  player built nothing more with them than without, on 4 seeds of 4. While a guest is on call every agent now runs at
  fast mode's speed and fast mode costs no more than Regular (`GUESTS_TUNING.rush`). The gifts now build about 100
  points more for the careful player, 150 to 550 for the others (seeds 1 to 4). The rush makes a credit go twice as
  far, so the credit went from $15,000 to $10,000, the worker-second up again, and the expert kept seven minutes of
  income in hand live, where three let it publish Early on one seed in eight (gone in the next pass).

- **Money binds, with nothing kept back** (2026-12-18, `fix-money-w3g-r1`). The expert kept seven minutes of income
  in hand live, the keys and average players two and three (`CodeStyle.reserve`), so each building day ended with
  $49,000 to $132,000 in hand, a job waited for money on no day, and thrift was what set the expert behind the best.
  No bot keeps a reserve now: past ten of the machine's balls it keeps only the price of the next thing it wants on
  the bench (`savingFor` in `sim/systems/upgrades/bot.ts`), and it steps up to fast mode or its biggest swarm whenever
  its money carries the step for 30 s (`CARRY_SEC` in `sim/systems/agents/bot.ts`). The bench keeps 20 s of income.
  Past the next purchase, a building day of seeds 1-3 ends with 1.7 minutes of the day's income in the expert's hands
  and 1.4 in the keys player's, where it was 5.3 and 3.0. With the reserves gone the profiles differ by how they
  stream and play. A better stream earns more a viewer again (`MONEY.subPower` 0.75, `MONEY.donoPower` 2.25), and
  the worker-second went up to keep the paces (`AGENTS.workerSec`). The expert steers its agents as the keys player
  does (it published Early on 4 of 10 seeds with the best's hands), the average codes in one terminal (on days 11 and
  12 in two; a dearer token, fewer steers, no Conductor or more bets each moved it half a day at most: a player who
  waits for money fills the guest meter sooner, and the guest's gifts pay back much of a dearer token), and the
  careful player steps up to fast mode and its biggest swarm when its money carries them (in Regular mode it ended
  its runs with 11 days of income unspent). The weak streamer has a beginner's hands: a prompt a fifth of the
  time, and it steers its agents as the shy coder does (with the keys player's it published on days 17 to 20). A guest's rush now also lifts every prompt to a full ramble's brief
  (`guestBrief` in `sim/systems/agents/jobs.ts`): with gifts of money and agents alone, a keys player held back by
  its hands built less with a guest than without on 2 seeds of 8; now every coding profile builds more on 8 seeds of
  8 (121-128, `.drafts/streamer/notes/verify-money-w3g-r1/event.ts`). A build's first look is worth fresh code
  (`AUDIENCE.gameLook` 1.25) and is held whole for its first 1.5 laps (`AUDIENCE.gameLookLaps`): by hand, a first
  playtest of Cone Rally on stream took interest from 77 to 44 while code held 77 to 68; now 58 to 67 against 62 to
  65.

- **Money that is not there** (2026-12-18, `fix-money-w3g-r2`). The bot's fast-mode check counted one more of its
  biggest harness than the jobs that ran, even with no terminal free to start it, so `bound` (money short, today's
  `shortD`) counted money that was there (on a held day the expert had the cash for fast mode and kept out of it), real
  waits were rare, and the expert and keys player left money idle. Now it counts the extra harness only when a terminal
  is free to start it (`wantsFast` in `sim/systems/agents/bot.ts`). The keys player buys the Swarm and a second harness
  first, so its income, not its hands, holds it back on days 2 and 4 (with the Planner, strap and Tester first it ran
  1.5 to 1.9 agents of 4 in fast mode for 64 to 82% of the stream); the careful player keeps the old quality-first
  order, so the average and careful players no longer play alike from day 2. The expert swaps between talking and typing
  (it goes quiet for each prompt, started in a pause; only the best, `twoTracks`, talks through it): talking while it
  typed, it published Early on 11 of 30 unseen seeds. The average talks and reacts at 0.55, and the worker-second went
  from $33 to $32 (`AGENTS.workerSec`) to keep the paces. A start the balance turns down with nothing that would start
  it now says that Deadwatch is free (`BROKE_WAY_BACK` in `sim/systems/agents/jobs.ts`), and so does a job put on hold
  for money (by hand, broke at go-live with jobs running, the hold line was all the screen said). What holds back fewer
  days than the old count said is the honest count: money binds a run's first building days, a guest's day never, and
  late income outgrows what the bots' hands can spend.

- **Nothing loses a run** (2026-12-19, `build-rules-w3i`). The owner's calls of that day: no time limit and no fail
  state, and the weak player always publishes. Day 20 and three dead streams in a row ended a run; now only publishing
  does, and everything that read the last day reads its own number (`GUESTS_TUNING.paceDays` for the guests' rhythm). A
  dead stream costs a fifth of the fans at once (`AUDIENCE.deadStreamFans`), down to the floor (`AUDIENCE.fanFloor`),
  and a played stream under the starting fans wins fans back (`AUDIENCE.comebackRate`, "The way back"). Jobs held for
  money wait for 30 s of their burn (`AGENTS.resumeSec`, was 2 s), so what comes in while they wait stays in hand: by
  hand from a broke day-4 bench with jobs running, a player on Deadwatch earned $1,823 and ended the day with $59, the
  held jobs taking it back every 2 s (verify-money-w3g-r3); by hand from a broke day-2 bench on this code, the job held
  from the fourth second while the money rose untouched from $41 to $2,594, then ran and finished, and the day ended
  with $4,577 (`verify-rules-w3i-r2`, "The way back"). The bench shopper keeps live what the next bench needs to buy
  (`savingFor`: the price and 20 s of income; it kept the bare price, so the next bench bought nothing and the saving
  waited a day). A new profile, `brute`, never shops or changes the desk, and publishes on day 28 or 29. Against the
  same seeds on the code before (cda8ac0, seeds 1001 to 1016), the paces held: `best` 11 of 16 early either way,
  `expert` and `keys` on time, `average` 13.3 days on average either way, `careful` 13.4 against 12.7, `weak` 19.1
  either way. Money is short (`shortD`) for the best on more of its building days (26 of 69, against 15; which of the two
  changes moved it was not measured), the expert on 23 of 80 against 25, and the keys player on 57 of 110 against 51.
  `bot.test.ts`'s check that the expert outgrows the keys player now asserts the interest on each seed and the fans on
  the pool's mean: one shout-out's raid brought the keys player 6,288 fans on seed 5's day 3, and the old per-seed check
  of fans failed on seeds 10 and 14 of the code before as well.
- **Mail on a curve** (2026-12-19, `build-offers-w3i`). (user, 2026-12-19) "also offers do scale based on stream size.
  nonlinearly, but they do scale." Mail paid in proportion to the viewers (`INBOX.payViewers`, above), the same for
  each viewer at every size. A sponsor, payout, sale or token mail now pays its written sum times (viewers /
  `INBOX.payViewers`)^`INBOX.payPower`, through 95,000 viewers at a power of 1.5, to three figures and never under
  `INBOX.payMin` ($5) (`payAt` in `sim/systems/inbox/index.ts`; the viewers are `channelViewers`, as before). A small
  stream gets small sums and a big one far more a viewer: 5.5 times as much a viewer at 370,000 viewers as at 12,000.
  Every sum a mail names is the sum it pays. Measured in fans, at a power of 2 through 100,000, the curve cut the early
  days' pay: the best published Early on 3 of seeds 7-11 (`sim/bot.test.ts` asks 4) and the average's forecast missed
  by 2.1 days on the mean (`ui/bench/pace.season.test.ts` asks under 2). In viewers through 100,000, the average's
  third night on seed 6 forecast day 25 for a run that published on day 13. Through 95,000 the best is Early on 4 of
  seeds 7-11, as on the line, and the forecast misses by 1.4 days on the mean (1.4 on the line). The reference deal is
  JUICER Energy's paid read ($6,000 written). Below, a channel held at each size for days 2 to 4
  (`.drafts/streamer/notes/build-offers-w3i/sizeday.ts`, seeds 1101-1104, the keys, expert and average players; a
  share is of that stream day's income):

  | Fans | The read pays | Its share | Mail's share | Before: the read | Its share | Mail's share |
  |---|---|---|---|---|---|---|
  | 2,000 (the floor) | $17-32 | 1.4-2.0% | 10-21% | $100-133 | 4.8-9.1% | 20-42% |
  | 10,000 | $187-362 | 3.2-4.5% | 8-13% | $458-750 | 6.1-12.4% | 13-25% |
  | 40,000 | $1.8k-2.8k | 6.2-7.9% | 13-16% | $2.1k-2.9k | 6.0-10.0% | 13-19% |
  | 120,000 | $10k-17k | 8.4-12.3% | 23-27% | $7.2k-9.6k | 5.2-8.1% | 14-17% |
  | 250,000 | $37k-47k | 12.2-13.1% | 30-34% | $16k-18k | 5.9-7.0% | 15-18% |

  At every size the day's mail paid less than the day's tokens: about half of them at 250,000 fans. Over a 20-day run
  on seeds 1101-1108 (`streamer-season.ts` on `build-offers-w3i`'s finished code), mail's share of the run's income
  went to 13-20% for the best (was 11-13%), 15-23% for the expert (12-16%), 15-24% for the keys player (13-18%), 19-28%
  for the average one (17-25%), 20-26% for the careful one (16-20%), 19-27% for the weak streamer (27-33%) and 20-25%
  for the one who never codes (9-13%). A day's mail paid that day's tokens on one building day of 462: a guest's day for
  the careful player (seed 1106, day 9: $21,960 of mail, $16,937 of tokens, the guest's rush running every agent at
  fast mode's speed for Regular's price). It did on a few finishing days, after the last point lands and the agents
  stop (the best on 5 of 8; 4 before). The best's take-off is not carried by mail: 12-23% of its income on its last
  three days, a mean of 18% (8-13% and 11% before). The paces hold: the best publishes on day 6 on 7 seeds of 8 (6
  before), the expert on day 7 on all 8, the keys player on days 8 to 10 (8 and 9 before), the average on days 13 and
  14 (12 to 14), the careful on days 12 to 15 (13 and 14) and the weak streamer on days 19 and 20, with one run
  unpublished at the 20-day cap (days 18 to 20 and one unpublished before); on that code day 20 still ended a run.
  Under the rules as landed, where no day ends a run, the weak streamer publishes on all eight of those seeds, on day
  19 (3) or 20 (5), with mail 23% to 31% of its income (2026-12-19, `build-sweep-w3i`, at a 40-day cap, on the
  simulation of commit 471535b: `.drafts/streamer/notes/build-sweep-w3i/measure.sh`).
- **The washed streamer** (2026-12-19, `build-offers-w3i`). (user, 2026-12-19) "this is more of an easter egg for
  someone who intentionally fucks the game up". Three mails from a made-up brand, each once a run, in order, each for
  a flat $250 off the curve. The first comes the morning a channel that once closed a stream with
  `INBOX.washed.grownFans` (60,000) fans or more is down to `INBOX.washed.downShare` (a third) of that peak or less,
  after `INBOX.washed.deadRun` (3) dead streams in a row; each next one after 3 more. Over 60 days on seeds 1101-1108
  (`.drafts/streamer/notes/build-offers-w3i/washed.ts`; on the offers unit's code three dead streams in a row and day
  20 still ended a run, and the script set both out of reach), the weak, careful, average, keys, never-coding and
  silent players and a brute-force one (the average player who never shops and never changes a lever) had no dead
  stream and no washed mail. A player who grows the channel for 3, 4 or 6 days and then lets every stream die got all
  three on every seed, from day 27 to 30 on that code and from day 9 to 12 with the rules unit's fifth of the fans per
  dead stream emulated. Measured again under the rules as landed, with nothing set by the script (2026-12-19,
  `build-sweep-w3i`, on the simulation of commit 471535b): the same, with the wrecker's first mail on day 9, 10 or 12
  (grown for 3, 4 or 6 days) on every seed and the next two 3 and 6 days later, its channel at the floor of 2,000 fans
  and still playing on day 60.
- **The best buys prompt caching first** (2026-12-19, `fix-rules-w3i-r1`). With the rules and offers units together,
  the best published Early on 28 of seeds 1301 to 1340 and on 3 of `bot.test.ts`'s seeds 7 to 11: the stamps of its
  last build ran a playtest past day 6's midnight, after money was short on its days 4 and 5 (for 70 to 98% of
  those streams). Its list put prompt caching (a quarter off every token, $25,000) after workers16 and the Tester, so
  it never owned it before it published. Right after the Swarm, it is Early on 106 of 112 seeds (7 to 14, 1001 to
  1016, 1201 to 1216, 1301 to 1372) and never later than day 7; after workers8, on 34 of 40. No price or income
  changed. `bot.test.ts`'s pace test now asks each run for the direction (money short on some building day; the weak
  player is refused and short on most) and keeps the quarter-of-a-stream share for the pool: the expert's seed 1 had
  no day short a quarter of its stream (19%, 20% and 18% on days 2, 4 and 5), and on seeds 1201 to 1216
  three expert runs of the main line before had none either.

### No balance tests

No test asserts a pace, a price or an income (user, 2026-12-22, of game balance: "it's not something where it should be
conceived of as sort of a traditional test"). After a large change to a system, play the runs with the scripts under
"Reproduce", look at the whole (does one way of playing make the rest pointless, can a wrecked run come back, does a
part of the day go dead) and note here what changed. Read a pool of seeds, never one: any other change reshuffles the
dice.
