# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

## 2026-12-21: Deadwatch rebuilt as a first-person shooter

- **What**: a new game in the old one's place, set to be worth to chat what the old one was. Its numbers live in
  `src/streamer/deadwatch/`: the dead in `bodies.ts` (`GHOULS`), the guns, the player and the waves in `engine.ts`, and
  what reads as idle or autopilot in `report.ts`. Full marks stay at 22.5 kills a minute (`FULL_MARKS_KPM`). The
  scripted hands' perf (`DEADWATCH_PERF`), old -> new: careless 0.15 -> 0.14, ordinary 0.26 -> 0.29, good 0.32 ->
  0.32, practised 0.49 -> 0.5, sharp 0.76 -> 0.78, pro 0.84 -> 0.83. The aimbots are gone.
- **Why**: the owner: "It should behave more like an actual first-person shooter."
- **Expect**: chat holds as it did for each hand (300 s of it on stream, mean interest within 1.4 points of the old
  shooter for all six), the climb from the floor takes as many days (careless 7.5 -> 8.0, ordinary 5.0 -> 4.9, good 4.5
  -> 4.1, practised 4, sharp and pro 3), and only `best` and `expert`, who play it in a season, can move at all.
  A beginner stays in the easy rounds, because a round is a number of the dead and not a clock.
- **What happened**:

## 2026-12-22: the log begins

What stood before this day, and why, is in the git history of the tuning files and of `docs/BALANCE.md`.
