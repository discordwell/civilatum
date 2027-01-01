# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

## 2026-12-31: he puts it on Steam, and the stream goes on for 52 seconds instead of 15

- **What** (`launch/timing.ts`, `sim/systems/build/index.ts`): the show after Publish 15 -> 52 s, and up to 8 more for whoever presses neither of its buttons. The 90 % more viewers (`launchViewers`) come while the
  reviews roll in (12.5 s from second 31) and not in the first 9.45 s; the light that wants THRILLED comes at the end of it (second 43.5) and not at once. New: in the end 20 wishlists for each viewer, a million at the least, rounded up
  to 1, 2 or 5 and noughts, and one review for 20 of them (`comesOf`).
- **Why**: the owner: "there's a cutscene where it shows you uploading it to steam and the reviews and wishlists start rolling in for 'overwhelmingly positive'". The lead: numbers that grow with the channel, over a million at the least.
- **Expect**: the score is taken at the second P and does not move. The channel earns for 37 seconds more, a few thousand dollars, with which the days after it begin.
- **What happened**:

## 2026-12-31: the stream goes on after Publish

- **What** (new; `src/streamer/sim/systems/shop/tuning.ts` `SHOP`, `audience/tuning.ts`, `inbox/tuning.ts`): the finished game is worth 6 to chat with his hands on it
  (`finishedPlayed`), 1.6 on autopilot (`finishedWatched`), and wears off never; the shop's page on the stream 0.6 (`shopValue`). Fans up to 1,000,000 (`fanCapAfter`; 250,000 before). It sells
  0.0065 copies a second for each viewer while he plays, 0.55 of that on autopilot, 0.3 off the stream, $3 each. The guest meter fills at its plain rate. A letter does not come again within 5
  days (`restDays`).
- **Why**: (user, 2026-12-31) "a version of the mouse game that is super polished and people like watching [...] you can continue playing".
- **Expect**: whoever plays it and talks a little holds chat over 95 all day, every day bigger than the last, millions a day; nobody has to do anything, and a channel left alone shrinks and
  does not die. Money has nothing left to limit.
- **What happened**:

## 2026-12-31: Big Cheese, somebody wants something of him in the first twenty seconds

- **What** (`streamer/world/isle/first/`, `isle/{pile,stops,route}.ts`, `isle/story/`, `film/worth.ts`): the first passenger is the dummy, by 18 s at the latest (`BY`), 113 m along the ring; his carton stands at 173 m, or 40 to 96 m before
  whoever is somewhere else, and gets up after 5 s without coming nearer. The window over the mountain 24 s -> from 3.4 s after he got on, or 2 s after the first hat, and for 6.5 s -> 3 s. Grandma 8 s after the duck -> 3 s, once her beach is under 450 m or 24 s after the
  first one is home. Who has the word loses it no more to somebody 40 m nearer, only to one whose place is under 40 m away or in plain sight; the metres grow only after 2.5 s the wrong way, and one beside the roads counts 2.4. Whoever was lost stands at the next corner after 4 s (70).
  "clip that?" not in the first 40 s of somebody new.
- **Why**: two strangers: nobody wanted anything of him for more than a minute, the first errand was 390 to 560 m, tag and passenger pointed two ways.
- **Measured** (`isle/first/hands.check.ts 3`, eight hands, 24 rides): somebody on top by 20 s 3 -> 24, brought by 60 s 0 -> 24, the window by 35 s 15 -> 22, asked for a clip before 40 s 24 -> 0. `isle/lift.check.ts 6 6`: brought in six minutes, W alone 0.5 -> 1.8, a beginner
  4.0 -> 4.2, an average hand 4.3 -> 4.7. In water in the first minute (`isle/quiet.check.ts 1 16`): 3 of 32 -> 6 of 32, most of them for a second or two in the river or a pond.
- **Expect**: a beginner has a job before he has learnt to steer, and learns it by that.
- **What happened**:

## 2026-12-31: one of them turns the wheel

- **What** (`ride/lure.ts`, `isle/mouth.ts`): what he is pointed at (hats, gifts, riders, rails) and the mouths of the toys had been built at the same time and both turned him. Now both make their offers in the same metres (way to go, 50 for each radian
  he looks past it, 10 more for a rail or a narrow way that nobody has named), the smaller one has him, and whoever has him counts his own as 0.4 of it. While a toy has him no road pulls.
- **Why**: a hat before a loop is to be had first, and then the loop; and nobody is to be pulled two ways.
- **Measured**: `isle/toys.check.ts`: nine of ten beginners get into 64 of 74 (30 before there were mouths, 66 with the mouths alone). `ride/lure.check.ts`: 25 ticks of a key and then W: 79 % leave the road (70 before the mouths); only W: 20 % off it (20);
  what lies 20 degrees beside: 59 % (57).
- **Expect**: nobody notices.
- **What happened**:

## 2026-12-31: the arrow strikes beside him

- **What** (`streamer/world/isle/cursor/chase.ts`): while one looks at him from behind it takes no road away any more; it strikes beside him, 11 m ahead and 4.9 m to his right and to his left in turn, and 3.8 m of the ground there are gone for 9 s (`STAB`). The end is 1.4 s longer (`FOLDS`): its hand flies over to him, and until he has it he strolls, 1.1 m/s and then up to 4.
- **Why**: the road behind him went under the eye itself, and all of the picture turned blue and back four times just before the folder; one could not see that it had missed him; and the prize was not seen.
- **Expect**: as before: 48 rides, a beginner in 79 s with 0.6 holes, an average one in 77 s with 0.3, a good one in 76 s with 0.1; nobody has gone through one of the new holes. Everybody gets away.
- **What happened**:

## 2026-12-31: he goes where one points him, and not where the road goes

- **What** (`ride/lure.ts`, `ride/pull.ts`, `ride/wheel.ts`): with no key to the side
  - whoever was steered within the last eight seconds and points within 0.52 rad (0.94 from close by) of a hat, a gift, somebody who waits, the mouth of a rail or the foot of a narrow way less than 26 m away is turned to it, at most 0.95 rad a second;
  - whoever let go of a key held for four ticks or more and then points 0.26 rad off the road's way, and farther than when he pressed it, is not pulled back for four seconds (or until the road runs his way again), unless an edge or water is beside the road;
  - whoever has not steered for eight seconds gets only what is within 0.3 rad and 2.4 m of his way, and is brought back to the road 34 m on;
  - a thumb or a stick up to 0.3 aside is led in part, before only up to 0.1.
  - On the mountain the arrow takes nobody down who has held a key to the side within the last minute (before: three falls since the last such key were enough). The same day it stopped taking anybody down at all: "the mountain is his".
- **Why**: two strangers at their first ride: "what lies beside a road I can only reach by stopping and turning on the spot", seven times in ten minutes; "NO!! That was my mountain".
- **Measured** (`ride/lure.check.ts`): 25 ticks of a key and then W: 70 % leave the road within five seconds, 26 before; only W: 20 % off it for more than two of ten seconds, 20 before; from 24 m away and 20 degrees beside something 57 % get it, 9 before; 10 degrees, 61 and 17. First minutes, W alone: the first gift after 18 s, 30 before.
- **Expect**: more hats, gifts and riders in the first ten minutes, fewer who give up on one.
- **What happened**:

## 2026-12-31: whoever can only hold W gets over the roof and onto the train, and the wire is the hard part

- **What** (`isle/lines/`, `places/exit/`, `places/trail/`):
  - The strip leads whoever holds W and steers nothing (`carpet.ts`: `leads` of a piece): billboard, roof of the filling station (4.2 m/s at most), mattress, tree house, platform, three wagons, hay. Where he has to wait for somebody he comes to stand 1.6 m before the end of it, and its roll is a wall
    for whoever steers into it: the roof, the mattress, the platform on the hill (new) and the last wagon (new). Nobody is lifted out any more who waits there longer than 4 s (`ride/safe.ts`).
  - The last hoop of a wagon throws whoever rolls off it slowly as hard as he needs (5.8 m/s, now up to 10; `throws` in `train.ts`): some had come down between the two. On the last wagon he goes over only at its edge.
  - The wire: `keen` 0.56 -> 0.6, `BLOWS` 2.6 -> 2.9 out and 1.35 -> 1.6 in, 0.55 of it up to the pole and all of it beyond, and a quarter less each time he has fallen in this run. The ridge: wind 5 -> 8 out and 2.5 -> 4 in, its groove 1.1 -> 0.8.
  - While a line plays no arrow, no window and nobody of the first minutes comes to him (`onALine`). How long it took hangs at its end on a piece of a carton.
- **Why**: a check: with W alone 23 of 80 went over the edge of the roof beside the mattress, 35 of 52 with late hands, and 28 of 52 rolled off the platform before a wagon was under it. Good hands fell more often than average ones between the second wagon and the third. And the exit line was too easy for whoever is good.
- **Measured**: W alone with hands a quarter of a second late, 51 runs each: nobody goes over the edge of the roof (51 times before, counting those who tried again) or off the end of the platform (238 before); 50 of 51 see the end of exit within 150 s, 46 of 51 that of trail (1 and 1 before).
  Three hands (`lines.check.ts`, seeds 29001 to 29060, which nothing was tuned on), a beginner 60 runs, the others 20:

  | | gets there | time, median (longest) | times on the ground, mean (most) | begins from the first piece |
  | --- | --- | --- | --- | --- |
  | exit, beginner | 60/60 | 60 s (154) | 0.9 (3) | 1.0 |
  | exit, average | 20/20 | 39 s (86) | 0.05 (1) | 1.05 |
  | exit, good | 20/20 | 40 s (44) | 0 | 1.0 |
  | trail, beginner | 60/60 | 59 s (178) | 0.2 (2) | 1.05 |
  | trail, average | 20/20 | 57 s (122) | 0.15 (2) | 1.15 |
  | trail, good | 20/20 | 56 s (84) | 0.05 (1) | 1.05 |

  Where they come off: exit (53 falls in 100 runs) second wire 38 %, ridge 30, first wire 26, mattress 6. Trail (17 in 100): last wagon 35 %, logs 29, oxen 24, first wagon 6, raft 6. Four hundred runs of trail before it had other shares each time: oxen 46 %, logs 32, last wagon 33 at the most.
- **Expect**: a beginner falls where there is nothing under him but a wire, and nowhere else twice. These average and good hands hardly ever fall on exit: they see at once and steer exactly. What is left for whoever is good is the number on the carton and the pale one.
- **Not known**: how often people fall off the wire. `BLOWS` is the number for it.

## 2026-12-31: the mountain is his

- **What** (`streamer/world/places/heap/way/`, `isle/first/comers/scruff.ts`, `isle/cursor/ramp.ts`):
  - A fall on the way up sets him back 5 m, or to the plank or the canvas he was on (before: to where the act begins, up to 36 m). For 2.5 s nothing hits him, and what pushes comes back between the first second and then (`SPARES`). He gets up, and hauls himself up by his paws, with his face up the road.
  - The arrow takes nobody down any more (before: 400 m, after three falls without a key to the side). At the fifth fall within 12 m and 90 s it lifts him 8 m on; whoever has never steered and falls three times in the storm or on the ramp hangs from it until he does; from the doormat it takes him up to the highest act he has been in.
  - Second fall near the same spot, and not only in the same act: the push a third weaker, for whoever steers (`hard`), and he rights himself sooner (`rights`).
  - The first slope: W is led along it (`LED` 34 degrees, before from the foot on not), a kerb outside, the crooked plate pushes 0.4 of what it did as long as he has not been past it (`SWAYS`), and he leans no farther than 0.86 of the edge there (`LEANS`).
  - Tyres keep 0.95 m off the middle of the road (`side`). The first gust of all has 1.5 s more notice (`news`). In the air over the canvases a key carries him aside, 4.6 m/s at most, never past the next one (`carries`, `within` 1.5 m), and back over its middle once he is upright;
    that is as hard as it was: of 280 taps of the right key, begun and held at every moment of the second and third flight, 70 end in a fall (62 before), those under 0.3 s or in the last third of a second. The very first tyre only rolls by, on his right. The beetle's ball leaps over whoever is only just up again.
- **Why**: two strangers played for the first time (2026-12-31), and it was here that both would have closed the tab: the first slope, seven falls in 40 s; the arrow, 280 m from the top to 695.
- **Expect**: beginners are up in half the time and fall a third as often; whoever looks away now and then falls half as often. Nothing changes for who is good at it. With W alone one sees five acts.
- **Measured** (`way.check.ts 10`, rebuilt for this: in the real Big Cheese 1.0 with all that comes to him, from the doormat to the ring; `stranger` looks once in 55 to 100 ticks, `W` holds W and nothing else):

  | | before | now |
  |---|---|---|
  | W | 10 of 10 carried off after 21 s, from 66 m; 3 falls, all on the first slope | nobody carried off; 7.7 falls, none on the first slope, then he hangs from the arrow in the storm, at 232 m of 291 |
  | stranger | 82 s, 8.5 falls, at one spot 2.6 (most 4), back 36 m at most | 54 s, 4.5, 1.0 (1), 8 m |
  | beginner | 103 s, 11.1 falls, 3.5 (5), 44 m | 52 s, 3.3, 1.1 (2), 10 m |
  | beginner who looks away | 116 s, 12.5 falls, 3.7 (9), 2 of 10 carried off | 69 s, 6.8, 2.1 (5), 19 m, none |
  | average | 44 s, 0.4 falls | 43 s, 0.2 |
  | good | 43 s, none | 43 s, none (and none in 40 climbs) |
  | over the canvases forward is not up in the picture (stranger) | 28% of the time | never |
## 2026-12-31: what one sees and wants, one gets

- **What** (`isle/mouth.ts`, `places/flips/`, `places/rally/`, `ride/tuning.ts`):
  - New: the last metres into a toy. From 25 m on (7 to 34), if he points within 9 m of it, W held turns him before its mouth at 2.1 rad/s at most (4.3 in the last 5 m); a key the same way adds a third of that, a key the other way ends it. No other toy has him for 2.5 s once he is in one.
  - The loop of the island takes him at 1.5 m/s and from both ends (10, one end; he rolls 8.4), and from under it. The cannon counts 102 ticks (60) for a wheel. The trampoline throws whoever only rolls onto it, as if he had come down on it at 9 m/s. The pins fly from 5.5 m/s on (8) and stand again 8 s after he has gone (14).
  - The race: it begins on rolling up (before: 40 ticks standing on square 2, and nobody knew). A lap is measured from the gate, which stands 46 m further on. A duck farther off than 60 m is set down 26 to 62 m behind him. In a race the wind of a duck that goes past does not shove him.
  - In the race each duck takes the next place every 9 s (`SWAPS`): the one just before him falls back past him, the last one comes by. Far ahead they wait (2.6 m/s), and on the last 100 m whoever is more than 8 m ahead drives 0.72 of a lap's pace (0.92). A beginner's hands win about a third of their first races.
  - After a pit stop his top speed is 1.32 times as high for 30 s (`DRIVE.hot`, `Wheel.hot`; nothing before).
  - A duck that overtakes him outside a race drives 0.84 of his speed for at most 15 s; caught up it drops a gift, and rests 30 s.
  - The cake goes off after about six jolts (its tiers slid 1.4 cm for each m/s, now 3.5).
- **Why**: two strangers at their first ride (2026-12-31): "three toys I wanted (loop, pins, cannon), not one worked for me"; "a race track without a race"; "four times in all aimed at the foot of the plank, four times past it".
- **Measured** (`isle/toys.check.ts`): see the table there; nine of ten beginners are in it the first time from 30 of 74 ways before, and from 66 after (lot 6 of 22 and 21, rally 2 of 10 and 9, ring 9 of 15 and 15, plate 3 of 6 and 4, trail 6 of 9 and 6, coast 4 of 6 and 5, exit 0 of 6 and 6).
- **Expect**: the first five minutes in the lot and at the race track are full. If it feels as if the game steers, `ASIDE` (9 m) and `METRES` in `isle/mouth.ts` are the numbers.
- **Not known**: whether a person feels the pull as help or as a hand on the wheel. The scripted hands do not feel anything.
- **What happened**:
## 2026-12-31: Big Cheese, whoever wants to come along comes along

- **What**: passengers at once 1 -> 6 (`MOST` in `world/isle/pile.ts`). On top from 3.8 m at up to 10 m/s -> 5 m at up to 13 m/s; whoever was looked at
  and passed within 9 m now runs after him for 3 s; the very first one 7 m, and 16 m (`T` in `isle/lift.ts`). The jelly, the ducklings and the oxen had
  rules of their own (stand still for 1.5 s, drive slowly, bump the box) and have none any more; an ox gets on as soon as one is on the landing stage, the
  next after 1.25 s of standing there. Falls in a minute after which a passenger has had enough: 3 -> 5 to 7, for ducklings never, and if the mouse is
  within 26 m he comes along all the same. He gets off within 18 m of Grandma's chair (9), 16 of the table (8), 12 of the mother (9).
  Left behind, he stands at the road ahead after 70 s (after 150 s if he was only passed), one every 20 s (`isle/stops.ts`). A halt where somebody gets off
  2.5 -> 4 s.
- **Why**: two strangers' diaries (2026-12-31): "I TOUCH HER, she doesn't get on", 27 s of steering for a cake, "two who asked me, both lost without a word".
- **Expect**: in ten minutes on Big Cheese's own page (`isle/lift.check.ts 10 10`), asked / got on / there, before -> after:
  somebody who only holds W 5.0 / 1.1 / 0.1 -> 4.7 / 3.4 / 2.0; a beginner 6.1 / 2.8 / 2.1 -> 5.9 / 5.8 / 4.7 (eight rides of ten have six or seven on, one
  five, and one that spends its time on the mountain three); somebody average 5.6 / 2.9 / 2.6 -> 5.6 / 5.6 / 5.3. Seconds of steering for each: 12, 19 and
  17 -> 5, 5 and 4. Whoever is lost stands by the road again after 75 s at the latest. Falls a ride: a beginner 7.5 -> 6.5, average 4.8 -> 2.8.
  What they weigh is divided by the root of how many they are (`stepPile`), and `heavy` in `ride/wheel.ts` stops at 1.3 as before: with a tower he rolls
  up to 17 percent slower and wobbles more slowly. The autopilot, seed 1, takes 414 s for its first ten legs (399 before).
- **What happened**: open.

## 2026-12-30: only the ground pulls the plug, and somebody who is driven has something to hop over

- **What** (`isle/lines/`, `places/exit/`, `places/trail/`):
  - The tune plays on wherever he goes over the ground, on the old telephone wires too. Only 8 s of sitting on something lower than 3 m count as off (`T.sits` in `rules.ts`; before, 8 s on anything that is not of the line).
  - Exit: with W alone he is led along the strip on the roof of the filling station, at 4.2 m/s at most, and the rolled-up strip at its edge stops him until the family is there (`roof.ts`). They come at 15 m/s (12), back up over 76 m at 12 (62 at 8), and are never at the far end of the desert
    when somebody looks at the billboard. With him on it the car drives 10 (7), and the mattress holds him also in a bend. The gust over the wire is stronger, `BLOWS` 2.6 out, 1.35 in, and the same beyond the pole (1.9, 1, 0.8). The tiles beside the ridge let him slide down instead of holding him, and nobody gets under the deck any more (one in eighty was in the attic for good).
  - Trail: the train drives 16 m/s with him on its last roof (8), and 3 while he still has one to jump to. Three ropes with flags hang across its way, 1.7 s apart; on the car two suitcases come loose. Hopped over they count as a good move (`flow`), else they trip him up and cost nothing.
  - Whoever came to the lift at the water tower slower than 3.2 m/s fell off it again and again, for ever: in a lift nobody has to hang on by his speed any more (`ride/rails.ts`), and boards behind it stop whoever comes fast.
- **Why**: a check found the tune dying high up in the air, a roof with more than half of a beginner's falls, and half a minute of sitting still.
- **Measured** (`lines.check.ts`, nothing was tuned on these seeds, the paws of `ride/hang.ts` are in): exit on 9201 to 9280, a beginner 80 runs, the others 20; trail on 9301 to 9340, a beginner 40, the others 20.

  | | gets there | time, mean (longest) | times on the ground, mean | begins from the first piece |
  | --- | --- | --- | --- | --- |
  | exit, beginner | 80/80 | 50 s (114) | 0.16 | 1.0 |
  | exit, average | 20/20 | 41 s (46) | 0 | 1.0 |
  | exit, good | 20/20 | 43 s (98) | 0.05 | 1.05 |
  | trail, beginner | 40/40 | 78 s (183) | 0.5 | 1.4 |
  | trail, average | 20/20 | 60 s (102) | 0.25 | 1.1 |
  | trail, good | 20/20 | 58 s (100) | 0.1 | 1.1 |

  Where they come off: exit (14 falls in 120 runs) wire 29 %, second wire 29, ridge 21, the roof of the filling station 21: these had gone away over the old wires. Trail (27 in 80) first wagon 33 %, second wagon 33, oxen 19, raft 7, logs 7. So few that a share says little.
  The last wagon takes 14 to 18 s (21 to 31), the car 14 (17), and the family needs 12 s at the most from wherever it is (17).
- **Expect**: nobody asks why it stopped. The first line is easier than it was; if it is too easy for people, `BLOWS` is the number for it.
- **Not known**: whether a person hops at the ropes without being told. The scripted hands never do.
- **What happened**:

## 2026-12-30: two lines over things, and whoever rides them gets there

- **What**: new. "Do not touch the ground" (`isle/lines/`), one in `last exit` (8 pieces), one in `trail_west_OLD` (9). Three pairs of scripted hands with the new ride, seeds 801 to 880 (a beginner 80 runs, the others 20), which nothing was tuned on:

  | | gets there | time, median (longest) | times on the ground, mean (most) | begins from the first piece |
  | --- | --- | --- | --- | --- |
  | exit, beginner | 80/80 | 57 s (318) | 0.8 (9) | 1.4 |
  | exit, average | 20/20 | 44 s (54) | 0 | 1.0 |
  | exit, good | 20/20 | 42 s (79) | 0.05 (1) | 1.05 |
  | trail, beginner | 80/80 | 74 s (184) | 0.6 (3) | 1.3 |
  | trail, average | 20/20 | 69 s (88) | 0.1 (1) | 1.1 |
  | trail, good | 20/20 | 70 s (128) | 0.3 (3) | 1.25 |

  Where they come off, all runs of these numbers together. Exit (182 falls in 360 runs): canopy 34 %, mattress 25, ridge 19, billboard 12, wire 10. Trail (124 in 240): logs 32 %, first wagon 26, second 22, oxen 15, the rest 6.
  From one eighty to the next the shares move by ten points either way: do not tune to them.
- **What helps, and only while a line plays**: roofs, backs, logs and planks are worn in their middle and lead his wheel (`groove`), mattress, hay and raft are soft (`hollow`), the last hoop of a wagon roof is a spring (`HELPS` in `train.ts`), the ox throws exactly.
  The gust over the wire is `BLOWS` in `exit/line.ts`: with the new ride it was too much (half of all falls), 2.35 -> 1.9, and the wire's own `keen` 0.62 -> 0.56. The family's wagon drives 12 m/s when it is called (7 with him on it), the train 13.
- **What does not wait any more**: 8 s on anything that is not of the line is off it (`T.lost`; changed the same day, see above). Before that 8 of 100 rides of the exit line hung somewhere for ten seconds to a hundred (a bonnet, a roof, another wire), and the wagon waited with them.
- **Expect**: a beginner sees the end of it within two minutes, somebody good at once. What is worth doing again is the pale one who rolls ahead.
- **Not known**: whether a person falls where these hands fall. They steer to points and never look around.
## 2026-12-30: the arrow comes back, and does not give up

- **What** (`src/streamer/world/isle/story/story.ts`): the second window comes 2 minutes after the first one (`REST`, 2.5 before, and that long from then on). What he had on his head at the first one is still news, for that window speaks only of him. And with nothing new it tries again after 4 minutes (`AGAIN`; never before).
- **Why**: of 22 traces of four minutes on the own page only 2 saw a second window: whoever holds W finds no second hat, so nobody met its growing impatience.
- **Expect**: a second window about 3 minutes after the first key for nearly everybody, and one every 2.5 to 4 minutes after that.
- **What happened**:

## 2026-12-30: the window over the mountain waits until he can ride

- **What** (`src/streamer/world/isle/story/story.ts`): the first one after 24 s in which he has rolled about (`EARLY`; 6 s of the run before, whether he had moved or not), at the latest after 70 s of that (80 s of the run). Not within 2.5 s of anything that is a show of its own (`QUIET`). Whoever steers straight for the mountain has it after 9 s (`STRAIGHT`), and the longer it waits the less it asks for
  (`PATIENT`, 14 s). The line that runs out of the window: from 9 hats and 12 things on (16 before).
