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
    offPip: 40, // climbing back to here takes you off the PIP, with one text: 20 above it
    keep: 12, // texts the phone keeps
    spacingSec: 8, // a fall past several rungs texts each, this far apart in the day, so each shows on its own
  },

  // The performance improvement plan (user, 2026-12-22): "they have a compressed time frame to make discrete changes and
  // then it boosts them if they succeed. To survive the pip they actually have to get their work performance up from 20
  // to 40." It starts at the last rung above and ends at offPip. Two changes made are the twenty points, if you hold your
  // ground otherwise; the third is room for a mistake. What was tried: docs/balance-log.md, 2026-12-22.
  plan: {
    days: [4, 3], // days after the one it is called on, by which plan of the run it is: due at 5 PM on the last. No more plans after these
    changes: 3, // at most this many changes asked for
    boost: 10, // job security each change made puts back
    need: { away: 240, mail: 8, chat: 4, meetings: 2, mistakes: 5, systems: 3 } as Record<GoalKind, number>,
    lookBackDays: 3, // HR's record goes back this many days, today included
    findings: 3, // causes HR reads out, at most
    findingShare: 0.08, // a cause that took less than this share of the points is not worth a line, unless it is the first
  },
  // Your boss calls instead of texting when job security falls this fast (user, 2026-12-22): "Hey what's going on?"
  bossCall: {
    drop: 15, // points lost...
    inSec: 75, // ...in this many seconds of play
    perDay: 1,
    perRun: 3,
  },

  // Heat sources. Visible commits only count in work hours; the project marks which output is visible.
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
  stageSecurityDrainPerSec: 0.01, // per stage, in work hours

  // At congressAt heat a congressional letter lands.
  congressAt: 100,
  congressSecurity: -25,
  congressHeatAfter: 70,

  // A change smaller than this updates the number without a 'security' or 'heat' event, so per-tick drains
  // (thousandths) do not flood the UI. Work and the incident land their drains once a second, which does count.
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
