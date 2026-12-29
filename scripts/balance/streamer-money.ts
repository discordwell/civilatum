// What a price, a job's size or the stream's pay does to every kind of player, in one table (build-money-w3t): the day
// each publishes and the word it earns, what it earns and burns a day, what held its build back, and what is left. The
// command to run after turning AGENTS.costPerSec, AGENTS.pointsPerSec, MONEY or the lines of the score (CLOCK), or before,
// with the change on the command line and nothing edited:
//   npx tsx scripts/balance/streamer-money.ts [seeds] [profiles] [NAME.key=value | NAME.key*=factor ...]
//   npx tsx scripts/balance/streamer-money.ts 4201-4216 person,beginner AGENTS.pointsPerSec*=1.5 AGENTS.costPerSec=80
// And what limits them, by turning the price and then the hands (ASKS):
//   npx tsx scripts/balance/streamer-money.ts ask 4201-4208 person
// seeds: a list, a range or both (4201-4204,4301). NAME: AGENTS, MONEY, CLOCK, AUDIENCE, INBOX, GUESTS, GACHA, STUFF, PERSON
// (the scripted hands). A factor on a table of numbers (AGENTS.pointsPerSec, MONEY.donoSizes) multiplies each.
// PROCS runs are played at a time (3). ROWS=<file> keeps a JSON line a run; `table <file...>` prints saved rows again.
// DAYS caps a run (60). FROM=<fixture> starts each run there (sim/fixtures.ts).
// profiles: sim/bot.ts PROFILES and streamer-players.ts PLAYERS (the one-note players and the plans of the last balance pass).
// Everybody but `stuck` pulls the face the lights ask for, 2 s after they come on (a beginner 4 s); FACE=none for what the
// scripts do by themselves.
//
// Shares are of the live seconds of the building days, day 2 to the day before publishing (scripts/balance/limits.ts):
// hands (a ticket and the money were there, the hands were not), stop (money stopped a terminal), short (stopped, or
// money kept the player out of Fast), busy (every terminal at work), play (a playtest ran). `late` is the share money was
// short in the last third of those days. left: money in hand at the end, in days of the run's income. broke: mornings with
// under a ball's price; all built: stream days until the last point was in; dry: mornings that could not start one job.
import { spawn } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import { fixtureState } from '../../src/streamer/sim/fixtures'
import type { FixtureName } from '../../src/streamer/sim/fixtures'
import { PERSON } from '../../src/streamer/sim/person'
import { startCost } from '../../src/streamer/sim/systems/agents/jobs'
import { AGENTS } from '../../src/streamer/sim/systems/agents/tuning'
import { AUDIENCE } from '../../src/streamer/sim/systems/audience/tuning'
import { TOTAL_POINTS } from '../../src/streamer/sim/systems/build'
import { CLOCK } from '../../src/streamer/sim/systems/clock/tuning'
import { GACHA } from '../../src/streamer/sim/systems/gacha/tuning'
import { GUESTS_TUNING } from '../../src/streamer/sim/systems/guests/tuning'
import { INBOX } from '../../src/streamer/sim/systems/inbox/tuning'
import { criticalFans, earnedOf, isBroke } from '../../src/streamer/sim/systems/money'
import { MONEY } from '../../src/streamer/sim/systems/money/tuning'
import { STUFF } from '../../src/streamer/sim/systems/stuff/tuning'
import { addLimits, moneyShort, noLimits, tickLimits } from './limits'
import type { Limits } from './limits'
import { PLAYERS, reactions } from './streamer-players'

const TABLES: Record<string, object> = { AGENTS, MONEY, CLOCK, AUDIENCE, INBOX, GUESTS: GUESTS_TUNING, GACHA, PERSON, STUFF }

/** Set one number, or scale one or a table of them, for this process only. */
function turn(arg: string): void {
  const m = /^(\w+)(?:\.([\w.]+))?(\*?=)(-?[\d.]+)$/.exec(arg)
  if (!m) throw new Error(`cannot read "${arg}": NAME.key=value or NAME.key*=factor`)
  const [, name, path, op, num] = m
  const x = Number(num)
  const keys = path?.split('.') ?? []
  const last = keys.pop()
  let at = TABLES[name!] as Record<string, unknown> | undefined
  for (const k of keys) at = at?.[k] as Record<string, unknown> | undefined
  if (!at || last === undefined || !(last in at)) throw new Error(`no ${name}.${path}`)
  const was = at[last]
  if (op === '=') at[last] = x
  else if (typeof was === 'number') at[last] = was * x
  else for (const k of Object.keys(was as object)) (was as Record<string, number>)[k]! *= x
}

interface Row {
  profile: string
  seed: number
  won: boolean
  at: number // stream days to publishing: 12.5 is midway through day 13
  day: number
  built: number // stream days until the last point was in: the rest is testing
  income: number
  tokens: number
  left: number
  build: Limits
  late: Limits // the last third of the building days
  days: number
  broke: number
  dry: number
  dead: number
  refused: number
  prompts: number
  floor: number | null // stream days until the critical audience, from a fixture under it
  money: number[] // each night
  fans: number[]
  by: string[] // each day: points, hands/stop/short/agents
}

