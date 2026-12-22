// The bench's model of a desk for one pair of hands (src/streamer/ui/bench/hands.ts HANDS_MODEL), fitted again in one
// command (build-lever-w3q: a retune of money and prices is to follow, and every pace figure on the bench reads this
// model). The scripted person and personMic (sim/person.ts) play their runs to the benches given; on a copy of each
// bench every desk of a grid is put in place, the money topped up so it never holds a job, and one stream day is
// played with nothing else changed (no shopping). The desks: 1 to 4 terminals, Regular or Fast, and harnesses made by
// their spell's recipe from cards granted free: the bench's own, a raw Builder, with the Swarm, the Climbing Harness,
// the Chest Rig, both straps with the Swarm, the Swarm with the worker cap's first rung, and the Chest Rig with the
// Conductor on its head ring (after
// notes/build-bench-w3o/grid.ts and notes/fix-bench-w3o-r2/cgrid.ts, which fitted the constants as they stand).
//
// The fit: on each bench, every desk's points against the bench's own desk in Regular on its fewest terminals, the log
// of the measured ratio against the model's (pointsPerSec), least squares over `hands`, `other` and `n` (Nelder-Mead);
// `typing` is the hands' typing a day over the day's points times the Hands gauge, through the origin; `stream` the
// slope of the log of the day's income against the seconds typed, each desk against its bench's own. Days with a
// guest, a dead stream or the game published are left out.
//   npx tsx scripts/balance/bench-fit.ts [seeds] [days]          the grid, 3 processes at a time, then the fit: prints
//                                                                  the HANDS_MODEL line to paste into hands.ts, and the
//                                                                  rms and direction of the constants as they stand
//   npx tsx scripts/balance/bench-fit.ts grid <profile> <seed> <days>   one seed's rows, one JSON line a desk-day
//   npx tsx scripts/balance/bench-fit.ts fit <rows.jsonl...>            the fit alone
// Defaults: seeds 4301,4302,4303,4304, days 2,4,6,8. The rows go to $BENCH_FIT_OUT (default: a folder in the system's
// temporary directory), which the command prints.
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import { grant, unlockStatus } from '../../src/streamer/sim/systems/agents/shop'
import { presetHarness } from '../../src/streamer/sim/systems/agents/cards'
import { STRAPS } from '../../src/streamer/sim/systems/agents/tuning'
import type { Harness } from '../../src/streamer/sim/systems/agents/types'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { owns, tokenPrice, workerCap } from '../../src/streamer/sim/systems/upgrades'
import type { GameState } from '../../src/streamer/sim/types'
import { HANDS_MODEL, measure, pointsPerSec } from '../../src/streamer/ui/bench/hands'
import type { HandsModel, Setup } from '../../src/streamer/ui/bench/hands'

const PROFILE_NAMES = ['person', 'personMic'] as const

interface Row {
  profile: string
  seed: number
  bench: number
  kind: string
  x: Setup // the desk, as the bench's model reads it
  points: number // build points the day made
  typingSec: number // seconds the hands typed prompts
  income: number // what the stream earned (Gacha Gamblor's payouts left out)
  guest: boolean
  dead: boolean
  won: boolean
}

// ---------- the grid ----------

type Part = 'swarm' | 'climbing' | 'chestRig' | 'conductor' | 'workers8'
const KINDS: Record<string, Part[] | 'raw'> = {
  own: [],
  raw: 'raw',
  swarm: ['swarm'],
  climb: ['climbing'],
  rig: ['climbing', 'chestRig'],
  rigSwarm: ['climbing', 'chestRig', 'swarm'],
  climbSwarm: ['climbing', 'swarm'],
  conductor: ['climbing', 'chestRig', 'conductor'],
  // The worker cap's first rung is a lever since a job got long enough for four terminals to fill a cap of 4
  // (build-money-w3t): the Swarm with room for it, on the strap as it is and on the Chest Rig.
  capSwarm: ['workers8', 'swarm'],
  capRigSwarm: ['workers8', 'climbing', 'chestRig', 'swarm'],
}

