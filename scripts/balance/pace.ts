// Does the workday leave room? (user, 2026-12-22) "it needs to be at a pace where you *can* get away with sneaking off to
// vibecode or for lunch. so, like, when you come back to your desk it *absolutely* should feel like everything is on fire
// but that's because it's been building up for a long time. with normal play if you're sitting at your work desk the whole
// day it shouldn't be *that* hard to get to 100 work performance."
// The beginner's hands (somebody slow, who gets one email in three wrong) and the average player's, on five kinds of day.
//   npx tsx scripts/balance/pace.ts [seeds] [days] [hands: beginner,average]
import { runGame } from '../../src/bot/run'
import { PROFILES, type Profile } from '../../src/bot/policies'
import { isLookingAt, isWorkHours } from '../../src/sim/util'
import type { GameState } from '../../src/sim/types'

const SEEDS = Number(process.argv[2] ?? 24)
const DAYS = Number(process.argv[3] ?? 4)
const HANDS = (process.argv[4] ?? 'beginner,average').split(',') as (keyof typeof PROFILES)[]

const at = (h: number, m = 0): number => h * 60 + m
type Trip = readonly [from: number, to: number]
/** Work hours spent off the work laptop. `hears`: back for a meeting that rings, as somebody who only slipped away is. */
interface Day { name: string; trips: readonly Trip[]; hears: boolean }
const KINDS: Day[] = [
  { name: 'at the desk all day', trips: [], hears: true },
  { name: 'lunch, an hour', trips: [[at(12), at(13)]], hears: true },
  { name: 'sneaks off twice, 90 min each', trips: [[at(10, 30), at(12)], [at(14), at(15, 30)]], hears: true },
  { name: 'sneaks off 3x, over half the day', trips: [[at(9, 45), at(11, 15)], [at(12), at(13, 30)], [at(14, 30), at(16)]], hears: true },
  { name: 'gone twice, two and a half hours', trips: [[at(9, 45), at(12, 15)], [at(13), at(15, 30)]], hears: true },
  { name: 'gone five hours, 10 to 3', trips: [[at(10), at(15)]], hears: false },
  { name: 'never at work', trips: [[at(9), at(17)]], hears: false },
]

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
const f0 = (x: number): string => (Number.isNaN(x) ? '-' : String(Math.round(x)))
const f1 = (x: number): string => (Number.isNaN(x) ? '-' : x.toFixed(1))

const waiting = (s: GameState) => {
  const open = [...s.work.emails, ...s.work.pings].filter((x) => x.state === 'open')
  return {
    all: open.length + s.incident.nodes.filter((n) => n.state === 'probed' || n.state === 'compromised').length,
    late: open.filter((x) => x.timeLeft < 0.34 * x.timeTotal).length + s.incident.nodes.filter((n) => n.state === 'compromised').length,
  }
}
const busyNow = (s: GameState): boolean => waiting(s).all > 0 || s.work.meetings.some((m) => m.state === 'ringing' || m.callout)

for (const name of HANDS) {
  console.log(`\n== ${name}'s hands, ${SEEDS} seeds: job security at bedtime by day (it starts at ${80})`)
  console.log(`${''.padEnd(34)}${Array.from({ length: DAYS }, (_, i) => `day ${i + 1}`.padStart(7)).join('')}   fired  busy  | back at the desk: waiting (late), cost of the trip, s to clear`)
  for (const kind of KINDS) {
    const byDay: number[][] = Array.from({ length: DAYS }, () => [])
    let fired = 0
    let desk = 0
    let busy = 0
    const backs: { all: number; late: number; cost: number; clear: number }[] = []
    for (let seed = 1; seed <= SEEDS; seed++) {
      let s!: GameState
      const away = (): boolean => {
        if (!s || !isWorkHours(s)) return false
        if (!kind.trips.some(([a, b]) => s.clock.minute >= a && s.clock.minute < b)) return false
        const called = s.work.meetings.some((m) => m.state === 'ringing' || (m.state === 'joined' && m.callout))
        return !(kind.hears && called)
      }
      const base: Profile = PROFILES[name]
      const profile: Profile = {
        ...structuredClone(base),
        // The desk never looks home in work hours; a trip never looks back but for a meeting.
        views: { get work() { return !away() }, get home() { return !s || !isWorkHours(s) || away() } },
      }
      delete (profile as { beginner?: unknown }).beginner // the same hands all the way: nothing learned, nothing lost
      let left: { security: number } | null = null
      let back: { all: number; late: number; cost: number; at: number } | null = null
      let t = 0
      const r = runGame({
        seed,
        profile,
        realism: 'standard',
        maxDays: DAYS,
        instrument: (p) => {
          s = p.s
          const observe = p.observe.bind(p)
          p.observe = (events) => {
            observe(events)
            t += 0.05
            if (s.clock.phase !== 'day') return
            const here = isLookingAt(s, 'work')
            if (isWorkHours(s) && here && !away()) {
              desk++
              if (busyNow(s)) busy++
            }
            const gone = away()
            if (gone && !left) left = { security: s.job.security }
            if (!gone && left && here) {
              back = { ...waiting(s), cost: left.security - s.job.security, at: s.clock.elapsedSec }
              left = null
            }
            if (back && (!busyNow(s) || !isWorkHours(s))) {
              backs.push({ all: back.all, late: back.late, cost: back.cost, clear: s.clock.elapsedSec - back.at })
              back = null
            }
          }
        },
      })
      if (r.outcome === 'fired') fired++
      r.days.forEach((d, i) => byDay[i]?.push(d.security))
    }
    const b = backs.length ? `${f1(mean(backs.map((x) => x.all)))} (${f1(mean(backs.map((x) => x.late)))}), ${f1(mean(backs.map((x) => x.cost)))}, ${f0(mean(backs.map((x) => x.clear)))}` : ''
    console.log(`${kind.name.padEnd(34)}${byDay.map((xs) => f0(mean(xs)).padStart(7)).join('')}   ${`${fired}/${SEEDS}`.padEnd(6)} ${`${Math.round((100 * busy) / Math.max(1, desk))}%`.padStart(4)}  | ${b}`)
  }
}