- **Why**: on Big Cheese's own page it came 4 to 10 s after the first key, together with the keys for steering and the burst at the end of the road that sings.
- **Expect**: for somebody new second 11 to 32, when the play of the first minutes gives it its turn (`isle/first`: 14 s after his first key at the earliest, after the shove and the first hat); for the autopilot and older runs second 28 to 54. It changes nothing for how long a run takes.
## 2026-12-30: what he carries, second round

- **What**: the rubber duck at 99 m of the ring road is gone again: the first hat waits two metres before it now, and the play of the first minutes brings the duck (`streamer/world/isle/first/`). The marker writes 1.45 radians of each turn to both sides of the bottom (0.95 before) and 0.66 m wide (0.54). The storm cloud: 0.4 s after the
  first ice somebody comes along behind him, 7.5 m/s faster than he is, slips and goes by (`hats/works/slip.ts`); as long as he squeaks, the next one 7 s later. They touch nobody.
- **Why**: a check: on a lawn one hardly saw that he draws, and nobody ever saw what ice behind him is good for.
- **Expect**: on the page of its own W alone has a hat after 12 s and the duck after 33. Whoever turns off the road in the first seconds: a hat after 8 to 20 s, a duck after 9 to 42 (eight runs; one had none within 45 s).
- **What happened**:
## 2026-12-30: a road that is only there to be ridden