/** Own `id` on a copy of the bench, as the shop would grant it, or by hand where its build is not reached yet. */
function own(s: GameState, id: Part): void {
  if (id === 'workers8') return void (owns(s, id) || s.mods.owned.push(id))
  if (unlockStatus(s, id) === 'owned' || grant(s, id)) return
  if (id === 'climbing' || id === 'chestRig') {
    s.agents.strap = id
    for (const h of s.agents.harnesses) while (h.slots.length < STRAPS[id].slots) h.slots.push(null)
  } else s.agents.cards.push(id)
}

/** The bench with a desk of the grid in place, or null when the desk is the same as another or cannot be had. */
function variant(bench: GameState, kind: string, terms: number, fast: boolean): GameState | null {
  const s = structuredClone(bench)
  const k = KINDS[kind]!
  if (k !== 'raw') {
    const fresh = k.filter((id) => (id === 'workers8' ? !owns(s, id) : unlockStatus(s, id) !== 'owned'))
    if (k.length > 0 && fresh.length === 0 && kind !== 'conductor') return null // nothing new: the same as own
    for (const id of k) own(s, id)
  }
  const a = s.agents
  const conductor = kind === 'conductor'
  if (conductor && terms < 3) return null
  const h: Harness =
    k === 'raw'
      ? { spell: a.harnesses[0]!.spell, head: false, slots: ['builder', ...Array(STRAPS[a.strap].slots - 1).fill(null)] }
      : { ...presetHarness(a.harnesses[0]!.spell, a.cards, a.strap), head: conductor }
  a.harnesses[0] = h
  while (a.terminals.length < terms) dispatch(s, { type: 'agents/open' })
  // Fewer terminals: close idle ones; a job carried over midnight keeps its terminal, and then no such desk here.
  for (const t of [...a.terminals].reverse()) if (a.terminals.length > terms && !t.job) dispatch(s, { type: 'agents/close', term: t.id })
  if (a.terminals.length !== terms) return null
  for (const t of a.terminals) t.chip = 1
  a.fast = fast
  s.money.balance += 300_000
  return s
}

function grid(name: string, seed: number, days: number[]): void {
  const profile = (PROFILES as Record<string, BotProfile>)[name]
  if (!profile?.person) throw new Error(`${name}: the grid plays one pair of hands (a profile with person)`)
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  for (const bench of days) {
    while (s.clock.phase !== 'won' && !(s.clock.phase === 'bench' && s.clock.day === bench)) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      else playDay(s, bot)
    }
    if (s.clock.phase === 'won') break
    const seen = new Set<string>()
    for (const kind of Object.keys(KINDS))
      for (const terms of [1, 2, 3, 4])
        for (const fast of [false, true]) {
          const v = variant(s, kind, terms, fast)
          if (!v) continue
          const h0 = v.agents.harnesses[0]!
          const key = `${h0.head}|${h0.slots.join()}|${v.agents.strap}|${workerCap(v)}|${terms}|${fast}`
          if (seen.has(key)) continue
          seen.add(key)
          const conduct = h0.head
          const kept: BotProfile = {
            ...profile,
            shop: undefined,
            code: { ...profile.code!, terminals: terms, setup: false, conduct },
            person: { ...profile.person, terminals: [[1, terms]] },
          }
          const x: Setup = { terms, fast, cap: workerCap(v), price: tokenPrice(v), h: structuredClone(h0), conductor: conduct && STRAPS[v.agents.strap].head }
          const from = v.build.points
          playDay(v, makeBot(kept, seed))
          const row: Row = {
            profile: name,
            seed,
            bench,
            kind,
            x,
            points: v.build.points - from,
            typingSec: v.agents.today.typingSec,
            income: earnedOf(v.money.today),
            guest: v.guests.today.visitSec > 0,
            dead: v.clock.endedBy === 'dead',
            won: v.clock.phase === 'won',
          }
          console.log(JSON.stringify(row))
        }
    process.stderr.write(`${name} ${seed} bench ${bench}: ${seen.size} desks\n`)
  }
}

