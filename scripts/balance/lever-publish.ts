// The bench's levers measured by the score (build-lever-w3q item 4). The owner's score is the day VIBESLOP is
// published, so a lever helps when the run publishes sooner. A profile plays its run to the bench of each day given;
// there each lever the bench's model weighs (a second, third and fourth terminal, Fast, the Swarm, the Climbing
// Harness, the Chest Rig, the Conductor) and each set the bench would name (ui/bench/levers.ts advice, under both
// naming rules) is taken on a copy of that bench, and the copy is played on to publishing, against the same bench
// with nothing taken. Both arms play on by the profile's own plan: its hands, its shop and its bench each morning (its
// harnesses refilled from their recipes, a Conductor kept on the ring), with its terminals as the bench left them,
// the lever's own included (its schedule of terminals is itself made of levers this weighs). Per arm: the day and
// second it published, the income a stream day, the dead streams, the seconds a job waited for money, the next
// bench's forecast, and what the bench's model said of the arm's desk on the bench (its day, and the typing it adds).
//   npx tsx scripts/balance/lever-publish.ts all <seeds> [days]   the one command: person and personMic on each seed, 3
//     processes at a time, their lines to $LEVER_PUBLISH_OUT (default: a folder in the system's temporary directory),
//     then the table (notes/lever-to-publishing.md was made by it)
//   npx tsx scripts/balance/lever-publish.ts <profile> <seeds> [days] [maxDays]   one JSON line a bench, to stdout
//     ARMS=named: only taking none and the lever the bench names (levers.ts NAMING), to check the bench's own choice
//   npx tsx scripts/balance/lever-publish.ts table <file.jsonl...>                 the table in Markdown
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import { UNLOCKS, unlockStatus } from '../../src/streamer/sim/systems/agents'
import { AGENTS } from '../../src/streamer/sim/systems/agents/tuning'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { UPGRADES, owns } from '../../src/streamer/sim/systems/upgrades'
import type { Action, GameState } from '../../src/streamer/sim/types'
import { TICK_SEC } from '../../src/streamer/sim/types'
import { setupOf, typingOf } from '../../src/streamer/ui/bench/hands'
import { NAMING, advice, buyOf } from '../../src/streamer/ui/bench/levers'
import type { Lever, Naming } from '../../src/streamer/ui/bench/levers'
import { forecast } from '../../src/streamer/ui/bench/pace'

/** Seconds a day more typed before the bench's model calls a desk costly to the stream (levers.ts SAME_TYPING_SEC). */
const SAME_TYPING_SEC = 5

export interface Run {
  arm: string
  kind: 'none' | 'single' | 'named'
  said: number | null // the bench's day for the arm's desk: "With today's changes", or the forecast when unchanged
  typing: number | null // seconds a day the arm's desk types more than the bench's, by the model
  published: number | null // the day it published, with the share of that day's stream gone: 12.5 is midway through day 12
  income: number // income a stream day, from the bench's day to publishing (Gacha Gamblor's payouts left out)
  dead: number // streams that died
  wait: number // terminal-seconds a job waited for money
  next: number | null // the next bench's forecast
  days: number // stream days played
}

export interface Bench {
  profile: string
  seed: number
  day: number
  money: number
  terminals: number
  owned: string[]
  forecast: number | null
  named: Record<Naming, string | null>
  runs: Run[]
}

const ORDINAL = ['', 'first', 'second', 'third', 'fourth']

function owned(s: GameState): string[] {
  const a = s.agents
  return [...s.mods.owned, ...a.cards.filter((c) => c !== 'builder'), ...(a.strap !== 'lanyard' ? [a.strap] : [])]
}

const fill = (s: GameState): Action => ({ type: 'agents/spell', harness: 1, spell: s.agents.harnesses[0]!.spell, preset: true })

/**
 * The single levers on sale on this bench, each as a player who takes it would: terminals opened, Fast on, a part
 * bought and put to work by its harness's recipe (the Conductor bought with the Chest Rig when the rig is not owned,
 * and put on the head ring). Only what the money in hand pays for.
 */