- **What** (`streamer/world/places/runner/`, new; the ride's own numbers are as they were): 245 m down a hill of its own, 25 m high, and a belt up it in 8 s. On it alone: a bank turns him as a bank does (`BANK` 0.95), its rim turns back whoever would be over it within 0.32 s (`CATCHES`), whoever points more than 24 degrees off the way at speed is brought back,
  a newcomer twice as firmly (`KIND`). Space let go where a hollow rises gives up to 2.5 m/s (`PUSH`; the ride's own window for that is a twentieth of a second here). A push, the thunk on a lip and a whirl are his pace: for 7 s cloth does not brake him and a clean line carries him on by up to 1.7 m/s a second (`PACE`, `GLIDES`). The first bend tips
  whoever holds nothing but W to where he saves himself. Crossing it, or being turned back by a rim, costs up to 17 m/s a second (`COSTS`). In the air the flags' thread holds him, and he never comes down harder than 13 m/s (`DOWN`).
- **Why**: the rules pay for hollows, crests and bends, and the roads were flat.
- **Measured** (`runner.check.ts`, 20 seeds each, from the belt to the ring): W alone 34.3 s, all there, thrown up twice, saved once; a beginner 34.5 s, average 29.0, good 23.6. One fall on it in 60 rides with somebody at the keys. The thunk on a lip: average 0.7 of 2, good 1.4. With Space pressed at any time 20 of 20 get down too, before the thread 17 of 24.
- **Expect**: everybody's second minute is the best one. The first place behind it comes 35 s later for whoever only holds W, and as soon as ever for whoever steers.
- **What happened**:
## 2026-12-30: the first minutes of Big Cheese are a play, and nobody is alone for long

- **What**, for somebody new in 1.0 (`streamer/world/isle/first/`):
  - He sets off at 6 m/s with the first key (0), 14 m before the title (22). The fourth letter shoves him past the edge, time runs at a third for 0.8 s, he always comes back and goes on at 11 m/s (9.5 on the page of its own, where the road sings).
  - One thing at a time (`AFTER`, `EARLIEST`, `GIVES_UP`, `state.ts`): the box hat follows whoever leaves it lying; the window over the mountain comes 5 s after it and not before second 14 (it was second 6, or the first hat); then the rubber duck, Grandma 8 s
    later, the arrow 12 s after her. Whoever finds no good moment for 14 s lets the next one go first, and nobody comes where the ox, the car wash, ROAD CLOSED, the pins or the bell is next (`toys.ts`). The arrow does one thing for him before his second hat.
  - When nothing has answered him for 4.6 s something comes (11 s after five minutes, 26 s after ten; `PATIENT`). The arrow sets him back on the ring road by the scruff, for ten minutes and at most every 20 s: whoever is in the sea for 2.5 s without steering, or about to roll into it, or has been
    thrown off the mountain three times without a key to the side.
  - 323 small things that do something lie about (`isle/bits/`); a pencil and a rubber band push 2.4 to 4.5 m/s, a battery the third time 5.
- **Why**: on the page of its own nobody had a hat in the first minute, and whoever held W was in the sea at second 50.
- **Measured** (`isle/quiet.check.ts 5 20`: twenty beginners from each beginning, five minutes, before and now): a hat within a minute, page 0 and 20 of 20, plate 8 and 20; a gift 2 and 20, 8 and 19; nearly fallen and caught himself within 25 s, 14 and 20, 9 and 20; all falls of the twenty, 216 and 86, 147 and 85; quiet stretches over eight seconds, 151 of 573 and 7 of 1017, 103 of 708 and 2 of 1017 (before, a duckling's peep still counted as an answer); whoever holds only W from the plate falls 2 times in five minutes (7 to 10).
- **Expect**: people stay past the first minute. W alone sees all of the play on the page; from the plate it still ends on the mountain.
## 2026-12-30: he holds on by his paws, and falls no faster than 27 m/s

- **What** (`streamer/world/ride/hang.ts`): off an edge with 3.1 m under it (8.8 m where he would have landed well, unless he brakes or steers away from it), slower than 8.7 m/s, he hangs from his cheese: the first time surely, then one time in three, never twice in 30 s. Any key within 2.2 s
  pulls him up, back at 3.2 to 6.5 m/s. In a long fall he and the cheese reach 27 m/s and no more (`T.most` in `fall.ts`): 60 m take 3 s, before 2.1.
- **Why**: the fall is what people send each other, and the best moment is the one just before it.
- **Expect**: nothing for how hard the island is. The road up the Heap, same seeds before and after, is in `way.check.ts`: only its ramp and its planks have an edge, and there somebody who falls much hangs about once in two climbs. Plain falls take as long as they did
  (`feel.check.ts hand`, not a digit different).

## 2026-12-30: the cheese answers a key at once, deep bends push, a late save throws, good moves add up

- **What** (`streamer/world/ride/tuning.ts`; the ride of every game with the cheese, not the climb in `roll/`):
  - Keys: his weight is across after 0.05 s (`LEAN.shift`, 0.09), a key turns the nose by 1.3 (`TURN.nose`, 0.75), W pushes 8.4 (`DRIVE.push`, 7.2), S brakes 6.2 (4.6). A stick or a trigger half way counts half; before, it was all or nothing.
  - Bends: the edge lies farther over (`LEAN.edge` 0.46 0.64 0.78 0.88, before 0.46 0.62 0.72 0.8) and he rights it more strongly up to two thirds of the way there. `LEAN.pull` 0.8 1.08 1.05 1.01 (0.8 1.2 1.2 1.06), `right` 13 14 16 21 (13 13 15 21),
    past the edge `slow` 0.17, `fast` 0.66 (0.22, 0.75). Standing up out of a bend pushes him on, up to 13 m/s (`BEND`, new).
  - A save throws him on by up to 2.6 m/s, the later the more, and for 0.2 s everything is slow (`SAVE`, new).
  - Space: as high and as far as before, 0.95 of his weight on the way up, 0.55 round the top and 2.1 down, until he falls at 9 m/s (`JUMP`; first 1.12, 0.7 and 1.7: a tap was as long up as down). A tap 0.37 s up and 0.30 down, a full jump 0.53 and 0.42. The thunk counts for a third of a turn at most (`JUMP.round`; at 14 m/s 70 percent of all jumps hit it by luck), one sees on the ground where it is, and it
    throws him on by 1.6 m/s. A landing on level ground takes up to 13 percent of the speed, one on a slope down gives 0.7 m/s (`LAND.costs`, `gives`). 7.2 m/s head on before he flies off a wall (`WALL.bonk`, 6.4).
  - A fall: up again after 1.6 to 1.8 s (2.2 to 2.9), at 3 m/s and with 2.4 times the push for whoever holds W (`fall.ts` `T`, `DRIVE.eager`).
  - Good moves add up (`FLOW`, new): up to four of them, each for 3 s; all four halve the wind above 8.4 m/s and lift the ceiling for the pushes of bends and saves by 3 m/s. A fall takes them all.
  - Space in the air kicks the cheese round in 0.42 s (`TWIRL`, new): down on it again it is worth 2 m/s, up to 14; landed across it costs 28 percent of the speed and stands past the edge.
  - Somebody new, until five saves and less and less until ten, not on the Heap (`KIND`, new): past the edge it goes over 30 percent slower, and he may run into a wall at 9 m/s (7.2). A second fall within 20 s is over after 1.1 s.
  - The seven acts of the way up push 1.6 (`FORCE` in `places/heap/way/acts.ts`, 1.2), for he answers them sooner; later that day 1.4, see below. In MOUSE GAME's Drag whoever has gone down at a hole twice is set down behind it.
- **Why**: for 0.2 s after a key nothing one could see happened; a bend was something to get through and not to enjoy; after a fall it took 4.3 to 5 s until one was fast again (`research/looks-feel.md`).
- **Measured** (`ride/feel.check.ts`; `hands 24`: 24 rides each, falls a minute, before and now):

| | beginner | average | good (new: he swings to and fro where it goes straight on, and twirls) |
|---|---|---|---|
| the ring road | 1.16, 0.90 | 139 s 0.86, 121 s 0.27 | 90 s 0.08 |
| the river | 26 s, 26 s, no falls | 26 s, 26 s | 19 s |
| the stunt lot | 65 s 3.91, 53 s 2.25 | 39 s 0.64, 31 s 0.32 | 27 s 0.65 |
| the way up, foot to ring (`way.check.ts`) | 84 s 5.1 thrown, 74 s 5.6 thrown | 53 s 0.6, 41 s 0.0 | 41 s 0.0 |

- **Expect**: who is good at it is a quarter faster on open roads and a tenth in the stunt lot, whose corners are close together. Nobody falls more often on the roads below, everybody is back sooner. The two cheese games are over a little sooner; their rows in
  `builds/likely.ts` were measured before this.
## 2026-12-30: the way up pushes a little less

- **What**: `FORCE` 1.6 -> 1.4 (`streamer/world/places/heap/way/acts.ts`).
- **Why**: with 1.6 whoever does not see the acts coming fell more often on the road up than before the new ride. Falls a minute there (`feel.check.ts hands 40`), and how often the acts throw somebody from foot to ring who does see them (`way.check.ts 60`):

| | before the new ride | 1.3 | 1.4 | 1.5 | 1.6 |
|---|---|---|---|---|---|
| beginner, a minute | 6.29 | 6.70 | 6.86 | 6.89 | 7.35 |
| average, a minute | 3.49 | 3.98 | 4.26 | 4.70 | 5.04 |
| beginner who sees them, thrown | 5.6, 87 s | 4.0, 69 s | 4.0, 67 s | 5.8, 77 s | 6.1, 79 s |
| average who sees them, thrown | 0.3, 48 s | 0.0, 40 s | 0.1, 40 s | 0.1, 41 s | 0.0, 40 s |

- **Expect**: whoever looks where he is going is thrown a quarter less often than before the new ride and is up 8 to 20 s sooner. Whoever rides along the middle and never looks at the acts still falls a tenth (beginner) to a fifth (average) more often a minute, but 12 of 40 such
  beginners were at the ring within 90 s, before 4. Below 1.3 it would be a road like every other for whoever looks.
## 2026-12-30: what he carries, after the check

- **What**: a rubber duck at 99 m of the ring road (where the singing road ends) and a second cowboy hat at 150 m: on Big Cheese's own page whoever holds W has his first gift after 12 s, a hat after 18 and an ox after 19 (before: 75 s without anything). The windsock blows no harder than 9 m/s on the balancing
  road (15 elsewhere). The party horn clears 24 m (13 before), and racing ducks fly. The red light brakes over 34 ticks instead of at once. A beam holds nobody in whose head has come up into it (`ride/walls.ts`): the hole beside the start took 10 to 13 s, now 2 to 4.
- **Expect**: three hands for twenty minutes: 2.6, 1.2 and 1.3 falls a minute, without gifts 2.4, 1.2 and 1.4; longest on one spot 7.3, 6.7 and 8.9 s, and 4.5, 8.0 and 9.6 without. The road up with the windsock 67, 45 and 38 s (beginner, average, good), without anything 61, 48 and 42.
## 2026-12-30: the end of Big Cheese 1.0 is a minute longer

- **What**: between the top of the climb and the button stands a last window, the first time (`world/isle/finale/`). From the top to the button scripted hands take 61 to 100 s (four runs each of three), where it was 0; somebody who only mashes needs two to three minutes to the turn. How hard the arrow throws him: `HARD` 9.2 the
  first time, then 7.2, 5.4 and 3.6, for 15, 10, 8 and 7 s (`rodeo.ts`); a push below 4.2 throws nobody off who does nothing, and the fifth time nothing does. A piece of the frame that is cut out is 6 m long and back after 2.8 s; whoever has slid down three times (`ROPES`) has ropes.
- **Why**: the lead's sheet: the last line of the joke, "possible for a beginner (each part catches him)", under four minutes for him.
- **Expect**: the goal of 1.0's first round comes one to two minutes later in the same playtest; nothing else moves. The autopilot keeps the old ending: it would give the new one away.

## 2026-12-30: what he carries can do something

- **What**: new. In the gap of the cheese: spring (thunk jump x 1.5, 62 percent of a landing back), firework (five pushes of up to 4.2 m/s, top speed 26 m/s while it burns), balloon (60 percent of his weight in the air, 2.3 m/s down at most), pen, duck, brick
  (as heavy as 5 hats, 15 percent faster at most, no bonk). Fourteen hats that work while they are uppermost (`hats/works/`). All of it asks the ride through `State.carry`.
- **Why**: collecting was only a burden; a clever player stopped.
- **Expect**: nothing for how long a run takes, no goal needs it. Three hands for twenty minutes over the ring and through every place, something new every 25 s: 1.9, 0.9 and 1.6 falls a minute (beginner, average, beginner who looks away), without 2.3, 0.8 and 1.9.
  The road up the Heap from its foot to the ring (`pocket.check.ts up`): beginner 84 s with nothing, average 47 s. With a rocket 60 and 33, with the cardboard box 63 and 49, with the balloon 81 and 50 (45 before: there it only drags at him), with a spring 100 and 86, with the propeller
  119 and 82. Nobody gets past an act by any of it.
## 2026-12-30: the arrow looks for him, and sets nobody down in the river

- **What** (`streamer/world/isle/cursor/`): in the chase whoever is more than 13 m from the middle of the road, stands, or has not got on for 9 s is looked for after 1.7 s, and once set back on the road (`chase.ts` `GRASS`, `MISSES`, `STUCK`); before, it was over after nine seconds without a sign. The second time it gives up after 7 s.
  Nothing is cut out, dropped, set down or put up on the bridge over the river (`ringroad.ts` `firmAt`). Scrolling: two little pulls of 0.7 m before the five of 9.5 (`scroll.ts` `PULLS`). Whoever rides past the folder finds it again further on, twice at most. The road no longer goes behind him within 62 m of somebody who lies on it (40).
- **Why**: a check found that whoever leaves the road loses the chase and does not know why; and an average rider had been set down in the river under the bridge, piece of road and all, and needed 134 s.
- **Expect**: seconds on the average, the longest, and holes gone through, 39 chases each: beginner 76, 90, 25 holes; average 76, 84, 12; good 75, 86, 1. All get away. Whoever only holds W and never steers now mostly gets away as well, and before nobody did.
- **What happened**:

## 2026-12-30: the folder comes before the river, and there he stands and looks

- **What** (`src/streamer/world/isle/cursor/chase.ts`): the road is eaten for 34 to 68 m, and the folder comes as soon as there is room for it now and will not be for the next eighteen metres (`eaten`, `fits`). Behind the folder he is held at 1.1 m/s for three seconds (`GAPES`), and the end
  of it takes 5.4 s and not 4 (`FOLDS`). Where no road can be taken away the arrow strikes beside him all the same. Under a roof (car wash, gates, sheds) it does nothing at all (`mind.ts` `OPEN`).
- **Why**: with a river or an ox in between, nine seconds went by with hardly an arrow in the picture; and nobody saw what had run into the folder.
- **Expect**: seconds, holes and falls, 24 chases each: beginner 77, 0.7, 0.5; average 78, 0.3, 0.5; good 77, 0.0, 0.3. All 72 get away. On the way to the folder the arrow is out of the picture for a quarter of a second a chase.
- **What happened**:

## 2026-12-30: the arrow comes by, and is after him

- **What** (`src/streamer/world/isle/cursor/`): from the second hat on it comes about every two minutes (`mind.ts` `EVERY`), never in the first; from the fifth on, on the ring road, it is after him (`chase.ts` `ACTS`). Each sign is there 1.35 to 1.6 s before the blow (`NOTICE`),
  0.75 s for the menu. In the chase the hole across the whole road is 12.4 m wide (14 at first) and comes after 1.6 s; whoever takes longer than 48 s to the second round of holes is spared it (`LATE`).
- **Why**: everybody gets through, thrown about or not; one of thirty needed 106 s.
- **Expect**: seconds, holes and falls of three hands, 12 chases each (`chase.check.ts 12`): beginner 79, 0.8, 1.5; average 81, 0.5, 0.9; good 74, 0.3, 0.5. All 36 get away, none needs more than 100 s. The autopilot meets it seven or eight times in twenty minutes.
- **What happened**:

## 2026-12-30: midnight waits for a ride, and the first race is two laps

- **What**: whoever has his hands on a game of his own at midnight plays it to its end, 90 s at most (`CLOCK.rideSec`, `handsOffSec` 5); no money, no viewers and no work meanwhile. The first cup of Cone Rally is two laps (`Cup.laps`, three before), the other
  cups three. Balls that are on their way down at midnight land.
- **Why**: midnight cut off a ride, a race or a climb on every evening of three newcomers; one loved a lap and had no wish for two more of the same bends.
- **Expect**: nothing for a run's length. A first race of 73 s for the autopilot and a beginner (112 before), 90 s for W alone, who comes in fourth or fifth.
- **What happened**:

## 2026-12-29, night: what else the newcomers ran into

- **What**: a match of Deadwatch stands still for up to 20 s while he reads a letter or writes to a Claude (`deadWait()`), as it did while he typed a line. T, Alt+S and the button shout a name out at once; until now that cost
  a keys player a line to type. A sponsor's line typed without its dots and capitals is the whole line. Small talk between two viewers rests six days (`CHAT.longRestSec`), it had rested one. A new build's title stays 9 s (`BUILD.titleSec`, it was 5).
- **Why**: three lives gone over one letter, twice; three newcomers of three could not say what T was for; "soup is ready" read three times; one typed the ad and the bar stood a hair short of full.
- **Expect**: a few more names shouted out and a few more ads paid by whoever plays with keys alone, some $500 a day. Nothing for a microphone.
- **Not changed**: a newcomer sat 18 minutes between the beta and 1.0, most of it without money, after balls that Claude dropped for her. Scripted players need 7 to 11 minutes, and there no Claude waits for money (`person`, `beginner`, `average`, `keys`,
  `expert`, 6 seeds each).
- **What happened**:

## 2026-12-29, evening: Gamblor's face is honest for the first ten calls

- **What** (`DUEL.honest` in `sim/systems/gacha/duel.ts`): for the first ten calls of a run of the game his face is never wrong, with teeth or without. It was the first four; from then on one in seven was.
- **Why**: a tester lost on the very next teeth after the ones that had taught him what they mean, while chat was telling him so: "a cheat and not a bad liar".
- **Expect**: whoever has understood him in the first minute gets his first three or five in a row there. Nothing changes after that, nor for what a day brings in.
## 2026-12-29, what three newcomers said of the first evening and of sponsors

- **What**: while day 1 still teaches, viewers never go under the number it opened with, and interest does not fall while a lesson is up. After the lessons day 1 has 85 s left (`INTRO.restSec`, it was 30).
  A sponsor who pays for seconds of something on stream counts on where he stopped: they ran back while it was off.
- **Why**: all three watched 40,000 viewers become 33,000 while they did what the lesson said; two had just begun to play as midnight came; one saw a sponsor's 42 seconds become 25 because she played her own game.
- **Expect**: a calmer first evening, about $3,000 more on it, and a few more kept deals.
- **What happened**:

## 2026-12-29, later: a called ball is worth less, and shutting his shop stays worth it

- **What** (`DUEL` in `sim/systems/gacha/duel.ts`, `LIGHTS.free`, `DART` in `gacha/duel/tell.ts`): a called ball counts to chat as 0.45 balls a second (0.65), 0.1 more for each right one from the third on (0.15), and each of those is 0.3 interest at once (0.4). While the shutter is down
  and for six seconds after, interest does not fall, and the green light that comes with it costs nothing if he makes no face. His eyes dart faster at eight and nine in a row: 0.17, 0.145, 0.12 s a look, the last one 0.36, 0.3, 0.24.
- **Why**: a tester: callers lived better than Deadwatch in ordinary hands (64 to 73 against 59), and closing him gave 7 points that were gone before the shutter was up. The tester closed him on the first and on the second run, off frozen pictures.
- **Expect**: whoever only calls lives as he would at Deadwatch; whoever reads him well a little better, and never better than a ball a second. Closing him shows in Interest for a quarter of a minute.
- **Measured** (`scripts/balance/streamer-duel.ts`, 4 seeds, 5 days on end, talks; interest, and income after what the balls lost):

  | | 40k fans, $100 | 40k fans, $500 | 100k fans, $500 |
  |---|---|---|---|
  | Deadwatch, ordinary hands | 60, $33k | 60, $33k | 60, $81k |
  | a ball a second | 71, $52k | 87, $63k | 83, $157k |
  | calls, 50 of 100 right | 58, $35k | 72, $53k | 69, $123k |
  | calls, 70 of 100 right | 62, $41k | 77, $63k | 73, $143k |
  | calls, 85 of 100 right | 70, $55k | 83, $81k | 80, $176k |

  Silent, at $100: Deadwatch 23, a ball a second 29, calls 21 to 28. A larger bet still lifts every ball above Deadwatch, called or not. How long it takes to close him (4,000 closings each): whoever never misreads him, on the third run at the median, 26 calls and a minute and a half on average, and the first run does it one time
  in four; who misreads one look in ten, on the sixth, 47 calls; one in five, on the fifteenth, 100 calls, under six minutes.
## 2026-12-29, Trail West: on the first trip it pays to lean

- **What** (`FLOAT` in `trailWest/float.ts`, first trip only): whoever leans towards a wave takes 0.4 of it, whoever sits still 2.8 times; weight on the side the wagon
  leans to already does 0.3 of its harm. The river types "A OR D. EVERYBODY LEANS." until he has.
- **Why**: a stranger got there with W alone and said steering hardly mattered. Measured, doing nothing brought 3.6 oxen ashore and a clumsy beginner who tried 3.1.
- **Expect**: nothing 2.9 oxen and 1.1 times round, beginner 3.2 (1.1 times round, it was 1.9), average 4.1, good 5.0. The later trips are as they were.
- **What happened**:

## 2026-12-29: the way back from the floor is a little shorter

- **What** (`AUDIENCE.comebackFrom`): 22 -> 12. Under 40,000 fans the people who left come back by how far interest is over this.
- **Why**: the way from the floor (2,000 fans, no money) to the critical audience had grown from 3 days to 4.3. And whoever shoots well and says nothing holds chat at 25 to 30, so hardly anybody came back to him.
- **Expect**: a wrecked channel is back a day sooner. Nothing for a run that never falls under 40,000 fans. Deadwatch is still the quickest way.
- **Measured** (`FROM=floored streamer-money.ts 4201-4206`, days to the critical audience): person 4.3 -> 3.5, beginner 4.3 -> 3.5, somebody silent at Deadwatch 8.7 -> 5.8, a beginner who never learns 25 -> 20, only code on the stream 5.0 -> 4.3, silent code 8.0 -> 6.3.
  From a new game (4201 to 4208) before and after: person 11.6 and 11.1, beginner 13.8 and 13.4, the best plan 6.5 and 6.5.
- **What happened**:

## 2026-12-29: the pass at e51d4ee67, whole runs by script and parts of three days by hand

No plan plays itself, and nothing on the stream is the one right thing to show. The same work with one thing on the stream from start to end, 8 seeds, the day each publishes (`mMix`, `kMix` and so on in `scripts/balance/streamer-players.ts`):

| | the mix | Gamblor's balls called | Deadwatch | balls | code | his own games |
|---|---|---|---|---|---|---|
| microphone and camera | 6.5 | 6.5 | 6.5 | 7.0 | 7.1 | 7.1 |
| keys | 7.5 | 8.0 | 8.1 | 7.9 | 7.8 | 8.0 |

What wins is the work: something typed ahead for every Claude, three or four of them, Fast while there is money, and letting go of a playtest once its bugs are reported.

**The scripted players test badly, and their runs are too long by it.** They play each test of the last game to its end (200 s) with every bug reported, and begin none after 144 s of the day: one test a day, and in many runs a day with none at all. The game itself says "Esc Give Claude the list" once
all is reported, a fix takes seconds, and features pass on the way up. By hand the second test began 14 s after the first. A player who does that (`quitsPerson`, `quitsBeginner`) publishes on day 8.9 and 11.4, where `person` and `beginner` need 11.6 and 13.8. The players are left as they were, so that old numbers compare.

Who does little: with nobody at the desk three Claudes build 290 of the 10,000 points a day on what the stream earns, and the channel falls from 52,000 to 19,000 fans in three days (`streamer-hold.ts`). Two minutes a day at the desk from day 4 on: day 14.4; one minute: 16.1. Claude at the lever, a prompt a day for the others, T now and then and the tests: 12.0.

Who gets stuck: only somebody who says nothing, answers nobody, shows no face and reads no mail (`gunOnly`, `lazyMute`). Silence takes 5,000 to 9,000 fans a day from him, he earns about $4,000 and builds 80 points a day. One key ends it: whoever never talks and presses a key at each question publishes on day 9.4, and whoever does not even that, but plays, makes faces and reads his mail, on 12.4.
## 2026-12-30, the way up a fifth time: the beetle keeps his word

- **What** (`world/places/heap/beetle.ts`): his hat is earned with 20 m that somebody goes with him (`EARNED`, 60), and he gives it there and then, not at the top. Going with him is having pushed his ball, and being less than 9 m
  behind it and 3 m beside it since (`WITH`); only the ticks of contact had counted. As long as somebody is with him he stays on top, and between two pushes the ball rolls 5 m/s (`V.along`; 4.2 alone, 6.5 pushed).
- **Why**: a check of it: whoever did nothing but push got 46 to 57 m at the very most and about 30 in the ordinary course, so nobody ever had the hat. And he climbed up and down 13 to 16 times on one way up.
- **Expect**: whoever helps him once from the foot to the planks, or past the tyres, has it; whoever runs into him and goes on past him has not. The road is as hard as before.
- **Measured** (`way.check.ts`, foot to ring, old beetle and new on the same 24 seeds, slow hands 96; the hat: 48 climbs each, set down right behind him):

  | | average | slow | slow, looks away |
  |---|---|---|---|
  | hats for whoever helps him, from the foot | 48; 1.0: 48 | 19; 1.0: 32 | 19; 1.0: 33 |
  | from the tyres | 48; 1.0: 48 | 47; 1.0: 6 | 34; 1.0: 4 |
  | for whoever goes on past him, from the foot | 1; 1.0: 0 | 5; 1.0: 3 | 4; 1.0: 1 |
  | from the tyres | 0; 1.0: 2 | 0; 1.0: 7 | 0; 1.0: 1 |
  | foot to ring, before | 48 s, 0.4; 1.0: 51 s, 0.5 | 89 s, 5.7; 1.0: 112 s, 8.2 | 145 s, 11.2; 1.0: 160 s, 12.5 |
  | now | the same | 89 s, 5.8; 1.0: 112 s, 8.4 | 148 s, 11.2; 1.0: 161 s, 12.4 |

  In 192 whole climbs of people who do not mind him, one had the hat. In 1.0 the gusts take slow hands off the road before 20 m are full, if they join him only at the tyres.
- **What happened**:

## 2026-12-30, the way up a fourth time: the beetle takes nobody's act away

- **What** (`world/places/heap/beetle.ts`, `way/over.ts`, `way/tyres.ts`): on his way up he keeps 2.6 m to the outer side of the road (1.7), stops before the planks and before the canvases, and
  once nobody is on there kicks his ball over the whole hole, 2.3 s in the air; it had hopped from plank to plank beside whoever was on them. He has a body, and whoever runs into him from below
  pushes the ball with him on top. Tyres bounce off the ball and off him. His hat is earned with 60 m of pushing (90): where the road is gone nobody can push.
- **Why**: a check of it: the ball coming down beside him threw hands that did everything right off the planks 9 times in 24 (1.0: 10), and off the canvases 6 times. 17 of 60 climbs had him inside the beetle for more than half
  a second, and 12 of 170 tyres hit him out of the ball.
- **Expect**: with him ahead nobody falls more often than without him.
- **Measured** (falls off an edge; `way.check.ts` with 24 seeds, the slow ones that look away with 96):

  | | before | now |
  |---|---|---|
  | hands that do everything right, the beetle 4 to 17 m ahead: thrown off the planks, the canvases | 9 and 6 of 24 (1.0: 10 and 6) | 0 and 0 of 24, in both games |
  | climbs with him inside the beetle for more than half a second (average, slow) | 17 and 7 of 60 | 0 and 0 |
  | tyres that hit him out of the ball or the beetle | 12 of 170 | 0 of 189 |
  | average hands, foot to ring | 48 s, 0.4; 1.0: 51 s, 0.5 | the same |
  | slow hands | 84 s, 4.7; 1.0: 103 s, 6.8 | 80 s, 4.4; 1.0: 104 s, 7.0 |
  | slow hands that look away | 148 s, 11.7; 4 of 96 not in 4 minutes | 145 s, 11.2; 5 of 96; 1.0: 160 s, 12.5, 7 of 96 |
- **What happened**:

## 2026-12-30, the way up a third time: tyres, canvases and the ramp want an answer too

- **What** (`world/places/heap/way/`): a tyre rolls for where he is until it is 14 m off, and leans on him for 0.7 s as it goes by (`T.keeps`, `T.presses` in `tyres.ts`), and more of them come on the side of the mountain and push him outward. The four canvases hang crooked, 11 degrees to one side and then to the other: each throws him over to that
  side (`kick` 4.6), the other key brings him back a little past upright and no farther, and whoever comes down more than 0.9 over is thrown off. On the ramp the wind pushes twice as hard (0.52 -> 1), for 0.85 s, from one side
  and then from the other. The storm sneezes a little softer (4.5 -> 4.2, 2.6 -> 2.4). The beetle's ball leaves him where he was wherever the road is gone.
  Whoever comes off the ramp right before the ring is thrown back too: 1 climb in 40 had gone two minutes round the mountain from there.
- **Why**: a check of it: with paws off the keys 24 of 24 got through each of these three, on the canvases even head down. And in 15 of 160 climbs the ball took back an act he had done.
- **Expect**: nobody gets through any act without a key. Whoever answers has a save on every canvas and hardly ever falls there; it was the wheel's own balance that had thrown slow hands off them before, by answering too much.
- **Measured** (`way.check.ts`, 24 seeds, foot to ring; falls off an edge):

  | | the beta | 1.0 |
  |---|---|---|
  | average hands | 48 s (45 to 59), 0.4 | 51 s (42 to 60), 0.5 |
  | slow hands | 84 s (61 to 112), 4.7: plate 0.9, planks 0.6, tyres 0.3, gusts 0.2, canvases 0, storm 1.9, ramp 0.8 | 103 s (71 to 148), 6.8: plate 1.3, tyres 0.6, storm 2.0, ramp 1.5 |
  | slow hands that look away | 151 s, 11.5; 2 of them not in 4 minutes | 171 s, 13.0; 4 not |
  | paws off right after a touch of the keys | 0 of 24 through each act | 0 of 24 |
  | W alone (4 minutes) | never; 37: plate 3.0, planks 3.0, tyres 1.8, gusts 3.1, canvases 14, storm 12 | never |
  | rolled flat by the ball and then thrown off as well (80 climbs each) | 0 of 37 | 0 of 49 |

- **What happened**:

## 2026-12-29, the way up again: the storm sneezes, the plate throws, and 1.0 is harder than the beta

- **What** (`world/places/heap/way/`): the storm's ice holds a tenth of what a dry road does (0.35), and 0.95 s after it has begun to swell it sneezes him aside at 5.4 m/s, in 1.0 no harder than in the beta; it swells
  again a second later. The crooked plate leans him 1.1 (0.62), and its marbles hit. `pace` in `acts.ts`: in 1.0 what comes in a rhythm comes sooner as well, tyres every 1.84 s and not every 2.3, the breath between two
  gusts, breezes and sneezes 0.64 as long. Upright he is over an edge only 2.3 m beside the road, where the ground drops, and not at 0.9. An act that has thrown somebody who does not steer three times throws him on
  behind it, and the storm back to the canvases.
- **Why**: a check of it: three taps got through the storm; nobody who touched a key fell off the plate; 1.0 went quicker than the beta; W alone fell off the third plank every 8 s for ever; and a save beside the road
  ended in the parasol all the same.
- **Expect**: the storm is the act one tells about. A first ascent of 1.0 takes slow hands a quarter of a minute longer than one of the beta, with one or two more falls. Somebody who only watches W sees another joke every 25 s.
- **Measured** (`way.check.ts`, 16 seeds, 24 in 1.0, foot to ring; falls off an edge):

  | | the beta | 1.0 |
  |---|---|---|
  | average hands | 52 s (45 to 65), 0.4 | 56 s (47 to 72), 0.6 |
  | slow hands | 83 s (62 to 116), 4.9: plate 0.4, planks 0.7, tyres 0.3, gusts 0.3, canvases 0.6, storm 2.1, ramp 0.6 | 98 s (63 to 126), 6.5: plate 1.3, storm 2.7 |
  | slow hands that look away (24 seeds) | 162 s, 12.1; 3 of them not in 4 minutes | |
  | W alone (3 minutes, 10 seeds) | never; 26.5, plate 3.6, planks 2.9, tyres 1.3, gusts 3.0, canvases 5.2, storm 10.5 | |

- **What happened**:

## 2026-12-29: the way up the mountain is a balancing act

- **What** (`world/places/heap/way/`; how hard each act pushes stands in its file, `PUSH` and `FORCE` in `acts.ts` are for all): the road that led whoever held W to the top in 40 s is seven acts of about 30 m.
  `FORCE` 1.2 in the beta, 1.5 in 1.0; +40% times what he carries (nine hats: 0.45); a third less from the second fall in an act on, for whoever has pressed A or D within 20 s. The middle of these two
  roads pulls at 6% of what every other road does. The beta's flag stands at the end of the ramp and no longer at its foot. In 1.0 the ball of paper comes every 28 s and not every 40.
- **Why**: the owner: "You'll have to set it up so the challenge is balancing." Holding W and nothing else reached the goal of the beta in 71 s without a fall.
- **Expect**: a first ascent of a minute and a half with a handful of falls, each of them funny and three seconds long; chat has something to shout at.
- **Measured** (`way.check.ts`, 12 seeds, foot to ring; falls are those off an edge and those on the road):

  | | time | falls | saves |
  |---|---|---|---|
  | W alone | never, in 4 minutes | 30 | 0 |
  | slow hands | 93 s (82 to 114) | 8.5, 4.8 of them off an edge | 11.3 |
  | average hands | 52 s (47 to 63) | 1.5, 0.8 off an edge | 5.2 |
  | slow hands that look away for a second or two (8 seeds) | 148 s (112 to 193) | 19, 12.5 off an edge | 10.5 |

  From the edge to rolling again: 3.0 s, at most 3.2.

## 2026-12-29: Gamblor has a tell

- **What** (`DUEL` in `sim/systems/gacha/duel.ts`, `TELL` in `gacha/engine.ts`): ← and → call the side of the next ball. Gamblor's face is right 6 times in 7, and he shows his teeth, which turns it round, before one ball in three. What a ball pays and how often is dealt as before (0.76 back; 79,920 called balls). To chat calling is worth
  0.65 balls a second, for five seconds after each call, and 0.15 more for each right call in a row from the third on; each of those is also 0.4 interest at once, five in a row a moment of 2, seven one of 3, a run of three or more that breaks a groan of 1 (2 from seven on). Ten close the shop: 8 interest, a moment of 4 and the green light.
- **Why**: four of six strangers: "watched 12 balls, felt nothing, boring after 10 s; nothing to decide."
- **Expect**: calls come one in three seconds, so they burn a third of what a ball a second burns and hold chat about as well. Whoever cannot read him loses nothing by trying.
- **Measured** (`scripts/balance/streamer-duel.ts`, 4 seeds, 5 days on end, a player who talks, no code; interest, and income after what the balls lost):

  | | 40k fans, $100 | 40k fans, $500 | 100k fans, $500 |
  |---|---|---|---|
  | Deadwatch, ordinary hands | 59, $33k | 59, $33k | 59, $78k |
  | a ball a second | 70, $49k | 86, $61k | 82, $155k |
  | calls, 50 of 100 right | 64, $46k | 79, $69k | 75, $149k |
  | calls, 70 of 100 right | 68, $53k | 83, $81k | 79, $170k |
  | calls, 85 of 100 right | 73, $61k | 88, $99k | 84, $198k |

  Silent, at $100: Deadwatch 23, a ball a second 29, calls 25 to 28. In a day of 110 calls he is closed 0.1 times by hands that guess, 0.8 by 70 of 100, 3.6 by 85 of 100; whoever reads him without a mistake needs 17 calls at the median. The sheet wanted callers to live about as well as Deadwatch in ordinary hands, and a called ball to
  hold chat better than three that fall by themselves. Both cannot be: a ball a second beat ordinary hands by 11 points before. Calls stand between the two.
- **What happened**: (pass at e51d4ee67) one can live on it alone, and it is no better than anything else: day 8.0 on keys and 6.5 with a microphone, as the table of the pass says. The players there read him as well as anybody can (6 of 7), and he
  is closed 3 to 4 times a day. By hand he puts on sunglasses at three in a row, turns his back at five, and from seven on his eyes dart about, so a person will hardly close him more than once a day. Six in a row by hand, with prompts typed between them: the best minute of the day.
## 2026-12-29, Cone Rally: hands off is a Sunday drive

Whoever held W and never steered came in second to fourth, and a stranger who steered came in sixth: the car's own hands drove better than hers. After 4.5 s without A or
D (longer than any straight) it now goes at 70% of what the bend would stand. W alone takes 123 to 143 s for a race, a scripted beginner who steers late and clumsily 109
to 116 (cup 3, with its bugs, 141 against 150).

## 2026-12-29, the mail: whose turn it is

A letter that asks for 90 seconds no longer comes when the day has fewer left, and its kind then sits out: one sponsor who asks for none had written five times in a run.
Eight cheques, seven token credits and four letters for a new build more. Three scripted runs: 15 to 17 letters came twice before, 4 to 7 after.

## 2026-12-29, Interest: an answer counts, and what lifts it is said

An answered question gives 1.25 to 2.5 points at once and no longer 0.5 to 1 (`answerPoints` 1 → 2.5). Beside the number stands what has lifted it: "+2 you answered",
"▲ you talk". Four scripted runs before and after: 11, 12, 11, 10 days and 12, 10, 12, 10.
- **What happened**: (pass at e51d4ee67) a key at each question and nothing else holds interest at 17 to 25 with code, his face or his own game on the stream, and at 30 to 40 with Claude at the lever; without it the stream lies at 7 to 15 and may die. It saves a quiet player's stream and carries nobody's.

## 2026-12-29, chat: a joke rests six days

A line of four words and more rests 2,160 s of stream (six days) and no longer 720, and the lines about what is on, which came round once a day, rest as long. Three
scripted runs before and after: long lines a day 370 → 313; lines heard again within three days 490 to 620 a run → 25 to 35. Two of three newcomers had written down
which jokes came back.

## 2026-12-29: a free trial comes when he can nearly pay for it

- **What** (`STUFF` in `sim/systems/stuff/tuning.ts`): a thing comes on trial with half its price in the bank (`reach` 0.5; it came whatever he had), and none twice a day. With his hands on a wave or a playtest its 40 seconds run at 0.4 (`busyPace`; they stood still), and at
  full pace when he cannot pay. The parrot says again what he typed to a Claude, in a trial always and later after 45 s without a word (`BIRD.toldGapSec`), for 0.4 of Interest as ever. The fog comes only for something that came onto the stream, not for what left it.
- **Why**: the propeller hat for $5,000 hung on a stranger with $670 from 5 PM to 8 PM, and all he could do with it was be told twice that he was too poor.
- **Expect**: whoever is broke has no trials that day, and a thing that comes can be had, or nearly. The horse comes when he has $30,000.
- **Measured** (`streamer-money.ts 4201-4208`, with / without, `STUFF.firstDay=99`): published on day, on average: person 10.8 / 11.5, beginner 14.1 / 14.0, best 8.9 / 8.6, personBest 10.4 / 10.1. Days of income left at the end: 2.4 / 4.0, 3.2 / 5.1, 4.1 / 4.7, 4.9 / 6.7.
- **What happened**:

## 2026-12-29: one can type ahead

- **What** (`sim/systems/agents`, `Terminal.next`, `AGENTS.nextSec` 1.8): a prompt sent to a Claude at work waits in line and is his next job. Until now it threw him
  off the one he was at (a slam); that is left to the second prompt on top of one job.
- **Why**: a stranger: "All three agents asleep the whole time. I feel punished for playing my own game." The real one lets you type ahead.
- **Expect**: whoever gives each Claude two things to do has three or four minutes for his own game. More of the money burns.
- **Measured** (scripted `person`, seeds 1 to 4, typing ahead whenever every Claude is at work, against never): Claudes asleep 44% of the stream (51%), published on
  day 11, 9, 12, 14 (12, 11, 13, 11).
- **What happened**: (pass at e51d4ee67) worth a day to somebody who does it: `aheadPerson` publishes on day 10.6, `person` on 11.6 (8 seeds), with $53,000 a day against $56,000. By hand three prompts typed ahead between two balls kept all three at work through a whole playtest.

## 2026-12-29: a Claude who need not ask goes on by himself

- **What** (`AGENTS` in `sim/systems/agents/tuning.ts`): after "Yes, and don't ask again" he begins the next job 2.5 s after the last (`goOnSec`), 15 s with your keys in his terminal (`goOnHereSec`), at power 0.5 (`goOnPower`; a prompt typed to the end is 1). Only with the money
  for all of it in hand, over what the others have still to do. A prompt sent on top of his own job takes its place, with what he had made kept: no slam. ONESHOT counts only what was typed. From the day a question can have the third button each Claude asks one in the first 12 s of his first work
  that day (`firstAskSec`), and after it the chance a pass is 0.12 (`askAgainChance`; 0.25 before).
- **Why**: the check: three Claudes, two of them with permission, slept through two hours of the stream while he drove. On a day 5 no question had come by 4:20 PM, and so no button.
- **Expect**: whoever plays and does not type gets on by half. Typing is still worth twice as much, and it is money that sets the pace of whoever types all the time.
- **Measured** (`scripts/balance/streamer-allow.ts`, 32 seeds each, without the button and with it): `person` publishes on day 12.1 and 11.8, `beginner` 15.4 and 15.7, `average` 13.3 and 12.4, `keys` 13.0 and 12.5. Questions a minute from day 3 on 0.51 and 0.15 (`person`), 0.45 and 0.16 (`beginner`). Bugs
  found 21.5 and 22.3, crashes a run 2.8 and 4.3. At power 0.6 `average` was 2.1 days sooner, at 0.7 2.7 (24 seeds).
- **What happened**: (pass at e51d4ee67) no run plays itself: one prompt a day for each and then none is 0.7 of a day slower than prompting (12.3 against 11.6). With $1,000,000 in hand and nobody at the desk three of them build 1,950 points a day for $180,000, twice what a point costs from a typed prompt; nobody has that before the game is built.
## 2026-12-29: whoever is shot in the pool goes under, and from day 8 the office calls by two

- **What** (`src/streamer/deadwatch/swim.ts`, `bodies.ts`, `queue.ts`): a hit on somebody who swims counts for 1 -> 3 (`GULPS`): one shot anywhere does for a walker or a quick one, five for a big one (were 14). His back is as wide to a shot as it is drawn (0.2 m -> 0.27). A big one's shotgun floats to the edge at 1.1 m/s; it stayed where he was shot,
  and in the middle of the pool nobody could get it. In the office numbers come every 3.1 s less 0.4 a round, no quicker than 1.1 s (3 less 0.25, 1.3), and a match that begins with ten or more, as from day 8 on, calls two at a time in its first round (one).
- **Why**: a check found 3 of 24 pairs of hand and place more than a tenth off the depot. In the baths' late rounds the fifteen shells of the first round went at swimmers seven metres off, and those they hit swam on: an ordinary hand's perf there was 0.29, and 0.41 in the depot. In the office's late rounds everybody came singly to a loaded shotgun, and the careless hand's first
  life was 23 s long with 4.4 kills; 15 s and 2.3 in the depot.
- **Expect**: the same pay everywhere. The hands' perf (as `deadwatch-aim.ts` measures it, 200 seeds, good to 0.003), careless to pro:

  | | round 2, pistol | round 4, shotgun |
  |---|---|---|
  | depot | 0.121 0.275 0.302 0.481 0.761 0.811 | 0.136 0.348 0.378 0.567 0.809 0.854 |
  | office, before | 0.118 0.266 0.286 0.447 0.701 0.756 | 0.165 0.330 0.365 0.529 0.751 0.793 |
  | office, now | 0.117 0.269 0.295 0.457 0.727 0.778 | 0.157 0.349 0.376 0.550 0.780 0.823 |
  | baths, before | 0.109 0.260 0.288 0.466 0.768 0.819 | 0.135 0.309 0.339 0.527 0.788 0.835 |
  | baths, now | 0.111 0.275 0.318 0.516 0.767 0.805 | 0.144 0.334 0.374 0.577 0.797 0.834 |

  Within a tenth but for one: the careless hand in the office's late rounds, 0.02 or 15% more (21% before). There everybody comes to its one window, and it need not aim; calls twice as fast did not change that.
- **What happened**:

## 2026-12-29: Streamer Mode, what the second three strangers changed

- **Letters** (`INBOX.dawn` 2 to 4 -> 1 to 2, `firstSec` 12 to 30 -> 25 to 50, `INBOX.counts`): with those that have a cause four to seven lay there every
  morning, and a stranger did seven chores in the first minute of day 3 while interest fell from 48 to 26. The Counter wrote every morning (a silence of
  20 s happens to everybody); now from 30 s, only when his record is beaten, five letters in all. About 11 letters a day (were 13).
- **A light** (`sim/systems/lights`): the right face counts from the first second, and after 7.8 s of it the light is nailed: from then on an ordinary
  face costs nothing. Before, letting go cost 0.8 interest a second to the end of the 15 s.
- **Last Exit** (`STORM.shoves` 2.2 s, `flings` 27 m/s, `tired` 3 s): the storm pushed whoever does not drive for as long as he did not. Hands off, the drive takes
  248 s with 13 shoves, W alone 158 s with none; from the side one sees the car for 4.7 s at most.
- **Trail West** (`stopEverySecond`): the shop held the wagon for good; now 7 s at most.
- **One thing at a time** (`sim/systems/chat/index.ts`): a question and a rainbow name take turns, and nobody new wants anything while a light is on. She had counted
  six things at once on the right side. Five seeds: 10.7 questions a day (were 11.1), 2.2 names (2.5), both at once never (about a tenth of the day).
- **What happened**: nothing to the length of a run: the scripted person publishes on day 11, 12, 12, 10, 9 with seeds 1 to 5 (10.8), and in the version before
  on 11, 10, 11, 11, 10 (10.6).

## 2026-12-29: the baths' whistle, and a swimmer is as good to hit as whoever walks

- **What** (`src/streamer/deadwatch/swim.ts`, `bodies.ts`): in a match's last round the whistle blew once 45% of the wave were still to come, three seconds in, over an empty pool. Now they come 0.4 s apart with 3 lengths or more to do until 60% of the wave, at most 8, are in the water; it blows when one of them is past the middle, 1.2 to 4 s after that,
  and a fifth of the wave comes 2 s later by the doors. Whoever is whistled out swims 1.9 times as fast, to the nearest edge. A shot counts as a hit within 0.27 m of a swimmer's head (0.18), and his back lies on the water and not under it. In the office nobody is called while they clap for a shot queue jumper: 2.4 s (they were called after 0.7).
- **Why**: a check found the pool empty at the whistle, and the ordinary and practised hands 15% short in the baths' late rounds: a sixth of their shots went at swimmers, and one in six of those hit.
- **Expect**: the baths pay what the depot pays. The hands' perf (`deadwatch-aim.ts`, 24 seeds), careless to pro:

  | | round 2, pistol | round 4, shotgun |
  |---|---|---|
  | depot | 0.12 0.28 0.30 0.47 0.76 0.80 | 0.13 0.35 0.36 0.56 0.81 0.85 |
  | office | 0.11 0.28 0.28 0.44 0.70 0.76 | 0.17 0.33 0.37 0.53 0.75 0.79 |
  | baths | 0.10 0.26 0.28 0.47 0.77 0.83 | 0.14 0.30 0.34 0.53 0.78 0.83 |

  Outside a tenth: the careless hand in the office's late rounds, 0.04 more; and in the baths the careless hand early, 0.02 less, and the ordinary one late, 0.04 less.
- **Measured**: at the whistle 6 of 6 swim on day 6 and 8 of 8 on day 9 with careless to practised hands (0 to 3 before), and all are out within 3 s. Hands that never miss leave fewer.
## 2026-12-29: a free trial does not wait for idle hands, and there is more than one horse

- **What** (`sim/systems/stuff`): a trial waited for a moment in which he played nothing; now for at most 40 s of the stream (`STUFF.waitsSec`), and then it comes in the middle of a wave or a playtest too, and its 40 s begin when his hands are free. Whoever has all ten things is offered another horse, for twice what the last one cost
  ($120,000, $240,000 and so on, `STUFF.moreHorses` 6 at most). On trial the parrot rests 5 s between two times it speaks (`BIRD.trialGapSec`; 9 once it is his), and it says after its rest what he said during it (it forgot that before). The cardboard falls for a light and for a face he makes as well.
- **Why**: a check: "The rich player hardly meets the horse, which is meant to be what one saves for." Whoever plays well is in a playtest 80% of the time, and met three things in eleven days.
- **Expect**: everybody meets all ten by about day 8, and whoever is rich has something to do with it until the end.
- **Measured** (six seeds, with things and with `STUFF.firstDay=99`): published on day, on average: `person` 12.1 / 11.7, `beginner` 15.2 / 14.5, `best` 10.4 / 10.0, `personBest` 9.5 / 10.3. `best` has 9 or 10 of the ten at the end and 0 to 2 horses more, and still $1.1 to 2.1 million in the bank;
  the horse is bought in 6 of its 6 runs (1 of 6 before), 5 of 6 of `personBest`, 1 of `beginner`, none of `person`.
- **What happened**:

## 2026-12-29: his own game in his hands is good television

- **What** (`AUDIENCE.gamePlayed` 1.5, for ten seconds after a key): a playtest of any game of the open world's engine is worth on stream what the last build is worth, whatever round it is and however often they have seen it, as long as he plays it himself.
- **Why**: three newcomers saw interest fall while they played well and answered everybody, and read it as "stop playing this". Measured: 100 seconds of a first playtest took interest from 50 to 14 to 35, a second one to 3 to 21; talking all the while, to 22 to 48 and 5 to 47.
- **Expect**: whoever plays and talks holds chat about where it was; whoever plays in silence drifts to 35. A run as long as before, for playtests are a small part of it.
- **What happened** (`.shots/play.ts`): talking 46 to 53, answering now and then 39 to 45, silent 35, for all eight games and both times. `person`, seeds 1 to 10: published on day 11.7 (11.6 before).
  (pass at e51d4ee67) By hand on day 4, driving Flip Lot and answering: 36 to 73 in 45 s. On day 10, in Big Cheese: 43 to 64 all along. Only his own games on the stream, from the first to the last day: as good as anything else.

## 2026-12-29: Deadwatch goes somewhere else, and later days begin further on
## 2026-12-29: day 1 from the front, balls that land, a midnight that waits

- **What**: while day 1 teaches, the dead come in by a hole he sees, if he sees any, and whoever is behind a wall at his back goes round and comes in there (`deadwatch/engine.ts`, `goRound`). A lesson at the machine comes a second after the last ball is down, at most 8 s late
  (`INTRO.fallSec` 4 -> 8, counted from the end of whatever else kept it waiting; `INTRO.afterSec` 1). `SENSES.lineIdleSec` 6 -> 60, and `CLOCK.overLineSec` (30) is gone: midnight waits as long as he is at his sentence, and nothing is earned, spent or lost meanwhile.
- **Why**: a tester stood before an empty hall with one left, and was hit from behind. Two times ten balls were still at the top when the lesson took the machine away. Six seconds of looking for a word at 11:59 PM ended the day in the middle of his sentence.
- **Expect**: a first fight one sees coming. Day 1 a few seconds longer for whoever never stops dropping balls. No money in it for anybody.
- **Measured** (a stranger's hands: he stands, turns to whom he sees, looks about after 2.5 s of nobody; 40 seeds, first wave): the longest while with nobody in sight 4.4 s on average, 5.0 at most, before; 0.6 and 0.6 after. Blows from somebody he did not see: 337 before, none after. Scripted players
  who drop a ball a second meet the second lesson 4 s later; the days of the others are as they were.
- **What happened**:

## 2026-12-29: an ordinary day has something of its own

- **What** (`HAPPENING` in `sim/systems/happening`): once on every day from day 3 on without a guest, half a minute to 50 s long, between 4 PM and 10 PM. It gives 2 points of interest as it comes and 2 for whatever he says to it (the restart, up to 4 times); ten seconds of the restart's circle hold interest
  and add 4.5. A raid brings its viewers (3 to 40,112) for as long as viewers stay without a reason, about ten seconds, and 2 to 10% of them as fans, 900 at most (a shout-out's raid leaves a quarter of its viewers). No money but what those viewers bring. While it runs nobody asks him anything and no rainbow name comes.
- **Why**: a tester after day 5: "Tomorrow I would know everything."
- **Expect**: nothing a player would plan for. A day has one or two questions and at times one shout-out less.
- **Measured** (8 seeds, scripted players, without and with it): published on the mean on day 12.4 and 12.4 (`person`), 12.3 and 12.4 (`personMic`), 15.0 and 14.1 (`beginner`), 12.6 and 12.5 (`average`), 12.5 and 11.9 (`keys`), 11.1 and 10.8 (`expert`); income a day
  $68k and $71k, $166k and $165k, $38k and $36k, $122k and $125k, $84k and $83k, $128k and $122k. The mean interest moves by a point at most. All of it is within what two sets of seeds differ by.
## 2026-12-29: the day's own thing comes earlier, and a guest nobody answers writes again

- **What** (`HAPPENING`): it no longer waits for a name to shout out or a thing on trial (their time stands still meanwhile). `hurrySec` 235 is gone: `waitsSec` 50 after its second is due a playtest is no reason to wait either; a wave is, until `mustSec` 290. `letterSec` 20, `letterLateSec` 45: a guest's letter left alone for 20 s with his hands free, or
  for 45 s once it is late, is taken back, and the same guest writes as the next stream starts. The meter stays full, nothing is lost.
- **Why**: a tester's guest waited from 6 PM till late, and the day had neither him nor anything else; `keys`, who reads no mail, had 10 such days of 21. Half of all began on the stroke of 7:50 PM, many in a wave.
- **Expect**: the money as it was. Whoever never answers a letter is asked every morning and no longer in the evening.
- **Measured** (seeds 11 to 14, 12 days, days without a guest that had one, and how many of those began at or after 7:50 PM): `keys` 18 of 38 and 13 before, 39 of 40 and 9 after; `weak` 20 of 24 and 20, then 18 of 20 and 4; `person` 16 of 17 and 8, then 22 of 23 and 2; `beginner` 20 of 20 and 11, then 23 of 23 and 1. None began in a wave under his hands. The empty ones left are days 11 and 12: there are eleven in all.
- **What happened**:

## 2026-12-29: nobody leaves during an ending

- **What** (`sim/systems/build/index.ts` `endingOn`, `AUDIENCE.endingTo`): while the ending of a game he has played to its goal runs on the stream, and while its stamps fall, interest does not fall; it heads for 85, in the finale of the last game for 100. Rolling into the paper at the end of the beta's way reaches its goal as well as the flag beside it.
- **Why**: he has nothing to press or to say in it, so interest fell from 63 to 31 during the finale and 13,000 viewers left.
- **Expect**: the best moments are the fullest. A little more money late in a run.
- **What happened** (last game, real page): interest 75 to 92 and viewers 47,000 to 57,000 from the button to Publish.

## 2026-12-29: on the island everything he gets to counts

- **What** (`src/streamer/deadwatch/days.ts`): a match began with round 1 and a pistol in the depot on every day. Now: days 1 to 3 the depot (round 1, 1, 2), 4 and 5 the citizens' office (2), 6 the baths (2), 7 the depot (3, with the shotgun), 8 the office, 9 the baths, 10 the depot (4, shotgun), and so on in turn.
  A match is three rounds as before, and a win still puts the next one two further on. A day that begins otherwise than the one before begins a match of its own. The scripted players follow the days too. A wave is as many as in the depot everywhere. In the office (`queue.ts`) numbers come every 3 s less 0.25 a round, no quicker than
  1.3 s, the first two of a match at least 2.8 s apart, and 0.7 s after the last one fell when nobody is up; the plant has 260 health and drops the shotgun a big one drops. In the baths (`swim.ts`) they come every 1.2 s less 0.12 a round and four more at once than elsewhere, with 1 to 3 lengths to swim, the quick ones 2 to 4.
- **Why**: the same place and the same first round every day, and one plays it every day.
- **Expect**: the same pay. The hands' perf (`deadwatch-aim.ts`, 24 seeds), careless to pro, from the same round with the same gun:

  | | round 2, pistol | round 4, shotgun |
  |---|---|---|
  | depot | 0.12 0.28 0.30 0.47 0.76 0.80 | 0.13 0.34 0.36 0.56 0.81 0.85 |
  | office | 0.11 0.28 0.28 0.45 0.69 0.76 | 0.17 0.33 0.37 0.53 0.75 0.80 |
  | baths | 0.11 0.26 0.29 0.45 0.73 0.82 | 0.13 0.29 0.32 0.48 0.75 0.81 |

  So within a tenth, but for the careless hand in the office's late rounds (it keeps the shotgun longer) and the middle hands in the baths' late ones (one sees only a head there). From day 7 on the gun is worth about a fifth more to an ordinary hand than days 1 to 6 are, everywhere (`DEADWATCH_PERF` is day 1's).
  Hands that fire without looking hit more in the two new places, where everybody comes from the front: a mouse waved about reads as play more often, and earns less than the careless hand.
- **Measured** (`streamer-season.ts`, 24 seeds, before and after): `person` publishes on day 12.0 and 11.8, `average` on 12.1 and 12.3: no difference one can tell.
- **What happened**:

## 2026-12-29: there is something to buy: ten things to wear

- **What**: new (`content/stuff.ts` `GOODS`, `sim/systems/stuff/tuning.ts`). From day 3 on up to three free trials a day. Prices: parrot $3,500, propeller hat 5,000, violin 6,500, gong 10,000, goldfish 8,000, horse 60,000, sign 12,000, lamp 20,000, cardboard 17,000, fog 14,000: $156,000 for all.
  What comes back: 3 points of Interest for keeping one, once; 0.4 when the parrot says his words (every 9 s at most) and 2 when it says old ones (every 40 s at most), 2.5 for the horse (every two minutes), up to 1 for the fog, 2 for the cardboard's fall. The lamp earns $0.03 a fan each night ($1,300 to
  $2,500), and one donation in six that sounds the gong brings $1,000 more. Under the cardboard no fan leaves and chat asks nothing for up to 75 s.
- **Why**: after Auto-Spin there was nothing to buy, and from day 5 on money was a number.
- **Expect**: nobody has to buy anything. Money that lay about at the end of a run is on him instead. The first drafts of the prices (parrot 6,500 to horse 75,000) were too high: the scripted person has $1,000 to $50,000 at midnight on days 3 to 9 and bought nothing until day 11.
- **Measured** (`streamer-money.ts 4201-4208`, with / without, `STUFF.firstDay=99`): published on day, on average: person 12.6 / 12.5, beginner 14.8 / 14.5, best 9.6 / 9.9, personBest 11.6 / 10.9. They keep what costs at most 0.3 of what they have (`buys` in `sim/bot.ts`): the parrot, the hat and the violin by day 5 or 6, seven to eleven things in all, and have 4 to 7 days' income left at the end, 1 to 2 less than before.
- **What happened**: (pass at e51d4ee67) no difference to a run's length (day 8.9 with and 9.0 without for `quitsPerson`, 7.5 and 7.4 for the best plan on keys). Money is spent to the last until everything is built, on day 5 to 8; the things have their time in the day or two after that.

## 2026-12-29: Cone Rally steers a little for whoever does not

- **What** (`world/games/coneRally/race.ts`, `HANDS_OFF`): with neither A nor D for half a second the car follows the road with 0.55 of the hands of somebody who can drive, and 0.2 more after each time he had to be set back.
- **Why**: whoever only held W stood at the first wall and hopped until the evening was over: not one of nine finished in five minutes.
- **Expect**: he finishes, with crashes, and does not win.
- **What happened** (seeds 1 and 2, cups 1 to 3): W alone finishes in 115 to 164 seconds, third to seventh, set back 1 to 5 times. The autopilot and the beginner who steers late are as they were.

## 2026-12-29: Flip Lot's evenings are shorter

- **What** (`world/games/flipLot/state.ts`, `lead.ts`): the first evening lasts 100 seconds and each after it 60 (all were 120). The second duck asks for 13,000 to 28,000 points in the first five rounds (15,000 to 42,000), and for a quarter of it in the second evening (0.7). After the second evening without what the third duck would like to see, the first gives him a push and he turns a 10. Reaching the points is celebrated at once.
- **Why**: whoever does not understand the drawing on his paddle played evening after evening; round 3 and later went past five minutes, for the autopilot 238 seconds.
- **Expect**: one to three minutes in every round, for everybody.
- **What happened** (seeds 1 to 3, rounds 1 to 6, seconds): autopilot 66 to 178 (82 to 238 and more), W alone 106 to 177 (111 to over 300), keys at random 70 to 207 (88 to over 300).

## 2026-12-29: thirty-eight more letters

- **What** (`content/mail.ts`): 61 letters that come at random are 99. The shares of the kinds (`INBOX.weights`) are as they were, and each new one pays or costs what its kind does.
- **Why**: from day 7 on every second letter had been there before (34 of 86 by day 10); two newcomers named the same ones.
- **Expect**: nothing twice before day 7, one in eight by day 10. A run about a day shorter, because a new letter with money in it comes where an old one had nothing left to say (`person`, seeds 1 to 12: day 12.6 -> 11.4).
- **What happened**:

## 2026-12-29: a guest may come until 7 PM

- **What** (`GUESTS_TUNING.inviteFits` 240 -> 150 s): the email comes while half of a visit still fits, and a late visit ends five seconds before midnight. Until today none came after 4 PM.
- **Why**: a newcomer filled the guest's bar at 5:47 PM and read "writes next stream: too late today for a visit", with more than six hours of stream left.
- **Expect**: a guest a little sooner in about one run of three, some visits shorter; no change of a run's length one could measure.
- **What happened**:

## 2026-12-29: any keys write Claude's prompts, two letters a key

- **What**: "Mash any keys" is how the game begins (`ui/windows/terminal/typing.ts`; it was "Type every letter", and the switch stays in the pause menu and on Alt+T). A mashed key puts in two characters, `AGENTS.mashChars` 1 -> 2.
- **Why**: two newcomers of two called typing the prompts letter by letter the one chore of the desk, and mashed at their second prompt, as the first had taught them: "I thought the card was broken."
- **Expect**: a prompt costs two seconds and not four, and people keep reading them. The scripted `person` (seeds 1 to 6): day 12.5 before, 12.7 after.
## 2026-12-29: Last Exit: a rail leads the car along, and its end lasts as long as it is said

- **What** (`src/streamer/world/games/lastExit/`): what stands beside the bridge and the hairpins is smooth and turns the nose along the road, at up to 4 radians a second (`drive.ts` `LED`); before and behind it opens like a funnel. The road between
  is 1 m wider. The Hendersons, run into from behind, are shoved along at 12 m/s or more for 1.3 s (they stood in the way at 2). Whoever is behind the rail is lifted over it after 2 s. The end waits for the last word: 18.2 s (16.5).
- **Why**: a tester hung on the rails for 17 s. Measured (script, 864 runs into the wall with W held): 671 got less than 28 m in 5 s, now none.
- **Expect**: weak drivers through the hairpins in about 20 s (25 to 34), all of it in 84 to 101 s (87 to 121), and "Everybody push." twice at most. They lose as much as before. Whoever stays on the road notices nothing.
- **What happened**:

## 2026-12-29: "Yes, and don't ask again"

- **What** (`AGENTS` in `sim/systems/agents/tuning.ts`, `own.ts`): a permission prompt has a third button from day 3 on (`trustFromDay`) or after 12 Yes (`trustAfterYes`). That Claude asks nothing till midnight; a pass of his brings 1.15 times the bugs (`ownBugs`), and
  something risky is done unasked and blows up 35 times in 100 (`ownExplodes`; 50 after a Yes). He allows himself something 6 to 9 s of work after the press and then every 50 to 95 s, two Claudes never within 14 s. The money in it: bills of $5 to $75, refunds of
  $212 to $380, each once a run. "Same again today" in the letter of the next morning gives the same Claudes the same again. The scripted players press the button wherever it is (`CodeStyle.trusts`) and take the letter's offer. A guest does not write on a day that
  has had something of its own (`sim/systems/guests`): he writes the next morning.
- **Why**: from day 4 on three Claudes want something every twenty seconds, nobody reads it any more, and Yes is work.
- **Expect**: a run as long as before, with the hands freer in the middle of it, and a bug more now and then that has a culprit.
- **Measured** (`scripts/balance/streamer-allow.ts`, 32 seeds each, without the button and with it): `person` publishes on day 12.2 and 12.7, `beginner` 15.2 and 15.5, `average` 12.8 and 12.7, `keys` 12.8 and 13.2. Questions a minute from day 3 on, over the whole stream:
  0.44 and 0.09 (`person`), 0.39 and 0.08 (`beginner`); wrong turns the same. Bugs found 21.0 and 22.2, crashes a run 2.8 and 3.5. With 1.3 times the bugs and 50 in 100 the `person` was 0.9 of a day later.
- **What happened**:

## 2026-12-29: CAR GAME (1) can be won with W alone in every round

- **What** (`src/streamer/world/games/carGame/`): whoever has driven off the edge twice without steering is steered by the game until he does (`rules.ts` `LOST`), as in round one; A and D are shown after the first time. Whoever clings to the
  edge at less than 3 m/s goes over after 40 ticks (`scenes.ts` `OFF`). He comes down before the green thing that is missing, and the autopilot looks for that one and no longer counts.
- **Why**: the check: W alone won 1 of 8 plays in round two, none in rounds four and seven, with about 40 falls each; somebody hung on the edge for up to 6 s.
- **Expect** (scripts, six seeds, rounds 1 to 7): W alone 42 of 42 won in 32 to 58 s with two falls. The autopilot and whoever steers as before.
- **What happened**:

## 2026-12-29: day 1 is played first and taught between the waves; T opens a line

- **What** (`INTRO` in `sim/systems/intro`): the second lesson came at the first kill or the third ball, after 30 s at the latest, and the names 13 and 9 s after the lesson before. Now each of the three comes when a wave is over, or at the machine after
  8 balls and 15 s, or after 40 s without a kill or a ball, or after 60 s, and 3.2 s later; at the machine it waits up to 4 s more for a ball that still falls. The first match of day 1, while the lessons last, has waves of 4, 5 and 6 (4, 6, 8), and with nobody in sight the
  next of the dead comes at once where he looks and the nearest of the others at 2.6 times his pace (`deadwatch/engine.ts`). It can be won, and mostly is: day 2 begins with a streak of 1, two rounds further on.
  Midnight waits up to 30 s for a line typed by hand and 4 s for chat's answer (`CLOCK.overLineSec`, `SENSES.lineHeardSec`). T opens a line and T again says the ready one; to chat the time he types is a trip of the hands (0.8 of the play, 20 s at most), and while the
  hands rest the ready line is worth its letters, as in the Say box.
- **Why**: three newcomers, each without knowing of the others, typed after T into the gun, had shot two zombies when the first lesson came, and were interrupted four times in a minute. They stood before an empty hall for eight seconds. Midnight cut one off in the middle of a name.
- **Expect**: a day 1 about a minute and a half longer at Deadwatch, and hardly longer for somebody quick at the machine. Everybody has won a match before he is told "That's streaming."
- **Measured**: by hand at Deadwatch, before and after: 5 shots and 13, 1 kill and 4, the first lesson 12 s and 25 s into the fight. At the machine 3 balls and 10, 8 s and 18 s. A scripted hand is done with all four after 130 s (75). The scripted players press T as they did, for the ready line alone; they publish on
  the mean of 8 seeds on days 12.4 (12.3, `person`), 14.4 (14.4, `beginner`), 11.6 (11.5, `average`), 11.6 (11.5, `keys`), 10.4 (10.1, `expert`), 33.3 (31.8, `stuck`), with the same income a day but for the beginner ($38k, $34k).
## 2026-12-29: MOUSE GAME (1): round two is over within a minute

- **What** (`src/streamer/world/games/mouseGame/paste.ts`): all five green things are pasted in the open (three of them stood up on the blocks, one in a plank). They hop away twice before they are out of breath, not three times,
  and stay so for 340 ticks (260). They only hop to where all of them fits.
- **Why**: a tester doubted its length. Measured (scripts, six seeds): the autopilot 122 to over 240 s with 5 to 19 falls; a careful player 126 to over 240 s; whoever simply charges was never done in 240 s.
- **Expect**: the autopilot 43 s with no fall, a careful player 36 to 55 s, whoever charges 52 to 67 s with 3 or 4 falls.
- **What happened**:

## 2026-12-29: What he has found broken comes first

- **What**: a bug found in a playtest is the next thing a free Claude is asked for (`sim/systems/agents/jobs.ts`
  `ticketFor`). Before, Claude finished the feature it was on first, and a bug on another one waited for minutes.
- **Why**: a newcomer read "1 bug to fix first" and found nowhere to fix it: the prompt was about something else.
- **Expect**: no change of pace. The scripted `person`, seeds 1 to 6: day 12.3 before, 12.7 after, which six seeds cannot tell apart.
- **What happened**: (pass at e51d4ee67) by hand on day 10: one bug reported, one prompt, fixed within a few seconds, and the next test ran 14 s after the last one.

## 2026-12-29: CAR GAME (1): the SUN lets one lift one's foot, and nobody has to fall in every bend

- **What** (`src/streamer/world/games/carGame/`): the SUN comes for somebody who has neither held W nor driven faster than 3 m/s for 40 ticks (at once, below 4 m/s, with W held too), `sun.ts` `HUNT`. Whoever steers and would be over the edge in
  0.9 s brakes by himself, at 0.7 (`rules.ts` `CAREFUL`, new). A WALL falls at the second bonk or after 50 ticks of pushing (only the pushing, and bouncing off began it anew); in the WATER the shark no longer shoves him into one. Just rammed, the green
  car runs over the bridge as well (6.2 m/s there); its bends lie 3 m farther in, and TALL HOUSE stands at 93 m of the last lane in its rounds (109; `plan.ts` `FLIGHT_DOOR`). The SUN sets off 250 ticks after the last green thing (330), night begins when
  it goes under and not when it has gone, and the lamps burn for 104 ticks (128).
- **Why**: each time one lifted one's foot the SUN came nearer, and the eye swung to the side and back, up to 41 times a round. At full speed the car needs 21 m for a bend of 14.5, so a beginner fell over the edge 4 to 8 times in round four, and one
  who was slower still for ever. 14 s of round three went by after the last green thing.
- **Expect**: the SUN only gets somebody who stops. Rounds four and seven are half as long for a beginner, and as long as before for somebody good. Falls are for whoever does not steer.
- **Measured** (scripts, W always held, A or D all the way, eight starts each; late by 0.25 s, by 0.4 s): round four 46 to 61 s with 0 to 1 falls (73 to 122 s, 3 to 8), 60 to 90 s with 0 to 2, one of 243 (20 to 300 s, up to 47); round seven 34 to 127 s
  (19 to 169 s, up to 12), 83 to 186 s (six of eight not in 300 s). The autopilot 34, 34, 38, 41, 36, 38, 42 s. From the last green thing to the sign 12 s (14).
## 2026-12-29: on day 1 Interest moves

- **What** (`AUDIENCE.day1Floor`, new): day 1 still opens at 55, and Interest may now fall to 40; until today it could not fall under the 55 it opened at.
- **Why**: two newcomers, each without knowing of the other: "stuck at 55 whatever I do", "don't know what it does". Measured (8 seeds): a beginner sat on that floor for 77% of the day.
- **Expect**: one sees on the first day that chat drifts off and comes back. Day 1's money for a beginner about $73,000 -> $66,000, fans the same; a person who plays well loses about $2,500.
- **What happened**: (pass at e51d4ee67) by hand, balls dropped slowly and not a word: 55 to 40 within half a minute, and there it stood. It moves; whoever does nothing sits on the new floor as he sat on the old one.

## 2026-12-29: a sponsor's seconds run back, they do not vanish

- **What** (`sim/systems/inbox/index.ts`, deals of the kind `onAir`): a deal that wants its source on the stream for 45 to 150 s used to start from 0 whenever the source was off for a moment. Now the seconds run back
  while it is off, one for one, and it is lost only when they have run out after its last start.
- **Why**: a newcomer had 30 of 60 s, looked at the Roblox window because the stream announced it, and stood at 0 without a word. The strip on the stream never said "in a row".
- **Expect**: a few more of these deals paid ($1,500 to $4,000 each, one every other day), most of all to beginners.
- **What happened**:

## 2026-12-29: Cone Rally: nobody races alone

- **What** (`world/games/coneRally/`): `field.ts` `PACE`, `LEASH`, `HURRY` for `WAITS` and `FAR`. A duck ahead of him gives up speed from 14 m (the shoe), 24 (tub), 42, 60 or 85 m (number 1) on, 12 m later in each cup; over 30 m down to 0.5, 0.6, 0.7,
  0.8 of what it could, and to 0.2, 0.3, 0.4, 0.5 where he cannot see it (before: 0.92 to 0.99, and 0.24 less from 70 to 150 m). One behind him does up to 1.2, 1.15, 1.1, 1.05 (1.06 to 1.02), and further back than 26 m up to 1.9 times what it could.
  Over the last 250 m those ahead do at least 0.45, 0.75, 0.85, 0.99 (all of it), and in the first two cups the leash is 0.35 and 0.7 as long. `tip.ts`: a duck that comes to the tip up to 150 m ahead of him sticks there until he runs into it, 17 s at most (before: two of them, if he was 3.4 s away, 1.1 on the second lap).
  He sticks for a duck up to 1.9 s behind him on the first and the last lap (1.35). `zebra.ts`: Mother sets out about 4 s before whoever leads is there (62 m); in the second cup before the last lap, and no longer on it.
- **Why**: a check: a slow beginner drove 130 of 165 s with no duck within 40 m and never stuck in the tip; whoever led was alone on the last lap.
- **Expect**: the PLOP with everybody on nearly every lap, for whoever plays. A beginner still comes in late, but in company; a good one still wins the first cup, though never by much.
- **Measured** (scripts that hold W, six starts, before in brackets), first cup, seconds with no duck within 40 m: keys 0.13 s late 3 to 8 (18 to 28), 0.25 s late 0 to 4 (3), 0.4 s late 23 to 76 (130 to 141) of 160.
  How many stick in the tip on laps 1, 2 and 3: 6, 2, 5 (6, 3, 0), 6, 4, 6 (6, 2, 5), 6, 3, 4 (0, 0, 0). They come in 1st to 4th, 3rd to 5th, 5th or 6th.
- **What happened**:

## 2026-12-29: cone rally: a race one is in the middle of, and out of the sea with W alone

- **What** (`places/rally/race.ts`): on the grid the first duck stands after 2 s, then one every 1.7 s, at up to 70 m/s (21), and with three there the cones begin to fall; who is late tears along behind at 35 m/s. They like to be 10.5, 7 and
  4.2 m before him and 15.5 and 19 m behind (`LIKES`, new), 2.4 m to and fro; before it was 0.87 to 1.13 of their speed. Over the last 100 m (110) each does 0.925 of its mean speed (1). It is over on the line (up to 9 m after it), and then they
  roll at 4.5 m/s for 2.8 s. The kicker throws the cheese up at 5.6 m/s at least (3.1 to 5.6). The zebra's eye waits until he has stood 0.75 s. In the sea with W and no A or D his nose comes round to land within 12 m at 0.7 radians a second
  (`ride/tuning.ts` `SEA.near`, `turns`, `back`), a rocking log turns him 0.8 less, and out of a splash he faces the way he swam. A bump off somebody who drives on before him is by the difference.
- **Why**: the first cone fell after 25 s, a duck hid him for up to 20 s in one go, and the last 30 s one was alone. 6 of 24 jumps with W alone fell a metre short. 7 of 123 who held W off the cape never landed.
- **Expect**: whoever keeps to the road with W held passes the last duck a moment before the line. Somebody who brakes a lot loses the first race by a length and wins the second.
- **Measured** (scripts, six kinds of drivers, five starts each): first cone after 8 to 9 s; a duck before him 6% of the time (13 to 40), 5.3 s at most; the four that hold W win 20 of 20 by 3 to 9 m, the two others 3 of 10, and after one lost race 10 of 10.
  No fall in 24 jumps. Round the whole island 215 of 216 are out of the sea within 40 s (200).
- **What happened**:

## 2026-12-29: cars on ice, on a steep slope, against a wall; things burst again

- **What**: on ice the wheels still pull at 0.55 of their strength (`ride/car.ts` `CLAWS`), with the bug `iceRoad` at 0.6 (0.06 for both), and there the tail wags (`ride/carbugs.ts` `ICE`). Up a slope over 41 degrees
  and slower than 5 m/s the nose falls away to the side at 2.7 radians a second (`ride/carbody.ts` `PIPE`). Against a wall the wheels spin, and it hops where it is every 34 ticks (`ride/car.ts` `BUCKS`). What is hit
  bursts by the speed of whoever hit it (`ride/loose.ts` `burst`; by that of the fastest anywhere, however far away: with ducks on the road nothing burst).
- **Why**: with the road of ice the racer did 1 m/s after 2 s. With W held a car hung on a slope for ever. The big flight into the pins felled 1 to 3 of 15.
- **Expect**: the ice is funny at once, 8.8 m/s after 2 s, and the autopilot does the three laps of Cone Rally on it in 190 s (two in 240 before). Whoever holds W is down from a slope in 2 to 4 s. The racer fells 10 to 21 of 31 pins, wherever he starts.
- **Expect**: the ice is funny at once, 8.8 m/s after 2 s, and Cone Rally on it can be driven. Whoever holds W is down from a slope in 2 to 4 s. The racer fells 10 to 21 of 31 pins, wherever he starts.
## 2026-12-29: how long a playtest of the later games is likely to be

- **What** (`builds/likely.ts`, seconds of a slow one with its ending, which is also how long a first look at a game holds, `lasts`): Last Exit 119 (66), Big Cheese (beta) 79 (67), Big Cheese 1.0 206 (171), Cone Rally 120 (128).
  Each bug has the second at which it really shows. The island is played by somebody who goes straight up to the goal; its autopilot only shows the place and never gets there.
- **Why**: Last Exit and 1.0 had never been measured, and the beta's row was from an autopilot that no longer goes to the goal.
- **Expect**: chat has seen enough of Last Exit a good minute later than before. Nothing else a player would notice.
- **Measured**: three runs each of best, person and personBest all publish, on day 7 to 13.
## 2026-12-29: Trail West: the herd waits until one has read of E

- **What** (`src/streamer/world/games/trailWest/game.ts`): the wait at the bank counts from when `PRESS E. THEY ARE WAITING.` is typed out, 3.8 s after the halt (5.2). A W pressed anew leaves the herd 1.25 s after that at the earliest (2.5 s
  after Greg leapt), the one from the road after 5 s (7), no key at all after 6 s (8), 2.2 s after the last call as before (`WAITS`). The picture stays 14.2 s after the goal (11), four of them with the whole list (`LINGER`).
- **Why**: whoever let go of W and pressed it again while Greg looked at the water left all of them behind before the line was there.
- **Expect**: everybody who can read brings somebody along from the second round on.
- **What happened**:

## 2026-12-29: the cheese in the open: hills too steep, banks, the fan

- **What**: with W and no A or D before a slope of more than 0.6 metres up for one along he turns along it at 1.7 radians a second (`ride/tuning.ts` `TURN.steep`, `round`, new). A bank that steep at the water counts as a cliff: after
  0.7 s of pushing he is thrown up it. Wind across him leans him over by 18 m/s at most, and of what is harder than 9 it carries 0.22 along (`WIND`, new). The fan of the park blows all the time, 13 to 27 m/s (18, and nothing for half of the time).
- **Why**: with W held he rolled up the foot of the Heap and back down on one spot for up to 38 s. The fan was a big event to look at and none to feel.
- **Expect**: nobody has to know a way out of anywhere. Past the fan one steers against it, or is on another line behind it.
- **Measured**: W for 40 s from 60 places round the front of the Heap: hangs about in one place for 10 s at most, three falls in them (37.7 s); from 39 starting lines under `misc` 6 s at most. Past the fan with W alone he leans 0.29 and is 3 to 6 m aside.
## 2026-12-29: the beach carries whoever comes

- **What**: pushing 1.4 s against a boat in the water (0.7 s until the ring is there, 0.7 s more) lands him in its middle, facing along it (`ride/water.ts` `climbOut`; it only knew the still land). Who is stuck twice in 15 s comes down at the gate of
  the place, not at the start of the island (`ride/safe.ts`). On the pier the row falls as soon as somebody rolls by at 2 m/s; the giant falls over in 6.2 s (7), and until its beak is down or it lies there he stops 14 m before it
  (`places/coast/giant.ts` `STOP`). On the lifeguard's stand he brakes to 2.4 m/s and turns to the slide. The deck chair holds him 0.9 s (0.8).
- **Why**: of 30 sloppy scripted players on the boats 21 were sent 550 m away and 4 got the bowl. Whoever came to the giant by the pier alone was never picked up. Four of six lost the slide after the sixth chair.
- **Expect**: W alone gets every prize of this beach.
- **Measured** (scripts, no person yet): the bowl 28 of 30 within two minutes, nobody sent away; hat and slide 22 of 24; from the gate to the splash 60 s with W, five seeds.
- **What happened**:
## 2026-12-29: Flip Lot is done by the third evening, however one plays

- **What**: after an evening that was not enough the second duck asks for 0.7, 0.42, 0.25 of it (0.75, 0.56, 0.42; `games/flipLot/state.ts` `EVENING.less`). Without the car 26, 17, 8 m (26, 18, 12). The moon hangs 10, 26 m lower
  (10, 22). As long as he shall fly, pins throw him out from 9.5, 7.5, 5 m/s on (9.5). From the third evening the cannon takes him and leaves the car, the bucket hops where a dive ends too, comes over him where he sits, or stands before
  his bonnet, and the lift comes right at him. A dive is at most 44 m/s (no limit).
- **Why**: somebody who aims like the bot, a little late, and never presses Space played up to 12 evenings (25 min) for the bucket and 7 for the flight, with points enough each time.
- **Expect**: nobody sees a fourth evening but by bad luck; who wins on the first evening plays as before. Measured with 6 seeds a level: beginner 1.5 to 6.5 min on every level.
## 2026-12-29: Flip Lot: nothing counts after the sun is down, and the first verdict takes its time

- **What** (`src/streamer/world/games/flipLot/`): once the sun is on the sea and the go is over, no new go begins and the car stops by itself (any hop was a new go that counted, so an evening could run half a minute longer). The third holds his paddle up
  0.7 s longer and turns it round (`state.ts` `SHOW`); the first time in a playtest no key brings the car until 1.2 s after that (`out.ts` `first`), so the first verdict takes about 4 s with W held (1.5). The pins sink where he sits and
  are back as soon as he is 17 m away (after 7 s, one by one). After 14 s without a key the canvas throws one into the pins (`evening.ts` `IDLE`), but not on the way to the moon.
- **Why**: a tester saw neither the marks nor what the third wants, and whoever only watched bounced for two minutes without a point.
- **Expect**: the same evenings to win. Measured with 3 seeds a level: nobody plays a fourth, beginner 1.4 to 6 min on every level.
- **What happened**:

## 2026-12-29: Trail West: Greg walks into no post, and flat oxen are flat

- **What** (`src/streamer/world/games/trailWest/`): within 40 m of a shed or the gate up to all of the steering is Greg's when he would hit it (`road.ts` `narrow`), and pressed against something they pull the wagon round
  after 0.2 s; the jump back to the trail still comes after 2.2 s (`knowsTheWay`). After the river two flowers instead of three, the last one 68 m before the gate (30), and with every ox that came along the team runs 0.7 s longer up the beach
  (`game.ts` `beach`). At the bank the herd is left with a W that is pressed there, or after 7 s with the one from the road, 2 s after the last call (`WAITS`; at once). With Space down an ox is 0.44 lower (`tower.ts` `FLAT`; 0),
  and the footbridge hangs at 4.95 m and 0.82 more for each ox (`BRIDGE`; 4 and 1.3).
- **Why**: a careless driver was rescued in 21 of 40 trips, whoever only holds W in up to 9 of 40, right before the end. Whoever still held W never met the herd. Flat oxen went through the bridge.
- **Expect**: nobody stands at a wall. Whoever only holds W brings the same oxen as before, and everybody else sees that there are more.
- **Measured** (40 trips a round, rounds one to three): nobody is rescued any more, not even whoever steers at random; careless driving takes 87 to 96 s (97), W alone 74 to 83 s (76 to 83).
- **What happened**:

## 2026-12-29: trail_west_OLD: over the footbridge

- **What** (`places/trail/low.ts`, `river.ts`, `ground.ts`): the ropes of the footbridge hold him and nobody is thrown off them; two arms of rope at each end; 34.4 m long (31.6), to firm ground; a `Way` leads W over it. The road to THE WEST is 5 m wide (3.6) in one bend of 32 m.
  The far shore rises by 25 degrees, and the way `trail.ford` leads up from the water. The knock from below throws him at 8 m/s (6).
- **Why**: a check: W alone 0 of 24 over dry, beginners 0 of 24, average riders 12 of 24, and 6 of 12 beginners never got to THE WEST; whoever fell in and held W was up again within 30 s in 251 of 455 places.
- **Expect**: over it dry 24, 24 and 24 of 24; at THE WEST within 150 s all of them (beginners in about 35 s); up again in 414 of 455. Only who jumps the rope gets wet.
- **What happened**:

## 2026-12-29: trail_west_OLD: out of the river, onto the train

- **What**: `places/trail/`: the shore beside the plank is at most 25 degrees steep (60), and a street of 16 leads onto the plank. The train comes at 11 m/s (3) for whoever stands on the platform and stops under it for 9 s, one wagon after
  the other (`train.ts` `CALLED`); the platform ends 1.1 m before the middle of the roof (2.6), and the canvas throws him back to its middle and takes half of his speed along it, an eighth with W down. The footbridge knocks off whoever does not
  crouch (`low.ts`). The tiny wagon hangs 0.35 m higher, over the current: any jump off the log gets it, swimming by does not. What the sheds sell comes down where he goes, at up to 9 m/s aside (`store.ts` `AIMS`). Whoever lies
  between the oxen and the trough for 0.6 s is tossed over them (`herd.ts` `T.low`). `ride/`: a jump off the water is as high as `leave` says (it was cut off after a tick), and whoever is lost twice in 15 s comes down at the gate of the place
  he is in, not at the start of the island (`safe.ts`).
- **Why**: a check: 15 of 20 who missed the plank were lifted out of the river, three of them put down 280 m away; the bathtub missed every time; nobody could tell when to drop onto the train; the hard hat came by itself.
- **Expect**: who falls in mostly rolls out within 10 s. The train is there within 15 s, and who drops onto it stays on.
- **Measured** (scripted riders, no person yet): 208 of 208 from the whole bank are up on the trail within 20 s; 15 of 16 sales in the HATS hit him, 12 of 12 in the PIANOS; 14 of 14 who let go on the roof still ride after 20 s; from roof to roof
  16 of 16; average riders go round the tour in 60 to 84 s, 8 of 8, four of them with a fall at the backs, and the piano comes down on each; the autopilot 12 of 12.
- **What happened**:
## 2026-12-29: cars get out of the water, and off a trampoline

- **What**: afloat a car goes at 0.36 of its top speed (0.32), and pulls up any bank at full strength for 50 ticks after (`ride/carbody.ts` `AFLOAT`, `ride/swims.ts` `HAULS`). Half a second against a
  wall in the water, or 2.5 s on one spot, and it backs off and leaps as high as it takes; after three leaps from one spot it is put back where it last stood well. A trampoline throws a car at
  1.1 times 7.5 m/s and more for its own springs, at most 21 (`TRAMPOLINE`; 1.1 times 7 for every car): the stunt car goes up 7 m (1.8), the racer 3 m. On a slope he who was thrown out bounces up at 5.5 m/s at most and is
  braked 1.7 times as hard (`ride/thrown.ts` `hill`), and the car comes for him in at most 1.1 s (1.3).
- **Why**: with W held four of five cars never got out of the car park's pond. The car with the springs hardly left the trampoline. After the big crash one waited nearly 6 s.
- **Expect**: nobody has to know a trick to get out of a river. From that crash to driving again: 4.7 s, with fifteen pins in between.
## 2026-12-29: Last Exit: the storm lets go, and leaves something to lean

- **What**: after the third handbag the storm pushes only whoever has nothing left or keeps his hands off, and lets go 9 m behind (`storm.ts` `STORM.lets`); whoever drives sees Grandma reach for the bag again, at most every 20 s. It takes one thing off the roof
  and the rest out of the boot, and only one if fewer than ten are left (`leaves`). With each thing the tower loses by leaning it holds 5 s longer (`tower.ts` `ties`), and nothing falls in the first 3.5 s on the road. The Hendersons
  stand still while one stands at the station, and go 2 m/s before the hairpins, so that one meets them on the straight (`others.ts` `SPEEDS`). The storm begins
  19 m nearer to the house (it takes the first neighbour while one packs) and stands at most 48 m behind when one gets the wheel. W held for 0.8 s with something over the roof puts it down there.
- **Why**: a check found that the storm never let go of anybody again, and that weak hands had a bare roof after a third of the way and 3 to 5 of 12 at the end.
- **Expect**: weak hands arrive with 5 to 8 of 12 and with something on the roof as far as the canyon. Good hands feel no difference.
- **Measured** (`lastExit.check.ts`, and ten made-up drivers; no person yet): 3 of 6, 2, 1 and none as before. Drivers who react 0.15 to 0.4 s late bring 5 to 10, with one or more things up there all the way.
- **What happened**:

## 2026-12-29: Last Exit on the open world's engine, first numbers

- **What**: twelve things for 20 free cells, 45 s to pack, 1,540 m of road. The tower leans a degree for each metre of its middle and m/s2 of bend, and lets go of its top thing at 45 (`games/lastExit/tower.ts`). The storm
  comes at 13 m/s and more the farther it is behind, and likes to be 66, 56 and 42 m behind in the three acts, 20 less (never under 30) from the fifth round on (`storm.ts` `STORM`, `goods.ts` `nearer`). It takes three things, two, then none.
- **Why**: a beginner arrives on the first try with a card worth showing, and somebody good has twelve of twelve to chase.
- **Expect**: nobody fails. What one loses is one's own fault, and funny.
- **Measured** (`games/lastExit/lastExit.check.ts 0 all`; no person yet): Space and W alone lose 3 of 6 on the roof; who slows down for the hairpins 2; the best packing and 17 m/s there 1; careful everywhere none. Those drive
  81 to 92 s. Who reacts 0.3 s late brings 3 to 5 of 12 in 155 s, hands off all keys 6 in 206 s, pushed by the storm. The autopilot needs 81 to 110 s in the first six rounds, and arrives with each of the 22 bugs (`iceRoad` 179 s).
- **What happened**:

## 2026-12-29: CAR GAME (1): the SUN keeps its distance, and the clock stops for the sunset

- **What** (`src/streamer/world/games/carGame/`): the middle of the SUN never comes nearer than 17 m to whoever holds W (11; `sun.ts` `SPEED.room`), makes room for him where he comes down out of the sky, and jumps back 25 m where he sees it (it was
  there at once). The row of houses goes over 16 m before him, however fast he is (`rules.ts` `LEADS`); it was down in under a second. A sheet of cardboard that comes down under the car no longer throws it up, and out of the sky it hops at 4 m/s at most.
  Over HEAVY he flies 1.25 s and lands on the green thing (short of it). The clock stands still during the sunset, and `(definitely)` in the rounds with the SUN is for under 36 s (43 in round three, later 33, both with the sunset).
- **Why**: the SUN rolled through the eye. In every later round with a SUN the time asked for `(definitely)` was shorter than the sunset left over.
- **Expect**: rounds take as long as before. Whoever stops for the SUN sees it coming.
- **Measured** (`carGame.check.ts 8 bot`, `late`): the autopilot 34, 34, 39, 40, 36, 39 s in the first six rounds; the beginner wins all eight, round four in 92 to 130 s.
- **What happened**:

## 2026-12-28: CAR GAME (1) on the open world's engine, first numbers

- **What**: a round is three rooms and three green things (`games/carGame/plan.ts`). In the WATER at most 6 m/s, and each bite of the shark throws him 5 m on; a HOLE costs 1.5 s, the edge 1.5 s; the SUN rolls
  at 11 m/s and half a metre more in each lane, never nearer than 6 m to whoever holds W (`sun.ts`); the green car goes 10.5 m/s and 0.8 more after a hit, and tires from 10 s after one until it stands, 26 s later (`flight.ts`); then it is
  enough to come by. A WALL he pushes against for a second falls (`rules.ts spring`).
  In the first round W alone finds the way, until A or D is pressed.
- **Why**: a beginner reaches the goal on the first try. What goes wrong is a joke and never costs more than it is worth.
- **Expect**: a round is won in under a minute, and one goes again for `(definitely)`.
- **Measured** (`carGame.check.ts <round> late`: W all the time, A or D all the way, a quarter of a second late): rounds one to four in 37 to 39, 31 to 67, 45 and 88 to 108 s, five to thirteen in 33 to 125 s. The autopilot
  34, 31, 46 (12 of it the sunset) and 40 s; `(definitely)` is for under 31, 28, 43 and 36 s. All of its seven bugs leave it winnable, at most 17 s later (`fallThrough`).
- **What happened**:

## 2026-12-29: cone rally on the island: holding up the race is work, and a fall downhill is shorter

- **What**: a duck that honks at whoever stands on the zebra makes him trot on, by 1 m/s and 0.22 more for each that waits, every 50 ticks (`places/rally/zebra.ts` `startled`).
  A cheese that rolls off alone downhill leans over after 1.8 s, was 3 (`ride/fall.ts` `hill`), and stays on the ground on its way.
- **Why**: one could let go of all keys and win the traffic light; a crooked landing behind the gap cost 5.5 s.
- **Expect**: a tap on S now and then. Whoever does nothing has rolled off the zebra before all five are there.
- **Measured**: hands off he is off the zebra after 19 to 24 s, the light turns green after 28; with a few taps it is his after 29 s, nobody fell. A fall after the gap takes 3.1 s, was 5.5.
## 2026-12-29: the cheese in the open: falls, the log, the fan

- **What**: a fall ends after 6 s at the latest (`ride/fall.ts` `end` 12 -> 5.3 and `late` 3.6, new); a plain one 2.2 -> 2.35 s, because he heaves the cheese up now
  (`heave` 0.26 -> 0.36, `hop` 0.2 -> 0.27). On the log in deep water whoever pedals and does nothing else is thrown after 4 to 5 s (`SEA.rolls` 2.8, `rocks` 21, `calms` 0.7, all new).
  The fan of the park blows 18 m/s and not 9.
- **Why**: a cheese that had rolled away kept him waiting for 12 s; the pond and the fan did nothing one could feel.
- **Expect**: nobody waits for his cheese. Who holds W across a pond falls in and gets his ring; letting go for a moment, or steering against it, keeps him dry.
- **Measured**: beginner 2.4 falls a minute on the park's course, average 1.5, as before. The pond with W alone: in it 12 times of 12; letting go or steering: 0 of 12. Past the fan he leans 0.28 at most (0.13).

## 2026-12-28: games with no end, on the open world's engine

- **What**: a playtest of a game on the new engine has no cap (`ENGINE` in `builds/ladder.ts`; none is swapped in yet). A round won makes the next
  one a first look for chat, held for half as long as a playtest lasts (`AUDIENCE.roundLookLaps` 0.5, new). Midnight waits, within its ten
  seconds, for a goal just reached and for its stamps (`clock` inTheMiddle), in the old games too.
- **Why**: the owner wants no time limit. Somebody who plays one early game all day should not lose the stream for it, and whoever wins at 11:59 PM
  should see the stamps.
- **Expect**: nothing until a game is swapped in, but for the few seconds after midnight.
- **Measured** (a person who talks and does nothing else all of day 5; interest every 30 s): Cone Rally as one endless round 55 63 61 47 33 21 13 12 11 10 10 11
  and $14k, won round after round 55 63 61 47 46 54 39 27 55 49 34 23 and $21k; Big Cheese (beta) $26k and $27k, 1.0 $37k. Silent and not even at the
  keys 2 to 5 and $3k, and the stream still lasts to midnight. The new games take the autopilot 41 to 127 s, twice to three times the old ones. With the
  words of the ladder turned to 'world' for a try, seeds 1 to 6, the day a run publishes: person 10 8 8 9 9 9 before, 10 10 10 10 10 9 with the first
  four car games, 10 10 10 11 11 11 with the three cheeses, 11 11 11 11 11 14 with seven; beginner 11 12 12 12 12 12, then 11 12 12 12 12 14, 14 14 15 15 16 16
  and 12 13 13 14 15 19. Big Cheese 1.0 has no measured row yet. So the build wants to go a tenth or two faster once they are in.
## 2026-12-29: Cone Rally on the open world's engine, first numbers

- **What**: three laps against five ducks. How much of what they could do the ducks do: 0.87, 0.91, 0.95 and 1 in the four cups (`games/coneRally/cups.ts` `field`);
  one far ahead waits for him, one far behind hurries (`field.ts` `WAITS`, `FAR`). Whoever holds W is slowed before a bend he would not get round, less in each cup
  (`race.ts` `LIFTS`: 1, 0.7, 0.5, 0.3). Out of the tip of the cone everybody comes at 22.5 m/s and 0.6 more for each who was stuck, at most 25.5, he at 1.2 more (`tip.ts`).
- **Why**: W and steering have to be enough on the first try, and nobody is to drive alone.
- **Expect**: a first race in company from the first bend to the line, places changing all the time.
- **Measured** (`games/coneRally/rally.check.ts <cup> <seed>`; the beginner holds W and presses A or D all the way, a fifth of a second late): beginner 104 to 124 s in cup 1,
  between first and sixth; 119 to 135 s in the others, mostly last. The autopilot 103 to 119 s, first to fourth. With each of its twelve bugs on it gets round
  (`gatesShuffled` never ends, as it should; on `iceRoad` it needs twice as long).
## 2026-12-29: Big Cheese, the falls, the bugs and the words in one climb

- **What**: a jump on the thunk within 3 m of a gap also gives him the speed the gap takes, up to 5.2 m/s (`T.run`), when the best jump is not high
  enough (`leave` in `roll/engine.ts`). The river is not meant: it takes more, and has its wagon.
- **Why**: "a THUNK is never short" was made while the first gap of the ramps was 3.5 m wide. It is 5.4 m now, and who had stopped before it and set out
  from 2 or 5 m fell short on the thunk every time.
- **Expect**: nothing for who comes running. The other changes of the day below hold as they are.
- **Measured** (`roll.check.ts`, 60 seeds, median and falls): beginner beta 48 s and 1.9, full 79 s and 4.3; average 43 s and 0.7, 64 s and 1.2. The
  autopilot takes a drop or the well in 38 of 100 climbs of the beta and 52 of the full one. With each bug all get up.
- **What happened**:

## 2026-12-28: Big Cheese, short of the wagon he falls at once

- **What**: who is too low for the canvas over the river falls as soon as his wheel is against the wagon and it is too late to jump (`stuck` in
  `roll/engine.ts`), 0.3 s sooner. Before, the wheel sank 1.7 m down between the boards and the wagon first. The wagon is drawn 0.9 m further on
  (`HEM` in `roll/course.ts`); where a wheel finds hold on it has not changed.
- **Why**: a check: the cheese stood in the front of the wagon for a third of a second and came up through the canvas, in one climb of ten.
- **Expect**: nothing but the picture. The same people fall there as often as before.
- **Measured** (`roll.check.ts`, 120 seeds, median and falls, before and after): beginner beta 49 s and 1.9, full 80 s and 4.3, both the same; average
  43 s and 0.6, 64 s and 1.1, both the same; a beginner who looks away 65 s and 4.1 (4.0), full 105 s and 7.4 (107 s and 7.8).

## 2026-12-28: Big Cheese, the big jump of the ramps is one

- **What**: the first gap of the ramps, over the well, is 5.4 m (3.5: `roll/course.ts`), and the hill after it, its tilt and its jury
  of ducks stand 1 to 2 m further on.
- **Why**: the beta asked nothing of somebody attentive at its one big jump. Any tap of Space from 2.9 m before it got over.
  Now a full crouch does from there, and a shorter one only on the thunk.
- **Expect**: a fall down the well onto the canvas in more climbs, the autopilot's too. It costs 8 m.
- **Measured** (`roll.check.ts`, 100 seeds, median and falls): average beta 43 s and 0.7 (0.6), full 66 s and 1.3 (1.1); beginner
  beta 52 s and 2.2 (1.9), full 80 s and 4.6 (4.3). The autopilot takes the well or a drop in 35 of 100 climbs of the beta
  (27) and 49 of the full one (40; the plan says every second). With each bug, each pair of them and at both ends of every
  slider all get up. Nothing changed: 1.6 m more at the second gap, cones on the ramps, steeper tilts there. A season
  (`streamer-season.ts`): best 6 6 6, expert 7 7 7, keys 8 8 8, person 9.0 days over 8 seeds (8.9), brute 11 12 11, weak 10 10 9.

## 2026-12-29: Big Cheese, a THUNK is never short

- **What**: a jump let go on the thunk at most 3 m before a gap goes as high as the gap takes, however short he crouched, and at the road's gap onto
  the red rail (`leave` in `roll/engine.ts`; until now only from the third try on). The autopilot takes the thunk there only when it wants the rail
  (`roll/bot.ts`), so that the road below is still seen.
- **Why**: THUNK, arms up, stars, and then he fell short. Tried with Space held 0.03 to 0.6 s and let go on the thunk, 18 runs each: at the road's gap
  18, 18, 14 and 2 fell, at the ramps' two gaps up to 11. Now none, with a giant, a cube and a shrinking cheese too.
- **Expect**: a beginner who has found the thunk is on the rail at once. Nothing for who jumps off the beat.
- **Measured** (`roll.check.ts`, 60 seeds, median and falls, full): beginner 79 s and 4.2 (before 79 and 4.2), average 64 s and 1.0 (64 and 1.1), the
  autopilot 73 s and 2.4 (74 and 2.2), a drop or the well in 37 of its 100 climbs (45).

## 2026-12-28: Streamer Mode, the middle of a run: money for tomorrow, and nobody leaves in ten seconds

- **What**: under 50 interest falls at most 0.7 a second, whatever is on (`AUDIENCE.fallMost`, `fine`): a minute from 40 to 0. It fell
  with a lag of 12 s, at any height, and only day 2 and the end of a guest's visit had a slower one (`easeSlow`, `easeSec`, gone).
  Claude Auto-Spin takes a smaller ball when the money pays fewer than 40 of yours (`GACHA.autoLow`; 10 if you raised it
  yourself, `autoLast`) and yours again from `showBalls` 60; a sponsor's bet he keeps. A prompt being typed is half a talk
  (`SENSES.typedTalk` 0.5, `typedGapSec` 1; it was silence). A playtest just over holds chat for 30 s, less and less
  (`AUDIENCE.gameAfterSec`), and a new build's title is worth a first look. Subs `MONEY.subPer1k` 1.7 -> 1.55 and `subPower`
  0.75 -> 0.65, tips `donoPer50k` 0.575 -> 0.53 and `donoPower` 2.25 -> 1.8: a stream at interest 50 is paid 7% more, one at 90
  5% less. With a guest on call chat tips half (`guestTips`), code is worth 2.2 (`guestsCode`, 2.6) and a tenth more viewers watch
  (`guestsLift`, a fifth). A morning with under $15,000 brings a letter from Streamr with the rest, every third day at most
  (`INBOX.advance`, `advanceDays`). The long prompt is gone (`AGENTS.rambleTurn`, `rambleChars`, `rambleBonus`; what a guest does
  to a prompt is `guestPower` 1.25, as before). Two viewers quote a misheard answer, not four (`CHAT.quotes`). The top bar wants
  a bigger ball only where the machine calls yours small; it did at "fine" too. T says all of a sponsor's line at once, and a read
  that wants a smile waits for it: with an ordinary face T began it and lost its pay.
- **Why**: days 2 to 9 played by hand (`units/money.md`). Day 3 lost $29,700 at the machine, nearly all of it Auto at $500 a ball
  while prompts were typed; days 4 and 5 closed at $11,300 and $1,800. Every prompt of 50 letters took 15 to 25 points of
  interest, and the fix typed after a playtest 20 to 27. A guest's half day brought two to four times the same half day alone.
  Nobody asked for the long prompt: 20 s for a quarter more work, where a second short one is a whole job. And a pause emptied the
  room: a letter read beside the machine took interest from 40 to 0 in 12 s.
- **Expect**: whoever stops to think sees it fall, reads why and mends it. Beginners earn most of the difference. Guests are still
  the best half day there is, for the work and not for the tips.
- **Measured**: from 40, on keys, silent (`streamer-still.ts`):

  | On the stream | 5 s | 10 s | 15 s | 20 s | 30 s | 45 s | 0 after |
  |---|---|---|---|---|---|---|---|
  | nothing touched: code and his own game | 39 | 36 | 32 | 29 | 22 | 11 | never |
  | the machine, no ball; with a letter open the same | 36 | 33 | 29 | 26 | 19 | 7 | 55 s |
  | the machine, a ball every 8 s | 37 | 33 | 30 | 26 | 19 | 10 | 88 s |
  | four balls and then none | 43 | 40 | 37 | 33 | 26 | 15 | 65 s |
  | Deadwatch, nobody at it | 40 | 36 | 33 | 29 | 22 | 11 | 59 s |
  | his own game, driving itself | 36 | 33 | 29 | 26 | 19 | 9 | never |

  The day each publishes and what a day brings, before (3340acfce, the climb and all) and after (`streamer-middle.ts`, seeds 1 to 6):

  | Player | Day before | Now | Ordinary day before | Now | Guest's day before | Now |
  |---|---|---|---|---|---|---|
  | best | 5.7 | 6.0 | $198k | $199k | $201k | $164k |
  | expert | 6.3 | 6.7 | $140k | $160k | $167k | $159k |
  | personBest | 7.8 | 8.0 | $102k | $119k | $168k | $139k |
  | keys | 8.3 | 8.0 | $114k | $111k | $115k | $104k |
  | average | 9.0 | 8.5 | $139k | $116k | $108k | $83k |
  | person | 8.7 | 8.7 | $93k | $89k | $129k | $105k |
  | reader, who does what the line says | 8.7 | 8.5 | $105k | $119k | $148k | $133k |
  | weak | 8.8 | 9.0 | $53k | $55k | $58k | $53k |
  | beginner who reads the line | 11.2 | 10.5 | $37k | $61k | $71k | $73k |
  | beginner | 12.0 | 10.8 | $25k | $53k | $50k | $57k |
  | brute | 11.3 | 11.7 | $113k | $113k | $133k | $104k |

  - A guest's visit against the same three minutes alone, all seeds together: person 2.0 -> 1.6 times, reader 2.8 -> 1.8, beginner
    who reads 2.4 -> 1.5, beginner 3.4 -> 2.0. A single visit is over 2 when the three minutes alone went badly.
  - Ordinary days that closed under $15,000: reader 4 of 21 -> 1 of 21, person 1 of 20 -> 1 of 21, beginner 6 of 31 -> none.
  - The longest stretch under interest 25 of a beginner who does what the line says: 49 s -> 3 s. One line was missing: a Deadwatch
    match nobody had played yet, on stream while he typed, ran to 0 without a word. The top bar says it now.
  - One thing only: Auto-Spin and one prompt 11.0 -> 11.2 days, chat alone 10.2 -> 9.3, both after everybody who mixes. Deadwatch
    alone, with the hands of `personMix`, now publishes as soon as the mix: 8.8 -> 7.5 days against 7.8 -> 7.9 (24 seeds each), and
    with all their money burned 7.4 against 7.6. It earns $64,000 a day against $102,000. Its streams used to die under a typed
    prompt; now the hands decide the day and not the money. A faster wear of Deadwatch (`deadwatchWearSec` 160, `deadwatchFloor`
    0.35) and a fifth less pay moved nothing.

  By hand: ordinary days 3 and 5 on the old numbers brought $48,200 and $40,600 and closed at $15,000 and $1,800, the guest's day 4
  $60,100 and closed at $11,300. An ordinary day 7 begun with $15,000 and three terminals, no guest, no Auto-Spin: before the slow
  fall $61,300 in and $24,496 left, at interest 40 to 75. With it, played lazily (hardly a word for the first 75 seconds, one test,
  six letters): $48,000 in, $48,300 to Claude, $13,115 left; interest 26 at its worst and 58 at its best. A prompt typed while
  Deadwatch stood on the stream took 59 to 57; on the first numbers one like it took 42 to 19.
- **Tried and dropped**: the same slow fall at every height: what answers and wins add piled up, and everybody was paid a third more
  (person $124k, reader $151k, chat alone $122k). `subPower` 0.6 with `donoPower` 1.6 paid a lukewarm stream a fifth more. The letter
  every broke morning was a wage for burning it all.
- **What happened**:

## 2026-12-28: Big Cheese, nobody stays at a gap

- **What**: at a gap he has fallen into before, Space held on over the lip lets go by itself (`last` in `roll/engine.ts`); from the third try on the
  jump goes as high as it takes, if it begins at most 3 m before the lip (`T.again`). The key hint for Space shows again until he is over.
- **Why**: a tester fell four times in a row at the road's gap. Measured with two hands that do not know the jump, 40 tries each: who never lets go
  of Space never got over any gap but the last, and who only taps it needed 3.9 tries at the road's since it is 4.2 m wide, eight at worst.
- **Expect**: nothing for somebody who jumps well. Others are over at the second or third try.
- **Measured** (`roll.check.ts`, 30 seeds, median and falls): beginner beta 49 s and 1.9, full 79 s and 4.2; average 43 s and 0.7, 64 s and 1.1. With each
  bug on, and at both ends of every slider, all get up.
- **What happened**:

## 2026-12-28: Big Cheese asks more of somebody attentive, and no bug hides behind another

- **What**: the small gap of the road is 4.2 m (2.9), and its red rail begins 3.2 m up (2.55), where hardly anything but the thunk takes him
  (`roll/course.ts`). The gusts of the storm push 2.3 and 3.3 (2.5 and 2.5: `T.gust.push`, `hard`) and come 2 m earlier. In return
  the boards tilt less: trail 0.45 and 0.5 (0.5 and 0.56), tower 0.45 to 0.65 (0.7 to 0.95). The first jury of ducks sits 3 m further
  on. `cannotFall` and `tipsAlone` no longer come together, nor `jumpGone` and `moonJump` (`RIVALS` in `builds/bugs.ts`), and the
  pause of `pauseSoftlock` also opens for whoever jumps past its gap.
- **Why**: somebody attentive fell 0.7 times on the full climb and 0.3 on the beta; the plan says one or two, and one. In a playtest
  the one of a pair hid the other, and a jump to the moon hid the pause: they were found a day later, and the last stamps waited.
- **Expect**: the first fall of most players at the gap of the road, or in the second gust. A run a day shorter for some.
- **Measured** (`roll.check.ts`, 100 seeds, median and falls): beginner beta 49 s and 1.9, full 80 s and 4.3; average beta 43 s and
  0.6, full 64 s and 1.1. The beta still asks less of somebody attentive than the plan does: what trips them there trips a
  beginner three times as often. The autopilot on the full climb: a wobble saved every 12 s, a slip every 52 s, the well or a drop in 40 of 100
  climbs, the long one in 9, the button within 90 s in 77. With each bug on, with any two, and at both ends of every slider all get up.
  The day a run publishes (`streamer-season.ts`): person, seeds 1 to 8, 9 9 8 9 8 10 9 9; before this change 10 8 10 10 10 8 10 9,
  and 8 each while the mouse had only three bugs. The one 10 is a fix that did not hold on the last day. Best 5 6 5, expert 6 7 7,
  keys 8 8 8, brute 11 11 12, weak 10 10 9.
- **What happened**:

## 2026-12-28: Streamer Mode, three more bugs in Big Cheese 1.0, and time to look at the button

- **What**: `squeakLoop`, `oldBuildOpens` and `pauseSoftlock` can be played (`roll/bugs.ts`), so 1.0 has bugs in Music and Squeaks and in Title
  and Menus, which had none. A playtest that reaches the button ends 4.6 s after it, not 3 (`BUTTON_LINGER`). The bot looks at the title for 3 s
  (`IDLE`); that and the pause are not on the test's clock.
- **Why**: the last two features of the game could not break. The stamps fell on him in the seconds in which he looks at you from the button.
- **Expect**: one or two more bugs to find and fix on the last days, for everybody. A person who is stuck in the pause presses B.

## 2026-12-28: Big Cheese, thirteen bugs that all let you up, and an autopilot that has bad days

- **What**: ten more bugs of the mouse's can come (`roll/bugs.ts`), so the last three builds draw from thirteen and no longer from
  three. What they change is in `T.odd` (`roll/tuning.ts`). A suitcase shoves 2.3 (2.7) and grazes 1.5 (1.7), the boards of the
  trail tilt 0.5 and 0.56 (0.55 and 0.62). The autopilot (`MOOD` in `roll/bot.ts`) leans out on purpose in 75% of its five
  seconds (50), looks away till it falls in 8.5% (12), jumps short at 16% of the lips (17), takes the rail in 45%, and new:
  it wanders where the way is wide, dawdles, rolls back before a lip, and jumps on a thunk for the joy of it. The people of the
  check misjudge a jump altogether now and then (`PEOPLE.lapse`, 10% and 8%).
- **Why**: the last third of every run told the same three jokes, and the first ten seconds of every climb of the autopilot
  were the same. A beginner fell 4.8 times once he could misjudge a jump; the plan says three or four.
- **Expect**: a new bug in most playtests of the mouse. Bugs that keep a stamp away come from five features more. `moonJump` is
  a shortcut: whoever jumps past the next turn lands on it.
- **Measured** (`roll.check.ts`, 100 seeds, median and falls): beginner test 30 s and 1.5, beta 50 s and 2.0, full 80 s and 4.2; average
  23 s and 0.1, 43 s and 0.3, 64 s and 0.8, still fewer than the plan's one or two. The autopilot on the full climb: a wobble saved
  every 12 s, a slip every 56 s, a drop or the well in 44 of 100 climbs, the long one in 12, the button within 90 s in 73, and in
  all of them within the cap. With each bug on, and with any two of them, everybody gets up every course.
  A run (`streamer-season.ts 3 best,expert,keys,person,brute,weak 60`, the day each publishes, in brackets the same tree with only the
  three old bugs): best 5 6 6 (5 5 5), expert 6 7 7 (6 6 7), keys 8 8 7 (8 8 8), person 10 8 10 (8 8 8), brute 11 11 11 (11 11 11), weak
  10 10 10 (9 9 9). Over eight seeds the person needs 8.9 days for 8.0: the last playtests find three bugs instead of one, he tests
  once or twice a day, and every bug found wants a fix and another test. If that is too long, the risk of the last prompts is the
  number to turn, not the bugs.
- **What happened**: with half the risk the person still needed 8.8 days. What cost the days were bugs that hid one another: see
  the entry "no bug hides behind another".

## 2026-12-28: Big Cheese, the rail's end, and a slower climb is an easier one

- **What**: the red rail lies at z -1.2 (-1.43) and holds the wheel in its middle three times as well (`T.hold` 1.7, 0.55 before).
  Under the planned top speed of 3.94 m/s (`PACE`) the tilts and gusts push less, gravity, jumps, the canvas, the rail and the
  suitcases go slower, all in proportion (`slow` in `roll/state.ts`); the slider begins at 2 m/s (3). After a fall he sits 3.5 m past
  a gap he had crossed (1), and the next gust waits until he has rolled for 0.8 s.
- **Why**: the end of the rail threw him off with no warning, and at the slow end of the slider a beginner fell twice as often.
- **Expect**: nothing at the planned speed, but a few more rides on the rail.
- **Measured** (`roll.check.ts`, falls a climb of the modelled beginner): at 2, 3 and 3.94 m/s 1.3, 2.1 and 4.4 (at 3 m/s before:
  7.8). Everybody reaches the top at both ends of every slider.
- **What happened**:

## 2026-12-28: Streamer Mode, one voice while a lesson waits for a name

- **What**: while day 1 waits for a name, nobody's sub or donation comes but the one the lesson is about, and chat may ask for the name
  in the same words again after 15 s (`CHAT.sayItRestSec`; two lines every 4 s before, `sayItEverySec`, beside a second list).
  What a viewer sends because he named them comes at once, even in a moment that has chat to itself.
- **Why**: a stranger's $1,000 stood over the $500 that the lesson is about.
- **Expect**: nothing for the pace.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3): best 5 5 6, expert 6 6 7, keys 8 8 8, person
  8 8 8, brute 11 11 11, weak 9 9 9. Within a day of the two entries below.
- **What happened**:

## 2026-12-28: Streamer Mode, nobody leaves while Publish stands there

- **What**: with everything tested and the Roblox window on the stream, interest can rise and not fall (`inputs.held`), so no
  stream dies on it; midnight still comes. The second P is the score, and the stream then runs 15 s more in which interest
  heads for 100 and 90% more viewers join (`BUILD.launchViewers`).
- **Why**: the last button of the game is no place to be hurried, and the show after it is the best thing ever on this stream.
- **Expect**: nothing in the day a run publishes. Fans and the balance on the last receipt are a little higher.
- **What happened**: it did not hold. The floor was read after the fall, so interest went from 66 to 34 in 160 s and a third of
  the viewers left. Mended the same day, and a silence costs no fans there either: in silence till midnight interest stays at 65
  and viewers go from 98,000 to 106,000 (the fixture `ready`). And chat had used up its wish after 40 s and talked of other things
  for the next minute: `CHAT.shipShare` 0.85 -> 0.65 with 26 more lines, and about four sentences in ten want it out, all along.

## 2026-12-28: Streamer Mode, one asks at a time, and nothing runs out while a game has both hands

- **What**: one ask at a time (`CHAT.asksOpenMax` 3 -> gone), the next 4 to 8 s after the last closed (`askGap`; every 7 to 12 s
  before, `askEvery`). An ask missed or misread cost 1 point of interest (`missPoints`), a guest's line misread 1
  (`GUESTS_TUNING.misreadBump`): now a missed ask costs nothing and a misheard answer pays like any other. The chat factor went
  by the share of asks answered in the last minute, 0.8 + 0.3 x the share, 0.95 with none closed: now 1.05 for a minute after
  any answer, else 0.95 (`AUDIENCE.chatAnswered`, `chatQuiet`). For 30 s after the stream shows something new nobody demands
  anything but a bigger bet (`peaceSec`). An answer picked, or given with T, is on the air for its letters over 8 a second, 3 s
  at least. While a wave of Deadwatch or a playtest has the keys, the clocks of an ask, a rainbow name, a wrong turn (its job
  waits and costs nothing), a guest's line and a letter with one of its own stand still, and a name, a wrong turn or an Allow?
  comes only after it, 3 s apart for 15 s (`SENSES.apartSec`, `breatherSec`); an ask that has stood 20 s of it goes within 5 s after
  (`stoodSec`, `lastCallSec`); a turn or an Allow? still waiting when its pass ends
  is gone, and the pass lands whole.
- **Why**: the testers: "When I am shooting, five things want me at once and each is three keys away"; "The funniest answer
  to a question is the wrong one, and it costs me"; "Chat asked me 'did u sleep' five times in two days."
- **Expect**: whoever plays Deadwatch or tests much loses less to wrong turns he could not steer, and nobody who leaves chat
  alone sinks for it. Whoever answered nearly everything is a twentieth worse off.
- **Measured**: `streamer-season.ts 3 best,expert,keys,person,brute,weak 60`, the day each run publishes, with the climb of the
  entry below in it, and in brackets that entry's: best 5 5 5 (6 5 6), expert 6 6 7 (6 7 6), keys 8 8 8 (8 8 8), person 8 8 8
  (9 8 9), brute 10 11 11 (11 12 11), weak 10 10 9 (11 11 11).
- **What happened**: (pass at b1ce46bc, by hand) the best change of the batch. T in the middle of a wave, and chat quoting it
  back, was the joke of every day. By day 5 the questions of Deadwatch came round again.

## 2026-12-28: Big Cheese, the check of the climb put right

- **What**: a lean key still down after a fall cannot tip him for 1.5 s (`T.stale`, new). A slip lasts 1.7 s (2.0 to 2.2), out
  of the world 1.9 s (3.2), the drop 2.5 s, the well 2.6 s from the ramps, 3.4 s from the family, 4.8 s from the tower (3.3,
  3.7, 4.1; `CLOCK` in `roll/fall.ts`). The well throws him to x 142 (139). A suitcase shoves 2.7 (3.6), and after a fall none
  comes for 12 m (8). Who has just crossed a gap and falls stays beyond it. MOUSE GAME (1) has three steps that need a hop each, a beam that tilts both ways for 13 m, and a gap of
  3.3 m (2.8). The ramps begin with a kicker, a short run down and a jury of ducks, and their hill is half as long. The
  sliders of the Feel panel begin at speed 3 (2.5), jump 1.6 m (1.4) and a warning of 0.7 s (0.5): below that some gaps
  cannot be jumped. A fall is told by how deep it went, not by the height lost at its end: the short well is 6 m and no
  longer 1.
- **Why**: a check of the plain climb: who fought on through a fall fell again at once, 13 times in 48 s; the first course and
  the first hill of the ramps asked nothing.
- **Expect**: a beginner falls about as often as the plan wants and gets on. The first mouse build is a game.
- **Measured** (`roll.check.ts`, 100 seeds; the beginner answers 0.45 s late now, and fights on while he falls): median and falls,
  test 29 s and 1.3, beta 50 s and 2.1, full 79 s and 4.4 (the plan: 35 s and 1, 75 s and 2 to 3, 120 s and 3 to 4). A slip costs
  about 4 s, so four of them do not make 120 s out of 67. A run (`streamer-season.ts 3 ... 40`, the day each publishes, seeds 1
  to 3): best 5 5 5, expert 7 7 7, keys 8 8 8, person 8 9 8, brute 12 11 11, weak 11 11 10: within a day of the entry on a
  guest's arrival below.
- **What happened**: (pass at b1ce46bc, by hand) one fall a climb, a few metres each time, and none of them annoyed.

## 2026-12-28: Streamer Mode, the mouse gets its three courses, and climbs take longer

- **What**: the caps of the mouse's builds (`seconds` in `builds/ladder.ts`) are 60, 150 and 240 s (90 each). MOUSE GAME (1),
  the beta and 1.0 are three courses now (`roll/course.ts`): the bot is up in 20, 55 and 81 s (45 s for all three before), a
  person by hand in 65 to 99 s on the last. A fall weighs on stream what the climb says of it, 2 for a slip, 4 for the drop
  and the short well, 5 for the long ones, and no more by its metres (`FALLS`: 3, 4.5, 6 is gone); being thrown up the well
  by the canvas counts as a jump on the thunk of weight 4. The bots start a climb with half its cap left of the stream, not
  the whole cap and 10 s: most climbs are over in a third of it.
- **Why**: the plan of the whole game (`tasks/bigcheese.md`, 2026-12-28): nobody may be stopped short of the button.
- **Expect**: the last playtests take longer, about a minute each at the end of a run. More falls that chat goes wild for.
- **Measured** (`streamer-season.ts 3 best,expert,keys,person,brute,weak 40`, the day each run publishes, seeds 1 to 3, and the
  live seconds from the last point to publishing), against the same script on 56cc30cb:

  | Profile | Before | Now | Tail before | Tail now |
  |---|---|---|---|---|
  | best | 6, 5, 6 | 6, 5, 6 | 134, 59, 125 | 225, 74, 137 |
  | expert | 6, 7, 6 | 6, 7, 6 | 54, 104, 59 | 86, 118, 107 |
  | keys | 8, 8, 8 | 8, 8, 8 | 96, 54, 80 | 77, 132, 77 |
  | person | 8, 8, 9 | 9, 8, 9 | 57, 88, 212 | 415, 122, 297 |
  | brute | 11, 12, 12 | 11, 12, 11 | 54, 54, 128 | 116, 117, 74 |
  | weak | 11, 11, 11 | 11, 11, 11 | 59, 54, 59 | 127, 96, 139 |

  With the bots' old rule (the whole cap must fit into what is left of the stream) a person published a day or two later, 10, 9, 10:
  with 240 s the first two minutes of a stream were the only ones to start in. A player has no such rule: the Roblox window
  says that the stream ends before the cap, and starts the test all the same.
- **What happened**: (pass at b1ce46bc, by hand) the test course took 30 s, the beta 55 s, the whole Heap about 100 s of a
  stream, with one fall each. Interest held 60 to 70 through all three.

## 2026-12-28: Streamer Mode, a guest's arrival has chat to itself

- **What**: for 7 s after a guest drops in (`CHAT.arriveSec`) no ask, name, sub or donation comes, the asks that were open go without
  a cost, and while a guest waits for an answer no viewer asks for one. After a loud moment the next ask comes 3 s later and a
  rainbow name 8 s (`askAfterSec`, `nameAfterSec`; both at once). Donations and subs wait 10 s more after a big win's show.
- **Why**: the best lines about a guest ("WHY IS IT A HORSE") stood for less than half a second, in the six rows that the
  asks left chat.
- **Expect**: a day with a guest has a few asks fewer. Nothing for the pace.
- **Measured**: in one game with the four entries below and the letters (`streamer-season.ts 3 ... 40`, the day each run publishes,
  seeds 1 to 3): best 5 5 5, expert 6 7 6, keys 7 8 8, person 8 8 9, brute 12 11 11, weak 10 11 11. Each within a day of theirs.

## 2026-12-28: Streamer Mode, your own game is the star

- **What**: the first time a build's goal is reached, and when the last feature is tested, the green light comes on (cue
  `finish`): 15 s, worth what the other lights are. A new build reaches the stream with its title, once nothing on it would
  mind (`sim/systems/build/arrival.ts`), and not in the tick its points land: chat's interest in it, the mail that waits for
  it and the moment `tier` (always 5; it was 4 with the game off the stream) start then. A title lasts 5 s; a playtest's
  stamps take 0.6 s, 0.5 s each, and 5 s for their line, and a title waits for them.
- **Why**: eight testers (`units/mygame.md`): "My game got a whole new version and I nearly missed it."
- **Expect**: up to nine more lights a run, and with a face for them a little more interest around playtests.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the entry below): best 5 5 5 ->
  5 5 5, expert 6 6 6 -> 6 6 6, keys 8 8 8 -> 8 8 8, person 9 9 8 -> 8 8 8, brute 11 12 11 -> 11 11 11, weak 11 11 11 ->
  11 11 11. Before the light on the last feature, which comes after the last thing that takes time.
- **What happened**: (pass at b1ce46bc, by hand) the titles and stamps are what a day is remembered by. The title itself cost
  interest, 70 to 55 in four seconds: mended above.

## 2026-12-28: Streamer Mode, day 1 never works against you, and a face on keys that stays awake

- **What**: on keys the face reads bored after 30 seconds in which nothing was touched (`SENSES.asleepAfterSec`; it was ten
  seconds without `=` or `-`, whatever the hands did; before a camera it is still ten). Midnight waits up to ten seconds for a
  wave being fought in Deadwatch or a scene under a light (`CLOCK.overSec`, new). Day 1: "play a game" is learned at the first
  kill or the third ball, after 30 seconds at the latest (ten seconds of play); the next lesson comes 3, 13 and 9 seconds after
  the one before (4 each); after the last one's five seconds the day has 30 seconds left (90); the match cannot be lost while
  the lessons last, the first of the dead comes in where the player looks, and a silence costs no fans all day.
- **Why**: eight testers, 2026-12-28 (`units/firstday.md`): eaten while the lesson talked, and a face asleep in the middle of a
  fight. The big grin and the big rage are still what a face is paid for.
- **Expect**: a keys player who never presses `=` keeps a neutral face factor instead of the bored one. Day 1 a minute shorter
  for whoever does what it says. Deadwatch at midnight up to 2.7% more of a day.
- **Measured** (`streamer-season.ts 3 ... 60`, the day each run publishes, seeds 1 to 3, against the entry below): best
  5 5 5 -> 5 5 5, expert 6 7 6 -> 6 6 7, keys 8 8 8 -> 9 8 8, person 9 8 8 -> 10 10 8, brute 11 12 11 -> 11 11 11, weak 11 11 11 ->
  11 10 9. Over seeds 1 to 8 the person is out on day 8.6 on the mean, from 8.3, and keys on 8.1, from 8.0. Why, nobody has looked.
- **What happened**: (pass at b1ce46bc, by hand) day 1 closed with $62,900 and every lesson learned.

## 2026-12-28: Streamer Mode, fewer cards in chat, and sentences that stay

- **What**: a donation's card every 7 to 11 s (`CHAT.donoGapSec`, 1.5): the biggest of those that came, from $500 all of them; the
  others are paid and not told. It opens the moment to react to and rings, both of which the money did. A sub alert every 6 to
  10 s at most (`subAlertGapSec`, 1.2). Emotes wait when they would push out a sentence that came
  less than 2.3 s ago (`readSec`, `rows`). A loud moment is 2 s of wall in every 5 (`wall`). A playtest's goal has chat to
  itself for up to 6 s (`goalSec`).
- **Why**: a check, 2026-12-28: at 100,000 viewers 28 cards came in 25 s, most of them without a word, and the best lines about
  the cube of cheese were gone in 1.3 s.
- **Expect**: nothing for the pace. The same money.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the entry below): best 6 6
  5 -> 5 6 6, expert 7 6 6 -> 6 6 6, keys 7 8 8 -> 8 8 8, person 9 9 8 -> 9 9 8, brute 11 11 12 -> 11 11 11, weak 11 11 11
  -> 11 11 11.
- **What happened**: (pass at b1ce46bc, by hand) all of it could be read.

## 2026-12-28: Streamer Mode, a chat that can be read

- **What**: `CHAT.linesMax` 12 -> 3.5 lines a second, `viewersPerLine` 8,000 -> 36,000, a burst 5 to 12 lines -> 4 to 9, and at
  most two bursts at a time (four). New: three sentences a second at most (`sentencesPerSec`), each resting 90 s, 45 for
  Deadwatch's return. A sub alert stands for $200 to $340 of subs ($90 to $155): the same money, half the rows. While a big win,
  a match's end, a crash or ONESHOT plays, no new ask or rainbow name comes, and donations are told once it is over. An ask
  that comes round again is the one asked longest ago. Chat's words have dice of their own.
- **Why**: eight testers, 2026-12-28 (`units/crowd.md`): "Chat is six sentences on a loop". At 98,000 viewers a line was on the
  screen for a second.
- **Expect**: nothing for the pace. A few asks fewer in a day with big moments. Every seed plays out anew, because chat no
  longer draws from the game's dice.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the entry below): best 5 5 6 ->
  6 6 5, expert 6 6 7 -> 7 6 6, keys 8 8 8 -> 7 8 8, person 8 8 9 -> 9 9 8, brute 11 11 11 -> 11 11 12, weak 11 11 11 -> the same.
- **What happened**: (pass at b1ce46bc, by hand) every line could be read; the ones about a misheard answer were too many
  (above).

## 2026-12-28: Streamer Mode, Claude says nothing twice

- **What**: a line of the log every 2.6 to 5.4 s, was 1.4 to 2.8 (`AGENTS.lineGap`). A prompt whose feature is finished goes on
  with the next one; before, the points went there and the terminal kept the old name. With the risk word gone from the
  receipt, `BUILD.riskLow` and `riskMedium` are too. Fast and Regular switched again within 60 s (`AGENTS.switchSec`) say nothing.
- **Why**: the same joke came round for the third time (testers, `units/voice.md`), and nobody can read a line in two seconds.
- **Expect**: nothing for the pace.
- **Measured** (`streamer-season.ts 3 ... 60`, the day each run publishes, seeds 1 to 3, against the entry below): best 5 5 5 ->
  5 5 5, expert 6 6 6 -> 6 7 6, keys 8 8 8 -> 8 8 8, person 9 9 8 -> 9 8 8, brute 11 12 11 -> 11 12 11, weak 11 11 11 -> 11 11 11.
- **What happened**: (pass at b1ce46bc, by hand) true to the end of nine days, but for one crash text seen twice.

## 2026-12-28: Streamer Mode, chat judges you fairly

- **What**: in Deadwatch a hit takes three off the count of stray shots (`HIT_PAYS`, was 1) and a hit in the head all of it;
  whoever hit in the last 5 seconds is playing (`HIT_SEC`, new); the count is empty each morning. A hit keeps the count to the
  end of a dead stream from running for 5 seconds (`AUDIENCE.hitHoldSec`, new). A match's ending is worth the best play there
  is when it is won and half marks when it is lost (`DEADWATCH.endingPerf`, 1 and 0.5), where it kept the reading of the
  seconds before it, nothing after a death. Every stream holds its opening interest for 10 seconds (`AUDIENCE.openHoldSec`; day
  2 has its 40). What a guest lifts, code at 2.6 and a fifth more viewers, goes down over 20 seconds after the goodbye
  (`AUDIENCE.guestsGlideSec`, was at once), and interest follows it as slowly as on day 2 (`easeSlow`, `easeSec`).
- **Why**: eight testers, 2026-12-28 (`units/fair.md`): headshots called autopilot, YOU LOSE took interest from 61 to 6 and
  viewers from 58,000 to 35,000, day 3 opened at -2.9 a second, and a cliff when the guest goes.
- **Expect**: poor aim is no longer punished as no aim. Whoever only waves the mouse and clicks still reads as autopilot two
  thirds of the time (was nearly always: a lucky head buys him some seconds). A lost match with a furious face gains interest,
  with no face it costs about ten points and no viewers. A day with a guest pays a little more.
- **Measured** (`streamer-season.ts 3 ... 60`, the day each run publishes, seeds 1 to 3): best 5 5 6 -> 5 5 5, expert 6 6 7 ->
  6 7 7, keys 8 8 8 -> 8 8 8, person 8 8 9 -> 8 9 8, brute 11 11 11 -> 12 11 11, weak 11 11 11 -> 11 11 9. The weak one lives
  from guest to guest, so he gains most; over seeds 1 to 8 he is out on day 10.6 on the mean, from 11.0.
  In one game with the four branches below (`3 ... 40`): best 5 6 5, expert 6 6 6, keys 8 8 8, person 8 9 8, brute 11 11 11, weak
  11 11 11, each within a day of what they were there.
- **What happened**: (pass at b1ce46bc, by hand) nothing unfair seen in seven days of Deadwatch, but for "Chat is tired of
  Deadwatch" beside "Chat misses it": mended.

## 2026-12-28: Streamer Mode, every letter you answer does something

- **What**: `INBOX.weights` notice 12 -> 5, bill 9 -> 4, spam 5 -> 2: together 13 letters of 100 where they were 26. Enter writes
  a reply out, so a sponsor is accepted with two presses (a letter pressed for every three of the reply, 10 to 14, before).
  A reply to a fan, a hater or a notice brings its writer into chat 7 to 16 seconds later (`INBOX.turnsUpSec`), and nothing else.
  Claiming what the clips earned brings 8% more viewers over 25 seconds.
- **Why**: testers, 2026-12-28 (`units/mail.md`): "Answering most mail and typing long prompts is work for nothing."
- **Expect**: more of what comes is an offer, a fan or a trap, and mail brings somewhat more money: the other kinds come
  15% more often. Nothing for the pace.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the entry below): best 5 5 5 ->
  5 5 5, expert 6 6 6 -> 6 7 6, keys 8 8 8 -> 8 8 8, person 9 9 8 -> 8 8 8, brute 11 12 11 -> 12 12 11, weak 11 11 11 -> 10 11 11.
  Of 108 letters in 27 days of `person`, notices, bills and spam were 25 in 100 before and are 12.
