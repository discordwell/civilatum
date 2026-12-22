# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

## 2026-12-22: Streamer Mode, what the two games are worth to chat

- **What**: Gacha Gamblor is worth what a ball costs for the channel that watches it, not a fifth more a bet
  (`AUDIENCE.gachaTop` 1.6 and `gachaBetBonus` 0.2 gone): from `gachaSmall` 0.6 to `gachaBig` 2.5, halfway at `gachaStake`
  $2 a ball for every 1,000 fans and steep around it (`gachaStakePower` 2), and only with a crowd (`gachaCrowdFans`
  40,000). Bets open at 5,000, 30,000 and 80,000 fans (`GACHA.betFans`, was 50,000, 80,000 and 150,000), and a new machine
  stands at $100 (`startBet`, was $20). What lands is a size smaller a moment under `smallHeat` 0.2 and a size bigger from
  `bigHeat` 0.6. The high roller promo wants $500 a ball, not $100.
  Deadwatch: `deadwatchBase` 0.45 -> 0.9, `deadwatchSkill` 1 -> 0.6, `deadwatchFloor` 0.35 -> 0.5, `deadwatchWearSec`
  180 -> 240, `deadwatchRecoverPerSec` 1/120 -> 1/300. On top of it the Deadwatch excitement, up to `exciteLift` 0.7 more,
  spent by a stream day of play (`exciteWearSec` 360) and built again from four stream hours off the stream
  (`exciteAwaySec` 120) over another 420 s (`exciteBuildSec`), slowly at first. The seconds it takes to reach a game just
  put on stream no longer read as idling.
  The way back: `comebackRate` 0.008 -> 0.0065, and in full only for Deadwatch (`comebackElse` 0.5, `comebackGacha` 0.15).
- **Why**: (user, 2026-12-21) "it works if you have money; if you play cheap balls your audience is less interested. So
  Gacha is good when you have money and an audience", "Maybe we should buff the audience gain of Overlock, *especially* if
  you're playing for the first time in a while", and "when they stop saying them after about a day that's when the
  "Deadwatch excitement" buff wears off." A $20 ball a second held chat at 70 to 90 at any size of channel for $2,000 a
  day, and brought a wrecked channel back in two days, where Deadwatch took four.
- **Expect**: spamming $20 is the dullest thing on the desk past a few thousand fans. A new channel's $100 ball does what
  $20 did, for $12,000 a day at a ball a second; $500 is a show there that earns about what it burns, and the bet has to
  grow with the channel. Deadwatch in ordinary hands keeps a channel where it is and pays a good half more than it did; its
  first day back is the best free day there is, and then it takes a day and a half of other things to have another. From
  the floor Deadwatch takes about three days, and Gacha Gamblor does not get there in a week. Whoever leaves the cheap
  machine on all run is much poorer than before.
@@TABLE@@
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

## 2026-12-22: the log begins

What stood before this day, and why, is in the git history of the tuning files and of `docs/BALANCE.md`.