function singles(s: GameState): { arm: string; acts: Action[] }[] {
  const a = s.agents
  const out: { arm: string; acts: Action[] }[] = []
  for (let n = a.terminals.length + 1; n <= AGENTS.maxTerminals; n++)
    out.push({ arm: `a ${ORDINAL[n]} terminal`, acts: Array.from({ length: n - a.terminals.length }, () => ({ type: 'agents/open' }) as Action) })
  if (!a.fast) out.push({ arm: 'Fast', acts: [{ type: 'agents/fast', on: true }] })
  const price = (id: string): number => UNLOCKS.find((u) => u.id === id)!.price
  const open = (id: 'swarm' | 'planner' | 'climbing' | 'chestRig' | 'conductor'): boolean => unlockStatus(s, id) === 'open'
  const buy = (...ids: string[]): Action[] => ids.map((id) => ({ type: 'agents/buy', id }) as Action)
  const pays = (...ids: string[]): boolean => s.money.balance >= ids.reduce((x, id) => x + price(id), 0)
  if (open('swarm') && pays('swarm')) out.push({ arm: 'the Swarm', acts: [...buy('swarm'), fill(s)] })
  if (open('planner') && pays('planner')) out.push({ arm: 'the Planner', acts: [...buy('planner'), fill(s)] })
  // The Swarm with the worker cap's first rung, which gives it the agents (build-money-w3t).
  const cap = UPGRADES.workers8.price
  if (!owns(s, 'workers8') && s.money.balance >= cap + (open('swarm') ? price('swarm') : 0))
    out.push({
      arm: open('swarm') ? 'the Cubicles and the Swarm' : 'the Cubicles',
      acts: [{ type: 'mods/buy', id: 'workers8' }, ...(open('swarm') ? [...buy('swarm'), fill(s)] : [])],
    })
  if (open('climbing') && pays('climbing')) out.push({ arm: 'the Climbing Harness', acts: [...buy('climbing'), fill(s)] })
  if (open('chestRig') && pays('chestRig')) out.push({ arm: 'the Chest Rig', acts: [...buy('chestRig'), fill(s)] })
  const ring: Action = { type: 'agents/head', harness: 1, on: true }
  if (open('conductor') && pays('conductor')) out.push({ arm: 'the Conductor', acts: [...buy('conductor'), fill(s), ring] })
  else if (open('chestRig') && s.build.tier >= UNLOCKS.find((u) => u.id === 'conductor')!.tier && pays('chestRig', 'conductor'))
    out.push({ arm: 'the Conductor', acts: [...buy('chestRig', 'conductor'), fill(s), ring] })
  return out
}

/** A lever the bench names, as its shop rows and its button take it: each part bought, then the rest at once. */
const taken = (l: Lever): Action[] => [...l.buy.map(buyOf), ...l.rest]

/** The bench's model on the arm's desk: the day it prints and the typing it adds a day over the bench's own desk. */
function said(bench: GameState, s: GameState): { said: number | null; typing: number | null } {
  const from = setupOf(bench)
  const f = forecast(bench)
  if (!f || f.day === null) return { said: null, typing: null }
  const tip = advice(s, from)
  const typing = typingOf(setupOf(s), from, f.perDay) - typingOf(from, from, f.perDay)
  return { said: tip?.today?.day ?? f.day, typing }
}

