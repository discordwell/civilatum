// The balance bot's command line:
//   pnpm bot -- --profile expert --realism standard --seeds 20 --maxDays 40 [--json]
// Games run in parallel worker threads, one batch per profile, and print as one table per profile
// (src/bot/README.md explains the columns). --json prints every game's full day-by-day timeline instead.
import { availableParallelism } from 'node:os'
import { parseArgs } from 'node:util'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import type { Realism } from '../sim/types'
import { BUILD_ORDERS, PROFILE_NAMES, PROFILES, isBuildOrderName, isProfileName, type ProfileName } from './policies'
import { OUTCOMES, runGame, summarize, type BatchSummary, type GameResult } from './run'
import { UPGRADES } from '../content/upgrades'
import { scorecard } from './scorecard'

interface Job {
  profile: ProfileName
  realism: Realism
  maxDays: number
  order: readonly string[] | null
  seeds: number[]
}

function runJob(job: Job): GameResult[] {
  const profile = PROFILES[job.profile]
  return job.seeds.map((seed) => runGame({ seed, profile, realism: job.realism, maxDays: job.maxDays, ...(job.order ? { order: job.order } : {}) }))
}

// ---------- the worker side ----------

if (!isMainThread) {
  parentPort!.postMessage(runJob(workerData as Job))
}

// ---------- arguments ----------

interface Options {
  profiles: ProfileName[]
  realism: Realism
  seeds: number
  firstSeed: number
  maxDays: number
  order: readonly string[] | null
  orderLabel: string
  json: boolean
  card: boolean
  threads: number
}

const USAGE = `usage: pnpm bot -- [--profile expert[,average,...]] [--realism vibes|standard|staff] [--seeds 20]
                [--seed 1] [--maxDays 40] [--order <build order name or comma-separated upgrade ids>]
                [--threads N] [--json] [--card]
profiles:     ${PROFILE_NAMES.join(', ')}
build orders: ${Object.keys(BUILD_ORDERS).join(', ')}`

const REALISMS: readonly Realism[] = ['vibes', 'standard', 'staff']
const isRealism = (x: string): x is Realism => (REALISMS as readonly string[]).includes(x)

function fail(msg: string): never {
  process.stderr.write(`${msg}\n${USAGE}\n`)
  process.exit(2)
}

function positiveInt(name: string, raw: string): number {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1) fail(`--${name} wants a whole number above 0, got "${raw}"`)
  return n
}

// Each worker compiles the sim before its first game, so it should get a few games, and past about eight threads
// the batch gets no faster.
const MAX_DEFAULT_THREADS = 8
const MIN_GAMES_PER_THREAD = 2
function defaultThreads(seeds: number): number {
  return Math.max(1, Math.min(MAX_DEFAULT_THREADS, availableParallelism() - 1, Math.ceil(seeds / MIN_GAMES_PER_THREAD)))
}

function parseOptions(argv: string[]): Options {
  const { values } = parseArgs({
    args: argv.filter((a) => a !== '--'),
    options: {
      profile: { type: 'string', default: 'expert' },
      realism: { type: 'string', default: 'standard' },
      seeds: { type: 'string', default: '20' },
      seed: { type: 'string', default: '1' },
      maxDays: { type: 'string', default: '40' },
      order: { type: 'string' },
      threads: { type: 'string' },
      json: { type: 'boolean', default: false },
      card: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  })
  if (values.help) {
    process.stdout.write(`${USAGE}\n`)
    process.exit(0)
  }
  const profiles = values.profile.split(',').map((name) => (isProfileName(name) ? name : fail(`unknown profile "${name}"`)))
  if (!isRealism(values.realism)) fail(`unknown realism "${values.realism}"`)
  let order: readonly string[] | null = null
  let orderLabel = 'the profile\'s'
  if (values.order) {
    if (isBuildOrderName(values.order)) {
      order = BUILD_ORDERS[values.order]
      orderLabel = values.order
    } else {
      order = values.order.split(',')
      const unknown = order.filter((id) => !UPGRADES.some((u) => u.id === id))
      if (unknown.length > 0) fail(`unknown upgrade ids in --order: ${unknown.join(', ')}`)
      orderLabel = 'custom'
    }
  }
  const seeds = positiveInt('seeds', values.seeds)
  return {
    profiles,
    realism: values.realism,
    seeds,
    firstSeed: positiveInt('seed', values.seed),
    maxDays: positiveInt('maxDays', values.maxDays),
    order,
    orderLabel,
    json: values.json,
    card: values.card,
    threads: values.threads ? positiveInt('threads', values.threads) : defaultThreads(seeds),
  }
}

// ---------- running ----------

function runInWorker(job: Job): Promise<GameResult[]> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: job, execArgv: process.execArgv })
    w.once('message', (results: GameResult[]) => {
      resolve(results)
      void w.terminate()
    })
    w.once('error', reject)
  })
}

