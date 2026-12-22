// Where does a profile's job security go? One bot game: security deltas summed by reason for each day, the work
// items that arrived and were missed, and when each upgrade, tier and presence change landed.
//   npx tsx scripts/balance/security-trace.ts <profile> [seed] [days] [realism]
import { createGame, dispatch, step } from '../../src/sim/core'
import { TICK_SEC } from '../../src/sim/types'
import type { Realism } from '../../src/sim/types'
import { Player } from '../../src/bot/player'
import { brainFor } from '../../src/bot/beginner'
import { PROFILES } from '../../src/bot/policies'
import { botSeed } from '../../src/bot/run'

const name = (process.argv[2] ?? 'slacker') as keyof typeof PROFILES
const seed = Number(process.argv[3] ?? 1)
const days = Number(process.argv[4] ?? 3)
const realism = (process.argv[5] ?? 'standard') as Realism
const prof = PROFILES[name]
const s = createGame(seed, realism)
const brain = brainFor(prof)
const p = new Player(s, brain.profile, botSeed(seed, brain.profile.dice ?? prof.name), brain)
let by = new Map<string, number>()
let counts = new Map<string, number>()
const settle = () => {
  for (const ev of s.outbox) {
    if (ev.type === 'security') by.set(ev.reason, (by.get(ev.reason) ?? 0) + ev.delta)
    else counts.set(ev.type, (counts.get(ev.type) ?? 0) + 1)
    if (ev.type === 'upgradeDone' || ev.type === 'tierUp' || ev.type === 'presence') console.log(`  d${s.clock.day} ${Math.floor(s.clock.minute / 60)}:${String(Math.floor(s.clock.minute % 60)).padStart(2, '0')} ${ev.type} ${'id' in ev ? ev.id : 'tier' in ev ? ev.tier : 'presence' in ev ? ev.presence : ''} sec ${s.job.security.toFixed(0)}`)
  }
  p.observe(s.outbox)
  s.outbox.splice(0)
}
const report = (label: string) => {
  const rows = [...by.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`)
  const c = ['emailArrived', 'pingArrived', 'meetingRinging', 'emailMissed', 'pingMissed', 'meetingSkipped', 'calloutMissed', 'nodeProbed', 'nodeCompromised', 'phishClicked'].map((k) => `${k} ${counts.get(k) ?? 0}`)
  console.log(`${label} sec ${s.job.security.toFixed(1)} breach ${s.incident.breach.toFixed(0)} streak ${s.work.missStreak} | ${rows.join(', ')}\n   ${c.join(' ')}`)
  by = new Map()
  counts = new Map()
}
for (;;) {
  const ph = s.clock.phase
  if (ph === 'day') {
    p.update(TICK_SEC)
    step(s, TICK_SEC)
    settle()
  } else if (ph === 'brief') {
    p.startDay()
    dispatch(s, { type: 'clock/startDay' })
    settle()
  } else if (ph === 'summary') {
    report(`d${s.clock.day} grade ${s.summary?.grade}`)
    if (s.clock.day >= days) break
    dispatch(s, { type: 'clock/nextDay' })
    settle()
  } else {
    report(`ended ${s.ending?.kind} d${s.clock.day} ${Math.floor(s.clock.minute / 60)}:${String(Math.floor(s.clock.minute % 60)).padStart(2, '0')}`)
    break
  }
}