/** The bench with `acts` taken, played on by the profile's own plan, its terminals as the acts leave them, to publishing. */
function run(bench: GameState, profile: BotProfile, seed: number, arm: string, kind: Run['kind'], acts: Action[], maxDays: number): Run {
  const s = structuredClone(bench)
  for (const a of acts) dispatch(s, a)
  const model = said(bench, s)
  const n = s.agents.terminals.length
  const conduct = profile.code?.conduct || s.agents.harnesses[0]!.head
  const kept: BotProfile = {
    ...profile,
    ...(profile.code ? { code: { ...profile.code, conduct } } : {}),
    ...(profile.person ? { person: { ...profile.person, terminals: [[1, n]] } } : {}),
  }
  const bot = makeBot(kept, seed)
  let income = 0
  let dead = 0
  let wait = 0
  let days = 0
  let next: number | null = null
  const watch = (x: GameState): void => {
    for (const t of x.agents.terminals) if (t.job?.wait === 'money') wait += TICK_SEC
  }
  while (s.clock.phase !== 'won' && s.clock.day < bench.clock.day + maxDays) {
    if (s.clock.phase === 'summary') {
      dispatch(s, { type: 'clock/nextDay' })
      if (days === 1) next = forecast(s)?.day ?? null
      continue
    }
    playDay(s, bot, watch)
    days++
    income += earnedOf(s.money.today)
    if (s.clock.endedBy === 'dead') dead++
  }
  const sc = s.clock.phase === 'won' ? s.clock.score : null
  const published = sc ? sc.day + sc.sec / 360 : null
  return { arm, kind, ...model, published, income: income / Math.max(1, days), dead, wait, next, days }
}

