// Deadwatch's aim, measured: each player over a 360-s stream day of the real engine as the sim's bot plays it
// (sim/systems/deadwatch/play.ts: 90-s rounds, a report a second), pooled over the seeds: kills a minute (and per
// seed), hit rate, headshot share, deaths a day, mean perf (the report's, 0 in a second read idle or autopilot) and the
// seconds read idle or autopilot. The players: a person's hands (sim/systems/deadwatch/hand.ts: careless about 5 kills
// a minute to pro about 29, the honest top), and Deadwatch's scripted players (deadwatch/bot.ts): skilled, casual and
// novice are aimbots that read the state, an upper bound and nobody's hands; frozen, spray and idle are ways of not
// playing. The lever for Deadwatch's numbers: it ends with the hands' line of DEADWATCH_PERF (sim/bot.ts) at the
// present FULL_MARKS_KPM (deadwatch/report.ts), which hands.test.ts checks within 15%: move the constant, run this, put
// the line in. seeds: a count (1..N) or a list (1,4,9); 8 when left out.
//   npx tsx scripts/balance/deadwatch-aim.ts [seeds] [players]
//   npx tsx scripts/balance/deadwatch-aim.ts 8 careless,ordinary,pro,skilled
import { BOT_KINDS } from '../../src/streamer/deadwatch/bot'
import { FULL_MARKS_KPM } from '../../src/streamer/deadwatch/report'
import { HAND_KINDS } from '../../src/streamer/sim/systems/deadwatch/hand'
import { deadwatchHands, playDeadwatch } from '../../src/streamer/sim/systems/deadwatch/play'
import type { DeadwatchPlayer } from '../../src/streamer/sim/systems/deadwatch/play'

const DAY_SEC = 360
const AIMBOTS: readonly DeadwatchPlayer[] = ['skilled', 'casual', 'novice']
const seedArg = process.argv[2] ?? '8'
const seeds = seedArg.includes(',') ? seedArg.split(',').map(Number) : Array.from({ length: Number(seedArg) }, (_, i) => i + 1)
const players = (process.argv[3]?.split(',') ?? [...HAND_KINDS, ...BOT_KINDS]) as DeadwatchPlayer[]

const perfOf: Partial<Record<DeadwatchPlayer, number>> = {}
console.log(`${DAY_SEC}-s day, seeds ${seeds.join(',')}, FULL_MARKS_KPM ${FULL_MARKS_KPM}`)
console.log('player           kills/min (per seed)                         hits  heads  deaths/day  perf   idle s  autopilot s')
for (const kind of players) {
  const t = { kills: 0, shots: 0, hits: 0, headshots: 0, deaths: 0 }
  const perSeed: number[] = []
  let perf = 0
  let reports = 0
  let idle = 0
  let autopilot = 0
  for (const seed of seeds) {
    const h = deadwatchHands(kind, seed)
    for (const a of playDeadwatch(h, DAY_SEC)) {
      if (a.type !== 'deadwatch/report') continue
      const { status } = a.report
      perf += status.kind === 'active' ? a.report.perf : 0
      if (status.kind === 'idle') idle++
      if (status.kind === 'autopilot') autopilot++
      reports++
    }
    const m = h.match.totals
    for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += m[k]
    perSeed.push((m.kills * 60) / DAY_SEC)
  }
  const n = seeds.length
  perfOf[kind] = perf / reports
  const name = AIMBOTS.includes(kind) ? `aimbot ${kind}` : kind
  console.log(
    [
      name.padEnd(16),
      ((t.kills * 60) / DAY_SEC / n).toFixed(1).padStart(5),
      `(${perSeed.map((x) => x.toFixed(1)).join(' ')})`.padEnd(40),
      (t.hits / Math.max(1, t.shots)).toFixed(2).padStart(5),
      (t.headshots / Math.max(1, t.kills)).toFixed(2).padStart(6),
      (t.deaths / n).toFixed(1).padStart(11),
      (perf / reports).toFixed(3).padStart(6),
      String(idle).padStart(8),
      String(autopilot).padStart(12),
    ].join(' '),
  )
}
const hands = HAND_KINDS.filter((k) => perfOf[k] !== undefined)
if (hands.length) {
  console.log(`\nDEADWATCH_PERF's hands at FULL_MARKS_KPM ${FULL_MARKS_KPM} (sim/bot.ts):`)
  console.log(`  ...{ ${hands.map((k) => `${k}: ${perfOf[k]!.toFixed(2)}`).join(', ')} },`)
}
