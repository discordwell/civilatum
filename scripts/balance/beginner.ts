// Can a beginner recover? (user, 2026-12-21) "it does have to be built around somebody who's a noob being able to try,
// make mistakes, and still recover. ... Note that a human who is bad is different from an agent playing that just keeps
// doing the same boneheaded thing over and over and over. The point is to make the human who is bad have to actually
// kind of optimize." The rule holds if `beginner` is fired in few games, `beginner-stuck` in most, and the ones not
// trying (slacker, afk) nearly always. Two pools of seeds, standard, 25 days: how each player's games end, who gets
// into real trouble (run.ts Trouble) and out of it, and from how deep a hole the beginner's hands can climb.
//   npx tsx scripts/balance/beginner.ts [seeds a pool] [players, separated by commas, and 'holes' for the climbs]
import { availableParallelism } from 'node:os'
import { runBatch, type Games } from '../../src/bot/batch'
import { PROFILES, isProfileName } from '../../src/bot/policies'
import { median, type GameResult } from '../../src/bot/run'

const seeds = Number(process.argv[2] ?? 30)
const POOLS = [1, 101] // first seeds
const what = (process.argv[3] ?? 'beginner,beginner-stuck,novice,slacker,afk,average,expert,burner,desk,looks-in,holes').split(',')
const players = what.filter(isProfileName)
const HOLES = { security: [10, 20, 30], day: [2, 4, 7] }
const HOLE_DAYS = 10 // a climb not finished in this many days is not one
const DAYS = 25
const THREADS = Math.max(1, availableParallelism() - 1)

const play = (games: Omit<Games, 'realism'>, first: number): Promise<GameResult[]> =>
  runBatch({ ...games, realism: 'standard' }, first, seeds, THREADS)
const range = (xs: number[]): string => (xs.length ? `${median(xs)} (${Math.min(...xs)}-${Math.max(...xs)})` : '-')
const mid = (xs: number[]): string => (xs.length ? String(Math.round(median(xs) * 10) / 10) : '-')

type Sums = Record<string, number>
const add = (into: Sums, from: Sums, keep: (v: number) => boolean): void => {
  for (const [k, v] of Object.entries(from)) if (keep(v)) into[k] = (into[k] ?? 0) + v
}
/** Sums by reason, the biggest first, as shares of the whole. */
function shares(sums: Sums, top: number): string {
  const rows = Object.entries(sums).map(([k, v]) => [k, Math.abs(v)] as const)
  const all = rows.reduce((t, [, v]) => t + v, 0)
  rows.sort((a, b) => b[1] - a[1])
  return rows.slice(0, top).map(([k, v]) => `${k} ${Math.round((100 * v) / all)}%`).join(', ')
}

