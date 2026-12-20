// The levers a person has, measured (build-person-w3m item 4). A profile plays its run to the bench of day 2, 4 and 6;
// there each lever the bench sells or switches is taken alone, on a copy of that bench, and the next three days are
// played with nothing else changed (no shopping, the terminals as the lever left them): the build points and the
// income of those three days, against the same three days taking none. Which src/streamer/ui/bench/levers.ts names
// first on that bench is noted (read, not changed): its advice under a Late forecast.
//   npx tsx scripts/balance/streamer-levers.ts <profile> <seeds> [days] [horizon]      one JSON a run to $LEVERS_OUT
//   npx tsx scripts/balance/streamer-levers.ts table <file.json...>                   the table over runs
import { readFileSync, writeFileSync } from 'node:fs'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import { UNLOCKS, unlockStatus } from '../../src/streamer/sim/systems/agents'
import { AGENTS } from '../../src/streamer/sim/systems/agents/tuning'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { UPGRADES, cannotBuy } from '../../src/streamer/sim/systems/upgrades'
import type { UpgradeId } from '../../src/streamer/sim/systems/upgrades/types'
import type { Action, GameState } from '../../src/streamer/sim/types'
import { advice, setupOf } from '../../src/streamer/ui/bench/levers'

interface Arm {
  lever: string
  points: number // build points over the horizon's days
  income: number // income over them (Gacha Gamblor's payouts left out)
  published: number | null
}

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
}

/** What this bench can take: more terminals, fast mode, each card, strap, harness and upgrade it sells and can pay. */
function leversOn(s: GameState): { lever: string; acts: Action[] }[] {
  const a = s.agents
  const out: { lever: string; acts: Action[] }[] = []
  for (let n = a.terminals.length + 1; n <= AGENTS.maxTerminals; n++)
    out.push({ lever: `terminals ${n}`, acts: Array.from({ length: n - a.terminals.length }, () => ({ type: 'agents/open' }) as Action) })
  if (!a.fast) out.push({ lever: 'fast', acts: [{ type: 'agents/fast', on: true }] })
  for (const u of UNLOCKS) {
    if (unlockStatus(s, u.id) !== 'open' || s.money.balance < u.price) continue
    out.push({ lever: u.id, acts: [{ type: 'agents/buy', id: u.id }] })
    // The Swarm run as SWARM IT on the first harness, as the bench's own lever has it.
    if (u.id === 'swarm') out.push({ lever: 'swarm as SWARM IT', acts: [{ type: 'agents/buy', id: 'swarm' }, { type: 'agents/spell', harness: 1, spell: 'SWARM IT', preset: true }] })
  }
  for (const id of Object.keys(UPGRADES) as UpgradeId[]) if (cannotBuy(s, id) === null) out.push({ lever: id, acts: [{ type: 'mods/buy', id }] })
  return out
}

/** The next `horizon` days from a copy of `bench` with `acts` taken, the profile buying nothing and its terminals kept. */
function arm(bench: GameState, profile: BotProfile, seed: number, lever: string, acts: Action[], horizon: number): Arm {
  const s = structuredClone(bench)
  for (const a of acts) dispatch(s, a)
  const n = s.agents.terminals.length
  const kept: BotProfile = {
    ...profile,
    shop: undefined,
    ...(profile.code ? { code: { ...profile.code, terminals: n } } : {}),
    ...(profile.person ? { person: { ...profile.person, terminals: [[1, n]] } } : {}),
  }
  const bot = makeBot(kept, seed)
  const from = s.build.points
  let income = 0
  for (let d = 0; d < horizon && s.clock.phase !== 'won'; d++) {
    playDay(s, bot)
    income += earnedOf(s.money.today)
  }
  return { lever, points: s.build.points - from, income, published: s.clock.phase === 'won' ? s.clock.score!.day : null }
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
    const base = arm(bench, profile, seed, 'none', [], horizon)
    const arms = leversOn(bench).map((l) => arm(bench, profile, seed, l.lever, l.acts, horizon))
    out.push({ profile: name, seed, day, horizon, money: bench.money.balance, terminals: bench.agents.terminals.length, owned: owned(bench), named: named(bench), base, arms })
    process.stderr.write(`${name} ${seed} day ${day}: ${arms.length} levers, named ${out.at(-1)!.named}\n`)
  }
  return out
}

function table(benches: Bench[]): void {
  const pad = (x: string | number, n: number): string => String(x).padStart(n)
  const rows = new Map<string, { helped: number; n: number; dp: number[]; di: number[] }>()
  for (const b of benches)
    for (const a of b.arms) {
      const key = `${b.profile}|${b.day}|${a.lever}`
      const r = rows.get(key) ?? { helped: 0, n: 0, dp: [], di: [] }
      r.n++
      if (a.points > b.base.points) r.helped++
      r.dp.push(a.points - b.base.points)
      r.di.push(a.income - b.base.income)
      rows.set(key, r)
    }
  const seeds = new Set(benches.map((b) => b.seed)).size
  console.log(`profile    day  lever                 helped  of   mean d points  mean d income   (the next ${benches[0]?.horizon} days, against taking none; ${seeds} seeds)`)
  const mean = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length)
  const keys = [...rows.keys()].sort((x, y) => {
    const [px, dx] = x.split('|')
    const [py, dy] = y.split('|')
    return px!.localeCompare(py!) || Number(dx) - Number(dy) || mean(rows.get(y)!.dp) - mean(rows.get(x)!.dp)
  })
  for (const key of keys) {
    const [p, d, l] = key.split('|')
    const r = rows.get(key)!
    console.log([p!.padEnd(10), pad(d!, 3), ' ', l!.padEnd(20), pad(r.helped, 6), pad(r.n, 4), pad(Math.round(mean(r.dp)), 15), pad(`$${Math.round(mean(r.di)).toLocaleString('en-US')}`, 14)].join(' '))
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
