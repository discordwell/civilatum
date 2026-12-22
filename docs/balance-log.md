# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

## 2026-12-22: Streamer Mode, money really is the limit

- **What**: an agent $64 -> $72 a second (`AGENTS.workerSec`); the pay stays. The bench asks for the money of the day the
  hands would run and no quarter over (`MONEY_RULE.slack` 1.25 -> 1), and never for more than the points left cost. Jobs
  that ran out of money go back to work one at a time, each once the balance carries it for 30 s, where all of them waited
  for the sum of all. The bench names a lever that lands the last point an hour of stream sooner, not only a day, and
  Prompt Caching while it pays for itself; in the last days, the bet the money lasts two hours or more at.
- **Why**: (user, 2026-12-14) "money is your primary limit". A verifier turned the pay and then the hands: a third less pay
  cost the player who follows the bench under a tenth of a day, and half again faster hands gained it more than a day. The
  price and the pay had doubled together, so agent time had got no dearer at all; and the bench said there was nothing
  left to buy on benches where Fast published nearly a day sooner.
- **Expect**: a player who follows the bench burns it all most nights in the middle of the run and is almost half a day
  sooner for it; the critical audience is 35,969 fans, was 31,973, so the way back from the floor is a little longer; one
  terminal keeps working when the money runs thin, where all stood still. Early is as often as not for the best one pair of
  hands. Whoever keeps their money at $100 a ball while the jobs wait for it is slower than before.
- **Measured** (`streamer-money.ts ask 6101-6116 follower`, stream days to publishing; before is 13b8ed52):
  `follower` 8.91 -> 8.50; with agent time at two thirds of the price -0.77 -> -0.62, at half again +0.30 -> +1.27, with
  hands half again as fast -0.87 -> -0.11. On days: beginner 13.9 -> 13.9, `followerMic` 8.0 -> 7.7, `personBest` 7.4 ->
  7.7, best 5.9 -> 6.1; the player who never learns 92 -> 100. Brute force 23, weak 17, average 13, keys 8 (seeds 6101 to
  6104). The table is in `docs/BALANCE.md`, "Money as the limit, and the score's lines".
- **What happened**:

## 2026-12-22: Streamer Mode, the Deadwatch excitement starts at the first shot

- **What**: hands count as playing Deadwatch, for its excitement, once they have shot in the last eight seconds of the
  match; a match opened and not touched used to count until it read as idle. Chat greets the return at that first shot
  (`AUDIENCE.exciteHelloSec` 2 gone), and only with `exciteHello` 0.1 of the excitement built up. New `GACHA.wastedAt`
  0.92: words only, the bet says "wasted" when the one under it is worth more than that share of it to chat.
- **Why**: chat raved about his aim before he had fired, and the machine told 2,000 fans' streamer the same of $20 and
  $500 a ball.
- **Expect**: nothing to move. The scripted players shoot from the first second (`streamer-season.ts`, seeds 1 and 2:
  expert publishes on day 6 and 6, keys 7 and 8, average 11 and 11, beginner 14 and 13, weak 16 and 15).
- **What happened**:

## 2026-12-22: Streamer Mode, what the two games are worth to chat

- **What**: Gacha Gamblor is worth what a ball costs for the channel that watches it, not a fifth more a bet
  (`AUDIENCE.gachaTop` 1.6 and `gachaBetBonus` 0.2 gone): from `gachaSmall` 0.6 to `gachaBig` 2.5, halfway at
  `gachaStake` $2 a ball for every 1,000 fans and steep around it (`gachaStakePower` 2), and only with a crowd
  (`gachaCrowdFans` 40,000). Bets open at 5,000, 30,000 and 80,000 fans (`GACHA.betFans`, was 50,000, 80,000 and
  150,000), and a new machine stands at $100 (`startBet`, was $20). What lands is a size smaller a moment under
  `smallHeat` 0.2 and a size bigger from `bigHeat` 0.6. The high roller promo wants $500 a ball, not $100.
  Deadwatch: `deadwatchBase` 0.45 -> 0.9, `deadwatchSkill` 1 -> 0.6, `deadwatchFloor` 0.35 -> 0.5, `deadwatchWearSec`
  180 -> 240, `deadwatchRecoverPerSec` 1/120 -> 1/300. On top of it the Deadwatch excitement, up to `exciteLift` 0.7
  more, spent by a stream day of play (`exciteWearSec` 360) and built again from four stream hours off the stream
  (`exciteAwaySec` 120) over another 420 s (`exciteBuildSec`), slowly at first. The seconds it takes to reach a game
  just put on stream no longer read as idling.
  The way back: `comebackRate` 0.008 -> 0.0065, and in full only for Deadwatch (`comebackElse` 0.5, `comebackGacha`
  0.15).
- **Why**: (user, 2026-12-21) "it works if you have money; if you play cheap balls your audience is less interested.
  So Gacha is good when you have money and an audience", "Maybe we should buff the audience gain of Overlock,
  *especially* if you're playing for the first time in a while", and "when they stop saying them after about a day
  that's when the "Deadwatch excitement" buff wears off." A $20 ball a second held chat at 70 to 90 at any size of
  channel for $2,000 a day, and brought a wrecked channel back in two days, where Deadwatch took four.
- **Expect**: spamming $20 is the dullest thing on the desk past a few thousand fans. A new channel's $100 ball does
  what $20 did, for $12,000 a day at a ball a second; $500 is a show there that earns about what it burns, and the bet
  has to grow with the channel. Deadwatch in ordinary hands keeps a channel where it is and pays a good half more than
  it did; its first day back is the best free day there is, and then it takes a day and a half of other things to have
  another. From the floor Deadwatch takes about three days, and Gacha Gamblor does not get there in a week. Whoever
  leaves the cheap machine on all run is much poorer than before.