// ---------- the fit ----------

const isOwn = (r: Row): boolean => r.kind === 'own' && !r.x.fast && !r.x.conductor

/** Each desk with its bench's own desk in Regular on its fewest terminals. */
function pairsOf(rows: Row[]): [Row, Row][] {
  const by = new Map<string, Row[]>()
  for (const r of rows) {
    if (r.guest || r.dead || r.won) continue
    const k = `${r.profile}|${r.seed}|${r.bench}`
    by.set(k, [...(by.get(k) ?? []), r])
  }
  const out: [Row, Row][] = []
  for (const rs of by.values()) {
    const ref = rs.filter(isOwn).sort((a, b) => a.x.terms - b.x.terms)[0]
    if (!ref || ref.points < 50) continue
    for (const r of rs) if (r !== ref) out.push([ref, r])
  }
  return out
}

const logRatio = (a: number, b: number): number => Math.log(Math.max(a, 1) / Math.max(b, 1))

function errors(M: HandsModel, pairs: [Row, Row][]): number[] {
  return pairs.map(([b, r]) => logRatio(r.points, b.points) - Math.log(pointsPerSec(r.x, M) / pointsPerSec(b.x, M)))
}

function report(M: HandsModel, pairs: [Row, Row][]): string {
  const e = errors(M, pairs)
  const rms = Math.sqrt(e.reduce((a, x) => a + x * x, 0) / Math.max(1, e.length))
  const big = pairs.map(([b, r], i) => ({ obs: logRatio(r.points, b.points), e: e[i]! })).filter((x) => Math.abs(x.obs) > 0.15)
  const right = big.filter((x) => Math.sign(x.obs) === Math.sign(x.obs - x.e)).length
  return `rms of the log ratio ${rms.toFixed(3)}, direction right on ${big.length ? ((100 * right) / big.length).toFixed(1) : '-'}% of the desks that made 15% more or fewer points (${pairs.length} desks)`
}

/** Nelder-Mead on `f` from `x0`, a step of `step` on each axis. */
function minimize(f: (x: number[]) => number, x0: number[], step: number[], iters = 400): number[] {
  let simplex = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + step[i]! : v)))].map((x) => ({ x, y: f(x) }))
  for (let it = 0; it < iters; it++) {
    simplex.sort((a, b) => a.y - b.y)
    const n = x0.length
    const c = x0.map((_, j) => simplex.slice(0, n).reduce((a, p) => a + p.x[j]!, 0) / n)
    const worst = simplex[n]!
    const at = (k: number): number[] => c.map((v, j) => v + k * (worst.x[j]! - v))
    const r = { x: at(-1), y: 0 }
    r.y = f(r.x)
    if (r.y < simplex[0]!.y) {
      const e = { x: at(-2), y: 0 }
      e.y = f(e.x)
      simplex[n] = e.y < r.y ? e : r
    } else if (r.y < simplex[n - 1]!.y) simplex[n] = r
    else {
      const k = { x: at(0.5), y: 0 }
      k.y = f(k.x)
      if (k.y < worst.y) simplex[n] = k
      else simplex = simplex.map((p, i) => (i === 0 ? p : { x: p.x.map((v, j) => simplex[0]!.x[j]! + 0.5 * (v - simplex[0]!.x[j]!)), y: 0 })).map((p, i) => (i === 0 ? p : { ...p, y: f(p.x) }))
    }
  }
  return simplex.sort((a, b) => a.y - b.y)[0]!.x
}