- **What happened**: (pass at b1ce46bc, by hand) eight letters a day are more than a player opens; four to eight were left each
  night. The money in them saved a broke day 5.

## 2026-12-28: Streamer Mode, the four branches in one game

- **What**: no number turned. The repairs of the mouse's ladder (a car playtest ends as the mouse arrives, terminals spread
  over what is open, chat meets a new build after the playtest) now run on the new desk with the small things below. A
  donation's message waits until two thirds of the others of its size have come.
- **Why**: one game to play.
- **Expect**: nothing for the pace.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the entry below; before the
  guests and the held donations came in): best 5 5 6 -> 5 5 5, expert 6 6 7 -> 6 6 6, keys 8 8 8 -> 8 8 8, person 8 8 9 -> 9 9 8,
  brute 11 11 11 -> 11 12 11, weak 11 11 11 -> 11 11 11.
- **What happened**:

## 2026-12-28: Streamer Mode, the new desk and the mouse in one game, and small things the testers asked for

- **What**: the two entries below, merged. The milestone bonus has no clock of 60 seconds, it is due by midnight like other
  mail. A call-out (T) counts while Claude Auto-Spin drops the balls. An idle terminal keeps its suggestion while the feature
  still needs work, Enter works on what it says, and two idle terminals suggest different features. The clip of the day needs
  no reaction. The rate beside the money leaves out what is bought once.
