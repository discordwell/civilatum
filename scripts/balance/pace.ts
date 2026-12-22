// Does the workday leave room, and does the office bite whoever stays away? (user, 2026-12-22) "it needs to be at a pace
// where you *can* get away with sneaking off to vibecode or for lunch. so, like, when you come back to your desk it
// *absolutely* should feel like everything is on fire but that's because it's been building up for a long time. with normal
// play if you're sitting at your work desk the whole day it shouldn't be *that* hard to get to 100 work performance." And:
// "I would like the pressure in civilatum to stay primarily from the office. If you are being dilligent and checking in every
// hour then, yes, your performance should be near 100!"
// The beginner's hands (somebody slow, who gets one email in three wrong) and the average player's, on each kind of day. Away
// from the desk they build the game at home, as a player does. The first two columns of shares answer "how much time is the
// sample player spending in office vs. on claude" (user, 2026-12-22).
//   npx tsx scripts/balance/pace.ts [seeds] [days] [hands: beginner,average] [only the days whose name has this] [TABLE.key=value ...]
// TABLE: JOB, WORK, INCIDENT (their tuning.ts), as in WORK.meeting.skipped=-6: tried without editing anything.
import { runGame } from '../../src/bot/run'
import { PROFILES, type Profile } from '../../src/bot/policies'
import { isLookingAt, isWorkHours } from '../../src/sim/util'
import type { GameState } from '../../src/sim/types'
import { INCIDENT_TUNING } from '../../src/sim/systems/incident/tuning'
import { JOB_TUNING } from '../../src/sim/systems/job/tuning'
import { WORK } from '../../src/sim/systems/work/tuning'

const args = process.argv.slice(2)
const turned = args.filter((a) => a.includes('='))
const [seeds, days, hands, only = ''] = args.filter((a) => !a.includes('='))
const SEEDS = Number(seeds ?? 24)
const DAYS = Number(days ?? 4)
const HANDS = (hands ?? 'beginner,average').split(',') as (keyof typeof PROFILES)[]

const TABLES: Record<string, object> = { JOB: JOB_TUNING, WORK, INCIDENT: INCIDENT_TUNING }
for (const t of turned) {
  const [path, value] = t.split('=') as [string, string]
  const [table, ...keys] = path.split('.')
  const last = keys.pop()!
  const at = keys.reduce<Record<string, unknown> | undefined>((o, k) => o?.[k] as Record<string, unknown> | undefined, TABLES[table!] as Record<string, unknown>)
  if (at?.[last] === undefined) throw new Error(`no ${path}`)
  at[last] = JSON.parse(value)
}

const at = (h: number, m = 0): number => h * 60 + m
type Trip = readonly [from: number, to: number]
/**
 * Work hours spent off the work laptop: on trips, or for `every` minutes at a time between looks that last until nothing is
 * waiting. `deaf`: not back for a meeting that rings, though the phone says so ten minutes before.
 * `skips`: never joins one, there or not.
 */
interface Day { name: string; trips?: readonly Trip[]; every?: number; deaf?: true; skips?: true }
const KINDS: Day[] = [
  { name: 'at the desk all day' },
  { name: 'looks in every hour', every: 60 },
  { name: 'hourly, but joins no meeting', every: 60, deaf: true, skips: true },
  { name: 'looks in every 90 min', every: 90 },
  { name: 'looks in every 2 hours', every: 120 },
  { name: 'looks in every 3 hours', every: 180 },
  { name: 'looks in every 4 hours', every: 240 },
  { name: 'lunch, an hour', trips: [[at(12), at(13)]] },
  { name: 'sneaks off twice, 90 min each', trips: [[at(10, 30), at(12)], [at(14), at(15, 30)]] },
  { name: 'gone five hours, 10 to 3', trips: [[at(10), at(15)]], deaf: true },
  { name: 'never at work', trips: [[at(9), at(17)]], deaf: true },
]
const LOOK_SEC = 3 // a look lasts at least this long, whatever is waiting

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

