# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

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
- **What happened**:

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