function fit(rows: Row[]): void {
  const pairs = pairsOf(rows)
  // Keep the numbers sane: hands and n stay positive (fitted on their logs), other at 0 or more.
  const model = (p: number[]): HandsModel => ({ ...HANDS_MODEL, hands: Math.exp(p[0]!), n: Math.exp(p[1]!), other: Math.max(0, p[2]!) })
  const sse = (p: number[]): number => errors(model(p), pairs).reduce((a, x) => a + x * x, 0)
  const p = minimize(sse, [Math.log(HANDS_MODEL.hands), Math.log(HANDS_MODEL.n), HANDS_MODEL.other], [0.3, 0.3, 0.05])
  const M = model(p)
  // The typing a day: typing seconds against points x the Hands gauge, through the origin.
  const typed = rows.filter((r) => !r.guest && !r.dead && !r.won && r.points > 0 && !r.x.conductor)
  const xy = typed.map((r) => [(r.points * measure(r.x).handsPer1000) / 1000, r.typingSec] as const)
  const typing = xy.reduce((a, [x, y]) => a + x * y, 0) / Math.max(1e-9, xy.reduce((a, [x]) => a + x * x, 0))
  // What typing costs the stream: the log of income against the seconds typed, each desk against its bench's own.
  const d = pairs.filter(([b, r]) => b.income > 1_000 && r.income > 1_000).map(([b, r]) => [r.typingSec - b.typingSec, logRatio(r.income, b.income)] as const)
  const stream = -d.reduce((a, [t, l]) => a + t * l, 0) / Math.max(1e-9, d.reduce((a, [t]) => a + t * t, 0))
  const fitted = { hands: +M.hands.toFixed(4), other: +M.other.toFixed(4), n: +M.n.toFixed(4), typing: +typing.toFixed(3), stream: +stream.toFixed(4) }
  const profiles = [...new Set(rows.map((r) => r.profile))].join(', ')
  const seeds = [...new Set(rows.map((r) => r.seed))].sort((a, b) => a - b).join(',')
  console.log(`${rows.length} desk-days of ${profiles}, seeds ${seeds}; ${pairs.length} against their bench's own desk`)
  console.log(`as they stand: ${JSON.stringify(HANDS_MODEL)}: ${report(HANDS_MODEL, pairs)}`)
  console.log(`fitted:        ${JSON.stringify(fitted)}: ${report(fitted, pairs)}`)
  console.log(`\nexport const HANDS_MODEL = { hands: ${fitted.hands}, other: ${fitted.other}, n: ${fitted.n}, typing: ${fitted.typing}, stream: ${fitted.stream} } as const`)
}

// ---------- the one command ----------

async function all(seeds: number[], days: string): Promise<void> {
  const out = process.env.BENCH_FIT_OUT ?? mkdtempSync(join(tmpdir(), 'bench-fit-'))
  mkdirSync(out, { recursive: true })
  const jobs = PROFILE_NAMES.flatMap((p) => seeds.map((seed) => [p, seed] as const))
  const cli = resolve('node_modules/tsx/dist/cli.mjs')
  const self = new URL(import.meta.url).pathname
  let next = 0
  const run = (): Promise<void> =>
    new Promise((done, fail) => {
      const job = jobs[next++]
      if (!job) return done()
      const [p, seed] = job
      const rows: Buffer[] = []
      const child = spawn(process.execPath, [cli, self, 'grid', p, String(seed), days], { stdio: ['ignore', 'pipe', 'inherit'] })
      child.stdout.on('data', (b: Buffer) => rows.push(b))
      child.on('exit', (code) => {
        if (code !== 0) return fail(new Error(`grid ${p} ${seed} exited ${code}`))
        writeFileSync(join(out, `${p}-${seed}.jsonl`), Buffer.concat(rows))
        run().then(done, fail)
      })
    })
  await Promise.all([run(), run(), run()])
  console.log(`rows in ${out}\n`)
  fit(readdirSync(out).filter((f) => f.endsWith('.jsonl')).flatMap((f) => read(join(out, f))))
}

const read = (f: string): Row[] => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row)

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'grid') grid(rest[0]!, Number(rest[1]), rest[2]!.split(',').map(Number))
else if (cmd === 'fit') fit(rest.flatMap(read))
else await all((cmd ?? '4301,4302,4303,4304').split(',').map(Number), rest[0] ?? '2,4,6,8')
