// Every number the breach runs on, in one table for the balance pass. Upgrades reach the breach through
// state.mods (probeRate, containSpeed), never through this table.
// Seconds are real seconds. "Hacker seconds" are real seconds times the hackers' speed (half after 5 PM).
export const INCIDENT_TUNING = {
  // when it starts
  startDay: 2,
  startMinute: 10 * 60, // in-game 10:00
  startJitterMin: 10, // the start lands within this many in-game minutes of startMinute
  quietProbeIn: 999, // nextProbeIn while nothing is scheduled (day 1)

  // probing and spread
  // (user, 2026-12-22) A pace "where you *can* get away with sneaking off to vibecode or for lunch": alarms come rarer and
  // give you two hours, not 44 minutes. What you leave for longer still falls, and a fallen one costs more than it did.
  probeIntervalSec: [48, 78] as [number, number], // hacker seconds between probes at stage 0
  stageProbeSpeed: [1, 1.2, 1.4, 1.65, 1.9], // probe clock speed by stage
  spreadSpeedPerCompromised: 0.06, // each compromised system speeds the probe clock by this share
  dailyProbeSpeedup: 0.06, // each day after startDay speeds the probe clock by this share...
  // ...but never by more than this: (user, 2026-12-22) "and I do like the infrequent office emergencies!" About five a workday
  // from the second week on. Without it they passed eight by day 20.
  maxDailySpeedup: 0.3,
  lateralChance: 0.7, // chance a probe lands next to a compromised system when one has an ok neighbour
  socColumns: 4, // the SOC grid the hackers move across
  probeWindowSec: 60, // hacker seconds a probed system has before it falls
  afterHoursSpeed: 0.5, // hacker speed outside work hours

  // containment
  containProbedSec: 1.5,
  containCompromisedSec: 4,
  restoreDelaySec: 40, // an isolated system can be restored after this

  // the meter
  breachPerCompromisedSec: 0.1, // per compromised system, in hacker seconds
  breachDecaySec: 0.1, // while nothing is compromised
  breachPerStage: 20,
  maxStage: 4,
  publicStage: 2,
  publicHeat: 10,
  // A breach does not stay quiet: the press has the story by this many days after the hackers arrive, at this
  // in-game minute, however well you contain it. Until then nobody outside the bureau talks about it.
  leakAfterDays: 2,
  leakMinute: 11 * 60,
  phishBreach: 8,
  summaryDangerAt: 50, // the night summary warns that the run is close to over from this breach

  // what it costs the job
  securityPerCompromisedSec: 0.012,
  securityPerIsolatedSec: 0.01, // work hours only: the bureau wants its systems back

  // signals
  warningLeadSec: 15, // warning climbs from 0 to 1 over the last this-many real seconds before a probe
  alertCap: 12,
  ambientAlertPerSec: 1 / 30,
  // incidentUrgency, the work laptop's glow: the strongest of these wins
  urgency: {
    breach: 0.9, // times breach / 100
    probed: 0.45, // a fresh probe; climbs to 1 as its timer runs out
    compromised: 1, // never below the probe it fell from, which ended at 1

    restoreReady: 0.15,
  },
}