- **Why**: eight testers, 2026-12-28 (`units/README.md`, "Small things").
- **Expect**: nothing for the pace.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3, against the mouse's entry): best 5 6 5 ->
  5 5 6, expert 6 6 6 -> 6 6 7, keys 8 8 8 -> 8 8 8, person 8 9 9 -> 8 8 9, brute 12 11 11 -> 11 11 11, weak 12 11 10 -> 11 11 11.
- **What happened**:

## 2026-12-27: Streamer Mode, the mouse: nine tiers, and the car games deleted on the way

- **What**: `TIERS` is nine, at 0, 300, 700, 1,200, 2,000, 3,000, 4,700, 7,200 and 10,000 points (seven, at 0, 300, 1,000, 2,500,
  4,500, 7,000 and 10,000), and `FEATURES` sixteen. `AGENTS.pointsPerSec` has an entry for each at the speeds the old tiers had
  at the same points: 1.25, 1.25, 1.25, 1.5, 1.5, 2, 2.25, 2.5, 2.5. At 4,700 points what was left to build of the car games
  counts as built, their bugs close, and publishing needs the eight stamps of the mouse's features, not fifteen. A mail that
  waited for a tier waits for the one at the same points; the milestone bonus pays from tier 4 (`minTier`), five times a run as
  before. New moments in a playtest: a fall weighs 2 to 5 by its metres (`FALLS` in `builds/mouse.ts`: 3, 4.5, 6) and lifts
  interest by that at once, a save 2, a jump on the thunk 3. With every open feature taken, a terminal goes to the one the
  fewest others are on (before: they all went to the first). Chat's interest in a new build starts once the playtest of the
  old one is over.