function report(name: string, games: GameResult[]): void {
  const n = games.length
  const say = (line: string) => console.log(`${''.padEnd(15)} ${line}`)
  const count = (k: GameResult['outcome']) => games.filter((g) => g.outcome === k).length
  const fired = games.filter((g) => g.outcome === 'fired')
  const won = games.filter((g) => g.outcome === 'won')
  const last = games.map((g) => g.days.at(-1)!)
  console.log(
    `${name.padEnd(15)} fired ${fired.length}/${n} on day ${range(fired.map((g) => g.endDay))}` +
      `  breach ${count('breach')}  broke ${count('broke')}  employed on day ${DAYS} ${count('timeout')}` +
      `  won ${won.length} on day ${range(won.map((g) => g.endDay))}` +
      `  tier ${mid(last.map((d) => d.tier))}  money $${mid(last.map((d) => d.money))}`,
  )

  const troubled = games.filter((g) => g.milestones.trouble.length > 0)
  const first = troubled.map((g) => g.milestones.trouble[0]!)
  const back = first.filter((t) => t.out)
  const spells = games.flatMap((g) => g.milestones.trouble)
  const climbs = spells.filter((t) => t.out)
  const pips = games.filter((g) => g.milestones.bossTexts.some((t) => t.kind === 'pip')).length
  say(
    `in trouble ${troubled.length}/${n} (on a plan ${pips}) from day ${range(first.map((t) => t.day))};` +
      ` out of the first ${back.length}/${troubled.length} after ${range(back.map((t) => t.out!.day - t.day))} days,` +
      ` ${mid(back.map((t) => (t.out!.sec - t.sec) / 60))} real min; out of ${climbs.length}/${spells.length} in all`,
  )
  const plans = games.flatMap((g) => g.milestones.plans)
  const held = plans.flatMap((x) => (x.review ? [{ ...x.review, waited: x.review.day - x.day }] : []))
  const passed = held.filter((x) => x.passed)
  const why = (r: RegExp) => fired.filter((g) => r.test(g.cause)).length
  const byMet = [3, 2, 1, 0].map((k) => `${k} met ${passed.filter((x) => x.met === k).length}/${held.filter((x) => x.met === k).length}`)
  say(
    `plans ${plans.length}, second ones ${games.filter((g) => g.milestones.plans.length > 1).length}, third calls ${why(/a third time/)};` +
      ` second meetings ${held.length}, passed ${passed.length} (${byMet.join(', ')}) at ${mid(held.map((x) => x.security))} job security;` +
      ` probation seen through ${plans.filter((x) => x.closed !== null).length}/${passed.length}`,
  )
  say(
    `fired at the second meeting ${why(/second meeting/)}, on probation ${why(/^On probation/)}, the third time ${why(/a third time/)}, at zero ${why(/last of/)};` +
      ` the boss rang ${games.reduce((t, g) => t + g.milestones.calls.length, 0)} times`,
  )
  const idle = games.flatMap((g) => g.days.filter((d) => d.day > 1 && d.share.work > 0.02).map((d) => d.idle))
  const byDay = [2, 3, 4, 5, 8, 12].map((day) => `${day}: ${mid(games.flatMap((g) => g.days.filter((d) => d.day === day).map((d) => d.security)))}`)
  say(`job security at bedtime by day ${byDay.join(', ')}; nothing to do for ${Math.round(100 * median(idle))}% of its time at the work laptop`)
  const lost: Sums = {}
  for (const g of fired) for (const d of g.days.slice(-2)) add(lost, d.securityBy, (v) => v < 0)
  if (fired.length) say(`what it lost in the last two days before the firing: ${shares(lost, 6)}`)
  const gained: Sums = {}
  for (const t of climbs) add(gained, t.gains, (v) => v > 0)
  if (climbs.length) say(`what paid for the climbs: ${shares(gained, 4)}`)
}

async function climbFrom(day: number, security: number): Promise<void> {
  const games: Omit<Games, 'realism'> = {
    profile: PROFILES.beginner,
    maxDays: day + HOLE_DAYS - 1,
    hole: { day, security },
  }
  const pools: GameResult[][] = []
  for (const first of POOLS) pools.push(await play(games, first))
  const there = pools.flat().filter((g) => g.endDay >= day) // the breach ends a few before that morning
  const spells = there.map((g) => ({ g, t: g.milestones.trouble.find((t) => t.day === day) }))
  const out = spells.flatMap(({ t }) => (t?.out ? [t] : []))
  const fired = spells.filter(({ g, t }) => g.outcome === 'fired' && !t?.out).length
  console.log(
    `day ${day} from ${security}: climbed ${out.length}/${there.length}, fired first ${fired};` +
      ` the climb takes ${range(out.map((t) => t.out!.day - t.day + 1))} days,` +
      ` ${mid(out.map((t) => (t.out!.sec - t.sec) / 60))} real min`,
  )
}

if (players.length) {
  for (const first of POOLS) {
    console.log(`\n== seeds ${first}-${first + seeds - 1}`)
    for (const name of players) report(name, await play({ profile: PROFILES[name], maxDays: DAYS }, first))
  }
}
if (what.includes('holes')) {
  console.log(`\n== the beginner's hands at their best from a hole: back at 40 and off the plan in ${HOLE_DAYS} days`)
  for (const day of HOLES.day) for (const security of HOLES.security) await climbFrom(day, security)
}