function measure(name: string, seed: number, days: number[], maxDays: number): void {
  const profile = (PROFILES as Record<string, BotProfile>)[name]
  if (!profile) throw new Error(`no profile ${name}`)
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  for (const day of days) {
    while (s.clock.phase !== 'won' && !(s.clock.phase === 'bench' && s.clock.day === day)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    if (s.clock.phase === 'won') break
    const bench = structuredClone(s)
    const from = setupOf(bench)
    const named: Record<Naming, Lever | null> = {
      keeps: advice(bench, from, 'keeps')?.lever ?? null,
      any: advice(bench, from, 'any')?.lever ?? null,
      paid: advice(bench, from, 'paid')?.lever ?? null,
    }
    const only = process.env.ARMS === 'named'
    const arms: { arm: string; kind: Run['kind']; acts: Action[] }[] = [
      { arm: 'none', kind: 'none', acts: [] },
      ...(only ? [] : singles(bench).map((x) => ({ ...x, kind: 'single' as const }))),
    ]
    for (const l of only ? [named[NAMING]] : [named.keeps, named.any, named.paid])
      if (l && !arms.some((x) => x.arm === l.id)) arms.push({ arm: l.id, kind: 'named', acts: taken(l) })
    const runs = arms.map((x) => run(bench, profile, seed, x.arm, x.kind, x.acts, maxDays))
    const out: Bench = {
      profile: name,
      seed,
      day,
      money: Math.round(bench.money.balance),
      terminals: bench.agents.terminals.length,
      owned: owned(bench),
      forecast: forecast(bench)?.day ?? null,
      named: { keeps: named.keeps?.id ?? null, any: named.any?.id ?? null, paid: named.paid?.id ?? null },
      runs,
    }
    console.log(JSON.stringify(out))
    process.stderr.write(`${name} ${seed} day ${day}: ${runs.length} arms\n`)
  }
}

// ---------- the table ----------

const mean = (xs: number[]): number => xs.reduce((x, y) => x + y, 0) / Math.max(1, xs.length)
const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-')
const k = (x: number): string => `$${(x / 1000).toFixed(1)}k`

function table(benches: Bench[]): void {
  const pools = [...new Set(benches.map((b) => b.seed))].sort((a, b) => a - b)
  console.log(`Seeds ${pools[0]}-${pools.at(-1)} (${pools.length}). Each row: the lever taken on that bench against nothing taken, both played on to publishing.`)
  console.log('"sooner" counts the benches where it published earlier (by the day and the share of its stream), "later" later;')
  console.log('d day is the mean change in the publishing day; income is a stream day\'s; dead and waited are against taking none;')
  console.log('"adds typing" is the bench\'s model (more than 5 s a day over the bench\'s desk); "said" is the bench\'s day for that desk.\n')
  const groups = new Map<string, { b: Bench; r: Run; base: Run }[]>()
  for (const b of benches) {
    const base = b.runs.find((r) => r.kind === 'none')!
    for (const r of b.runs) {
      if (r.kind === 'none') continue
      const key = `${b.profile}|${b.day}|${r.kind === 'named' ? `named: ${r.arm}` : r.arm}`
      groups.set(key, [...(groups.get(key) ?? []), { b, r, base }])
    }
  }
  console.log('| profile | day | lever | benches | adds typing | sooner | later | d day | income a day | d dead | d waited s | said - published |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|')
  const keys = [...groups.keys()].sort((x, y) => {
    const [px, dx, lx] = x.split('|')
    const [py, dy, ly] = y.split('|')
    return px!.localeCompare(py!) || Number(dx) - Number(dy) || lx!.localeCompare(ly!)
  })
  for (const key of keys) {
    const [p, d, l] = key.split('|')
    const g = groups.get(key)!
    const both = g.filter((x) => x.r.published !== null && x.base.published !== null)
    const dd = both.map((x) => x.r.published! - x.base.published!)
    const typing = g.filter((x) => x.r.typing !== null && x.r.typing > SAME_TYPING_SEC).length
    const saidOff = g.filter((x) => x.r.said !== null && x.r.published !== null).map((x) => x.r.said! - Math.floor(x.r.published!))
    console.log(
      `| ${p} | ${d} | ${l} | ${g.length} | ${g.some((x) => x.r.typing !== null) ? `${typing}/${g.length}` : '-'} | ${dd.filter((x) => x < 0).length} | ${dd.filter((x) => x > 0).length} | ${f1(mean(dd))} | ` +
        `${k(mean(g.map((x) => x.r.income)))} (${k(mean(g.map((x) => x.r.income - x.base.income)))}) | ${f1(mean(g.map((x) => x.r.dead - x.base.dead)))} | ` +
        `${Math.round(mean(g.map((x) => x.r.wait - x.base.wait)))} | ${saidOff.length ? f1(mean(saidOff)) : '-'} |`,
    )
  }
  console.log('\nTaking none, by profile and day: published (mean, range), income a stream day, dead streams, waited for money.\n')
  console.log('| profile | day | benches | published | income a day | dead | waited s | forecast on the bench |')
  console.log('|---|---|---|---|---|---|---|---|')
  const bases = new Map<string, Bench[]>()
  for (const b of benches) bases.set(`${b.profile}|${b.day}`, [...(bases.get(`${b.profile}|${b.day}`) ?? []), b])
  for (const [key, bs] of bases) {
    const [p, d] = key.split('|')
    const r = bs.map((b) => b.runs.find((x) => x.kind === 'none')!)
    const pub = r.map((x) => x.published ?? NaN)
    console.log(
      `| ${p} | ${d} | ${bs.length} | ${f1(mean(pub))} (${f1(Math.min(...pub))}-${f1(Math.max(...pub))}) | ${k(mean(r.map((x) => x.income)))} | ${f1(mean(r.map((x) => x.dead)))} | ` +
        `${Math.round(mean(r.map((x) => x.wait)))} | ${bs[0]!.forecast === null ? '-' : f1(mean(bs.map((b) => b.forecast ?? NaN)))} |`,
    )
  }
  console.log('\nWhat each rule names, by profile and day (a lever id, or "-" for none).\n')
  for (const rule of ['keeps', 'any', 'paid'] as const) {
    const named = new Map<string, Record<string, number>>()
    for (const b of benches) {
      const key = `${b.profile} day ${b.day}`
      const m = named.get(key) ?? {}
      const id = b.named[rule] ?? '-'
      m[id] = (m[id] ?? 0) + 1
      named.set(key, m)
    }
    console.log(`- ${rule}: ${[...named].map(([key, m]) => `${key}: ${Object.entries(m).map(([l, n]) => `${l} x${n}`).join(', ')}`).join('; ')}`)
  }
  // Each rule as a player who takes what it names: on every bench, the named lever's run against taking none (a bench
  // that names nothing counts as taking none).
  console.log('\nEach rule taken: the lever it names on each bench, against taking none (none named counts as none taken).\n')
  console.log('| rule | profile | day | benches | named | sooner | later | d day | d income a day | d dead | d waited s | next - said, within 2 |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|')
  for (const rule of ['keeps', 'any', 'paid'] as const) {
    // A rule whose lever was not played on some bench (ARMS=named plays only the bench's own rule's) is left out.
    const missing = benches.filter((b) => b.named[rule] && !b.runs.some((r) => r.arm === b.named[rule])).length
    if (missing > 0) {
      console.log(`| ${rule} | (its lever not played on ${missing} benches) | | | | | | | | | | |`)
      continue
    }
    const by = new Map<string, Bench[]>()
    for (const b of benches) if (rule in b.named) by.set(`${b.profile}|${b.day}`, [...(by.get(`${b.profile}|${b.day}`) ?? []), b])
    for (const [key, bs] of by) {
      const [p, d] = key.split('|')
      const rows = bs.map((b) => {
        const base = b.runs.find((r) => r.kind === 'none')!
        const id = b.named[rule]
        const r = id ? (b.runs.find((x) => x.arm === id) ?? null) : base
        return { base, r, named: !!id }
      })
      const dd = rows.filter((x) => x.r && x.r.published !== null && x.base.published !== null).map((x) => x.r!.published! - x.base.published!)
      const named = rows.filter((x) => x.named && x.r)
      const off = named.filter((x) => x.r!.next !== null && x.r!.said !== null).map((x) => Math.abs(x.r!.next! - x.r!.said!) <= 2)
      console.log(
        `| ${rule} | ${p} | ${d} | ${bs.length} | ${named.length} | ${dd.filter((x) => x < 0).length} | ${dd.filter((x) => x > 0).length} | ${f1(mean(dd))} | ` +
          `${k(mean(rows.filter((x) => x.r).map((x) => x.r!.income - x.base.income)))} | ${f1(mean(rows.filter((x) => x.r).map((x) => x.r!.dead - x.base.dead)))} | ` +
          `${Math.round(mean(rows.filter((x) => x.r).map((x) => x.r!.wait - x.base.wait)))} | ${off.filter(Boolean).length}/${off.length} |`,
      )
    }
  }
}

const readBenches = (f: string): Bench[] =>
  readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Bench)

