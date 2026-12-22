// Every fixed number in the job rules (docs/DESIGN.md, "Job security, heat and snark"), in one table for the
// balance pass. Numbers an upgrade can change live in state.mods instead: heatGain, heatDecay, salaryMult.
import type { BossTextKind, GoalKind } from '../../types'

export const JOB_TUNING = {
  startSecurity: 80,
  salaryPerDay: 280,

  // (user, 2026-11-29) "I think a bit of a grace period on the first day is fine but if you're not doing your job,
  // you get fired. ... maybe just for the first day but it absolutely should show." On day 1 nothing takes job
  // security below this; from day 2 the floor is 0 and every rule fires you as before. 20 leaves a player who wasted
  // day 1 one bad hour from fired on day 2, and one who works day 2 safe (docs/BALANCE.md, "The first day and your boss").
  firstDayFloor: 20,

  // (user, 2026-11-29) "They get a text message from their boss at every threshold, with the final one being a
  // notification that they've been put on a performance improvement plan." Falling to or through a rung texts once
  // (job/boss.ts); the last rung is the PIP, at day 1's floor, so a wasted day 1 ends on it. Nothing texts below it.
  boss: {
    rungs: [
      { kind: 'noticed', at: 60 },
      { kind: 'concerned', at: 45 },
      { kind: 'talk', at: 30 },
      { kind: 'pip', at: 20 },
    ] as const satisfies readonly { kind: BossTextKind; at: number }[],
    rearm: 10, // a rung texts again only once job security has climbed this far back above it
    keep: 12, // texts the phone keeps
    spacingSec: 8, // a fall past several rungs texts each, this far apart in the day, so each shows on its own
  },

  // The performance improvement plan (user, 2026-12-22). It starts at the last rung above. "They schedule a meeting
  // exactly 3 days from the unskippable one. ... At the meeting it literally is just: Are you at that 40% mark? ... So
  // once you pass, by the way, you are on probation for another week. If you get down to 20 again at the end of any day,
  // they will fire you. After that you can go on another pip. ... If somehow you get on a third one, they just fire you."
  plan: {
    pass: 40, // what the second meeting looks at, by the number on the screen
    reviewDays: 3, // the second meeting is this many days after the first, to the minute
    probationDays: 7, // nights on probation, the second meeting's own the first
    count: 2, // plans in a run. The call after that fires you
    // (user, 2026-12-22) "be on time to 75% of your meetings. respond to 75% of your emails within 3 business hours. Be
    // available at least 75% of the workday"
    goals: 3,
    need: 0.75,
    mailHours: 3,
    // (user, 2026-12-22) "If you're on track to complete it, then you get the points and you immediately lose them again
    // when you're off track. ... Once you pass the 3 days Whatever your score is on the goal, that's just what you keep."
    hold: 10, // two of the three are the twenty points from the line to 40
    // "You only get the benefit once you've done a couple of meetings. After your first day it assesses if you're on track
    // or off track." Fewer than this is too early to say, whatever the day (away: minutes, half a workday).
    enough: { away: 240, mail: 5, chat: 4, meetings: 2, mistakes: 5, systems: 3 } as Record<GoalKind, number>,
    // Up to the second meeting what is left undone takes nothing from somebody who looks in at work every so often (plan.ts
    // covers): this many seconds of the workday without a look, three in-game hours, and it costs what it always did.
    goneSec: 90,
    lowAt: 10, // HR texts that it is going the wrong way: at 0 you are fired, second meeting or not
    lookBackDays: 3, // her record goes back this many days, today included
    // (user, 2026-12-22) "basically three main things and then other": the rest of the pie. Nobody is shown the threshold.
    slices: 3,
    sliceShare: 0.1, // a cause that took less than this share of it is Other, unless it is the first
  },
  // Your boss calls instead of texting when job security falls this fast (user, 2026-12-22): "Hey what's going on?"
  bossCall: {
    drop: 15, // points lost...
    inSec: 75, // ...in this many seconds of play
    perDay: 1,
    perRun: 3,
  },

  // Heat sources. Visible commits only count in work hours; the project marks which output is visible.
  // What the public thinks is the smaller pressure: (user, 2026-12-22) "I would like the pressure in civilatum to stay
  // primarily from the office. If you are being dilligent and checking in every hour then, yes, your performance should be
  // near 100!" scripts/balance/pace.ts prints what each of the two takes.
  commitHeatPerUnit: 0.035,
  breachCommitMult: 1.6, // while the breach is active
  neglectRatio: 2, // home-laptop time over work-laptop time, today, that counts as neglecting the job
  neglectGraceSec: 20, // home-laptop seconds today before neglect can start
  neglectHeatPerSec: 0.03,
  overnightHeatDecay: 8,

  // Heat stages 1..4 begin at these heats. A stage drops only once heat is stageHysteresis below its threshold,
  // so heat hovering at a threshold does not flap the snark tier.
  stageAt: [20, 40, 60, 80],
  stageHysteresis: 3,
  // (user, 2026-12-22) "balancing their game and their work is the entire point! If the public notices them working on their
  // game during work hours ... and you get dinged simply because you're working on your game that feels like punishing the
  // player". It was 0.01 a stage: 4 to 5 points a day off the average player, more than the office took.
  stageSecurityDrainPerSec: 0,

  // At congressAt heat a congressional letter lands.
  congressAt: 100,
  congressSecurity: -25,
  congressHeatAfter: 70,

  // A change of heat smaller than this updates the number without a 'heat' event, so what rises or cools a little every
  // tick does not flood the UI.
  eventMinDelta: 0.01,

  // The day-end review. score = handled / (handled + fumbled * fumbleWeight + missed * missWeight). Each item
  // arrives already weighted: work and the SOC scale a right answer by how fast it came.
  grade: {
    fumbleWeight: 1,
    missWeight: 1.5,
    emptyDayScore: 0.6, // nothing arrived, nothing done: a C
    bands: [
      { min: 0.95, letter: 'A+' },
      { min: 0.9, letter: 'A' },
      { min: 0.85, letter: 'A-' },
      { min: 0.8, letter: 'B+' },
      { min: 0.75, letter: 'B' },
      { min: 0.7, letter: 'B-' },
      { min: 0.65, letter: 'C+' },
      { min: 0.6, letter: 'C' },
      { min: 0.55, letter: 'C-' },
      { min: 0.5, letter: 'D+' },
      { min: 0.45, letter: 'D' },
      { min: 0.4, letter: 'D-' },
      { min: 0, letter: 'F' },
    ],
    bonus: { A: 140, B: 70 } as Partial<Record<string, number>>, // by letter, ignoring + and -
    security: { D: -3, F: -6 } as Partial<Record<string, number>>,
  },

  headlines: {
    max: 3,
    breachWorseDelta: 5, // breach points gained today that make the news
    lowHeatAt: 8, // below stage 1, heat this high still gets a mild headline
    commitsNoticed: 50, // and so do this many public commits; a quiet day is one without them
  },
}