- **Why**: (user, 2026-12-27) "let's make the final game like that; we can keep the car games as a prototype".
- **Expect**: a new build to show nearly every day. The same day to publish, once the mouse has its bugs: today its engine
  shows three of the sixteen, so the last playtests find nothing and a run ends up to a day sooner.
- **Measured** (`streamer-season.ts`, seeds 1 to 3, the day published; the tail is live seconds from the last point to
  publishing):

  | Profile | Before | Now | With all sixteen bugs on |
  |---|---|---|---|
  | best | 6, 6, 6 | 5, 6, 5 | 6, 6, 6 |
  | expert | 6, 7, 7 | 6, 6, 7 | 7, 7, 6 |
  | keys | 8, 8, 8 | 8, 8, 8 | 8, 8, 9 |
  | person | 9, 9, 9 | 8, 9, 9 | 9, 9, 9 |
  | brute | 11, 11, 11 | 12, 11, 11 | 12, 12, 12 |
  | weak | 12, 11, 12 | 12, 11, 11 | 11, 11, 11 |
  | tail | 259-773 s | 51-319 s | 128-410 s |

  The third column is the proof that the missing bugs are the whole of it (every bug declared, counted as on screen while it
  is on), so no number was turned to make up for them.
- **What happened**:

## 2026-12-27: Streamer Mode, the shares of the new desk