- **Measured** (`scripts/balance/streamer-games.ts 3 6`, the keys player's stream with only the game on it; before is
  the same script on 80fd86c5):

  | One stream day | Before | Now |
  |---|---|---|
  | $20 a ball, 40,000 fans | interest 72, $49k in, $2k lost | 40, $19k in, $2k lost |
  | $100 a ball, 40,000 fans | 80, $64k in, $12k lost | 75, $54k in, $12k lost |
  | $500 a ball, 40,000 fans | 86, $79k in, $58k lost | 89, $76k in, $60k lost |
  | $20 a ball, 200,000 fans | 90, $388k in, $2k lost | 38, $86k in, $2k lost |
  | Deadwatch in ordinary hands, 40,000 fans | 40, $15k in | first day back 69, $41k in; then 57, $28k |
  | Deadwatch in the best hands | 61, $33k in | first day back 81, $58k in; then 70, $50k |
  | From the floor to 32,000 fans, Deadwatch in ordinary hands | 4 days | 3 days |
  | The same with $20 balls and $50,000 | 2 days | 8,700 fans after 6 days |

  Six days of nothing but Deadwatch take 40,000 fans to 43,000 in ordinary hands and to 60,000 in the best. The
  scripted players (`streamer-season.ts`, seeds 1 to 4) publish on these days, on the mean, before and now: best 6.0
  and 6.0, expert 6.5 and 6.3, personBest 7.0 and 7.5, keys 7.5 and 8.0, follower 8.8 and 9.3, personMic 9.8 and 9.8,
  person 10.3 and 10.3, average 10.8 and 12.0, beginner 13.0 and 14.3 (13 to 15), weak 15.5 and 16.3. Brute force
  still takes 23, and ends with $3 million where it had $10 million. Two edits to `sim/bot.ts` let a script play the
  new game at all: the one that sets its bet takes the bet that pays best, and those that shop leave the machine for
  Deadwatch when chat would rather have it. None of the `person` hands does either, nor sees that chat misses
  Deadwatch: a person who acts on the screen should do better than they do.
- **What happened**:

## 2026-12-22: Streamer Mode, money as the limit, and generous lines

- **What**: one prompt works three times as long (`AGENTS.stageSec.build` 40 -> 120, in passes of `AGENTS.passSec` 40; plan
  and test 6 -> 12, judge 5 -> 10); a wrong turn 0.35 -> 0.2 and a permission prompt 0.5 -> 0.25, now drawn a pass. Every
  dollar doubled: an agent $32 -> $64 a second (`AGENTS.workerSec`), subs $0.85 -> $1.70 (`MONEY.subPer1k`), donations
  (`MONEY.donoSizes`), mail (`INBOX.payViewers` 95,000 -> 60,000), a guest's credit $10,000 -> $20,000 (`content/mail.ts`),
  the shop but for the Planner and the Tester. The first bench has $50,000, not $12,000 (`MONEY.startMoney`). Early is by
  day 7 (was 6), On time by day 16 (was 10). The bench names the worker cap's rungs and the Planner, and asks for the money
  one pair of hands burns in a day, not every terminal at full tilt (`MONEY_RULE.slack` 1.25 in `ui/bench/levers.ts`).
- **Why**: (user, 2026-12-21) "Yeah I think that seems fine", to money becoming the limit by a bigger job per prompt and
  dearer agent time together, and "The deadlines Be generous enough that even when you're figuring it out the first time,
  and if you're not great at video games, you can do it." Hands were the limit, and money about 1%.
- **Expect**: fewer, bigger prompts and more time on the stream; a name for the next thing to burn money on nearly every
  morning; everybody out three to four days sooner; a beginner who learns out around day 14, one who never learns around
  day 62. Money piles up in the last two days, when only playtests are left. The keys-only scripts that click and type at
  once (`keys`, `expert`) are Early now, which is not a person's pace.
- **What happened**:

## 2026-12-21: Deadwatch rebuilt as a first-person shooter

- **What**: a new game in the old one's place, set to be worth to chat what the old one was. Its numbers live in
  `src/streamer/deadwatch/`: the dead in `bodies.ts` (`GHOULS`), the guns, the player and the waves in `engine.ts`, and
  what reads as idle or autopilot in `report.ts`. Full marks stay at 22.5 kills a minute (`FULL_MARKS_KPM`). The
  scripted hands' perf (`DEADWATCH_PERF`), old -> new: careless 0.15 -> 0.14, ordinary 0.26 -> 0.29, good 0.32 ->
  0.32, practised 0.49 -> 0.49, sharp 0.76 -> 0.77, pro 0.84 -> 0.82. The aimbots are gone. The count-in before the
  first round is 5 s, time to read the keys and try them (`INTRO_SEC`): a careless hand is down for the first time
  about 22 s in, an ordinary one not in the first two minutes.
- **Why**: the owner: "It should behave more like an actual first-person shooter."
- **Expect**: chat holds as it did for each hand (300 s of it on stream, mean interest within 1.4 points of the old
  shooter for all six), the climb from the floor takes as many days (careless 7.5 -> 8.0, ordinary 5.0 -> 4.9, good 4.5
  -> 4.1, practised 4, sharp and pro 3), and only `best` and `expert`, who play it in a season, can move at all.
  A beginner stays in the easy rounds, because a round is a number of the dead and not a clock.
- **What happened**:

## 2026-12-22: the log begins

What stood before this day, and why, is in the git history of the tuning files and of `docs/BALANCE.md`.