/** Person and personMic on each seed, 3 processes at a time (this script per profile and seed), then the table. */
async function all(seeds: string[], days: string): Promise<void> {
  const out = process.env.LEVER_PUBLISH_OUT ?? mkdtempSync(join(tmpdir(), 'lever-publish-'))
  mkdirSync(out, { recursive: true })
  const jobs = ['person', 'personMic'].flatMap((p) => seeds.map((seed) => [p, seed] as const))
  const cli = resolve('node_modules/tsx/dist/cli.mjs')
  const self = new URL(import.meta.url).pathname
  let next = 0
  const run = (): Promise<void> =>
    new Promise((done, fail) => {
      const job = jobs[next++]
      if (!job) return done()
      const [p, seed] = job
      const lines: Buffer[] = []
      const child = spawn(process.execPath, [cli, self, p, seed, days], { stdio: ['ignore', 'pipe', 'inherit'] })
      child.stdout.on('data', (b: Buffer) => lines.push(b))
      child.on('exit', (code) => {
        if (code !== 0) return fail(new Error(`${p} ${seed} exited ${code}`))
        writeFileSync(join(out, `${p}-${seed}.jsonl`), Buffer.concat(lines))
        run().then(done, fail)
      })
    })
  await Promise.all([run(), run(), run()])
  console.log(`lines in ${out}\n`)
  table(readdirSync(out).filter((f) => f.endsWith('.jsonl')).flatMap((f) => readBenches(join(out, f))))
}

if (process.argv[2] === 'table') {
  table(process.argv.slice(3).flatMap(readBenches))
} else if (process.argv[2] === 'all') {
  await all((process.argv[3] ?? '4201,4202,4203,4204,4205,4206,4207,4208').split(','), process.argv[4] ?? '1,2,4,6')
} else {
  const name = process.argv[2] ?? 'person'
  const seeds = (process.argv[3] ?? '4201').split(',').map(Number)
  const days = (process.argv[4] ?? '1,2,4,6').split(',').map(Number)
  const maxDays = Number(process.argv[5] ?? 40)
  for (const seed of seeds) measure(name, seed, days, maxDays)
}
