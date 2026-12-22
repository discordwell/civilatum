---
name: balance-pass
description: Play Civilatum or Streamer Mode at a high level after a system changed a lot, or after a batch of changes, to find what the best way to play has become and whether it is any fun. Use for "balance pass", "check the balance", "did this break the game", "find the meta", or after changing a payout, a price, an audience gain, a job's size or a deadline. It is advice to the owner, never a test or a CI step.
---

# Balance pass

The owner: "If it happens to make the game slightly easier, that's good. If it happens that the player now just plays
Deadwatch until they get more money than God and then they just hammer some infinite Claude button until the build just
happens, that's not fun."

You are the balance agent, not the author of the change. You look for the one thing that would spoil the game, on the
version that will ship: run the pass after the last change of a batch, and again if a big number moves afterwards.
Nothing passes or fails. Exactness is not wanted; a clear picture is.

## 1. What changed

Read `docs/balance-log.md` back to the last pass, and `pnpm numbers --since <the commit of that pass>`. Add any change
the log misses. For each change say to yourself who it helps, and what that player buys with it: a payout that pays
for more of itself is how games run away.

## 2. The usual players, before and after

Same seeds, the commit before the batch against now, a few minutes of machine time in all:

- a beginner who learns, and the same hands never learning
- an ordinary player
- a good player
- the one-note players: one activity from start to end. In Streamer Mode: only Deadwatch, only Gacha Gamblor, only
  prompts to Claude. In Civilatum: only office work, only the agents

Streamer Mode: `npx tsx scripts/balance/streamer-season.ts <seeds> <players> <days>`. Civilatum: `pnpm bot -- --profile
<players> --seeds 12 --maxDays 25 --card`. The top of each file says what it prints. Write the players that
are missing beside the ones that exist. A one-note player who does as well as the balanced one is the finding. So is a number that changes nothing when you move it.

In Civilatum read the card's `nine to five` line first. (user, 2026-12-22) "given that the point of the game is to sneak off
during work hours we don't want to punish players *too* aggressively in a way they can't control. A better question might be
how much time is the sample player spending in office vs. on claude". Somebody who looks in every hour belongs near 100: that is
no finding. The pressure is the office's, and the public takes nothing: its worst is a letter
to answer (`scripts/balance/pace.ts` plays a day of every kind).

## 3. Hunt the meta

Try to win by the dullest, richest, safest plan you can think of. Write it as code (a scripted player), not move by
move, and improve it for a few rounds. When you have the best one, forbid its main trick and look for the next best.
If nothing else comes close, the game has one strategy. Then do the same for getting stuck: a plan that seems sensible
to a beginner and never recovers.

## 4. Look at the shape

For the best plan and for the beginner: where the money comes from each day and what share one source has; how fast it
grows; how long they go without a real decision; which days are over before they begin; what nobody ever buys or uses.

## 5. Play it

Scripts say whether something is easier or harder, and where. They do not say whether it is fun. Play the best plan
yourself on the page for two stream days (or two office days), then the beginner's first day, by real keys and mouse
with a silent browser, and say honestly what it was like to do.

## 6. Say it in words

One page to the owner, in this order: what the best way to play is now, in a sentence; whether that is fun; what became
pointless; what a beginner meets; what you would change, tried once in a scratch copy. Slightly easier is fine. Strong
is fine. Wrong is: every other choice pointless, money without end, a game that plays itself, a hole nobody climbs out of.

Cures to try first, in the games that had this trouble: a cost that rises each time, a limit on uses, an audience that
tires of it, upkeep that grows with size, or making the strong thing need the player's attention. Taking a payout away
often works where trimming it does not.

Then fill in **What happened** in `docs/balance-log.md` for each change since the last pass, and write there the commit
you played. Write no tests.