async function runBatch(o: Options, profile: ProfileName): Promise<GameResult[]> {
  const seeds = Array.from({ length: o.seeds }, (_, i) => o.firstSeed + i)
  const base = { profile, realism: o.realism, maxDays: o.maxDays, order: o.order }
  if (o.threads <= 1) return runJob({ ...base, seeds })
  const chunks: number[][] = Array.from({ length: Math.min(o.threads, seeds.length) }, () => [])
  seeds.forEach((seed, i) => chunks[i % chunks.length]!.push(seed))
  const parts = await Promise.all(chunks.map((chunk) => runInWorker({ ...base, seeds: chunk })))
  return parts.flat().sort((a, b) => a.seed - b.seed)
}

// ---------- the table ----------

const pct = (x: number): string => `${Math.round(x * 100)}%`
const num = (x: number, digits = 0): string => (Number.isInteger(x) || digits === 0 ? String(Math.round(x)) : x.toFixed(digits))

function table(rows: string[][], rightAlign: (col: number) => boolean): string {
  const widths = rows[0]!.map((_, c) => Math.max(...rows.map((r) => r[c]!.length)))
  return rows.map((r) => r.map((cell, c) => (rightAlign(c) ? cell.padStart(widths[c]!) : cell.padEnd(widths[c]!))).join('  ').trimEnd()).join('\n')
}

function render(profile: ProfileName, o: Options, results: GameResult[], sum: BatchSummary, sec: number): string {
  const out: string[] = []
  out.push(`== ${profile} (${PROFILES[profile].blurb})`)
  out.push(`   realism ${o.realism}, ${sum.games} games (seeds ${o.firstSeed}..${o.firstSeed + o.seeds - 1}), maxDays ${o.maxDays}, build order ${o.orderLabel}, ${sec.toFixed(1)} s`)
  out.push(`outcomes      ${OUTCOMES.map((k) => `${k} ${sum.outcomes[k]}`).join('   ')}`)
  const w = sum.winDays
  out.push(`days to win   ${w ? `min ${w.min}   median ${num(w.median, 1)}   max ${w.max}` : 'no wins'}`)
  out.push(`run ended on  day min ${sum.endDays.min}   median ${num(sum.endDays.median, 1)}   max ${sum.endDays.max}`)
  out.push(`actions/game  ${sum.actionsPerGame}${sum.violations > 0 ? `   VIEW-GATE VIOLATIONS ${sum.violations}` : ''}`)
  out.push('')
  const head = ['day', 'n', 'tier', 'progress', 'slop', 'sec', 'heat', 'breach', 'money', 'agents', 'accts', 'usage/cap', 'work', 'home', 'room', 'hall', 'out', 'handled', 'fumbled', 'missed', 'sign-ins', 'upg']
  const rows = [head]
  for (const d of sum.perDay) {
    rows.push([
      String(d.day),
      String(d.games),
      num(d.tier, 1),
      num(d.progress),
      num(d.slop),
      num(d.security),
      num(d.heat),
      num(d.breach),
      num(d.money),
      d.agentsRunning.toFixed(1),
      num(d.accounts, 1),
      `${num(d.usageSpent)}/${num(d.usageCap)}`,
      pct(d.share.work),
      pct(d.share.home),
      pct(d.share.room),
      pct(d.share.hallway),
      pct(d.outside),
      num(d.handled, 1),
      num(d.fumbled, 1),
      num(d.missed, 1),
      `${num(d.signIns, 1)}/${num(d.workReturns)}`,
      num(d.upgrades, 1),
    ])
  }
  out.push(table(rows, (c) => c !== 11))
  if (sum.upgrades.length > 0) {
    out.push('')
    out.push('research: games that bought it, median day bought -> median day done')
    const urows = sum.upgrades.map((u) => [u.id, String(u.games), `d${num(u.boughtDay, 1)}`, u.doneDay === null ? '-' : `d${num(u.doneDay, 1)}`])
    out.push(table([['upgrade', 'games', 'bought', 'done'], ...urows], (c) => c === 1))
    const first = results[0]
    if (first) out.push(`order bought, seed ${first.seed}: ${first.bought.map((b) => b.id).join(' > ') || '(none)'}`)
  }
  return out.join('\n')
}

async function main(): Promise<void> {
  const o = parseOptions(process.argv.slice(2))
  const report: { profile: ProfileName; summary: BatchSummary; games: GameResult[] }[] = []
  for (const profile of o.profiles) {
    const t0 = performance.now()
    const results = await runBatch(o, profile)
    const sum = summarize(results)
    report.push({ profile, summary: sum, games: results })
    if (o.card) process.stdout.write(`${scorecard(profile, results)}\n`)
    else if (!o.json) process.stdout.write(`${render(profile, o, results, sum, (performance.now() - t0) / 1000)}\n\n`)
  }
  if (o.json) {
    const { profiles, realism, seeds, firstSeed, maxDays, orderLabel } = o
    process.stdout.write(`${JSON.stringify({ options: { profiles, realism, seeds, firstSeed, maxDays, order: orderLabel }, runs: report })}\n`)
  }
}

if (isMainThread) {
  main().catch((err: unknown) => {
    process.stderr.write(`${err instanceof Error ? (err.stack ?? err.message) : String(err)}\n`)
    process.exit(1)
  })
}