function play(name: string, seed: number): Row {
  const player = PLAYERS[name]?.()
  const given = player?.profile ?? (PROFILES as Record<string, BotProfile>)[name]
  if (!given) throw new Error(`no profile ${name}: ${[...Object.keys(PROFILES), ...Object.keys(PLAYERS)].join(', ')}`)
  // A run has mail to answer: a profile that talks and was given no policy reads it and takes every guest.
  const profile: BotProfile = given.mail || given.talk <= 0 ? given : { ...given, mail: 'answer' }
  const faces = process.env.FACE !== 'none' && given.react > 0 && name !== 'stuck'
  const from = process.env.FROM as FixtureName | undefined
  const s = from ? fixtureState(from, seed) : createGame(seed)
  const bot = makeBot(profile, seed)
  const cap = Number(process.env.DAYS ?? 60)
  const row: Row = { profile: name, seed, won: false, at: 0, day: 0, built: 0, income: 0, tokens: 0, left: 0, build: noLimits(), late: noLimits(), days: 0, broke: 0, dry: 0, dead: 0, refused: 0, prompts: 0, floor: null, money: [], fans: [], by: [] }
  const byDay: { day: number; l: Limits }[] = []
  let earned = 0
  while (s.clock.phase !== 'won' && row.days < cap) {
    if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
    const m = s.money
    if (s.clock.day > 1) {
      if (isBroke(s)) row.broke++
      if (m.balance < startCost(s)) row.dry++
    }
    const l = noLimits()
    const points = s.build.points
    playDay(s, bot, (x) => {
      for (const e of x.outbox) if (e.type === 'agents/refused' && e.cost !== undefined) row.refused++
      x.outbox.length = 0
      tickLimits(l, x, bot.coder, 0.1)
      if (row.built === 0 && x.build.points >= TOTAL_POINTS) row.built = x.clock.day - 1 + x.clock.sec / CLOCK.liveSec
      player?.turn?.(x, profile, bot)
      if (faces) reactions(x, bot, name === 'beginner' ? 4 : 2)
    })
    byDay.push({ day: s.clock.day, l })
    row.days++
    row.prompts += s.agents.today.prompts
    row.tokens += m.today.spent.tokens + m.today.creditUsed
    earned += earnedOf(m.today)
    row.money.push(Math.round(m.balance))
    row.fans.push(Math.round(s.audience.fans))
    if (s.clock.endedBy === 'dead') row.dead++
    if (row.floor === null && from && s.audience.fans >= criticalFans()) row.floor = row.days
    const p = (x: number): number => Math.round((100 * x) / Math.max(1, l.live))
    row.by.push(`+${Math.round(s.build.points - points)} ${p(l.hands)}/${p(l.moneyStop)}/${p(moneyShort(l))}/${p(l.busy)}`)
  }
  row.won = s.clock.phase === 'won'
  row.day = s.clock.day
  row.at = s.clock.day - 1 + s.clock.sec / CLOCK.liveSec
  row.income = earned / row.days
  row.tokens /= row.days
  row.prompts /= row.days
  row.left = s.money.balance / Math.max(1, row.income)
  const build = byDay.filter((d) => d.day >= 2 && (!row.won || d.day < row.day))
  for (const d of build) addLimits(row.build, d.l)
  for (const d of build.slice(Math.floor((2 * build.length) / 3))) addLimits(row.late, d.l)
  return row
}

// ---------- the table ----------

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const k = (n: number): string => `$${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`
const early = (d: number): boolean => d <= CLOCK.earlyBy
const late = (d: number): boolean => d >= CLOCK.lateFrom

function table(rows: Row[]): void {
  console.log(`critical audience ${Math.round(criticalFans())} fans of ${AUDIENCE.startFans}; early by ${CLOCK.earlyBy}, late from ${CLOCK.lateFrom}; ${TOTAL_POINTS} points`)
  console.log('| profile | runs | publishes (range) | all built | early / on time / late | income a day | tokens a day | left, days | hands / stop / short / busy / play | short late | prompts | refused | broke / dry | dead |')
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
  for (const name of [...new Set(rows.map((r) => r.profile))]) {
    const rs = rows.filter((r) => r.profile === name)
    const days = rs.map((r) => (r.won ? r.day : Infinity))
    const l = noLimits()
    const end = noLimits()
    for (const r of rs) {
      addLimits(l, r.build)
      addLimits(end, r.late)
    }
    const share = (x: number, of = l): string => ((100 * x) / Math.max(1, of.live)).toFixed(0)
    const cells = [
      name,
      rs.length,
      `d${mean(rs.map((r) => r.day)).toFixed(1)} (${Math.min(...days)}-${Math.max(...days)})`,
      mean(rs.filter((r) => r.built > 0).map((r) => r.built)).toFixed(1),
      `${days.filter(early).length} / ${days.filter((d) => !early(d) && !late(d)).length} / ${days.filter(late).length}`,
      k(mean(rs.map((r) => r.income))),
      k(mean(rs.map((r) => r.tokens))),
      mean(rs.map((r) => r.left)).toFixed(1),
      [l.hands, l.moneyStop, moneyShort(l), l.busy, l.play].map((x) => share(x)).join(' / '),
      share(moneyShort(end), end),
      mean(rs.map((r) => r.prompts)).toFixed(1),
      mean(rs.map((r) => r.refused)).toFixed(1),
      `${mean(rs.map((r) => r.broke)).toFixed(1)} / ${mean(rs.map((r) => r.dry)).toFixed(1)}`,
      mean(rs.map((r) => r.dead)).toFixed(1),
    ]
    console.log(`| ${cells.join(' | ')} |`)
    const floors = rs.flatMap((r) => (r.floor === null ? [] : [r.floor]))
    if (floors.length > 0) console.log(`  ${name}: critical audience after ${mean(floors).toFixed(1)} days (${Math.min(...floors)}-${Math.max(...floors)}) on ${floors.length} of ${rs.length}`)
  }
}

