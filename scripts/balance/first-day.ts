// (user, 2026-11-29) Day 1 cannot fire you: job security stops at JOB_TUNING.firstDayFloor. Which floor? A player who
// wastes day 1 (walks the building, never sits at a laptop) starts day 2 at the floor. This plays that day 1, then
// day 2 and on by a bot profile, for each floor, and reports how day 2 goes: fired on day 2, fired by day 4, the
// lowest and the bedtime security of day 2, and when a day 2 spent away again ends in a firing.
//   npx tsx scripts/balance/first-day.ts [seeds] [profiles] [floors]
//   npx tsx scripts/balance/first-day.ts 30 expert,average,novice 10,15,20,25,30
import { createGame, dispatch, step } from '../../src/sim/core'
import { TICK_SEC } from '../../src/sim/types'
import type { GameState } from '../../src/sim/types'
import { JOB_TUNING } from '../../src/sim/systems/job'
import { Player } from '../../src/bot/player'
import { PriorityPolicy, PROFILES } from '../../src/bot/policies'
import { botSeed } from '../../src/bot/run'
import { fmtClock } from '../../src/sim/util'

const seeds = Number(process.argv[2] ?? 30)
const profiles = (process.argv[3] ?? 'expert,average,novice').split(',') as (keyof typeof PROFILES)[]
const floors = (process.argv[4] ?? '10,15,20,25,30').split(',').map(Number)

/** The rest of the day, hanging up on whoever calls: the day stands still while somebody is on the line. */
function waitOut(s: GameState): void {
  while (s.clock.phase === 'day') {
    if (s.job.call) dispatch(s, { type: 'job/endCall' })
    step(s, TICK_SEC)
  }
}

/** Day 1 out of the apartment all day: in the hallway, never at a laptop. Ends at bedtime, or fired. */
function wasteDay1(s: GameState): void {
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'hallway' })
  waitOut(s)
  s.outbox.splice(0)
}

/** Day 2 on away from the work laptop as well: the minute you are fired, or null. */
function stayAway(s: GameState): number | null {
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'hallway' })
  waitOut(s)
  return s.ending?.kind === 'fired' ? s.clock.minute : null
}

interface Day2 {
  firedD2: boolean
  firedBy4: boolean
  low2: number
  end2: number
}

function playOn(s: GameState, name: keyof typeof PROFILES, seed: number): Day2 {
  const prof = PROFILES[name]
  const pol = new PriorityPolicy(prof)
  const p = new Player(s, prof, botSeed(seed, prof.name), pol)
  let low2 = s.job.security
  let end2 = NaN
  for (;;) {
    const ph = s.clock.phase
    if (ph === 'day') {
      p.update(TICK_SEC)
      step(s, TICK_SEC)
      p.observe(s.outbox)
      s.outbox.splice(0)
      if (s.clock.day === 2) low2 = Math.min(low2, s.job.security)
    } else if (ph === 'brief') {
      p.startDay()
      dispatch(s, { type: 'clock/startDay' })
      p.observe(s.outbox)
      s.outbox.splice(0)
    } else if (ph === 'summary') {
      if (s.clock.day === 2) end2 = s.job.security
      if (s.clock.day >= 4) break
      dispatch(s, { type: 'clock/nextDay' })
      p.observe(s.outbox)
      s.outbox.splice(0)
    } else break
  }
  const firedOn = s.ending?.kind === 'fired' ? s.ending.days : null
  return { firedD2: firedOn === 2, firedBy4: firedOn !== null && firedOn <= 4, low2, end2: s.clock.day === 2 && s.ending ? 0 : end2 }
}

const median = (xs: number[]): number => {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b)
  return v.length ? v[Math.floor(v.length / 2)]! : NaN
}
const base = JOB_TUNING.firstDayFloor
for (const floor of floors) {
  ;(JOB_TUNING as { firstDayFloor: number }).firstDayFloor = floor
  const away: number[] = []
  for (let seed = 1; seed <= seeds; seed++) {
    const s = createGame(seed)
    wasteDay1(s)
    dispatch(s, { type: 'clock/nextDay' })
    const at = stayAway(s)
    if (at !== null) away.push(at)
  }
  const awayLine = `away again on day 2: fired ${away.length}/${seeds}, median ${away.length ? fmtClock(median(away)) : '-'}`
  console.log(`floor ${floor}  (${awayLine})`)
  for (const name of profiles) {
    const rows: Day2[] = []
    for (let seed = 1; seed <= seeds; seed++) {
      const s = createGame(seed)
      wasteDay1(s)
      if (s.ending) throw new Error(`fired on day 1 (seed ${seed})`)
      dispatch(s, { type: 'clock/nextDay' })
      rows.push(playOn(s, name, seed))
    }
    const n = (f: (r: Day2) => boolean) => rows.filter(f).length
    console.log(`  ${name.padEnd(8)} fired d2 ${n((r) => r.firedD2)}/${seeds}  fired by d4 ${n((r) => r.firedBy4)}/${seeds}  day 2 low ${median(rows.map((r) => r.low2)).toFixed(0)}  day 2 bedtime ${median(rows.map((r) => r.end2)).toFixed(0)}`)
  }
}
;(JOB_TUNING as { firstDayFloor: number }).firstDayFloor = base
