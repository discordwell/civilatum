# Balance log

Every change to a balance number, newest first. The numbers themselves live in the `tuning.ts` of each system; `pnpm
numbers` lists them all, and `pnpm numbers --since <commit>` prints what changed, ready to paste here. Change them
freely: yesterday's values are not fixed. Only note it, in four parts:

- **What**: old -> new.
- **Why**: what was wrong, or what somebody asked for.
- **Expect**: what should feel different, and for whom. Rough is fine.
- **What happened**: left open, and filled in by the next balance pass (`.claude/skills/balance-pass`).

A change nobody wrote down is the one thing that is not allowed. No test asserts a balance number.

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