const read = (f: string): Row[] => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row)

function seedsOf(arg: string): number[] {
  return arg.split(',').flatMap((x) => {
    const [a, b] = x.split('-').map(Number)
    return b === undefined ? [a!] : Array.from({ length: b - a! + 1 }, (_, i) => a! + i)
  })
}

/** Play every job, PROCS at a time, each in a process of its own with the same turns; ROWS keeps a line a run. */
async function runs(seeds: number[], names: string[], turns: string[]): Promise<Row[]> {
  const jobs = seeds.flatMap((seed) => names.map((name) => [name, String(seed)] as const))
  const out = process.env.ROWS
  const rows: Row[] = []
  let next = 0
  const run = (): Promise<void> =>
    new Promise((done, fail) => {
      const job = jobs[next++]
      if (!job) return done()
      const child = spawn(process.execPath, [...process.execArgv, process.argv[1]!, 'play', ...job, ...turns], { stdio: ['ignore', 'pipe', 'inherit'] })
      const chunks: Buffer[] = []
      child.stdout.on('data', (b: Buffer) => chunks.push(b))
      child.on('close', (code) => {
        if (code !== 0) return fail(new Error(`${job.join(' ')} exited ${code}`))
        const line = Buffer.concat(chunks).toString()
        if (out) appendFileSync(out, line)
        rows.push(JSON.parse(line) as Row)
        run().then(done, fail)
      })
    })
  await Promise.all(Array.from({ length: Number(process.env.PROCS ?? 3) }, run))
  return rows.sort((a, b) => names.indexOf(a.profile) - names.indexOf(b.profile) || a.seed - b.seed)
}

/**
 * What limits a player, asked directly: the same seeds with agent time at two thirds of its price and at half again, and
 * with hands half again as fast (typing, and the gap between prompts). The limit is what moves the publishing time more.
 */
const ASKS: [string, string[]][] = [
  ['as built', []],
  ['agent time x0.67', ['AGENTS.costPerSec*=0.667']],
  ['agent time x1.5', ['AGENTS.costPerSec*=1.5']],
  ['hands x1.5', ['PERSON.promptKeysPerSec*=1.5', 'PERSON.promptGapSec*=0.667']],
]

async function ask(seeds: number[], names: string[], turns: string[]): Promise<void> {
  const at: Record<string, number[]> = {}
  for (const [, more] of ASKS)
    for (const r of await runs(seeds, names, [...turns, ...more])) (at[r.profile] ??= []).push(r.at)
  console.log(`| profile, ${seeds.length} seeds: stream days to publishing | ${ASKS.map(([n]) => n).join(' | ')} |`)
  console.log(`|${'---|'.repeat(ASKS.length + 1)}`)
  for (const name of names) {
    const means = ASKS.map((_, i) => mean(at[name]!.slice(i * seeds.length, (i + 1) * seeds.length)))
    const moved = means.map((m, i) => (i === 0 ? m.toFixed(2) : `${m > means[0]! ? '+' : '-'}${Math.abs(m - means[0]!).toFixed(2)}`))
    console.log(`| ${[name, ...moved].join(' | ')} |`)
  }
}

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'play') {
  const [name, seed, ...turns] = rest
  for (const t of turns) turn(t)
  console.log(JSON.stringify(play(name!, Number(seed))))
} else if (cmd === 'table') {
  const files = rest.filter((x) => !x.includes('='))
  for (const t of rest.filter((x) => x.includes('='))) turn(t)
  table(files.flatMap(read))
} else {
  const args = [cmd, ...rest].filter((x): x is string => x !== undefined && x !== 'ask')
  const turns = args.filter((x) => x.includes('='))
  const [seeds = '4201-4204', names = cmd === 'ask' ? 'person' : 'stuck,beginner,average,person,keys,personBest,expert,best'] = args.filter((x) => !x.includes('='))
  if (process.env.ROWS) writeFileSync(process.env.ROWS, '')
  if (turns.length > 0) console.log(`with ${turns.join(' ')}`)
  if (cmd === 'ask') await ask(seedsOf(seeds), names.split(','), turns)
  else {
    const rows = await runs(seedsOf(seeds), names.split(','), turns)
    for (const t of turns) turn(t)
    table(rows)
  }
}