- **What**: the desk is no longer a grid with a frame on it. One thing has all of the stream, or two have half and half or two
  thirds and a third, so a source's share is 1, 0.67, 0.5 or 0.33. `AUDIENCE.otherValue` (0, a window too small to watch) and
  `AUDIENCE.faceHidden` (0.75, a face off the stream) are gone: neither can happen. Layout 3 is a game at 0.67 and code at 0.33
  (it was the build 0.63, Gacha 0.16, code 0.21).
- **Why**: the new desk (`docs/STREAMER.md`, "The desk"). No value was turned to change the pace.
- **Expect**: nothing for a player who fills the stream or halves it. Layout 3 is worth a little more: nothing in it is too small.
- **Measured** (`streamer-season.ts 3 ... 40`, the day each run publishes, seeds 1 to 3): best 6 6 6 -> 6 6 5, expert 6 7 7 -> 6 7 6,
  average 9 10 10 -> 9 9 9, keys 8 8 8 -> 8 8 8, weak 12 11 12 -> 12 12 11. `nocode`, `silent` and `absent` publish by day 40 in
  neither.
- **What happened**:

## 2026-12-27: Civilatum, a Patreon

- **What**: two researches at Closed Beta. Patreon Page ($60, 45 units) pays $12 a night. Boost My Patreon ($160, 90 units) lets
  Claude rewrite the page, and any page it wrote pays $100 a night; putting the old one back pays $12
  (`PROJECT_TUNING.patreonPlain`). For scale: the Early Access Page is $350 and 138 units for $200 a night.
- **Why**: (user, 2026-12-27) "Do you have any way to increase your income? Maybe, like, when your game reaches the stage where
  you'll need money to run more parallel accounts, you can set up a Patreon". Closed Beta is that stage: agents burn five times
  the usage, and the usage the players hold goes from 1,600 a day to over 5,000 in three days.
- **Expect**: a cheap early choice at Closed Beta that pays for about four more Max 20x accounts. Not a sooner win.
- **Measured** (24 seeds, 25 days, bought as soon as it unlocks): the average player has the page on day 5 and the boost on day 6
  to 7, holds $27 to $93 more on days 6 to 8, and wins on day 13 (12-13; it was 12, 11-16). The expert has both by day 5, holds $51
  to $119 more on days 5 to 8, and wins on day 9 as before. In their own build orders neither gets to it, or to any other
  revenue research, before they win. The beginner wins 17 of 24 (was 16).
- **What happened**:

## 2026-12-22: Civilatum, a pile when you come back, meetings that count, and answers that are only fine

- **What**: `WORK.pile` is new: mail and chat come at 0.4 of their pace while you are at the work laptop, 1.8 while you are not. A
  skipped meeting -2.5 -> -8 (still -2.5 on day 1), a missed callout -2 -> -4, and the phone says so ten minutes before one. Chat:
  69 questions regraded from right or wrong to 109 right, 85 fine (0) and 74 wrong; 3 to 5 answers each; a wrong one -1.5 -> -6.
- **Why**: (user, 2026-12-22) "if you're checking in hourly then you *should* be coming back to some backlog. If you check in less
  frequently you get more backlog!"; "I trust that 'being in office for meetings' is still a thing?" (somebody who never joined
  one sat at 99); "if it's something reasonable either make it correct or neutral".
