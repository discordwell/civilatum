// The levers a person has, measured (build-person-w3m item 4). A profile plays its run to the bench of day 2, 4 and 6;
// there each lever the bench sells or switches is taken alone, on a copy of that bench, and the next three days are
// played with nothing else changed (no shopping, the terminals as the lever left them, the lever used as a player who
// bought it would: scripts/balance/levers.ts): the build points and the income of those three days, against the same
// three days taking none. A lever the profile never put to work on a bench is "not used" there, and its row counts
// only the benches where it was used. Which src/streamer/ui/bench/levers.ts names first on that bench is noted (read,
// not changed): its advice under a Late forecast.
//   npx tsx scripts/balance/streamer-levers.ts <profile> <seeds> [days] [horizon]      one JSON a run to $LEVERS_OUT
//   npx tsx scripts/balance/streamer-levers.ts table <file.json...>                   the table over runs
import { readFileSync, writeFileSync } from 'node:fs'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import type { GameState } from '../../src/streamer/sim/types'
import { advice, setupOf } from '../../src/streamer/ui/bench/levers'
import { UNUSED, arm, leversOn } from './levers'
import type { Arm } from './levers'

interface Bench {
  profile: string
  seed: number
  day: number
  horizon: number // days played after the bench
  money: number
  terminals: number
  owned: string[]
  named: string // what the bench's advice names first: a lever, "wanting <lever>" (none affordable), or "-" (not Late)
  base: Arm
  arms: Arm[]
  why: Record<string, string> // each lever's way of being used, said when it was not (levers.ts UNUSED)
}

function owned(s: GameState): string[] {
  const a = s.agents
  return [...s.mods.owned, ...a.cards.filter((c) => c !== 'builder'), ...(a.strap !== 'lanyard' ? [a.strap] : [])]
}

function named(s: GameState): string {
  const adv = advice(s, setupOf(s))
  if (!adv) return '-'
  if (adv.lever) return adv.lever.id
  if (adv.wanting) return `wanting ${adv.wanting.lever.id}`
  return adv.maxed ? 'maxed' : '-'
}

function measure(name: string, seed: number, days: number[], horizon: number): Bench[] {
  const profile = (PROFILES as Record<string, BotProfile>)[name]
  if (!profile) throw new Error(`no profile ${name}`)
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: Bench[] = []
  for (const day of days) {
    // To the bench of `day`: play the days before it as the profile does.
    while (s.clock.phase !== 'won' && !(s.clock.phase === 'bench' && s.clock.day === day)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    if (s.clock.phase === 'won') break
    const bench = structuredClone(s)
    const base = arm(bench, profile, seed, { lever: 'none', acts: [], use: { k: 'always' } }, horizon)
    const levers = leversOn(bench)
    const arms = levers.map((l) => arm(bench, profile, seed, l, horizon))
    const why = Object.fromEntries(levers.map((l) => [l.lever, UNUSED[l.use.k]]))
    out.push({ profile: name, seed, day, horizon, money: bench.money.balance, terminals: bench.agents.terminals.length, owned: owned(bench), named: named(bench), base, arms, why })
    process.stderr.write(`${name} ${seed} day ${day}: ${arms.length} levers, named ${out.at(-1)!.named}\n`)
  }
  return out
}

function table(benches: Bench[]): void {
  const pad = (x: string | number, n: number): string => String(x).padStart(n)
  // Per row: the benches it was on sale on, those where it was used, and over those the seeds it helped and the means.
  const rows = new Map<string, { n: number; used: number; helped: number; dp: number[]; di: number[]; dm: number[]; why: string }>()
  for (const b of benches)
    for (const a of b.arms) {
      const key = `${b.profile}|${b.day}|${a.lever}`
      const r = rows.get(key) ?? { n: 0, used: 0, helped: 0, dp: [], di: [], dm: [], why: b.why[a.lever] ?? '' }
      r.n++
      if (a.used) {
        r.used++
        if (a.points > b.base.points) r.helped++
        r.dp.push(a.points - b.base.points)
        r.di.push(a.income - b.base.income)
        r.dm.push(a.money - b.base.money)
      }
      rows.set(key, r)
    }
  const seeds = new Set(benches.map((b) => b.seed)).size
  console.log(`profile    day  lever                 on sale  used  helped   mean d points  mean d income   mean d money   (the next ${benches[0]?.horizon} days, against taking none, over the benches it was used on; ${seeds} seeds)`)
  const mean = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length)
  const keys = [...rows.keys()].sort((x, y) => {
    const [px, dx] = x.split('|')
    const [py, dy] = y.split('|')
    const [rx, ry] = [rows.get(x)!, rows.get(y)!]
    return px!.localeCompare(py!) || Number(dx) - Number(dy) || Number(ry.used > 0) - Number(rx.used > 0) || mean(ry.dp) - mean(rx.dp)
  })
  for (const key of keys) {
    const [p, d, l] = key.split('|')
    const r = rows.get(key)!
    const head = [p!.padEnd(10), pad(d!, 3), ' ', l!.padEnd(20), pad(r.n, 7), pad(r.used, 5)]
    if (r.used === 0) {
      console.log([...head, `   not used: ${r.why}`].join(' '))
      continue
    }
    const tail = r.used < r.n ? `   (not used on ${r.n - r.used}: ${r.why})` : ''
    const dollars = (xs: number[]): string => pad(`$${Math.round(mean(xs)).toLocaleString('en-US')}`, 14)
    console.log([...head, pad(r.helped, 7), pad(Math.round(mean(r.dp)), 15), dollars(r.di), dollars(r.dm)].join(' ') + tail)
  }
  console.log('\nnamed first by the bench (ui/bench/levers.ts advice), by profile and day:')
  const named = new Map<string, Record<string, number>>()
  for (const b of benches) {
    const key = `${b.profile} day ${b.day}`
    const m = named.get(key) ?? {}
    m[b.named] = (m[b.named] ?? 0) + 1
    named.set(key, m)
  }
  for (const [key, m] of named) console.log(`  ${key}: ${Object.entries(m).map(([l, n]) => `${l} x${n}`).join(', ')}`)
  console.log(`\nbase (taking none), by profile and day: mean points and income over the ${benches[0]?.horizon} days`)
  const bases = new Map<string, Bench[]>()
  for (const b of benches) bases.set(`${b.profile}|${b.day}`, [...(bases.get(`${b.profile}|${b.day}`) ?? []), b])
  for (const [key, bs] of bases) console.log(`  ${key.replace('|', ' day ')}: ${Math.round(mean(bs.map((b) => b.base.points)))} points, $${Math.round(mean(bs.map((b) => b.base.income))).toLocaleString('en-US')}, money at the bench $${Math.round(mean(bs.map((b) => b.money))).toLocaleString('en-US')}, terminals ${bs.map((b) => b.terminals).join('/')}`)
}

if (process.argv[2] === 'table') {
  table(process.argv.slice(3).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Bench[]))
} else {
  const name = process.argv[2] ?? 'person'
  const seeds = (process.argv[3] ?? '4201').split(',').map(Number)
  const days = (process.argv[4] ?? '2,4,6').split(',').map(Number)
  const horizon = Number(process.argv[5] ?? 3)
  const all = seeds.flatMap((seed) => measure(name, seed, days, horizon))
  if (process.env.LEVERS_OUT) writeFileSync(process.env.LEVERS_OUT, JSON.stringify(all, null, 1))
  table(all)
}