if (turned.length) console.log(`with ${turned.join(' ')}`)
for (const name of HANDS) {
  console.log(`\n== ${name}'s hands, ${SEEDS} seeds: job security at bedtime by day (it starts at ${JOB_TUNING.startSecurity})`)
  console.log(`${''.padEnd(31)}${Array.from({ length: DAYS }, (_, i) => `day ${i + 1}`.padStart(7)).join('')}   fired   HR | nine to five: office, Claude | busy | points lost a day | back at the desk: waiting (late), s to clear`)
  for (const kind of KINDS.filter((k) => k.name.includes(only))) {
    const byDay: number[][] = Array.from({ length: DAYS }, () => [])
    let fired = 0
    let hr = 0
    let desk = 0
    let busy = 0
    let daysPlayed = 0
    let lost = 0
    const time = { office: 0, claude: 0 }
    const backs: { all: number; late: number; clear: number }[] = []
    for (let seed = 1; seed <= SEEDS; seed++) {
      let s!: GameState
      let day = 0
      let out = false // between two looks
      let turnedAt = 0 // clock minute it last left, or came back
      const away = (): boolean => {
        if (!s || !isWorkHours(s)) return false
        const off = kind.every ? out : (kind.trips ?? []).some(([a, b]) => s.clock.minute >= a && s.clock.minute < b)
        if (!off) return false
        const called = s.work.meetings.some((m) => m.state === 'ringing' || (m.state === 'joined' && m.callout))
        return kind.deaf || !called
      }
      const base: Profile = PROFILES[name]
      const profile: Profile = {
        ...structuredClone(base),
        quirks: { ...base.quirks, ...(kind.skips ? { skipMeetings: true } : {}) },
        // The desk never looks home in work hours; away never looks back but for a meeting.
        views: { get work() { return !away() }, get home() { return !s || !isWorkHours(s) || away() } },
      }
      delete (profile as { beginner?: unknown }).beginner // the same hands all the way: nothing learned, nothing lost
      let wasGone = false
      let back: { all: number; late: number; at: number } | null = null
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
            for (const ev of events) if (ev.type === 'security' && ev.delta < 0) lost -= ev.delta
            if (s.clock.phase !== 'day') return
            if (s.clock.day !== day) [day, out, turnedAt] = [s.clock.day, false, s.clock.minute]
            const here = isLookingAt(s, 'work')
            if (kind.every && isWorkHours(s)) {
              const since = s.clock.minute - turnedAt
              if (out && since >= kind.every) [out, turnedAt] = [false, s.clock.minute]
              else if (!out && here && since >= LOOK_SEC * 2 && !busyNow(s)) [out, turnedAt] = [true, s.clock.minute]
              else if (!out && !here) turnedAt = s.clock.minute // still on the way
            }
            const gone = away()
            if (isWorkHours(s) && here && !gone) {
              desk++
              if (busyNow(s)) busy++
            }
            if (gone) wasGone = true
            else if (wasGone && here) {
              back = { ...waiting(s), at: s.clock.elapsedSec }
              wasGone = false
            }
            if (back && (!busyNow(s) || !isWorkHours(s))) {
              backs.push({ all: back.all, late: back.late, clear: s.clock.elapsedSec - back.at })
              back = null
            }
          }
        },
      })
      if (r.outcome === 'fired') fired++
      if (r.milestones.plans.length) hr++
      daysPlayed += r.days.length
      r.days.forEach((d, i) => {
        byDay[i]?.push(d.security)
        time.office += d.workday.office
        time.claude += d.workday.claude
      })
    }
    const b = backs.length ? `${f1(mean(backs.map((x) => x.all)))} (${f1(mean(backs.map((x) => x.late)))}), ${f0(mean(backs.map((x) => x.clear)))}` : ''
    console.log(`${kind.name.padEnd(31)}${byDay.map((xs) => f0(mean(xs)).padStart(7)).join('')}   ${`${fired}/${SEEDS}`.padEnd(6)}${`${hr}/${SEEDS}`.padStart(6)} | ${`${f0((100 * time.office) / daysPlayed)}%, ${f0((100 * time.claude) / daysPlayed)}%`.padEnd(28)} | ${`${Math.round((100 * busy) / Math.max(1, desk))}%`.padStart(4)} | ${f1(lost / daysPlayed).padEnd(17)} | ${b}`)
  }
}