- **Expect**: a small rush each time you sit down, bigger the longer you were gone, and a quiet desk once it is cleared.
- **Measured** (`pace.ts`, 10 seeds; average hands / the beginner's):

  | Looks in every | Waiting when back | Of it late | Seconds to clear | Performance |
  |---|---|---|---|---|
  | hour | 2.7 / 2.7 (was 1.8 / 1.9) | 0 / 0 | 11 / 24 (was 8 / 21) | 98-100 / 93-99, over 14 days |
  | 2 hours | 4.9 / 5.0 (was 3.4 / 3.7) | 0.3 / 0.3 | 19 / 36 | 98-100 / 90-98 |
  | 4 hours | 6.8 / 8.2 (was 5.0 / 7.1) | 1.2 / 2.0 | 27 / 59 | 98-99 / 67-83 |
  | hour, but joins no meeting | 3.1 / 3.2 | 0 / 0 | 14 / 30 | 93-96 / 45-76, HR in 5 of 10 |

  Whole games (12 seeds, 25 days): the expert wins on day 8.8 (was 9.0), the average player on 12.3 (was 11.8), both at 99-100. The
  beginner ends day 1 at 56 (was 58), is at 70 on days 2-3 (was 75), then at 96 and 99, and wins 7 of 12. Without the easy first
  day it was 45 and 65. Nine to five, office / Claude: average 33/60, 35/54, 38/53, 47/43 (was 26/67, 30/60, 33/58, 39/51).
- **Found**: the office upgrades buy time away, not a sooner win. Owned from the first minute (96 seeds, 8 days): somebody who looks
  in every hour averages 97 to 99 with or without them; the beginner's hands, gone four hours at a time, average 61 with none, 86
  with the Mouse Jiggler alone, 78 with the other six and 95 with all seven. Auto-reply and the deputy leave the pile as it was:
  they answer only what has run out. This entry first said six of them were not worth their price, because buying them first moved
  the win from day 12.1 to 14.8. That measured the wrong thing: the average bot is back at the work laptop 9 times a workday, after
  30 in-game minutes, and the expert 14 times, so nothing is left to run out.
- **What happened**: they stay as they are (user, 2026-12-23): "Totally fine to have these upgrades. Not every player wants to be
  locked into the office; ... these seem quite powerful and the main rason not being used is because the agent doesn't care about
  QOL and will happily bop, bop, bop from the laptop to the computer all day".

## 2026-12-22: Civilatum, the pressure is the office, and its emergencies stay rare

- **What**: nothing the public does takes job security any more. Gone: the drain of 0.01 a second a heat stage, the letter's hit, and
  heat for being at home more than twice as long as at work. The letter at heat 100 is four questions to answer
  (`WORK.letter`): a slip costs 8, done earns 4 (10 without a slip) and 25 less heat, and from five hours on it costs 0.15 a
  second until it is answered. Heat a visible unit stays 0.05: it only decides how soon that comes. Security alarms still come
  6% faster a day, but never by more than 30% (`INCIDENT_TUNING.maxDailySpeedup`). New measures: the bot card's `nine to five`
  line and `scripts/balance/pace.ts` say how much of the workday goes to the office and to Claude.
- **Why**: (user, 2026-12-22) "balancing their game and their work is the entire point! If the public notices them working on their
  game during work hours ... and you get dinged simply because you're working on your game that feels like punishing the player";
  "the letter should cost you a *lot* if you fail to respond properly ... it'll penalize you until you do"; "A better question
  might be how much time is the sample player spending in office vs. on claude"; "and I do like the infrequent office
  emergencies!" The drain took 4 to 5 points a day off the average player, more than the office did. Alarms had no cap: 4 to 5
  on day 2, over 8 by day 20.
- **Measured** (12 seeds; share of nine to five in the office / on Claude; before is `de904d08`, the morning of 2026-12-22):

  | Player | Day 1 | Days 2-3 | Days 4-8 | Day 9 on |
  |---|---|---|---|---|
  | Average, before | 36 / 58 | 44 / 45 | 58 / 33 | 76 / 15 |
  | Average, now | 26 / 67 | 30 / 60 | 33 / 58 | 39 / 51 |
  | Beginner, before | 47 / 47 | 77 / 14 | 83 / 10 | 85 / 9 |
  | Beginner, now | 41 / 55 | 53 / 37 | 47 / 45 | 49 / 43 |
  | Expert, before | 34 / 56 | 37 / 47 | 50 / 37 | 63 / 24 |
  | Expert, now | 22 / 67 | 26 / 59 | 30 / 57 | 34 / 51 |

  Looking in every hour: never under 95 on any of 14 days with the beginner's hands or the average player's (10 seeds).
  Letters: a player who never researches stealth meets 1.3 a game, the first around day 9; one who researches it first meets
  none, and wins a day later for it. Scripted players answer every one: the average makes 1.3 slips, the expert 0.1.
- **Tried and left out**: 0.3 a second while Away, not 0.2. It costs nobody who looks in within 90 minutes, but
  `two-sittings-average` already meets HR in every game and is fired in 12 of 16; with it, 15.
- **What happened**:

## 2026-12-22: Streamer Mode, after the balance pass: a second terminal on day 3, and guests who pay by the channel

- **What**: a second terminal opens by itself as day 3 goes live (`AGENTS.secondOnDay` 3), if the player has not opened one. A
  guest's credit is $20,000 times the root of fans / 40,000, never more than all of it (`guests/index.ts startVisit`).
- **Why**: the pass found the ordinary player with 4 to 5 days of income in hand and one terminal to the end, because nothing
  tells them of the +; and a stream that is silent, faceless and only types prompts publishing "On time", living off guests.
- **Expect** (the pass tried both, with two terminals from day 2): average, day 12.7 -> 8.7, a day later with the second one on
  day 3; the silent one that only prompts, 15.0 -> 20.7; everybody else within half a day. From the floor, a channel that stays
  silent takes about 62 days, not 28; a beginner climbing back 23, not 22.
- **Measured** (`streamer-money.ts` 4201-4203, faces on): average day 12.7 -> 9.3 with 2.2 days of income left (was 7.9);
  beginner 12.3 -> 12.7; weak 10.3 -> 10.7; `quiet`, the silent one that only prompts, 15.0 -> 21.7.
- **Left alone**: Claude's price rising with his speed (the pass's third idea). It would tighten money for the best players and
  slow the weak and the beginner by two to three days.
- **What happened**:

## 2026-12-22: Streamer Mode, a crash and ONESHOT

- **What**: new (`AGENTS` in `agents/tuning.ts`). A wrong turn nobody caught takes its terminal down half the time
  (`crashChance`), a risky command that blows up always; three prompts in a row with nothing gone wrong are a ONESHOT
  (`oneshotAfter`). Each has the terminal and the light for 15 s (`sceneSec`), at least 100 s apart (`sceneGapSec`). A crashed
  terminal does no work and costs nothing.
- **Why**: (user, 2026-12-22) "your system can crash with an error message that taunts you; if you do enough good prompts in a
  row or something you can get an animation of the little claude code guy blowing smoke off his gun".
- **Measured** (8 days, 3 seeds): a day of coding brings the expert 0.85 crashes and 1.0 ONESHOTs, the average player 0.8 and
  0.5, the weak one 0.95 and 0.2.

## 2026-12-22: Civilatum, the letter from Congress matters

- **What**: public commits heat 0.035 -> 0.05 a unit (`JOB_TUNING.commitHeatPerUnit`), and the letter at heat 100 costs 40 job
  security, not 25 (`congressSecurity`).
- **Why**: the balance pass on the easier workday: anybody who looks in at work every hour or so sat at 95 or more on nearly
  every night from day 3, and heat, the one pressure left, cost about 5 points a day. (user, 2026-12-22) "as a game it works
  better if there is somebody who can put you under pressure so it's not just like a Claude Code simulator."
- **Expect** (the pass tried it, 24 seeds): the first letter around day 7 to 8, so the first week stays easy. The average player
  gets 1.3 letters a game, has a worst night of 66 (was 97) and wins on day 12.3 (12.1); the expert wins on day 9.4 (9.0); the
  laziest plan gets 3.3 letters; the beginner still wins 21 of 24. What the owner asked of the workday (`scripts/balance/pace.ts`)
  stays within 2 points; being gone 10 to 3 every day gets harsher.
- **What happened**: taken back the same day. (user, 2026-12-22) "I would like the pressure in civilatum to stay primarily from
  the office. If you are being dilligent and checking in every hour then, yes, your performance should be near 100!" While it
  was in, whoever looked in every 90 minutes lost more to the public than to the office and ended day 6 lower (89) than
  whoever looked in every four hours (99).

## 2026-12-22: Deadwatch, a match that is won or lost

- **What**: rounds without end -> matches (`MATCH` in `src/streamer/deadwatch/engine.ts`): three rounds win one, five times
  down in one round loses it, each win in a row starts the next match two rounds further on, and a 15-second ending plays
  with the match's clock stopped. A match's first round with no streak is a step easier than round 1 was (4 of the dead,
  not 6). Getting up again now hurts the nearest of the dead by 100 (`BLAST_HURTS`), which drops a walker or a runner. A
  match goes on over the days, where each day dealt a new one. The hands' perf (`DEADWATCH_PERF`), old -> new: careless
  0.14 -> 0.13, ordinary 0.29 -> 0.28, good 0.32 -> 0.30, practised 0.49 -> 0.47, sharp 0.77 -> 0.74, pro 0.82 -> 0.78.
- **Why**: (user, 2026-12-22) "Deadwatch it's winning a Victory Royale or some key match", and the "you lose" that goes with
  it. Without the easier start and the blast, the careless hand lost every first match, down six times in round 1.
- **Expect**: of 24 seeds, the careless hand wins its first match 3 times in 4 and mostly loses the next; ordinary and good
  hands win three or four and then lose one; practised about five; sharp and pro seldom lose. A match takes an ordinary
  hand 145 s at first and 220 s on average, the 15 s after it not counted. The light at each ending is a new swing in
  interest: about +26 for the right face held through it, -10 for no face, -32 for the wrong one (`LIGHTS`), and the
  season's scripts that pull no face now pay that -10 once a match.
- **What happened**: (pass at b47bda25) as expected. The careless hand won 35 of 48 first matches; in two stream days
  it wins about two and loses two or three, the ordinary and the good hand win three, the pro six and loses none. On
  the page YOU LOSE with the angry face held took interest from 42 to 66.

## 2026-12-22: Streamer Mode, clicking at nobody in Deadwatch

- **What**: spraying is judged on a running count of shots gone astray (`SPRAY_ASTRAY` 8 and `ASTRAY_MOST` 10 in
  `deadwatch/report.ts` and `engine.ts`; a shot at nobody with somebody there +1, a near miss -0.25, a hit -1) and
  no longer on the shots of the last 8 seconds (under 30% of 6 near anyone, under 18% hits of 10, or 12 while spinning).
  `SHOT_OWED_SEC` 7 -> 8: how long there may be somebody to shoot without a shot.
- **Why**: a mouse waved about with a click a second read as play all the time and held chat almost as well as a careless
  hand: interest 54 against 58 after 300 s, talking. And an honest hand with seven of the dead on it once fell without
  firing for 7.2 s, and read as autopilot.
- **Expect**: the same waver goes to 0, as if nobody sat there. The six hands score what they scored to the digit. Somebody
  who sprayed and starts to aim is let go after two to four good shots (6 s for an ordinary hand, 13 s for a careless one).
- **What happened**: (pass at b47bda25) nothing that moves a run. The waver itself was not played again.

## 2026-12-22: Streamer Mode, Gacha Gamblor's big win turns the green light on

- **What**: new. A Legendary or a Jackpot starts a 15 s show with the green light (`BIG_WIN_SEC` 15); the next Legendary's
  waits 120 s after one ends (`REST_SEC`), the Jackpot never waits. While one plays the machine reads as a ball a second
  at least (`GACHA.bigWinRate` 1).
- **Why**: (user, 2026-12-22) "Gamblor is easy; there's a ~15-second long big win animation". At a ball a second a
  Legendary lands about every 110 s, and a show that never stops is no event. Without the rate, chat called the machine
  idle while it rained coins, because his hands were off it.
- **Expect**: a show or two in a stream spent at the machine. By the light's own numbers a happy face through it is worth
  up to 26 interest, no face costs about 10, and a furious one about 33. Bots make no faces, so their Gacha days read a
  little worse than before.
- **What happened**: (pass at b47bda25) two big wins seen on the page took interest from 26 to 44 and from 22 to 51,
  with the right face for most of it. The right face at every light (`streamer-players.ts` `reactions`) is worth about
  a tenth more income (beginner $23k -> $25k a day, average $90k -> $103k), a third more to the weak player, and no
  publishing day but the weak one's (11.8 -> 10.5).

## 2026-12-22: Streamer Mode, the harness is gone and day 1 has no code

- **What**: one Claude a prompt, no cards, cap, caching or shop. `AGENTS.pointsPerSec` 1.5 -> 1.25, 1.25, 1.5, 2, 2.25, 2.5, 2.5 by the build reached; `workerSec` is `costPerSec`, still $72. `CLOCK.earlyBy` 7 -> 8, `lateFrom` 17 -> 18.
- **Why**: (user, 2026-12-22) "yeah just drop the socketable harness thing", and "for the first day you aren't vibecoding at all". The straps and cards were what sped a run up, so Claude gets quicker by itself with every playable build.
- **Expect**: about the same days. `streamer-money.ts`, seeds 4201 to 4204, before -> after: expert 6.0 -> 6.5, keys 8.0 -> 8.0, average 12.5 -> 13.0, beginner 13.3 -> 12.8, weak 16.3 -> 11.5. Money stops only the weak and the beginner now; the others end with days of income in hand.
- **What happened**: (pass at b47bda25) the days held (seeds 4201 to 4204, fa48225a -> now, with faces: beginner 13.3
  -> 12.3, average 12.5 -> 12.8, person 9.8 -> 9.0, keys 8.8 -> 8.3, expert 6.3 -> 6.5, best 6.0 -> 6.3, weak 16.0 ->
  10.5). Two things nobody expected. Terminals became the one big lever, and they are free: the average player with a
  second one publishes on day 8.7, not 12.7. And a player who only prompts, silent and faceless before 2,000 fans,
  went from day 26 to day 15 on the guests' credit.

## 2026-12-22: Civilatum, a workday with room in it

- **What** (`WORK` in `work/tuning.ts` unless named): mail every 19-35 -> 28-46 s, its clocks 65/90/120 -> 120/160/200 s, a
  right answer +0.3-0.9 -> +1-3; chat every 42-75 -> 58-96 s, 21/26/31 -> 60/80/100 s to answer, +0.25-0.75 -> +1-2.5, the
  first of the day after 45 s (was 16); a meeting rings 20 s (was 12), no earlier than 10:30, with one or two callouts (was
  one to three) of 12 s (was 7), +0.25-0.75 -> +1-2.5; growth 15% a day to 3x -> 5% to 1.5x; Away after 45 s (was 25,
  `BASE_MODS.awayGraceSec`), and then chat comes 3x as fast (was 1.5x) and mail 2.5x (was 1x). The breach
  (`INCIDENT_TUNING`): a probe every 28-45 -> 48-78 s, 22 -> 60 s before it falls, 20% -> 6% faster a day, a fallen system
  adds 0.1 a second (was 0.07).
- **Why**: (user, 2026-12-22) "it felt super overwhelming! it needs to be at a pace where you *can* get away with sneaking off
  to vibecode or for lunch. ... when you come back to your desk it *absolutely* should feel like everything is on fire but
  that's because it's been building up for a long time. with normal play if you're sitting at your work desk the whole day it
  shouldn't be *that* hard to get to 100 work performance."
- **Measured** (`scripts/balance/pace.ts`, the beginner's hands with nothing learned, 16 seeds; job security at the end of days
  1, 2 and 4, from 80):

  | The day | Before | Now |
  |---|---|---|
  | At the desk all day | 78, 74, 60 | 93, 98, 99 |
  | Lunch, an hour | 75, 68, 41 | 93, 98, 99 |
  | Two trips of 90 minutes | 68, 48, 42 | 93, 99, 99 |
  | Two trips of 150 minutes | not measured | 84, 82, 75 |
  | Gone 10 to 3 | 23, 9, fired; back to 7 things waiting | 43, 25, 18; back to 14 |
  | Never at work | 21, fired | 22, fired |

  At the desk that player had something waiting 76% of the time before, 53% now; the average player 42% before, 28% now.
- **Expect**: the job stops being a threat to anybody who looks in every hour or so, and the internet (heat) becomes the
  bigger one for whoever lives at the home laptop. The expert still wins on day 9, the average player on day 12.5 (was 14),
  the novice is no longer fired by day 34 at the latest, and the beginner who learns now wins, around day 25 (was: no wins
  in 40 days).
- **What happened** (balance pass, played at b47bda25; 24 seeds unless said): the four things asked for hold. The price is
  that the office asks nothing of anybody who looks in every hour and a half. Nights from day 3 at 95 or more: the average
  player 50% -> 100%, the beginner who learns 6% -> 95%, the expert 85% -> 98% (12 seeds). Nobody who keeps looking in is
  fired. HR: the novice 12 of 12 -> 0 of 24, the beginner 10 of 12 -> 1 of 24. The office still bites whoever stays away
  longer: `two-sittings-average` (an hour at 11:30, an hour at 3:00) is fired in 15 of 24 and meets HR in all, and with the
  mouse jiggler bought first in none and in 1. To a player who does look in, office research was not worth buying before
  either: with none of the seven (jiggler, auto-reply, notetaker, deputy, SOC playbook, phish filter, cross-laptop alerts)
  the average player wins on day 11.3 instead of 12.1 (before the change 13.6 instead of 14.4). Heat shows on day 2 and is announced in four steps, but costs
  about 5 a day against a right answer's 1 to 3, and a letter (-25) reaches 1 expert in 12 and no average player.

## 2026-12-22: Civilatum, the plan's goals, her second meeting and the probation

- **What**: the three changes at 10 points each and the deadline of the entry below are gone. HR asks for three goals, a
  share each (`plan.need` 0.75), and looks at them from five o'clock on the day of her call, once there is enough of one to
  say (`plan.enough`: half a workday, 5 emails, 2 meetings, 5 calls on mail and chat). One on track holds `plan.hold` 10 points
  (8 was tried first), which go when it falls off. Exactly three days after her call, 40 passes and less is fired; what
  the goals hold then is kept, and there are none on the seven nights of probation (`plan.reviewDays`, `plan.probationDays`),
  each of which has to end above 20. Up to her second meeting what is left undone takes nothing from somebody who looks
  in at work at least every 90 seconds (`plan.goneSec`); from anybody else it takes what it always did. Two plans a run
  (`plan.count`), the third call fires. 0 fires at any time. The jump from 8 to 10: two goals on track are then the
  twenty points from the line to 40, whatever else the days bring.
- **Why**: (user, 2026-12-22) "be on time to 75% of your meetings. respond to 75% of your emails within 3 business hours. Be
  available at least 75% of the workday ... If you're on track to complete it, then you get the points and you immediately
  lose them again when you're off track." And: "if you're just sitting on your work computer and not vibe coding, you get
  kind of bored", "they are flicking back to their work computer every minute or so and they're responding to emails, how
  do you dig yourself out of a hole?" At `hold` 8, and with only the goals' own misses spared, the player who looks in
  once a minute passed 0 of 105 second meetings.
- **Expect**: somebody who does the job and nothing else passes with room to spare. Somebody who looks in once a minute and
  answers what is there passes more often than not. Nobody at work for three hours on a plan is fired that afternoon, with
  two texts first. After the second meeting everything counts again, so the week after it is harder than the three days.

  `scripts/balance/beginner.ts 60`, 120 seeds, 25 days. Two new players, each of whom wastes day 1: `desk` then sits at
  work and does nothing else, `looks-in` then goes there once a minute for ten to twenty seconds.

  | Player | Fired | Second meetings passed | |
  |---|---|---|---|
  | desk | 0% | 120 of 120, at 82 (median) | its hands are busy 41% of the workday (6 seeds) |
  | looks-in | 77%, the rest lost to the breach | 58 of 91, at 43 to 46: 32 of 32 with all three goals met, 24 of 29 with two, 2 of 22 with one, 0 of 8 with none | nobody sees the probation through: at 20 seconds a minute the work of day 5 and later is too much for it |
  | beginner, who learns | 12% | 96 of 97 | 87 of the 120 games had a plan |
  | the same hands, never learning | 87%, the rest lost to the breach | 32 of 68 | all gone by day 7 |
  | novice | 37% (98% before) | 183 of 183 | 38 fired on probation, one by the third call |
  | slacker | 100% | none held | on day 2, before her second meeting |
  | afk | 0%, all lost to the breach | none held | |
  | average, expert | 0% | never on a plan | won on day 14 and 9, as before |
  | burner | 0% | 120 of 120 | won on day 9.4 on average, the expert on day 9.2; dropping work again on probation costs it another day or the breach |

  A look at work of up to 25 seconds instead of 20 passes 61 of 64 second meetings, up to 30 seconds 71 of 72 (measured at
  `hold` 8, before the goals waited for her first look).

  **What is left.** The one that never learns passes nearly half of the second meetings it gets to, and is gone by day 7
  all the same. If that is too kind, `hold` 9 is the first thing to try.
- **What happened** (balance pass at b47bda25, after the easier workday above, which decides most of it): `looks-in`, fired
  or breached in 12 of 12 the commit before, now passes and wins 12 of 12, on day 13. `desk` passes every time, as before. The burner
  still gains nothing: day 9.1, the expert 9.0. The one that never learns is fired in 12 of 24, not nearly always.

## 2026-12-22: Civilatum, the improvement plan as a call, a deadline and changes

- **What**: at 20 job security the fall stops and HR waits; nothing takes the job lower until you call in, by the next
  morning at the latest (`job/plan.ts`). After the call: three changes, 10 points each the moment one is made
  (`JOB_TUNING.plan.boost`, new; 6 was tried first), 40 by 5 PM four days on, three for a second plan (`plan.days` [4, 3],
  new; [3, 2] first), no third. What each change takes (`plan.need`, new): four in-game hours without showing as Away, 8
  emails, 4 chat messages, 2 meetings, 5 right calls in a row, 3 break-ins stopped. Your boss rings when you lose 15 in 75 s
  of play (`bossCall`, new), once a day, three times a run. No other number moved.
- **Why**: (user, 2026-12-22) "they have a compressed time frame to make discrete changes and then it boosts them if they
  succeed. To survive the pip they actually have to get their work performance up from 20 to 40. ... It absolutely should
  force a restart". And before that: "it does have to be built around somebody who's a noob being able to try, make
  mistakes, and still recover." The beginner who learns was fired in 48% of runs.
- **Expect**: two changes made are the twenty points if you otherwise hold your ground, and the third is room for a
  mistake. A plan lasts about a day for somebody who does what she asks. Whoever changes nothing is fired as before. A
  good player never meets any of it.

  `scripts/balance/beginner.ts 60`, 120 seeds, 25 days, before and after. The scripted beginner changed with the rules (it
  listens on calls, and stays at work until 60 job security, where the job's tips stop, not 40), so its row is both:

  | Player | Fired before | Fired now | |
  |---|---|---|---|
  | beginner, who learns | 48% | 25% | 28% of games had no plan; 93 of 119 plans passed, in a day (median) |
  | the same hands, never learning | 100% | 100% | on day 3 both times; one plan of 121 passed |
  | novice | 99% | 98% | on day 14 to 16, not 8 to 10: it passes most plans, and more than half fall to 20 a third time |
  | slacker | 100% | 100% | on day 2 both times |
  | afk | 88%, the rest lost to the breach | 0%, all lost to the breach | on day 3 both times |
  | average, expert | 0% | 0% | never on a plan; won on day 14 and 9, as before |
  | burner, new: the expert, burning the job down to both plans for the free time | - | 0% | won on day 10, a day after the expert; a third of its runs lost to the breach |

  The beginner by days and boost, one sweep on the final code (220 seeds, twenty of them counted twice, so 3 points either
  way is noise):

  | days, boost | [3, 2], 6 | [3, 2], 8 | [4, 3], 8 | [3, 2], 10 | [4, 3], 10 | [4, 3], 10, smaller `need` |
  |---|---|---|---|---|---|---|
  | fired | 40% | 36% | 32% | 28% | 24% | 24% |

  **How much of it is the scripted beginner.** It learns each lesson of a cause HR names with a chance of 0.7 (0.5 from the
  boss), which is a guess. If the calls teach it nothing it is fired in 42% of runs, at 0.4 and 0.25 in 31%, at 1 and 1 in
  19%. So most of the gain is the explanation, and only a real beginner can say whether it lands.

  **What is left.** Of the 58 firings in 240, 17 come by day 8 and 41 from day 12 on. My reading of the late ones, not
  tested: three times day 1's mail is more than its hands can answer without research, and a plan does not help with that.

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
  6104). The table is in the git history of `docs/BALANCE.md`.
- **What happened**: (pass at b47bda25) half true now. With two or more terminals money stops or slows the build
  (person 1% of the time, average with four 31%, beginner 67%); with one terminal it never does (average 0%, 7.9 days
  of income left). Money left at the end says little: much of it comes in after the last point, when only playtests
  are left. When that point lands, one pair of hands has under a day of income in hand, the expert 1.4 to 2.3 days,
  the average player with its one terminal 4 to 5. Price up to twice as high for the later builds moved nobody by more
  than two days (three for the weak one).

## 2026-12-22: Streamer Mode, the Deadwatch excitement starts at the first shot

- **What**: hands count as playing Deadwatch, for its excitement, once they have shot in the last eight seconds of the
  match; a match opened and not touched used to count until it read as idle. Chat greets the return at that first shot
  (`AUDIENCE.exciteHelloSec` 2 gone), and only with `exciteHello` 0.1 of the excitement built up. New `GACHA.wastedAt`
  0.92: words only, the bet says "wasted" when the one under it is worth more than that share of it to chat.
- **Why**: chat raved about his aim before he had fired, and the machine told 2,000 fans' streamer the same of $20 and
  $500 a ball.
- **Expect**: nothing to move. The scripted players shoot from the first second (`streamer-season.ts`, seeds 1 and 2:
  expert publishes on day 6 and 6, keys 7 and 8, average 11 and 11, beginner 14 and 13, weak 16 and 15).
- **What happened**: (pass at b47bda25) not looked at by itself; no run showed anything of it.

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
- **What happened**: (pass at b47bda25) the games differ in money and not in days: the average player with only Gacha
  Gamblor on stream earns $117k a day and with only Deadwatch $38k, and both publish on day 13. With one pair of hands
  the mix is best: 7.7 days, against 9.7 with only Deadwatch and 11.3 with only code. From the floor a beginner is
  back over the critical audience in 5 to 6 days and publishes on day 22. A beginner who keeps the biggest bet and
  never plays Deadwatch had 56 dead streams in 60 days.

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
- **What happened**: (pass at b47bda25) the beginner who learns is out on days 11 to 13, well inside On time; the one
  who never learns has not published by day 60 (8,100 to 9,900 points). The lines are kind to anybody who tries.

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
- **What happened**: (pass at b47bda25) it holds a run up by itself: with only Deadwatch on stream the average player
  publishes on day 13.0 and the best hands on 5.5, as with everything else on it.

## 2026-12-22: the log begins

What stood before this day, and why, is in the git history of the tuning files and of `docs/BALANCE.md`.
